import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { EditionShelf } from "@/components/store/edition-shelf";
import { SeriesTile } from "@/components/store/series-tile";
import { Skeleton } from "@/components/ui/skeleton";
import { useT } from "@/lib/i18n";
import { cachedPremiumCatalog, fetchPremiumCatalog, type PremiumSeries } from "@/lib/premium";
import { seriesCover } from "@/lib/series-covers";
import { sortCatalog } from "@/lib/store-catalog";

/**
 * Isi Toko di beranda: satu rak berisi semua seri, lalu satu rak per seri yang
 * punya edisi. `children` tampil di antara keduanya. Pilihan lengkap beserta filternya ada di `/store`. Kalau katalog
 * gagal dimuat, tautan ke Toko tetap ada.
 */
export function HomeStore({ children }: { children?: ReactNode }) {
  const t = useT();
  const [catalog, setCatalog] = useState<PremiumSeries[] | null>(() => cachedPremiumCatalog() ?? null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    fetchPremiumCatalog()
      .then((value) => { if (active) setCatalog(value); })
      .catch((cause) => {
        console.error("[home] gagal memuat katalog toko", cause);
        if (active) setFailed(true);
      });
    return () => { active = false; };
  }, []);

  const sorted = catalog ? sortCatalog(catalog) : [];
  return (
    <div className="mb-8 space-y-8">
      <section aria-labelledby="home-store-title" className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <h2 id="home-store-title" className="text-lg font-semibold">{t.home.store}</h2>
          <Link to="/store" className="flex shrink-0 items-center text-sm font-medium text-primary">
            {t.home.storeAll}<ChevronRight aria-hidden className="size-4" />
          </Link>
        </div>
        {!catalog && !failed && (
          <div className="flex gap-3 overflow-hidden">
            {[0, 1, 2].map((key) => <Skeleton key={key} className="aspect-[3/4] w-40 shrink-0 rounded-2xl" />)}
          </div>
        )}
        {sorted.length > 0 && (
          <ul className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pt-1 pb-2 [scrollbar-width:none]">
            {sorted.map((series) => <li key={series.id} className="w-40 shrink-0 snap-start"><SeriesTile series={series} /></li>)}
          </ul>
        )}
      </section>
      {children}
      {sorted.filter((series) => seriesCover(series.slug)?.editions).map((series) => <EditionShelf key={series.id} series={series} />)}
    </div>
  );
}
