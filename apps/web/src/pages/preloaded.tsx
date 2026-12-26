import { lazy, useState, type ComponentType } from "react";
import { startEarly } from "@/lib/cache";
import { PATH_MAP_KEY, loadPathMap } from "@/lib/path/api";
import { CATALOG_CACHE_KEY, loadPremiumCatalog } from "@/lib/premium";

/**
 * Halaman yang sering jadi halaman pertama (dari iklan atau tautan yang
 * dibagikan). `main.tsx` mengunduhnya sebelum React menggambar apa pun, jadi
 * tidak ada layar "Membuka halaman" di antaranya: yang terlihat selama itu
 * adalah isi HTML-nya sendiri (lihat entryPages() di vite.config.ts).
 */
function preloadable<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  let loaded: ComponentType<P> | null = null;
  const Lazy = lazy(load) as unknown as ComponentType<P>;
  function Page(props: P) {
    // Dikunci saat pertama tampil: berganti komponen di tengah jalan akan
    // mengulang halamannya dari awal.
    const [Component] = useState<ComponentType<P>>(() => loaded ?? Lazy);
    return <Component {...props} />;
  }
  const preload = () => load().then((module) => { loaded = module.default; });
  return { Page, preload };
}

const themeLanding = preloadable(() => import("@/pages/theme-landing"));
const series = preloadable(() => import("@/pages/series"));

export const ThemeLandingPage = themeLanding.Page;
export const SeriesPage = series.Page;

/** Halaman seri dan datanya diambil bersamaan, bukan berurutan. */
export function warmSeries(slug: string) {
  startEarly(CATALOG_CACHE_KEY, loadPremiumCatalog);
  startEarly(PATH_MAP_KEY + slug, () => loadPathMap(slug));
  return series.preload();
}

/** Ditunggu sebelum gambar pertama; `null` kalau halamannya tidak perlu ditunggu. */
export function preparePage(pathname: string): Promise<void> | null {
  if (pathname === "/cpns") return themeLanding.preload();
  const slug = /^\/seri\/([^/]+)\/?$/.exec(pathname)?.[1];
  return slug ? warmSeries(slug) : null;
}
