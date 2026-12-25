import type { DeckTheme } from "@flipcard/types";

/**
 * Isi landing page satu tema (misal CPNS). Halamannya satu komponen
 * (pages/theme-landing.tsx). Tema baru cukup: satu objek seperti ini, didaftar
 * di THEMES halaman itu, satu rute di App.tsx, dan satu entri di meta.ts
 * untuk pratinjau link (plus gambar OG di public/og).
 */
export type ThemeLanding = {
  /** Sama dengan slug di meta.ts. */
  slug: string;
  /** Seri premium yang tes gratisnya dituju semua tombol ajakan. */
  seriesSlug: string;
  documentTitle: string;
  theme: DeckTheme;
  hero: {
    eyebrow: string;
    /** Pengganti `eyebrow` selama tanggal ujian seri ini belum lewat (lib/path/trial.ts). */
    examEyebrow?: (days: number) => string;
    titleLead: string;
    titleAccent: string;
    body: string;
    primaryCta: string;
    /** Label tombol kalau perangkat ini sudah menyelesaikan tesnya. */
    doneCta: string;
    footnote: string;
    /** Tiga kartu bertumpuk di hero, bergerak seperti hero landing utama. */
    cards: {
      kind: string;
      deck: string;
      content: string;
      theme: DeckTheme;
    }[];
  };
  /** Cara kerja tes gratis, dengan contoh hasilnya. */
  result: {
    eyebrow: string;
    title: string;
    steps: { title: string; body: string }[];
    sampleLabel: string;
    sampleScore: string;
    sampleTitle: string;
    sample: { id: string; label: string; correct: number; total: number }[];
  };
  topics: {
    eyebrow: string;
    title: string;
    body: string;
    items: { code: string; questions: string; name: string; emoji: string; body: string }[];
  };
  perks: { eyebrow: string; title: string; items: { title: string; body: string }[] };
  faq: {
    eyebrow: string;
    title: string;
    items: { question: string; answer: string }[];
  };
  finalCta: { title: string; body: string };
  disclaimer: string;
};
