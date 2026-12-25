import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { EditionShelf } from "@/components/store/edition-shelf";
import { SeriesBanner } from "@/components/store/series-poster";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/lib/i18n";
import { cachedPremiumCatalog, fetchPremiumCatalog, type PremiumSeries } from "@/lib/premium";
import { formatIdr } from "@/lib/pricing";
import { seriesCover } from "@/lib/series-covers";
import { seriesCategory, sortCatalog } from "@/lib/store-catalog";

type Need = {
  key: "cpns" | "partner" | "kids" | "focus" | "character" | "english" | "sirah";
  image: string;
  /** Seri tujuan. Tombolnya hanya tampil kalau seri ini tayang atau ada `fallback`. */
  series: string;
  /** Alamat yang langsung membuka kartu gratis seri itu; tanpa ini, volume pertamanya (seri gratis). */
  start?: string;
  /** Kartu gratis yang dibuka selama katalog belum terbaca atau serinya belum tayang. */
  fallback?: string;
};

const NEEDS: Need[] = [
  { key: "cpns", image: "/covers/latihan-skd-cpns.svg", series: "latihan-skd-cpns", start: "/seri/latihan-skd-cpns?main=1", fallback: "/seri/latihan-skd-cpns?main=1" },
  { key: "partner", image: "/covers/edisi-ngobrol-pasangan.svg", series: "edisi-ngobrol", start: "/seri/edisi-ngobrol?coba=1", fallback: "/coba/pasangan" },
  { key: "kids", image: "/covers/edisi-ngobrol-anak.svg", series: "edisi-ngobrol", start: "/seri/edisi-ngobrol?coba=2", fallback: "/coba/keluarga" },
  { key: "focus", image: "/covers/jago-fokus.svg", series: "jago-fokus", start: "/seri/jago-fokus?coba=1", fallback: "/coba/latihan-mendengar" },
  { key: "character", image: "/covers/kalau-kamu.svg", series: "kalau-kamu", start: "/seri/kalau-kamu?coba=1" },
  { key: "english", image: "/covers/english-speaking-practice.svg", series: "english-speaking-practice", fallback: "/seri/english-speaking-practice" },
  { key: "sirah", image: "/covers/sirah-nabawiyah.svg", series: "sirah-nabawiyah", start: "/seri/sirah-nabawiyah?main=1" },
];

/**
 * Bagian teratas halaman promosi (/mulai): "mau main kartu buat apa?" dengan satu tombol
 * per kebutuhan yang langsung membuka kartu gratis, lalu isi Toko. Tawaran beli
 * baru muncul setelah kartu gratisnya selesai dimainkan. Seri yang punya edisi tampil sebagai rak, seri lain sebagai spanduk lebar. Pilihan
 * lengkap beserta filternya ada di `/store`.
 *
 * Isinya dari katalog yang sama dengan Toko, jadi seri yang belum tayang tidak
 * ikut tampil. Kalau katalog gagal dimuat, tautan ke Toko tetap ada.
 */
export function StoreFront() {
  const { t, language } = useI18n();
  const copy = t.landing.storeFront;
  const [catalog, setCatalog] = useState<PremiumSeries[] | null>(() => cachedPremiumCatalog() ?? null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    fetchPremiumCatalog()
      .then((value) => { if (active) setCatalog(value); })
      .catch((cause) => {
        console.error("[landing] gagal memuat katalog", cause);
        if (active) setFailed(true);
      });
    return () => { active = false; };
  }, []);

  const needs = NEEDS.flatMap((need) => {
    const first = catalog?.find((item) => item.slug === need.series)?.volumes[0];
    const to = first ? need.start ?? `/play/${first.id}` : need.fallback;
    return to ? [{ ...need, to }] : [];
  });
  const sorted = catalog ? sortCatalog(catalog) : [];
  const shelves = sorted.filter((series) => seriesCover(series.slug)?.editions);
  const [lead, ...rest] = sorted.filter((series) => !seriesCover(series.slug)?.editions);

  return (
    <section className="bg-gradient-to-b from-pink-50 via-rose-50 to-white px-4 pt-4 pb-14 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="flex items-center justify-between gap-3">
          <Link to="/" className="text-lg font-extrabold tracking-tight">Flip<span className="text-pink-600">Card</span></Link>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm font-medium text-neutral-700 hover:text-foreground">{copy.signIn}</Link>
            <LanguageSwitcher />
          </div>
        </div>

        <header className="space-y-2">
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-balance sm:text-5xl">{copy.title}</h1>
          <p className="text-neutral-600 sm:text-lg">{copy.body}</p>
        </header>

        <ul className="grid gap-3 md:grid-cols-2">
          {needs.map((need) => (
            <li key={need.key}>
              <Link to={need.to} className="flex items-center gap-4 rounded-2xl bg-white p-2.5 pr-4 shadow-sm ring-1 ring-neutral-200 transition-shadow hover:shadow-md active:bg-neutral-50">
                <img src={need.image} alt="" className="size-16 shrink-0 rounded-xl object-cover object-top" />
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-bold leading-snug">{copy.needs[need.key].label}</span>
                  <span className="block text-sm text-neutral-600">{copy.needs[need.key].hint}</span>
                </span>
                <ChevronRight aria-hidden className="size-5 shrink-0 text-neutral-400" />
              </Link>
            </li>
          ))}
        </ul>

        {(catalog || !failed) && <h2 className="pt-4 text-2xl font-bold tracking-tight">{copy.storeTitle}</h2>}

        {!catalog && !failed && (
          <div className="grid gap-4 md:grid-cols-2">
            {[0, 1].map((key) => <Skeleton key={key} className="aspect-[16/10] w-full rounded-3xl sm:aspect-[16/9]" />)}
          </div>
        )}
        {lead && <WideCard series={lead} category={seriesCategory(lead, language)} />}
        {shelves.map((series) => <EditionShelf key={series.id} series={series} />)}
        {rest.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {rest.map((series) => <WideCard key={series.id} series={series} category={seriesCategory(series, language)} />)}
          </div>
        )}

        <Link to="/store" className="flex h-12 items-center justify-center gap-1 rounded-full border border-neutral-300 bg-white font-semibold hover:border-pink-300 hover:bg-pink-50">
          {copy.seeAll}<ChevronRight aria-hidden className="size-4" />
        </Link>
      </div>
    </section>
  );
}

function WideCard({ series, category }: { series: PremiumSeries; category: string | null }) {
  const { t } = useI18n();
  return (
    <Link to={`/seri/${series.slug}`} className="block transition-transform duration-200 active:scale-[0.99]">
      <SeriesBanner slug={series.slug} theme={series.theme}>
        {category && <p className="text-xs font-semibold text-white/85">{category}</p>}
        <h3 className="max-w-[55%] text-2xl font-extrabold leading-tight drop-shadow">{series.name}</h3>
        <p className="text-sm font-semibold">
          {series.isFree ? t.home.free : series.owned ? t.store.tilePlay : `Rp ${formatIdr(series.priceIdr)} · ${t.store.tileFree}`}
        </p>
      </SeriesBanner>
    </Link>
  );
}
