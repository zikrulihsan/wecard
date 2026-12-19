import { shuffle } from "@/lib/game/shuffle";

/**
 * Aturan jalur level. Harus sama dengan migration 00016_level_path.sql
 * (path_stars, record_path_result) — server memeriksa ulang jumlah soal.
 */
export const PASS_PERCENT = 70;
export const TWO_STAR_PERCENT = 85;
/** Ujian bab: soal campuran satu topik, paling banyak sekian. */
export const EXAM_MAX_CARDS = 15;
/** Tryout akhir: seperti SKD asli, 110 soal. */
export const TRYOUT_MAX_CARDS = 110;
/** Komposisi SKD asli (TWK, TIU, TKP) untuk membagi soal tryout. */
export const TRYOUT_SHARE = [30, 35, 45];
/** SKD asli: 100 menit untuk 110 soal, kira-kira 55 detik per soal. */
export const TRYOUT_SECONDS_PER_CARD = 55;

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
 * Ambil soal tryout: semua soal kalau totalnya ≤ 110, kalau lebih dibagi
 * per materi mengikuti komposisi SKD (30/35/45). Sisa kuota dari materi
 * yang soalnya kurang dipakai materi lain, jadi totalnya selalu
 * min(jumlah soal, 110) — angka yang diperiksa server.
 */
export function pickTryoutCards<T>(groups: T[][]): T[] {
  const total = groups.reduce((sum, group) => sum + group.length, 0);
  const target = Math.min(total, TRYOUT_MAX_CARDS);
  const pools = groups.map((group) => shuffle(group));
  const shares = groups.map((_, index) => TRYOUT_SHARE[index] ?? TRYOUT_SHARE[TRYOUT_SHARE.length - 1]);
  const shareSum = shares.reduce((sum, share) => sum + share, 0) || 1;
  const quota = pools.map((pool, index) => Math.min(pool.length, Math.floor((target * shares[index]) / shareSum)));
  let left = target - quota.reduce((sum, value) => sum + value, 0);
  while (left > 0) {
    const index = pools.findIndex((pool, i) => quota[i] < pool.length);
    if (index < 0) break;
    quota[index] += 1;
    left -= 1;
  }
  return pools.flatMap((pool, index) => pool.slice(0, quota[index]));
}
