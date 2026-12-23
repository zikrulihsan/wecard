import { GoogleGenAI, ThinkingLevel, type ThinkingConfig } from "@google/genai";
import { generatedDeckSchema, isKnowledgeMix, type GenerateDeckInput } from "../deck-schema";
import { reportWarning } from "@/lib/observability";
import { SYSTEM_PROMPT, buildPrompt } from "../prompt";
import {
  GenerationFailed,
  GenerationRefused,
  type DeckProvider,
  type GenerateOptions,
  type ProviderResult,
} from "../provider";
import { LOOSE_RESPONSE_SCHEMA, strictResponseSchema } from "./gemini-schema";

/**
 * Nama lama `gemini-3.5-flash` sekarang diteruskan Google ke model ini, dan
 * `gemini-2.5-flash` ke 3.5 Flash-Lite. Namanya dikunci di sini supaya model
 * yang menjawab tidak berganti lagi tanpa perubahan kode.
 */
const DEFAULT_MODEL = "gemini-3.6-flash";

/**
 * Model cadangan saat model utama penuh. Flash-Lite punya kapasitas dan kuota
 * sendiri, jadi biasanya masih tersedia ketika model utama sedang ramai. Bisa
 * diganti (atau dimatikan dengan "none") lewat env.
 */
const DEFAULT_FALLBACK_MODEL = "gemini-3.5-flash-lite";

/**
 * Status yang berarti "server sedang penuh/sibuk", bukan salah permintaan:
 * 429 kuota/rate limit, 500/503/504 overload di sisi Google.
 */
const RETRY_STATUSES = new Set([429, 500, 503, 504]);
/** Jeda sebelum percobaan ke-2 dan ke-3 di model yang sama. */
const RETRY_DELAYS_MS = [1500, 4000];

/**
 * Thinking ditekan supaya generate cepat. Gemini 2.x bisa dimatikan penuh
 * lewat budget 0; Gemini 3+ paling rendah MINIMAL. Deck kuis dan mendengar
 * tetap LOW karena jawabannya harus benar. LOW juga dipakai untuk model yang
 * menolak MINIMAL (3.7/3.8 Flash, seri Pro).
 */
function thinkingFor(model: string, input: GenerateDeckInput): ThinkingConfig | undefined {
  if (/^gemini-2\./.test(model)) return { thinkingBudget: 0 };
  if (!/^gemini-([3-9]|helium)/.test(model)) return undefined;
  const minimal =
    !isKnowledgeMix(input.cardMix) && /^gemini-(3\.6-flash|3\.\d+-flash-lite|helium)/.test(model);
  return { thinkingLevel: minimal ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW };
}

let client: GoogleGenAI | null = null;

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY belum diset");
  client ??= new GoogleGenAI({ apiKey });
  return client;
}

function fallbackModels(primary: string): string[] {
  const raw = process.env.GEMINI_FALLBACK_MODEL ?? DEFAULT_FALLBACK_MODEL;
  if (raw.trim().toLowerCase() === "none") return [];
  return raw
    .split(",")
    .map((m) => m.trim())
    .filter((m) => m && m !== primary);
}

export function createGeminiProvider(): DeckProvider {
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const models = [model, ...fallbackModels(model)];

  return {
    name: "gemini",
    model,
    async generate(input: GenerateDeckInput, options?: GenerateOptions): Promise<ProviderResult> {
      const request = {
        contents: buildPrompt(input, options?.instruction),
        config: {
          systemInstruction: SYSTEM_PROMPT,
          responseMimeType: "application/json",
          // Token thinking ikut dihitung di batas ini.
          maxOutputTokens: 32000,
        },
      };

      const { response, model: usedModel } = await withFallback(models, (m) =>
        withLooseSchema((responseJsonSchema) =>
          getClient().models.generateContent({
            ...request,
            model: m,
            config: { ...request.config, responseJsonSchema, thinkingConfig: thinkingFor(m, input) },
          }),
          input
        )
      );

      const blockReason = response.promptFeedback?.blockReason;
      if (blockReason) {
        throw new GenerationRefused(
          "Permintaan ini ditolak oleh filter keamanan model. Coba ubah konteks atau topiknya."
        );
      }

      const finishReason = response.candidates?.[0]?.finishReason;
      if (finishReason === "SAFETY" || finishReason === "PROHIBITED_CONTENT") {
        throw new GenerationRefused(
          "Isi kartu yang dihasilkan tertahan filter keamanan model. Coba ubah konteks atau topiknya."
        );
      }
      if (finishReason === "MAX_TOKENS") {
        throw new GenerationFailed(
          "Hasil generate terpotong. Coba kurangi jumlah section atau kartu.",
          "truncated"
        );
      }

      const text = response.text;
      if (!text) {
        throw new GenerationFailed("Model tidak mengembalikan deck yang valid.");
      }

      let raw: unknown;
      try {
        raw = JSON.parse(text);
      } catch {
        throw new GenerationFailed("Model mengembalikan JSON yang rusak.");
      }

      const parsed = generatedDeckSchema.safeParse(withOptionalNulls(raw));
      if (!parsed.success) {
        throw new GenerationFailed(
          "Bentuk deck dari model tidak sesuai skema yang diminta."
        );
      }

      return {
        deck: parsed.data,
        // Nama model yang benar-benar menjawab; Google bisa meneruskan nama lama.
        model: response.modelVersion || usedModel,
        usage: {
          inputTokens: response.usageMetadata?.promptTokenCount ?? 0,
          outputTokens:
            (response.usageMetadata?.candidatesTokenCount ?? 0) +
            (response.usageMetadata?.thoughtsTokenCount ?? 0),
        },
      };
    },
  };
}

/**
 * Coba skema ketat dulu. Kalau Gemini menolak permintaannya (400, biasanya
 * skema dianggap terlalu rumit), ulangi sekali dengan skema longgar.
 */
async function withLooseSchema<T>(
  call: (schema: object) => Promise<T>,
  input: GenerateDeckInput
): Promise<T> {
  try {
    return await call(strictResponseSchema(input));
  } catch (error) {
    if ((error as { status?: number })?.status !== 400) throw error;
    reportWarning("generate.skema-ketat-ditolak", {
      cardMix: input.cardMix,
      message: error instanceof Error ? error.message : String(error),
    });
    return call(LOOSE_RESPONSE_SCHEMA);
  }
}

function isBusy(error: unknown): boolean {
  const status = (error as { status?: number })?.status;
  return typeof status === "number" && RETRY_STATUSES.has(status);
}

const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms + Math.random() * 500));

/**
 * Coba model utama sampai 3 kali dengan jeda bertahap. Kalau tetap penuh,
 * pindah ke model cadangan (sekali coba ulang). Error selain "penuh"
 * (key salah, permintaan tidak valid) langsung dilempar tanpa diulang.
 */
async function withFallback<T>(
  models: string[],
  call: (model: string) => Promise<T>
): Promise<{ response: T; model: string }> {
  let lastBusy: unknown;

  for (const [index, model] of models.entries()) {
    const delays = index === 0 ? RETRY_DELAYS_MS : RETRY_DELAYS_MS.slice(0, 1);
    for (let attempt = 0; attempt <= delays.length; attempt++) {
      try {
        return { response: await call(model), model };
      } catch (error) {
        // Model cadangan yang tidak bisa dipakai (mis. namanya sudah tidak
        // ada) jangan menutupi penyebab aslinya: model utama penuh.
        if (!isBusy(error)) {
          if (index === 0) throw error;
          console.warn(`[gemini] model cadangan ${model} gagal`, error);
          break;
        }
        lastBusy = error;
        if (attempt < delays.length) await sleep(delays[attempt]);
      }
    }
  }

  const status = (lastBusy as { status?: number })?.status;
  throw new GenerationFailed(
    "Model AI sedang penuh. Coba lagi beberapa saat lagi.",
    "busy",
    { cause: `gemini ${models.join(" → ")} status ${status ?? "?"}` }
  );
}

/** Field kartu yang boleh tidak dikirim Gemini tapi wajib ada di zod. */
const OPTIONAL_CARD_FIELDS = {
  // Kartu kuis tidak mengirim difficulty; nilainya diturunkan dari level.
  difficulty: "medium",
  specialKind: null,
  level: null,
  answer: null,
  explanation: null,
  options: null,
  correctIndex: null,
  isTrue: null,
  clues: null,
  items: null,
  questions: null,
};

/**
 * Skema Gemini hanya memuat field yang dipakai format kartunya, sementara
 * skema zod mewajibkan semua key ada. Isi dulu yang tidak dikirim.
 */
function withOptionalNulls(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const deck = raw as { sections?: unknown };
  if (!Array.isArray(deck.sections)) return raw;

  return {
    ...deck,
    sections: deck.sections.map((section) => {
      if (!section || typeof section !== "object") return section;
      const { cards } = section as { cards?: unknown };
      if (!Array.isArray(cards)) return section;
      return {
        ...section,
        cards: cards.map((card) =>
          card && typeof card === "object"
            ? { ...OPTIONAL_CARD_FIELDS, ...card }
            : card
        ),
      };
    }),
  };
}
