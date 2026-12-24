import { Link } from "react-router-dom";
import { SeriesPoster } from "@/components/store/series-poster";
import { useI18n } from "@/lib/i18n";
import type { PremiumSeries } from "@/lib/premium";
import { formatIdr } from "@/lib/pricing";
import { seriesCover } from "@/lib/series-covers";
import { cn } from "@/lib/utils";

/** Satu seri di katalog: sampul poster, lalu jumlah isi dan harganya. Ketuk = halaman detail. */
export function SeriesTile({ series }: { series: PremiumSeries }) {
  const { t, language } = useI18n();
  const s = t.store;
  const cover = seriesCover(series.slug);
  const itemTotal = series.volumes.reduce((sum, volume) => sum + volume.cardTotal, 0);
  const unit = series.hasPath ? s.unitQuestions : s.unitCards;
  const ownedAll = series.owned || (series.volumes.length > 0 && series.volumes.every((volume) => volume.owned));
  const badge = "rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold shadow-sm";
  return (
    <Link to={`/seri/${series.slug}`} className="group block space-y-2" aria-label={series.name}>
      <SeriesPoster slug={series.slug} name={series.name} theme={series.theme} className="transition-transform duration-200 group-hover:-translate-y-1 group-active:scale-[0.98]">
        {series.isFree
          ? <span className={cn(badge, "text-emerald-700")}>{t.home.free}</span>
          : ownedAll
          ? <span className={cn(badge, "text-emerald-700")}>{s.pkgOwned}</span>
          : <span className={cn(badge, "text-neutral-800")}>{s.tileFree}</span>}
      </SeriesPoster>
      <div className="space-y-0.5 px-0.5">
        {cover && <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{cover.category[language]}</p>}
        <p className="text-sm text-muted-foreground">{(cover?.editions ? s.tileMetaEditions : s.tileMeta)(series.volumes.length, itemTotal, unit)}</p>
        <p className="text-sm font-semibold">{ownedAll ? s.tilePlay : `Rp ${formatIdr(series.priceIdr)}`}</p>
      </div>
    </Link>
  );
}
