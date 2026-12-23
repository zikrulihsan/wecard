import type { Config } from "@netlify/functions";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { authenticatedClient } from "../auth";
import { deleteSections, insertDeckContent } from "../deck-content";
import { reportError, supabaseError } from "../../src/lib/observability";
import { getAiAccess } from "../../src/lib/ai/access";
import { generateDeckInputSchema } from "../../src/lib/ai/deck-schema";
import { generateDeck, generateReplacementCard } from "../../src/lib/ai/generate-deck";
import { GENERATION_BUDGET_MS } from "../../src/lib/ai/resilience";
import { generationFailed, generationSucceeded, guarded } from "../generation";
import { writeOnce } from "../write-once";
import { FREE_CARD_SWAPS, FREE_REGENERATIONS } from "../../src/lib/credits";
import { isCardType, toCardLevel } from "../../src/lib/cards/formats";

export const config: Config = { path: "/api/decks/revise" };

const bodySchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("regenerate"), categoryId: z.string().uuid() }),
  z.object({ kind: z.literal("swap"), categoryId: z.string().uuid(), cardId: z.string().uuid() }),
]);

/**
 * Revisi deck AI milik sendiri, draf maupun yang sudah tersimpan:
 *
 *   regenerate  seluruh isi deck ditulis ulang dari input yang sama
 *   swap        satu kartu diganti kartu baru
 *
 * Jatah gratisnya per deck (FREE_REGENERATIONS / FREE_CARD_SWAPS). Jatah
 * baru dicatat SETELAH revisinya berhasil (`use_revision`), jadi revisi yang
 * gagal di tengah jalan tidak memakan jatah — sama seperti generate.
 */
export default guarded("revise.error-tak-terduga", handler);

async function handler(request: Request): Promise<Response> {
  const startedAt = Date.now();
  if (request.method !== "POST") {
    return Response.json({ error: "Metode tidak diizinkan", code: "method_not_allowed" }, { status: 405 });
  }
  const auth = await authenticatedClient(request, { strict: true });
  if (!auth) return Response.json({ error: "Belum login", code: "unauthenticated" }, { status: 401 });
  const { supabase, user } = auth;

  const parsedBody = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsedBody.success) {
    return Response.json({ error: "Input tidak valid", code: "invalid_input" }, { status: 400 });
  }
  const body = parsedBody.data;

  const { data: category, error: categoryError } = await supabase
    .from("categories")
    .select("id, revision_regens, revision_swaps")
    .eq("id", body.categoryId)
    .eq("created_by", user.id)
    .eq("is_ai_generated", true)
    .maybeSingle();
  if (categoryError) {
    return unreadable("revise.deck-tidak-terbaca", user.id, categoryError);
  }
  if (!category) return Response.json({ error: "Deck tidak ditemukan.", code: "not_found" }, { status: 404 });

  // Sebelum LLM dipanggil: kalau jatah gratisnya habis, harus ada kredit.
  const access = await getAiAccess(supabase, user.id);
  if (!access.enabled) {
    return Response.json({ error: "Fitur AI sedang tidak aktif untuk akunmu.", code: "ai_disabled" }, { status: 403 });
  }
  const free = body.kind === "regenerate"
    ? category.revision_regens < FREE_REGENERATIONS
    : category.revision_swaps < FREE_CARD_SWAPS;
  if (!free && !access.unlimited && access.balance < 1) {
    return Response.json(
      { error: "Jatah revisi gratis habis dan kreditmu kosong.", code: "no_credits" },
      { status: 402 }
    );
  }

  // Input generate aslinya — revisi memakai pilihan yang sama.
  const { data: source, error: sourceError } = await supabase
    .from("ai_generations")
    .select("input")
    .eq("category_id", category.id)
    .eq("status", "success")
    .eq("kind", "deck")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (sourceError) return unreadable("revise.input-tidak-terbaca", user.id, sourceError);
  const input = generateDeckInputSchema.safeParse(source?.input);
  if (!input.success) {
    return Response.json(
      { error: "Deck ini dibuat sebelum fitur revisi ada, jadi belum bisa direvisi.", code: "no_source" },
      { status: 409 }
    );
  }

  const context = { userId: user.id, kind: body.kind, input: input.data, categoryId: category.id, startedAt };
  const options = { deadline: startedAt + GENERATION_BUDGET_MS };

  if (body.kind === "regenerate") {
    // Dibaca sebelum menulis apa pun: tanpa daftar ini isi lama tidak bisa
    // dihapus, dan deck-nya berakhir dengan isi ganda.
    const { data: oldSections, error: oldError } = await supabase.from("sections").select("id").eq("category_id", category.id);
    if (oldError) return unreadable("revise.section-tidak-terbaca", user.id, oldError);

    let result;
    try {
      result = await generateDeck(input.data, options);
    } catch (error) {
      return generationFailed(supabase, context, error);
    }
    const { deck } = result;

    // Isi baru ditulis dulu, baru isi lama dihapus — kalau penulisan
    // gagal di tengah, deck-nya tidak sampai kosong.
    const content = await insertDeckContent(supabase, category.id, deck, `-${crypto.randomUUID().slice(0, 6)}`);
    if (content.step) {
      reportError("revise.simpan-gagal", { userId: user.id, step: content.step, ...supabaseError(content.error as Parameters<typeof supabaseError>[0]) });
      return Response.json({ error: "Deck baru gagal disimpan. Deck lamamu aman.", code: "revise_save_failed" }, { status: 500 });
    }
    if (!(await deleteSections(supabase, oldSections.map((section) => section.id)))) {
      await deleteSections(supabase, content.sectionIds);
      return Response.json({ error: "Deck baru gagal disimpan. Deck lamamu aman.", code: "revise_save_failed" }, { status: 500 });
    }
    const { error: renameError } = await writeOnce(() => supabase.from("categories")
      .update({ name: deck.name, description: deck.description, theme: deck.theme })
      .eq("id", category.id));
    // Kartunya sudah benar; hanya judulnya yang masih lama.
    if (renameError) reportError("revise.judul-tidak-diperbarui", { userId: user.id, categoryId: category.id, ...supabaseError(renameError) });

    await generationSucceeded(supabase, context, result);
    const revision = await recordRevision(supabase, category.id, "regenerate");
    return Response.json({ kind: "regenerate", revision });
  }

  const { data: target, error: targetError } = await supabase
    .from("cards")
    .select("id, card_type, level, section:sections!inner(id, name, description, category_id)")
    .eq("id", body.cardId)
    .maybeSingle();
  if (targetError) return unreadable("revise.kartu-tidak-terbaca", user.id, targetError);
  const section = Array.isArray(target?.section) ? target.section[0] : target?.section;
  if (!target || !section || section.category_id !== category.id || !isCardType(target.card_type)) {
    return Response.json({ error: "Kartu tidak ditemukan.", code: "not_found" }, { status: 404 });
  }

  const { data: existingRows, error: existingError } = await supabase
    .from("cards")
    .select("content_text, section:sections!inner(category_id)")
    .eq("section.category_id", category.id);
  if (existingError) return unreadable("revise.kartu-lain-tidak-terbaca", user.id, existingError);

  let replacement;
  try {
    replacement = await generateReplacementCard(input.data, {
      sectionName: section.name,
      sectionDescription: section.description,
      cardType: target.card_type,
      level: toCardLevel(target.level),
      existing: existingRows.map((row) => row.content_text),
    }, options);
  } catch (error) {
    return generationFailed(supabase, context, error);
  }
  const { card } = replacement;

  const { data: updated, error: updateError } = await supabase
    .from("cards")
    .update({
      content_text: card.content,
      card_type: card.cardType,
      difficulty: card.difficulty,
      special_kind: card.specialKind,
      details: card.details,
      level: card.level,
    })
    .eq("id", target.id)
    .select("id, content_text, card_type, difficulty, special_kind, details, level, sort_order")
    .single();
  if (updateError || !updated) {
    reportError("revise.kartu-gagal-disimpan", { userId: user.id, ...(updateError ? supabaseError(updateError) : {}) });
    return Response.json({ error: "Kartu baru gagal disimpan. Kartu lamamu aman.", code: "revise_save_failed" }, { status: 500 });
  }

  await generationSucceeded(supabase, context, replacement);
  const revision = await recordRevision(supabase, category.id, "swap");
  return Response.json({ kind: "swap", card: updated, revision });
}

/** Data deck tidak terbaca — belum ada yang diubah dan AI belum dipanggil. */
function unreadable(event: string, userId: string, error: Parameters<typeof supabaseError>[0]) {
  reportError(event, { userId, ...supabaseError(error) });
  return Response.json({ error: "Deck belum bisa dibaca.", code: "server_error" }, { status: 503 });
}

type Revision = { charged: boolean; regensUsed: number; swapsUsed: number; balance: number };

async function recordRevision(
  supabase: SupabaseClient,
  categoryId: string,
  kind: "regenerate" | "swap",
): Promise<Revision | null> {
  const { data, error } = await supabase.rpc("use_revision", { p_category: categoryId, p_kind: kind });
  const result = data as { ok: boolean; charged?: boolean; regens_used?: number; swaps_used?: number; balance?: number } | null;
  if (error || !result?.ok) {
    // Revisinya sudah terjadi tapi jatahnya tidak tercatat (biasanya dua
    // permintaan bersamaan yang menghabiskan saldo terakhir). Hasilnya tetap
    // diberikan; kejadiannya dicatat supaya bisa dicocokkan.
    reportError("revise.jatah-tidak-tercatat", { categoryId, kind, result, ...(error ? supabaseError(error) : {}) });
    return null;
  }
  return {
    charged: result.charged === true,
    regensUsed: result.regens_used ?? 0,
    swapsUsed: result.swaps_used ?? 0,
    balance: result.balance ?? 0,
  };
}
