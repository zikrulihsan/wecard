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
 * Porsi tiap topik di dalam satu materi tryout. TIU mengikuti pola tryout
 * SKD sesuai kisi 2026: 9 verbal (induktif 5, silogisme & analitis 4),
 * 17 numerik (deret & soal cerita 8, perbandingan & hitung cepat 9), dan
 * 9 figural. Topik yang tidak disebut berbobot 1, jadi TWK dan TKP dibagi
 * rata per bab.
 */
export const TRYOUT_TOPIC_WEIGHT: Record<string, number> = {
  "penalaran-induktif": 5,
  logika: 4,
  numerik: 8,
  "perbandingan-hitung-cepat": 9,
  "figural-simbol": 9,
};

/**
 * Bagi `target` kursi sebanding `weights` tanpa melewati `caps`. Sisa
 * pembulatan jatuh ke yang pecahannya terbesar; kursi yang tidak bisa
 * diisi (soalnya habis) pindah ke yang masih punya soal.
 */
export function apportion(target: number, caps: number[], weights: number[]): number[] {
  const quota = caps.map(() => 0);
  let left = Math.min(target, caps.reduce((sum, cap) => sum + cap, 0));
  while (left > 0) {
    const open = caps.map((cap, index) => (quota[index] < cap ? index : -1)).filter((index) => index >= 0);
    const weightSum = open.reduce((sum, index) => sum + Math.max(weights[index], 0), 0);
    if (open.length === 0) break;
    const share = open.map((index) => (weightSum > 0 ? (left * Math.max(weights[index], 0)) / weightSum : left / open.length));
    let given = 0;
    open.forEach((index, i) => {
      const add = Math.min(Math.floor(share[i]), caps[index] - quota[index]);
      quota[index] += add;
      given += add;
    });
    if (given === 0) {
      // Semua bagian di bawah satu kursi: beri ke pecahan terbesar dulu.
      const order = open.map((index, i) => ({ index, rest: share[i] })).sort((a, b) => b.rest - a.rest || a.index - b.index);
      for (const { index } of order) {
        if (left - given <= 0) break;
        if (quota[index] < caps[index]) {
          quota[index] += 1;
          given += 1;
        }
      }
    }
    left -= given;
  }
  return quota;
}

/**
 * Ambil soal tryout: semua soal kalau totalnya ≤ 110, kalau lebih dibagi
 * per materi mengikuti komposisi SKD (30/35/45), lalu di dalam materi per
 * topik mengikuti TRYOUT_TOPIC_WEIGHT. Sisa kuota dari materi atau topik
 * yang soalnya kurang dipakai yang lain, jadi totalnya selalu
 * min(jumlah soal, 110) — angka yang diperiksa server.
 */
export function pickTryoutCards<T extends { sectionSlug?: string }>(groups: T[][]): T[] {
  const total = groups.reduce((sum, group) => sum + group.length, 0);
  const target = Math.min(total, TRYOUT_MAX_CARDS);
  const shares = groups.map((_, index) => TRYOUT_SHARE[index] ?? TRYOUT_SHARE[TRYOUT_SHARE.length - 1]);
  const quota = apportion(target, groups.map((group) => group.length), shares);
  return groups.flatMap((group, index) => {
    const topics = new Map<string, T[]>();
    for (const card of group) {
      const key = card.sectionSlug ?? "";
      topics.set(key, [...(topics.get(key) ?? []), card]);
    }
    const slugs = [...topics.keys()];
    const pools = slugs.map((slug) => shuffle(topics.get(slug) ?? []));
    const weights = slugs.map((slug) => TRYOUT_TOPIC_WEIGHT[slug] ?? 1);
    const perTopic = apportion(quota[index], pools.map((pool) => pool.length), weights);
    return pools.flatMap((pool, i) => pool.slice(0, perTopic[i]));
  });
}
