/**
 * Sampul seri untuk Toko dan halaman detail seri, seperti poster acara di
 * aplikasi streaming. Seri baru cukup: taruh gambar 3:4 (mis. 600×800) di
 * `public/covers/<slug>.svg|webp|jpg`, lalu daftarkan di sini. Tanpa entri,
 * seri tetap tampil dengan sampul gradien dari tema dan emoji-nya.
 *
 * Judul seri tidak ditulis di gambar: Toko menuliskannya di atas sampul,
 * jadi satu gambar bisa dipakai untuk semua bahasa.
 */
export type SeriesCover = {
  /** Alamat gambar di folder public. */
  image?: string;
  /** Emoji sampul cadangan bila gambar belum ada. */
  emoji?: string;
  /** Kelompok di Toko, mis. "Persiapan ujian". */
  category: { id: string; en: string };
};

const COVERS: Record<string, SeriesCover> = {
  "latihan-skd-cpns": {
    image: "/covers/latihan-skd-cpns.svg",
    emoji: "🎯",
    category: { id: "Persiapan ujian", en: "Exam prep" },
  },
  "english-speaking-practice": {
    image: "/covers/english-speaking-practice.svg",
    emoji: "🗣️",
    category: { id: "Bahasa", en: "Languages" },
  },
};

export function seriesCover(slug: string): SeriesCover | undefined {
  return COVERS[slug];
}
