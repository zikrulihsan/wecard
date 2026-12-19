/**
 * Halaman tema (landing khusus satu kebutuhan, misal latihan CPNS): data yang
 * juga dibaca saat build.
 *
 * FlipCard adalah SPA, sedangkan WhatsApp/Facebook tidak menjalankan
 * JavaScript saat membuat pratinjau link. Jadi plugin di vite.config.ts
 * menyalin index.html ke `dist/<slug>/index.html` dengan judul, deskripsi,
 * dan tag Open Graph dari daftar ini. Netlify menyajikan berkas itu untuk
 * `/<slug>` (berkas yang ada menang atas rewrite SPA), lalu React Router
 * merender halamannya seperti biasa.
 *
 * Sengaja tanpa import (termasuk alias `@/`), karena file ini ikut dibundel
 * bersama vite.config.ts.
 */
export type ThemePageMeta = {
  /** Path halaman tanpa garis miring, juga nama foldernya di dist. */
  slug: string;
  title: string;
  description: string;
  /** Gambar pratinjau 1200×630 di folder public. */
  image: string;
};

export const THEME_PAGES: ThemePageMeta[] = [
  {
    slug: "cpns",
    title: "Latihan Soal SKD CPNS: TWK, TIU, TKP | FlipCard",
    description:
      "Latihan soal SKD CPNS dalam bentuk kartu. Jawab, balik, langsung baca pembahasannya. TKP lengkap dengan poin 1–5 tiap pilihan. Coba soalnya gratis.",
    image: "/og/cpns.png",
  },
];

/** Domain cadangan untuk URL absolut di tag OG, kalau Netlify tidak memberi `URL`. */
export const DEFAULT_SITE_URL = "https://flipcard.id";
