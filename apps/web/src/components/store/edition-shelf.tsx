import { Link } from "react-router-dom";
import { SeriesPoster } from "@/components/store/series-poster";
import { useT } from "@/lib/i18n";
import { formatIdr } from "@/lib/pricing";
import { shortVolumeName, type PremiumSeries } from "@/lib/premium";
import { seriesCover } from "@/lib/series-covers";

/** Rak edisi: tiap edisi satu poster, digulir ke samping. Ketuk = edisinya di halaman seri. */
export function EditionShelf({ series }: { series: PremiumSeries }) {
  const t = useT();
  const s = t.store;
  const covers = seriesCover(series.slug)?.editions ?? [];
  const titleId = `rak-${series.slug}`;
  return (
    <section aria-labelledby={titleId} className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <h2 id={titleId} className="text-lg font-semibold">{series.name}</h2>
        <Link to={`/seri/${series.slug}`} className="shrink-0 text-sm font-medium text-primary">
          {series.owned ? s.shelfAll : s.shelfBundle(series.volumes.length, formatIdr(series.priceIdr))}
        </Link>
      </div>
      <ul className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {series.volumes.map((volume) => (
          <li key={volume.id} className="w-36 shrink-0 snap-start">
            <Link to={`/seri/${series.slug}#edisi-${volume.volume}`} className="group block space-y-2">
              <SeriesPoster slug={series.slug} image={covers[volume.volume - 1]} name={shortVolumeName(series, volume)} theme={volume.theme} className="transition-transform duration-200 group-active:scale-[0.98]" />
              <p className="flex justify-between gap-2 px-0.5 text-sm">
                <span className="text-muted-foreground">{volume.cardTotal} {s.unitCards}</span>
                <span className="font-semibold">{volume.isFree ? t.home.free : volume.owned ? s.tilePlay : `Rp ${formatIdr(volume.priceIdr)}`}</span>
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
