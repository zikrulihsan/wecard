import type { GameCard } from "@flipcard/types";
import type { PathMap, PathTopic, PathVolume } from "@/lib/path/api";

/**
 * Coba gratis seri yang punya tes (sekarang hanya CPNS): satu tes singkat, lalu satu level gratis dari
 * materi terlemah di tes itu. Sisanya berbayar. Hasil tes disimpan di
 * perangkat, jadi tamu tidak perlu masuk.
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
  /** Topik yang Level 1-nya gratis. */
  topicId: string;
};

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

/**
 * Seri yang coba gratisnya berupa tes. Seri berjalur lain (misal Sirah) tetap
 * membuka Level 1 tiap topik; teks tesnya pun khusus SKD.
 */
export function hasTrial(slug: string) {
  return slug in EXAM_START;
}

/** Seri dengan tes gratis, dan pengunjungnya belum membeli apa pun. */
export function isTrialing(map: PathMap) {
  return hasTrial(map.slug) && map.volumes.length > 0 && map.volumes.every((volume) => !volume.owned);
}

/** Level 1 yang gratis tinggal topik pilihan tes; level yang sudah lulus tetap bisa diulang. */
export function limitFree(map: PathMap, trial: Trial | null): PathMap {
  if (!hasTrial(map.slug)) return map;
  return {
    ...map,
    volumes: map.volumes.map((volume) => volume.owned ? volume : {
      ...volume,
      topics: volume.topics.map((topic) => ({
        ...topic,
        levels: topic.levels.map((level) => ({ ...level, free: level.free && (level.passed || topic.id === trial?.topicId) })),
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
