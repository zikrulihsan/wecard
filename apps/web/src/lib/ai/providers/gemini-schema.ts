import { CARD_TYPES, DECK_THEMES } from "@flipcard/types";
import type { GenerateDeckInput } from "../deck-schema";

/**
 * Skema longgar: semua format dalam satu bentuk kartu, tanpa batas jumlah.
 * Cadangan kalau Gemini menolak skema ketat di bawah (skema besar bisa dijawab
 * 400). Ditulis manual, bukan hasil konversi dari zod, karena Gemini hanya
 * menerima sebagian keyword JSON Schema. Validasi sebenarnya tetap dilakukan
 * zod setelah respons di-parse.
 */
export const LOOSE_RESPONSE_SCHEMA = {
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

const text = (description: string) => ({ type: "string", description });

const LEVEL = { type: "integer", minimum: 1, maximum: 5, description: "Tingkat kesulitan" };
const EXPLANATION = text("1-2 kalimat: kenapa jawabannya begitu");
const DIFFICULTY = { type: "string", enum: ["easy", "medium", "hard"] };

/** Kartu satu format: tipe ditulis dulu, lalu semua field-nya wajib ada. */
function card(types: string[], properties: Record<string, unknown>) {
  return {
    type: "object",
    properties: { cardType: { type: "string", enum: types }, ...properties },
    required: ["cardType", ...Object.keys(properties)],
  };
}

const QUIZ_CARDS = [
  card(["quiz"], {
    content: text("Satu pertanyaan"),
    answer: text("Jawaban singkat"),
    explanation: EXPLANATION,
    level: LEVEL,
  }),
  card(["multiple_choice"], {
    content: text("Satu pertanyaan"),
    options: {
      type: "array",
      items: { type: "string" },
      minItems: 3,
      maxItems: 4,
      description: "Isi pilihannya saja, tanpa huruf A/B/C di depan",
    },
    correctIndex: { type: "integer", minimum: 0, maximum: 3, description: "Indeks pilihan benar, mulai 0" },
    explanation: EXPLANATION,
    level: LEVEL,
  }),
  card(["true_false"], {
    content: text("Satu pernyataan"),
    isTrue: { type: "boolean", description: "true = fakta, false = mitos" },
    explanation: EXPLANATION,
    level: LEVEL,
  }),
  card(["clue"], {
    content: text("Pertanyaan pendek seperti Aku ini apa?"),
    clues: {
      type: "array",
      items: { type: "string" },
      minItems: 3,
      maxItems: 3,
      description: "Dari paling samar ke paling jelas",
    },
    answer: text("Jawaban singkat"),
    explanation: EXPLANATION,
    level: LEVEL,
  }),
  card(["ordering"], {
    content: text("Perintah mengurutkan"),
    items: {
      type: "array",
      items: { type: "string" },
      minItems: 3,
      maxItems: 6,
      description: "Langkah dalam urutan benar, tanpa nomor di depan",
    },
    explanation: EXPLANATION,
    level: LEVEL,
  }),
];

const LISTENING_CARD = card(["listening"], {
  content: text("Teks yang dibacakan"),
  questions: {
    type: "array",
    minItems: 2,
    maxItems: 4,
    items: {
      type: "object",
      properties: { question: { type: "string" }, answer: { type: "string" } },
      required: ["question", "answer"],
    },
  },
  level: LEVEL,
});

function cardSchema(input: GenerateDeckInput) {
  if (input.cardMix === "kuis") return { anyOf: QUIZ_CARDS };
  if (input.cardMix === "mendengar") return LISTENING_CARD;
  if (input.cardMix === "berpendapat") {
    return card(["opinion"], { content: text("Satu pernyataan"), difficulty: DIFFICULTY });
  }

  const types =
    input.cardMix === "talk" ? ["talk"] : input.cardMix === "action" ? ["action"] : ["talk", "action"];
  const conversation = card(types, { content: text("Isi kartu"), difficulty: DIFFICULTY });
  if (!input.includeSpecial) return conversation;
  return {
    anyOf: [
      conversation,
      card(["special"], {
        content: text("Instruksi satu kalimat"),
        difficulty: DIFFICULTY,
        specialKind: { type: "string", enum: ["free_pass", "switch", "double"] },
      }),
    ],
  };
}

/**
 * Skema ketat untuk satu permintaan: hanya format yang diminta, field tiap
 * format wajib lengkap, dan jumlah section serta kartunya pas. Dengan begini
 * pilihan ganda tanpa pilihan, atau deck yang kurang kartu, tidak bisa keluar
 * dari model — bukan baru ketahuan lalu dibuang setelahnya.
 */
export function strictResponseSchema(input: GenerateDeckInput) {
  return {
    type: "object",
    properties: {
      name: text("Nama deck, maksimal 5 kata"),
      description: text("1-2 kalimat: deck ini untuk siapa dan isinya apa"),
      theme: { type: "string", enum: [...DECK_THEMES] },
      sections: {
        type: "array",
        minItems: input.sectionCount,
        maxItems: input.sectionCount,
        items: {
          type: "object",
          properties: {
            name: text("Nama section, maksimal 4 kata"),
            description: text("Satu kalimat penjelasan isi section"),
            icon: text("Satu emoji"),
            cards: {
              type: "array",
              minItems: input.cardsPerSection,
              maxItems: input.cardsPerSection,
              items: cardSchema(input),
            },
          },
          required: ["name", "description", "icon", "cards"],
        },
      },
    },
    required: ["name", "description", "theme", "sections"],
  };
}
