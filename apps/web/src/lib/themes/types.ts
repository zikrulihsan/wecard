import type { DeckTheme, FigureShape } from "@flipcard/types";

/** Satu soal asli dari serinya, untuk contoh di landing page. */
export type SampleQuestion = {
  subject: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  /** Pilihan yang diketuk di contoh, kalau sengaja dibuat salah. */
  pickedIndex?: number;
  /** Poin tiap pilihan (TKP), sejajar dengan `options`. */
  scores?: number[];
  /** Soal gambar: deretnya (`null` = kotak tanda tanya) dan gambar tiap pilihan. */
  figure?: { panels: (FigureShape[] | null)[]; options: FigureShape[][] };
  /** Cara mengerjakannya, versi singkat dari pembahasan kartunya. */
  trick: string;
};

export type MomentScene = "ojol" | "antre" | "istirahat" | "rebahan";

/**
 * Isi landing page satu tema (misal CPNS). Halamannya satu komponen
 * (pages/theme-landing.tsx). Tema baru cukup: satu objek seperti ini, didaftar
 * di THEMES halaman itu, satu rute di App.tsx, dan satu entri di meta.ts
 * untuk pratinjau link (plus gambar OG di public/og).
 */
export type ThemeLanding = {
  /** Sama dengan slug di meta.ts. */
  slug: string;
  /** Seri premium yang 10 kartu gratisnya dituju semua tombol ajakan. */
  seriesSlug: string;
  documentTitle: string;
  theme: DeckTheme;
  cta: {
    label: string;
    /** Label tombol kalau perangkat ini sudah memainkan 10 kartunya. */
    doneLabel: string;
    note: string;
  };
  hero: {
    eyebrow: string;
    /** Pengganti `eyebrow` selama tanggal ujian seri ini belum lewat (lib/path/trial.ts). */
    examEyebrow?: (days: number) => string;
    titleLead: string;
    titleAccent: string;
    body: string;
    /** Dimainkan bergantian di layar HP contoh. */
    demo: SampleQuestion[];
    demoLabels: { right: string; wrong: string; trick: string; points: (score: number) => string };
  };
  moments: { title: string; body: string; items: { scene: MomentScene; label: string; detail: string }[] };
  tricks: { title: string; body: string; label: string; items: { subject: string; question: string; trick: string }[] };
  path: { title: string; body: string; items: { code: string; questions: string; name: string }[] };
  offer: {
    title: string;
    free: { title: string; body: string };
    full: { title: string; price: string; note: string; points: string[]; single: string };
  };
  faq: { title: string; items: { question: string; answer: string }[] };
  finalCta: { title: string; body: string };
  disclaimer: string;
};
