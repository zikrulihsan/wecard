import type { SupabaseClient } from "@supabase/supabase-js";
import type { GenerateDeckInput } from "../src/lib/ai/deck-schema";
import { GenerationFailed, GenerationRefused, resolveProvider } from "../src/lib/ai/generate-deck";
import { reportError, reportWarning, supabaseError } from "../src/lib/observability";
import { writeOnce } from "./write-once";

type Kind = "deck" | "regenerate" | "swap";

/**
 * Pembungkus terluar endpoint AI. Apa pun yang terlempar tetap dicatat dan
 * dijawab JSON berkode; tanpa ini Netlify menjawab halaman error polos dan
 * layar pengguna hanya bisa menebak "koneksi bermasalah".
 */
export function guarded(event: string, handler: (request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    try {
      return await handler(request);
    } catch (error) {
      reportError(event, { cause: causeOf(error) });
      return Response.json(
        { error: "Server sedang bermasalah. Coba lagi sebentar.", code: "server_error" },
        { status: 503 }
      );
    }
  };
}

export function causeOf(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const cause = error.cause as { message?: string } | string | undefined;
  return [error.message, typeof cause === "object" ? cause?.message : cause].filter(Boolean).join(" | ");
}

/** Catat generate yang gagal, lalu susun jawaban untuk pengguna. */
export async function generationFailed(
  supabase: SupabaseClient,
  context: { userId: string; kind: Kind; input: GenerateDeckInput; categoryId?: string; startedAt: number },
  error: unknown
): Promise<Response> {
  const known = error instanceof GenerationRefused || error instanceof GenerationFailed;
  const message = known ? error.message : "Gagal menghubungi layanan AI. Coba lagi sebentar.";
  const code = known ? error.code : "unreachable";
  const { userId, kind, input, categoryId } = context;

  // Provider bisa gagal di-resolve (key hilang) — jangan bikin log gagal juga.
  let provider = "unknown";
  let model = "unknown";
  try {
    const resolved = resolveProvider();
    provider = resolved.name;
    model = resolved.model;
  } catch {
    // biarkan "unknown"
  }

  reportError(kind === "deck" ? "generate.gagal" : "revise.gagal", {
    userId, kind, categoryId, provider, model, code, message,
    durationMs: Date.now() - context.startedAt,
    cause: causeOf(error),
  });
  await logGeneration(supabase, {
    user_id: userId, category_id: categoryId ?? null, input, provider, model, kind,
    status: "error", error_message: `[${code}] ${message}`,
  });
  return Response.json({ error: message, code }, { status: error instanceof GenerationRefused ? 422 : 502 });
}

/** Catat generate yang berhasil, termasuk gangguan yang sempat dipulihkan. */
export async function generationSucceeded(
  supabase: SupabaseClient,
  context: { userId: string; kind: Kind; input: GenerateDeckInput; categoryId: string; startedAt: number },
  result: { provider: string; model: string; failures: string[]; usage: { inputTokens: number; outputTokens: number } }
): Promise<void> {
  const { userId, kind, input, categoryId } = context;
  if (result.failures.length > 0) {
    reportWarning("generate.pulih", {
      userId, kind, categoryId, model: result.model, failures: result.failures,
      durationMs: Date.now() - context.startedAt,
    });
  }
  await logGeneration(supabase, {
    user_id: userId, category_id: categoryId, input, kind,
    provider: result.provider, model: result.model,
    input_tokens: result.usage.inputTokens, output_tokens: result.usage.outputTokens,
    status: "success",
  });
}

async function logGeneration(supabase: SupabaseClient, row: Record<string, unknown>) {
  const { input, ...summary } = row;
  void input; // Isian bebas pengguna tidak ikut masuk log server.
  const id = crypto.randomUUID();
  const { error } = await writeOnce(() => supabase.from("ai_generations").insert({ id, ...row }));
  if (error) reportError("generate.log-tidak-tersimpan", { ...summary, ...supabaseError(error) });
}
