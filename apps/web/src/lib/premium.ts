import { readCache, takeEarly, writeCache } from "@/lib/cache";
import type { DeckLanguage, DeckTheme } from "@flipcard/types";
import { createClient } from "@/lib/supabase/client";
import { resolveDeckTheme } from "@/lib/deck-theme";
import { resolveDeckLanguage } from "@/lib/deck-language";

/**
 * Deck premium: seri kurasi berbayar yang terdiri dari beberapa volume.
 * Tanpa membeli, setiap volume hanya membuka kartu preview-nya (RLS kartu);
 * membeli seri membuka semua volume, termasuk yang terbit belakangan.
 */

export type PremiumVolume = {
  id: string;
  name: string;
  description: string | null;
  volume: number;
  theme: DeckTheme;
  priceIdr: number;
  cardTotal: number;
  previewCount: number;
  /** Gratis untuk semua orang; `owned` ikut benar (migration 00019). */
  isFree: boolean;
  owned: boolean;
};

export type PremiumSeries = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  theme: DeckTheme;
  language: DeckLanguage;
  priceIdr: number;
  /** Punya jalur level (migration 00016): daftar level di halaman /seri/:slug. */
  hasPath: boolean;
  /** Semua volumenya gratis. */
  isFree: boolean;
  owned: boolean;
  volumes: PremiumVolume[];
};

type RawVolume = {
  id: string; name: string; description: string | null; volume: number; theme: unknown;
  price_idr: number | null; card_total: number; preview_count: number; is_free?: boolean; owned: boolean;
};
type RawSeries = {
  id: string; slug: string; name: string; description: string | null; theme: unknown; language: unknown;
  price_idr: number; has_path?: boolean; is_free?: boolean; owned: boolean; volumes: RawVolume[];
};

export const CATALOG_CACHE_KEY = "premium-catalog";

/**
 * Katalog terakhir yang dimuat di tab ini, untuk ditampilkan seketika selagi
 * `fetchPremiumCatalog()` menyegarkannya. Tidak disimpan di perangkat karena
 * memuat status kepemilikan akun.
 */
export function cachedPremiumCatalog(): PremiumSeries[] | undefined {
  return readCache<PremiumSeries[]>(CATALOG_CACHE_KEY);
}

export function fetchPremiumCatalog(): Promise<PremiumSeries[]> {
  // Kalau pengambilan awalnya gagal, coba sekali lagi seperti biasa.
  return takeEarly<PremiumSeries[]>(CATALOG_CACHE_KEY)?.catch(loadPremiumCatalog) ?? loadPremiumCatalog();
}

export async function loadPremiumCatalog(): Promise<PremiumSeries[]> {
  const { data, error } = await createClient().rpc("premium_catalog");
  if (error) throw error;
  const catalog = ((data ?? []) as RawSeries[]).map((series) => ({
    id: series.id,
    slug: series.slug,
    name: series.name,
    description: series.description,
    theme: resolveDeckTheme(series.theme),
    language: resolveDeckLanguage(series.language),
    priceIdr: series.price_idr,
    hasPath: series.has_path === true,
    isFree: series.is_free === true,
    owned: series.owned,
    volumes: (series.volumes ?? []).map((volume) => ({
      id: volume.id,
      name: volume.name,
      description: volume.description,
      volume: volume.volume,
      theme: resolveDeckTheme(volume.theme),
      priceIdr: volume.price_idr ?? 0,
      cardTotal: volume.card_total,
      previewCount: volume.preview_count,
      isFree: volume.is_free === true,
      owned: series.owned || volume.owned,
    })),
  }));
  writeCache(CATALOG_CACHE_KEY, catalog);
  return catalog;
}

/** Nama volume tanpa awalan nama seri: "Vol. 1: Everyday English". */
export function shortVolumeName(series: { name: string }, volume: { name: string }) {
  const prefix = `${series.name} · `;
  return volume.name.startsWith(prefix) ? volume.name.slice(prefix.length) : volume.name;
}

export type RedeemResult =
  | { ok: true; productType: string; categoryId: string | null; seriesSlug: string | null }
  | { ok: false; code: string; categoryId?: string | null };

export async function redeemGift(code: string): Promise<RedeemResult> {
  const { data, error } = await createClient().rpc("redeem_gift", { p_code: code });
  if (error) throw error;
  const result = data as {
    ok: boolean; code?: string; product_type?: string; category_id?: string | null; series_slug?: string | null;
  };
  return result.ok
    ? { ok: true, productType: result.product_type ?? "", categoryId: result.category_id ?? null, seriesSlug: result.series_slug ?? null }
    : { ok: false, code: result.code ?? "unknown", categoryId: result.category_id ?? null };
}

export function giftUrl(code: string) {
  return `${window.location.origin}/hadiah/${code}`;
}
