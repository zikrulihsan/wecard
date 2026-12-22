import type { DeckTheme, GameCard } from "@flipcard/types";

/**
 * Isi landing page satu tema (misal CPNS). Halamannya satu komponen
 * (pages/theme-landing.tsx). Tema baru cukup: satu objek seperti ini, didaftar
 * di THEMES halaman itu, satu rute di App.tsx, dan satu entri di meta.ts
 * untuk pratinjau link (plus gambar OG di public/og).
 */
export type ThemeLanding = {
  /** Sama dengan slug di meta.ts. */
  slug: string;
  /** Seri premium tujuan tombol ajakan: /seri/<seriesSlug>. */
  seriesSlug: string;
  documentTitle: string;
  theme: DeckTheme;
  hero: {
    eyebrow: string;
    titleLead: string;
    titleAccent: string;
    body: string;
    primaryCta: string;
    secondaryCta: string;
    footnote: string;
    /** Tiga kartu bertumpuk di hero, bergerak seperti hero landing utama. */
    cards: {
      kind: string;
      deck: string;
      content: string;
      theme: DeckTheme;
    }[];
  };
  demo: {
    eyebrow: string;
    title: string;
    body: string;
    retry: string;
    cards: { tab: string; card: GameCard }[];
  };
  topics: {
    eyebrow: string;
    title: string;
    items: { code: string; name: string; emoji: string; body: string }[];
  };
  steps: { eyebrow: string; title: string; items: string[] };
  perks: { title: string; body: string }[];
  faq: {
    eyebrow: string;
    title: string;
    items: { question: string; answer: string }[];
  };
  finalCta: { title: string; body: string; button: string };
  disclaimer: string;
};
