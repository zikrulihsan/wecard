import { shuffle } from "@/lib/game/shuffle";

/**
 * Aturan jalur level. Harus sama dengan migration 00016_level_path.sql
 * (path_stars, record_path_result) — server memeriksa ulang jumlah soal.
 */
export const PASS_PERCENT = 70;
export const TWO_STAR_PERCENT = 85;
/** Ujian bab: soal campuran satu topik, paling banyak sekian. */
export const EXAM_MAX_CARDS = 15;
/** Latihan campuran: sebentar saja, bisa diselesaikan di sela kesibukan. */
export const MIXED_MAX_CARDS = 10;
/** Timer per soal di ujian bab, dan bawaan latihan (lib/path/level-timer.ts). */
export const SECONDS_PER_CARD = 55;

export function pathStars(correct: number, total: number): 0 | 1 | 2 | 3 {
  if (total <= 0) return 0;
  if (correct >= total) return 3;
  if (correct * 100 >= TWO_STAR_PERCENT * total) return 2;
  if (correct * 100 >= PASS_PERCENT * total) return 1;
  return 0;
}

/** Jumlah benar minimal untuk lulus, mis. 7 dari 10. */
export function passMark(total: number) {
  return Math.ceil((PASS_PERCENT * total) / 100);
}

/** Ambil soal ujian bab: acak, paling banyak EXAM_MAX_CARDS. */
export function pickExamCards<T>(cards: T[]): T[] {
  return shuffle(cards).slice(0, EXAM_MAX_CARDS);
}

/**
 * Ambil soal latihan campuran: bergiliran dari tiap materi (urutan materinya
 * diacak) sampai `max`, jadi tiap materi kebagian hampir sama banyak. Materi
 * yang soalnya habis dilewati.
 */
export function pickMixed<T>(groups: T[][], max = MIXED_MAX_CARDS): T[] {
  const pools = shuffle(groups.map((group) => shuffle(group)));
  const picked: T[] = [];
  for (let round = 0; picked.length < max && pools.some((pool) => pool.length > round); round += 1) {
    for (const pool of pools) {
      if (picked.length < max && pool.length > round) picked.push(pool[round]);
    }
  }
  return picked;
}
