import Anthropic, { AnthropicError, APIError } from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { generatedDeckSchema, type GenerateDeckInput } from "../deck-schema";
import { SYSTEM_PROMPT, buildPrompt } from "../prompt";
import {
  GenerationFailed,
  GenerationRefused,
  type DeckProvider,
  type GenerateOptions,
  type ProviderResult,
} from "../provider";
import { runWithRecovery } from "../resilience";

const DEFAULT_MODEL = "claude-opus-5";

let client: Anthropic | null = null;

function getClient() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY belum diset");
  client ??= new Anthropic({ apiKey });
  return client;
}

export function createAnthropicProvider(): DeckProvider {
  const model = process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;

  return {
    name: "anthropic",
    model,
    async generate(input: GenerateDeckInput, options?: GenerateOptions): Promise<ProviderResult> {
      const { result, failures } = await runWithRecovery("anthropic", [model], async (m, signal) => {
        const parsed = await requestDeck(m, input, options, signal);
        options?.check?.(parsed.deck, input);
        return parsed;
      }, options?.deadline);

      return { ...result, failures };
    },
  };
}

async function requestDeck(
  model: string,
  input: GenerateDeckInput,
  options: GenerateOptions | undefined,
  signal: AbortSignal
): Promise<Pick<ProviderResult, "deck" | "usage">> {
  const message = await getClient().messages.parse(
    {
      model,
      max_tokens: 16000,
      system: SYSTEM_PROMPT,
      output_config: {
        format: zodOutputFormat(generatedDeckSchema),
        effort: "medium",
      },
      messages: [{ role: "user", content: buildPrompt(input, options?.instruction) }],
    },
    // Percobaan ulang diatur runWithRecovery, supaya tidak bertingkat.
    { signal, maxRetries: 0 }
  ).catch((error: unknown) => {
    // SDK melempar AnthropicError biasa kalau JSON-nya tidak sesuai skema.
    if (error instanceof AnthropicError && !(error instanceof APIError)) {
      throw new GenerationFailed("Model tidak mengembalikan deck yang valid.", "invalid_output", { cause: error.message });
    }
    throw error;
  });

  if (message.stop_reason === "refusal") {
    throw new GenerationRefused(
      "Permintaan ini ditolak oleh filter keamanan model. Coba ubah konteks atau topiknya."
    );
  }

  if (message.stop_reason === "max_tokens") {
    throw new GenerationFailed(
      "Hasil generate terpotong. Coba kurangi jumlah section atau kartu.",
      "truncated"
    );
  }

  if (!message.parsed_output) {
    throw new GenerationFailed("Model tidak mengembalikan deck yang valid.");
  }

  return {
    deck: message.parsed_output,
    usage: {
      inputTokens: message.usage.input_tokens,
      outputTokens: message.usage.output_tokens,
    },
  };
}
