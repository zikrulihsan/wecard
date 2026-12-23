import { GoogleGenAI, ThinkingLevel, type GenerateContentResponse, type ThinkingConfig } from "@google/genai";
import { CARD_TYPES, DECK_THEMES } from "@flipcard/types";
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

const DEFAULT_MODEL = "gemini-3.5-flash";

/**
 * Model cadangan saat model utama penuh. Generasi sebelumnya punya kapasitas
 * dan kuota sendiri, jadi biasanya masih tersedia ketika model terbaru sedang
 * ramai. Bisa diganti (atau dimatikan dengan "none") lewat env.
 */
const DEFAULT_FALLBACK_MODEL = "gemini-2.5-flash";

/**
 * Skema JSON untuk `responseJsonSchema` Gemini. Ditulis manual (bukan hasil
 * konversi dari zod) karena Gemini hanya menerima sebagian keyword JSON Schema
 * — `null` type dan `$schema` termasuk yang tidak didukung. Validasi sebenarnya
 * tetap dilakukan zod setelah respons di-parse.
 */
const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string", description: "Nama deck, maksimal 5 kata" },
    description: {
      type: "string",
      description: "1-2 kalimat: deck ini untuk siapa dan isinya apa",
    },
    theme: {
      type: "string",
      enum: [...DECK_THEMES],
      description: "Tema warna deck, dipilih dari daftar di prompt",
    },
    sections: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string", description: "Nama section, maksimal 4 kata" },
          description: {
            type: "string",
            description: "Satu kalimat penjelasan isi section",
          },
          icon: { type: "string", description: "Satu emoji" },
          cards: {
            type: "array",
            items: {
              type: "object",
              properties: {
                content: {
                  type: "string",
                  description:
                    "Isi kartu: pertanyaan, pernyataan, atau teks yang dibacakan (listening)",
                },
                cardType: {
                  type: "string",
                  enum: [...CARD_TYPES],
                },
                difficulty: {
                  type: "string",
                  enum: ["easy", "medium", "hard"],
                },
                specialKind: {
                  type: "string",
                  enum: ["free_pass", "switch", "double"],
                  description:
                    "Isi hanya jika cardType = special. Untuk tipe lain, hilangkan field ini.",
                },
                // Field kartu kuis — semuanya opsional; isi hanya yang dipakai
                // format kartunya (lihat aturan di prompt sistem).
                level: { type: "integer", description: "Kartu kuis/listening: 1-5" },
                answer: { type: "string", description: "quiz & clue: jawaban" },
                explanation: { type: "string", description: "Penjelasan singkat" },
                options: {
                  type: "array",
                  items: { type: "string" },
                  description: "multiple_choice: 3-4 pilihan",
                },
                correctIndex: {
                  type: "integer",
                  description: "multiple_choice: indeks pilihan benar, mulai 0",
                },
                isTrue: { type: "boolean", description: "true_false: fakta?" },
                clues: {
                  type: "array",
                  items: { type: "string" },
                  description: "clue: 3 clue dari samar ke jelas",
                },
                items: {
                  type: "array",
                  items: { type: "string" },
                  description: "ordering: langkah dalam urutan benar",
                },
                questions: {
                  type: "array",
                  description: "listening: pertanyaan & jawabannya",
                  items: {
                    type: "object",
                    properties: {
                      question: { type: "string" },
                      answer: { type: "string" },
                    },
                    required: ["question", "answer"],
                  },
                },
              },
              required: ["content", "cardType", "difficulty"],
              propertyOrdering: [
                "content",
                "cardType",
                "difficulty",
                "specialKind",
                "level",
                "answer",
                "explanation",
                "options",
                "correctIndex",
                "isTrue",
                "clues",
                "items",
                "questions",
              ],
            },
          },
        },
        required: ["name", "description", "icon", "cards"],
        propertyOrdering: ["name", "description", "icon", "cards"],
      },
    },
  },
  required: ["name", "description", "theme", "sections"],
  propertyOrdering: ["name", "description", "theme", "sections"],
};

/**
 * Thinking dimatikan supaya generate lebih cepat dan lebih jarang ditolak
 * saat server ramai. Gemini 2.x bisa dimatikan penuh lewat budget 0. Gemini
 * 3+ tidak bisa dimatikan; LOW dipakai karena didukung semua model Gemini 3
 * (MINIMAL tidak). Model lain dibiarkan memakai default-nya.
 */
function thinkingFor(model: string): ThinkingConfig | undefined {
  if (/^gemini-2\./.test(model)) return { thinkingBudget: 0 };
  if (/^gemini-[3-9]/.test(model)) return { thinkingLevel: ThinkingLevel.LOW };
  return undefined;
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
          responseJsonSchema: RESPONSE_SCHEMA,
          maxOutputTokens: 16000,
        },
      };

      const { result, model: usedModel, failures } = await runWithRecovery("gemini", models, async (m, signal) => {
        const response = await getClient().models.generateContent({
          ...request,
          model: m,
          config: { ...request.config, thinkingConfig: thinkingFor(m), abortSignal: signal },
        });
        const parsed = readDeck(response);
        options?.check?.(parsed.deck, input);
        return parsed;
      }, options?.deadline);

      return { ...result, model: usedModel, failures };
    },
  };
}

/** Ambil deck dari respons, atau lempar kegagalan yang sesuai jenisnya. */
function readDeck(response: GenerateContentResponse): Pick<ProviderResult, "deck" | "usage"> {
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
      "Bentuk deck dari model tidak sesuai skema yang diminta.",
      "invalid_output",
      { cause: parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") }
    );
  }

  return {
    deck: parsed.data,
    usage: {
      inputTokens: response.usageMetadata?.promptTokenCount ?? 0,
      outputTokens: response.usageMetadata?.candidatesTokenCount ?? 0,
    },
  };
}

/** Field kartu yang opsional di skema Gemini tapi wajib ada (nullable) di zod. */
const OPTIONAL_CARD_FIELDS = {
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
 * Field-field di atas sengaja dibuat opsional di skema Gemini (nullable tidak
 * didukung penuh), sementara skema zod mewajibkan key-nya ada. Isi null dulu.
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
