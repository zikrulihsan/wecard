/**
 * Penutup permainan per seri: apa yang berjatuhan di layar hasil saat skornya
 * bagus. Seri baru cukup didaftarkan di sini dengan slug-nya.
 *
 * - daftar emoji: emoji itu yang berjatuhan. Jangan emoji wajah, dadu, atau
 *   hal lain yang dilarang dalam Islam;
 * - "calm": tidak ada yang berjatuhan dan bunyinya tenang, untuk isi yang
 *   tidak pantas dirayakan ramai-ramai;
 * - tidak terdaftar (deck gratis, deck buatan sendiri): kertas warna-warni.
 */
export type Celebration = "paper" | "calm" | string[];

const BY_SERIES: Record<string, Celebration> = {
  "sirah-nabawiyah": "calm",
  "latihan-skd-cpns": ["👍", "🎯", "⭐"],
  "siap-wawancara": ["👍", "💼", "⭐"],
  "english-speaking-practice": ["👏", "💬", "⭐"],
  "edisi-ngobrol": ["💬", "💛", "✨"],
  "nongkrong-seru": ["☕", "🎉", "👍"],
  "kenal-diri": ["🍃", "✨", "🤍"],
  "jago-fokus": ["👍", "🧩", "⭐"],
  "kalau-kamu": ["👍", "💛", "🌟"],
  "ramadan-keluarga": ["🌙", "⭐", "✨"],
};

export function seriesCelebration(slug?: string): Celebration {
  return (slug && BY_SERIES[slug]) || "paper";
}
