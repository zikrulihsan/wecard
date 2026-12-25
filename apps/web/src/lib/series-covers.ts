/**
 * Sampul seri untuk Toko dan halaman detail seri, seperti di aplikasi
 * streaming: poster tegak 3:4 (mis. 600×800) di Toko, banner lebar 16:9
 * (mis. 1200×675) di halaman detail. Seri baru cukup: taruh gambarnya di
 * `public/covers/<slug>.svg|webp|jpg` (banner: `<slug>-banner.*`), lalu
 * daftarkan di sini. Di banner, sisi kiri bawah dibiarkan polos untuk judul. Tanpa entri,
 * seri tetap tampil dengan sampul gradien dari tema dan emoji-nya.
 *
 * Judul seri tidak ditulis di gambar: Toko menuliskannya di atas sampul,
 * jadi satu gambar bisa dipakai untuk semua bahasa. Gayanya ilustrasi sederhana
 * berisi benda dan pemandangan, tanpa orang.
 */
export type SeriesCover = {
  /** Poster 3:4 untuk Toko, alamat di folder public. */
  image?: string;
  /** Banner lebar 16:9 untuk halaman detail. Tanpa ini, poster diburamkan jadi latar. */
  banner?: string;
  /**
   * Poster per volume (urut nomor volume). Kalau diisi, volumenya berdiri
   * sendiri untuk pembaca yang berbeda dan disebut "edisi": tiap edisi tampil
   * sebagai kartu sendiri di rak Toko.
   */
  editions?: string[];
  /** Ikon di layar selesai, dan sampul cadangan bila gambar belum ada. */
  emoji?: string;
  /** Kelompok di Toko, mis. "Persiapan ujian". */
  category: { id: string; en: string };
};

const COVERS: Record<string, SeriesCover> = {
  "edisi-ngobrol": {
    image: "/covers/edisi-ngobrol.svg",
    banner: "/covers/edisi-ngobrol-banner.svg",
    editions: ["pasangan", "anak", "orang-tua", "sahabat", "orang-baru", "rekan-kerja"]
      .map((name) => `/covers/edisi-ngobrol-${name}.svg`),
    emoji: "💬",
    category: { id: "Kartu obrolan", en: "Conversation cards" },
  },
  "jago-fokus": {
    image: "/covers/jago-fokus.svg",
    banner: "/covers/jago-fokus-banner.svg",
    editions: ["dengar-dan-jawab", "dengar-cerita", "logika-pertama", "detektif-cilik"]
      .map((name) => `/covers/jago-fokus-${name}.svg`),
    emoji: "🧩",
    category: { id: "Belajar anak", en: "Kids' learning" },
  },
  "kalau-kamu": {
    image: "/covers/kalau-kamu.svg",
    banner: "/covers/kalau-kamu-banner.svg",
    editions: ["jujur-tanggung-jawab", "berteman-peduli", "berani-tenang"]
      .map((name) => `/covers/kalau-kamu-${name}.svg`),
    emoji: "🧭",
    category: { id: "Belajar anak", en: "Kids' learning" },
  },
  "nongkrong-seru": {
    image: "/covers/nongkrong-seru.svg",
    banner: "/covers/nongkrong-seru-banner.svg",
    editions: ["tebak-tebakan", "siapa-paling", "debat-receh", "tantangan-meja"]
      .map((name) => `/covers/nongkrong-seru-${name}.svg`),
    emoji: "🎲",
    category: { id: "Main bareng", en: "Party games" },
  },
  "kenal-diri": {
    image: "/covers/kenal-diri.svg",
    banner: "/covers/kenal-diri-banner.svg",
    editions: ["tutup-hari", "siapa-aku", "arah"]
      .map((name) => `/covers/kenal-diri-${name}.svg`),
    emoji: "🎈",
    category: { id: "Refleksi diri", en: "Self-reflection" },
  },
  "ramadan-keluarga": {
    image: "/covers/ramadan-keluarga.svg",
    banner: "/covers/ramadan-keluarga-banner.svg",
    editions: ["sahur", "buka", "kuis"]
      .map((name) => `/covers/ramadan-keluarga-${name}.svg`),
    emoji: "🌙",
    category: { id: "Kartu obrolan", en: "Conversation cards" },
  },
  "siap-wawancara": {
    image: "/covers/siap-wawancara.svg",
    banner: "/covers/siap-wawancara-banner.svg",
    editions: ["pertanyaan-hrd", "cerita-pengalaman", "simulasi"]
      .map((name) => `/covers/siap-wawancara-${name}.svg`),
    emoji: "💼",
    category: { id: "Karier", en: "Career" },
  },
  "latihan-skd-cpns": {
    image: "/covers/latihan-skd-cpns.svg",
    banner: "/covers/latihan-skd-cpns-banner.svg",
    emoji: "🎯",
    category: { id: "Persiapan ujian", en: "Exam prep" },
  },
  "english-speaking-practice": {
    image: "/covers/english-speaking-practice.svg",
    banner: "/covers/english-speaking-practice-banner.svg",
    emoji: "🗣️",
    category: { id: "Bahasa", en: "Languages" },
  },
  "sirah-nabawiyah": {
    image: "/covers/sirah-nabawiyah.svg",
    banner: "/covers/sirah-nabawiyah-banner.svg",
    emoji: "🌙",
    category: { id: "Sejarah Islam", en: "Islamic history" },
  },
};

/** Sampul kartu "Buat sendiri pakai AI" di Toko. */
export const MAKE_YOUR_OWN_COVER = "/covers/buat-sendiri.svg";

export function seriesCover(slug: string): SeriesCover | undefined {
  return COVERS[slug];
}

/** Ikon besar di layar selesai; deck di luar seri memakai 🎉. */
export function seriesIcon(slug?: string): string {
  return (slug && COVERS[slug]?.emoji) || "🎉";
}

// Rujukannya disimpan supaya gambar tetap ada di memori selama tab terbuka.
const prefetched: HTMLImageElement[] = [];

/**
 * Unduh semua sampul seri lebih awal, sejak aplikasi dibuka, supaya poster di
 * Toko dan banner di halaman detail sudah siap saat datanya selesai dimuat.
 */
export function prefetchSeriesCovers() {
  if (prefetched.length > 0) return;
  // Poster edisi tidak ikut: raknya digulir, jadi cukup dimuat saat terlihat.
  const sources = [...Object.values(COVERS).flatMap((cover) => [cover.image, cover.banner]), MAKE_YOUR_OWN_COVER];
  for (const src of sources) {
    if (!src) continue;
    const image = new Image();
    image.fetchPriority = "low";
    image.src = src;
    prefetched.push(image);
  }
}
