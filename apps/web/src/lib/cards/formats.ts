import {
  ANSWER_CARD_TYPES,
  CARD_TYPES,
  type AnswerCardType,
  type CardDetails,
  type CardFigure,
  type FigureFill,
  type FigurePanel,
  type FigureShape,
  type FigureShapeKind,
  type CardDifficulty,
  type CardLevel,
  type CardTable,
  type CardType,
  type ListeningQuestion,
} from "@flipcard/types";

/**
 * Satu tempat untuk semua yang khas per format kartu: emoji, cara membaca
 * `details` dari database, dan apakah kartunya punya sisi jawaban. Label dan
 * petunjuknya ada di kamus i18n (`formats`), karena ikut bahasa aplikasi.
 */

export const CARD_FORMAT_EMOJI: Record<CardType, string> = {
  talk: "💬",
  action: "🎯",
  special: "✨",
  quiz: "🧠",
  multiple_choice: "🔤",
  true_false: "⚖️",
  clue: "🔍",
  ordering: "🔢",
  listening: "👂",
  opinion: "🗣️",
};

export function isCardType(value: unknown): value is CardType {
  return (CARD_TYPES as readonly unknown[]).includes(value);
}

export function hasAnswerSide(type: CardType): type is AnswerCardType {
  return (ANSWER_CARD_TYPES as readonly CardType[]).includes(type);
}

/**
 * Format yang kartunya dibalik sekali lagi setelah dibuka: kartu berjawaban,
 * plus kartu opinion yang balikannya memperlihatkan sisi yang harus dibela.
 */
export function hasBackSide(type: CardType) {
  return hasAnswerSide(type) || type === "opinion";
}

/**
 * Format yang langsung memperlihatkan soalnya, tanpa sampul. Kartu berjawaban
 * dibuka sekali saja: soal di depan, jawaban di balik. Sampul "ini kartu kuis"
 * sebelum soal cuma menambah satu ketukan yang tidak memberi apa-apa — label
 * formatnya sudah ada di pojok kartu soal. Kartu opinion tetap bersampul:
 * pernyataannya memang dibuka bareng, baru sisinya diundi di balik.
 */
export function skipsCover(type: CardType) {
  return hasAnswerSide(type);
}

/**
 * Soalnya sudah terjawab, jadi timer kartu berhenti. Hanya untuk kartu
 * berjawaban: di kartu obrolan dan opinion waktunya untuk bicara, jadi tetap
 * berjalan setelah kartunya dibuka.
 */
export function isAnswered(type: CardType, answerRevealed: boolean, result: boolean | undefined) {
  return hasAnswerSide(type) && (answerRevealed || result !== undefined);
}

/** Format yang benar/salahnya bisa dinilai aplikasi dari pilihan pemain. */
export function isAutoGraded(type: CardType) {
  return type === "multiple_choice" || type === "true_false";
}

export function toCardLevel(value: unknown): CardLevel | null {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 5
    ? (value as CardLevel)
    : null;
}

/** Warna sampul kartu masih dipetakan dari difficulty; level ikut dipetakan. */
export function difficultyForLevel(level: CardLevel): CardDifficulty {
  return level <= 2 ? "easy" : level === 3 ? "medium" : "hard";
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function textList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const list = value.map(text).filter((item): item is string => !!item);
  return list.length > 0 ? list : undefined;
}

/** Tabel stimulus: header dan baris teks, baris dipotong selebar header. */
function tableOf(value: unknown): CardTable | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  const headers = textList(raw.headers)?.slice(0, 6);
  if (!headers || headers.length < 2 || !Array.isArray(raw.rows)) return undefined;
  const rows = raw.rows
    .filter(Array.isArray)
    .slice(0, 12)
    .map((row) => headers.map((_, index) => {
      const cell = (row as unknown[])[index];
      return typeof cell === "number" ? String(cell) : typeof cell === "string" ? cell.trim() : "";
    }));
  if (rows.length === 0) return undefined;
  const caption = text(raw.caption);
  return caption ? { caption, headers, rows } : { headers, rows };
}

/** Bacaan, tabel, dan pernyataan bernomor di atas soal pilihan ganda, plus baris pola. */
const FIGURE_SHAPES: readonly FigureShapeKind[] = [
  "circle", "square", "triangle", "diamond", "star", "arrow", "polygon", "half", "line", "cross", "frame",
];
const FIGURE_FILLS: readonly FigureFill[] = ["solid", "empty", "striped"];

function num(value: unknown, min: number, max: number): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : undefined;
}

/** Satu bentuk gambar figural; bentuk yang tidak dikenal dibuang. */
function shapeOf(value: unknown): FigureShape | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (!FIGURE_SHAPES.includes(raw.shape as FigureShapeKind)) return null;
  const shape: FigureShape = { shape: raw.shape as FigureShapeKind };
  const x = num(raw.x, 0, 100);
  const y = num(raw.y, 0, 100);
  const size = num(raw.size, 4, 96);
  const rotate = num(raw.rotate, -720, 720);
  const sides = num(raw.sides, 3, 8);
  if (x !== undefined) shape.x = x;
  if (y !== undefined) shape.y = y;
  if (size !== undefined) shape.size = size;
  if (rotate !== undefined) shape.rotate = rotate;
  if (sides !== undefined) shape.sides = Math.round(sides);
  if (FIGURE_FILLS.includes(raw.fill as FigureFill)) shape.fill = raw.fill as FigureFill;
  return shape;
}

function panelOf(value: unknown): FigureShape[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const shapes = value.slice(0, 12).map(shapeOf).filter((shape): shape is FigureShape => !!shape);
  return shapes.length > 0 ? shapes : undefined;
}

function figureOf(value: unknown): CardFigure | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  const kind = raw.kind;
  if (kind !== "series" && kind !== "analogy" && kind !== "matrix") return undefined;
  if (!Array.isArray(raw.panels)) return undefined;
  const panels: FigurePanel[] = raw.panels.slice(0, 9).map((panel) => (panel === null ? null : panelOf(panel) ?? null));
  const expected = kind === "matrix" ? 9 : kind === "analogy" ? 4 : undefined;
  if (expected !== undefined && panels.length !== expected) return undefined;
  if (panels.length < 3) return undefined;
  return { kind, panels };
}

function stimulus(
  source: Record<string, unknown>,
  optionCount: number
): Pick<CardDetails, "passage" | "table" | "statements" | "pattern" | "figure" | "optionFigures"> {
  const passage = text(source.passage);
  const pattern = text(source.pattern);
  const table = tableOf(source.table);
  const statements = textList(source.statements)?.slice(0, 5);
  const figure = figureOf(source.figure);
  const optionFigures = Array.isArray(source.optionFigures)
    ? source.optionFigures.map(panelOf)
    : undefined;
  const figuresOk = !!optionFigures && optionFigures.length === optionCount && optionFigures.every(Boolean);
  return {
    ...(passage ? { passage } : {}),
    ...(table ? { table } : {}),
    ...(statements ? { statements } : {}),
    ...(figure ? { figure } : {}),
    ...(figuresOk ? { optionFigures: optionFigures as FigureShape[][] } : {}),
    ...(pattern ? { pattern } : {}),
  };
}

function questionList(value: unknown): ListeningQuestion[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const list = value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const { question, answer } = item as Record<string, unknown>;
      const q = text(question);
      const a = text(answer);
      return q && a ? { question: q, answer: a } : null;
    })
    .filter((item): item is ListeningQuestion => !!item);
  return list.length > 0 ? list : undefined;
}

/** Poin per pilihan (1–5), hanya kalau jumlahnya pas dengan pilihannya. */
function scoreList(value: unknown, optionCount: number): number[] | undefined {
  if (!Array.isArray(value) || value.length !== optionCount) return undefined;
  const valid = value.every(
    (item) => typeof item === "number" && Number.isInteger(item) && item >= 1 && item <= 5
  );
  return valid ? (value as number[]) : undefined;
}

/**
 * Rapikan `details` mentah (dari DB atau hasil AI) untuk satu format. Hasilnya
 * null kalau isinya tidak cukup untuk memainkan kartu itu — misal pilihan
 * ganda tanpa pilihan — supaya pemanggil bisa membuang kartunya.
 */
export function parseCardDetails(
  type: CardType,
  raw: unknown
): CardDetails | null {
  if (!hasAnswerSide(type)) return null;
  const source = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const explanation = text(source.explanation);
  const withExplanation = (details: CardDetails): CardDetails =>
    explanation ? { ...details, explanation } : details;

  switch (type) {
    case "quiz": {
      const answer = text(source.answer);
      return answer ? withExplanation({ answer }) : null;
    }
    case "multiple_choice": {
      const options = textList(source.options)?.slice(0, 6);
      const correctIndex = source.correctIndex;
      if (
        !options ||
        options.length < 2 ||
        typeof correctIndex !== "number" ||
        !Number.isInteger(correctIndex) ||
        correctIndex < 0 ||
        correctIndex >= options.length
      ) {
        return null;
      }
      const scores = scoreList(source.scores, options.length);
      // Soal berpoin (TKP): jawaban "benar" adalah pilihan berpoin tertinggi.
      return withExplanation({
        ...stimulus(source, options.length),
        ...(scores
          ? { options, correctIndex: scores.indexOf(Math.max(...scores)), scores }
          : { options, correctIndex }),
      });
    }
    case "true_false":
      return typeof source.isTrue === "boolean"
        ? withExplanation({ isTrue: source.isTrue })
        : null;
    case "clue": {
      const clues = textList(source.clues)?.slice(0, 5);
      const answer = text(source.answer);
      return clues && answer ? withExplanation({ clues, answer }) : null;
    }
    case "ordering": {
      const items = textList(source.items)?.slice(0, 8);
      return items && items.length >= 2 ? withExplanation({ items }) : null;
    }
    case "listening": {
      const questions = questionList(source.questions)?.slice(0, 5);
      return questions
        ? withExplanation({ questions, ...(source.openEnded === true ? { openEnded: true } : {}) })
        : null;
    }
  }
}

export const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];
