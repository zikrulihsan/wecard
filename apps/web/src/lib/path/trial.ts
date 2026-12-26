import type { GameCard } from "@flipcard/types";
import type { PathMap, PathTopic, PathVolume } from "@/lib/path/api";

/**
 * Coba gratis semua seri berjalur, dua putaran. Yang pertama selalu soal campuran singkat.
 * Yang kedua di CPNS: sekali main 15 soal dari materi yang dipilih pemain
 * sendiri. Di seri lain (Sirah): satu level dari materi terlemah tadi.
 * Sisanya berbayar. Hasilnya disimpan di perangkat, jadi tamu tidak perlu masuk.
 *
 * Batas ini hanya di tampilan. Di server (RLS), Level 1 tiap topik tetap boleh
 * dibaca, jadi mengubah aturan ini tidak perlu migration.
 */
export type TrialVolume = {
  id: string;
  /** "TIU". */
  label: string;
  correct: number;
  total: number;
  /** Jumlah semua soal materi ini di paket. */
  questions: number;
};

export type Trial = {
  correct: number;
  total: number;
  volumes: TrialVolume[];
  weakestId: string;
  /** Topik yang Level 1-nya gratis, di seri tanpa putaran pilihan. */
  topicId: string;
  /** Soal putaran pertama, supaya tidak muncul lagi di putaran kedua. */
  seen?: string[];
  /** Putaran pilihan yang sudah selesai. */
  second?: { pick: string; result: Trial };
};

/** Pilihan putaran kedua: id materi, atau campuran semua materi. */
export const MIXED_PICK = "campur";
/** Jumlah soal putaran kedua, sama untuk semua pilihan. */
export const SECOND_ROUND_CARDS = 15;

/** Hari pertama SKD CPNS 2026 menurut jadwal BKN (2–21 Februari 2027). */
const EXAM_START: Record<string, string> = { "latihan-skd-cpns": "2027-02-02" };

const trialKey = (slug: string) => `flipcard:path-trial:${slug}`;

export function readTrial(slug: string): Trial | null {
  try {
    const raw = window.localStorage.getItem(trialKey(slug));
    const trial = raw ? (JSON.parse(raw) as Trial) : null;
    return trial && Array.isArray(trial.volumes) && trial.volumes.length > 0 ? trial : null;
  } catch {
    return null;
  }
}

export function saveTrial(slug: string, trial: Trial) {
  try {
    window.localStorage.setItem(trialKey(slug), JSON.stringify(trial));
  } catch {
    // Mode privat: tesnya bisa diulang, tidak apa-apa.
  }
}

/** Seri persiapan ujian: teks tesnya menyebut kesiapan, bukan sekadar mencoba. */
export function isExamSeries(slug: string) {
  return slug in EXAM_START;
}

/** Putaran kedua dipilih sendiri oleh pemain (bukan satu level dari materi terlemah). */
export function hasPickRound(slug: string) {
  return isExamSeries(slug);
}

/** Materi yang jelas paling banyak meleset; null kalau semua benar atau nilainya seri. */
export function clearWeakest(volumes: TrialVolume[]): string | null {
  const [first, next] = [...volumes].sort((a, b) => a.correct / a.total - b.correct / b.total);
  if (!first || first.correct === first.total) return null;
  return next && next.correct / next.total === first.correct / first.total ? null : first.id;
}

/** Pengunjungnya belum membeli apa pun, jadi yang gratis tinggal tesnya. */
export function isTrialing(map: PathMap) {
  return map.volumes.length > 0 && map.volumes.every((volume) => !volume.owned);
}

/** Level 1 yang gratis tinggal topik pilihan tes (tidak ada di seri dengan putaran pilihan); level yang sudah lulus tetap bisa diulang. */
export function limitFree(map: PathMap, trial: Trial | null): PathMap {
  const freeTopic = hasPickRound(map.slug) ? undefined : trial?.topicId;
  return {
    ...map,
    volumes: map.volumes.map((volume) => volume.owned ? volume : {
      ...volume,
      topics: volume.topics.map((topic) => ({
        ...topic,
        levels: topic.levels.map((level) => ({ ...level, free: level.free && (level.passed || topic.id === freeTopic) })),
      })),
    }),
  };
}

export function buildTrial(
  map: PathMap,
  cards: GameCard[],
  results: Record<string, boolean>,
  volumeOf: Record<string, string>,
  topicOf: Record<string, string>,
  describe: (volume: PathVolume) => { label: string; questions: number }
): Trial | null {
  const right = (card: GameCard) => results[card.id] === true;
  const volumes = map.volumes.map((volume) => {
    const own = cards.filter((card) => volumeOf[card.id] === volume.id);
    return { id: volume.id, ...describe(volume), correct: own.filter(right).length, total: own.length };
  }).filter((item) => item.total > 0);
  // Nilai sama: pilih materi yang soalnya paling banyak.
  const weakest = [...volumes].sort((a, b) => a.correct / a.total - b.correct / b.total || b.questions - a.questions)[0];
  const topics = map.volumes.find((volume) => volume.id === weakest?.id)?.topics ?? [];
  const playable = (topic: PathTopic) => topic.levels.some((level) => level.free && !level.passed);
  const missed = cards.filter((card) => volumeOf[card.id] === weakest?.id && !right(card)).map((card) => topicOf[card.id]);
  const topic = topics.find((item) => missed.includes(item.id) && playable(item)) ?? topics.find(playable) ?? topics[0];
  if (!weakest || !topic) return null;
  return { correct: cards.filter(right).length, total: cards.length, volumes, weakestId: weakest.id, topicId: topic.id };
}

/** Rencana harian sampai hari ujian; null kalau jadwalnya tidak ada atau sudah lewat. */
export function examPlan(slug: string, questions: number, now = new Date()): { days: number; perDay: number } | null {
  const start = EXAM_START[slug];
  if (!start) return null;
  const [year, month, day] = start.split("-").map(Number);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((Date.UTC(year, month - 1, day) - today) / 86_400_000);
  return days > 0 ? { days, perDay: Math.ceil(questions / days) } : null;
}
