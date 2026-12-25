import type { PremiumSeries } from "@/lib/premium";
import { seriesCover } from "@/lib/series-covers";
import type { DeckLanguage } from "@flipcard/types";

/** Seri berjalur (latihan soal) tampil lebih dulu; urutan lain mengikuti katalog. */
export function sortCatalog(catalog: PremiumSeries[]) {
  return [...catalog].sort((a, b) => Number(b.hasPath) - Number(a.hasPath));
}

/** Kelompok seri di Toko, dari `category` sampulnya. Seri tanpa sampul terdaftar tidak punya kelompok. */
export function seriesCategory(series: PremiumSeries, language: DeckLanguage): string | null {
  return seriesCover(series.slug)?.category[language] ?? null;
}
