import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Gift, Sparkles } from "lucide-react";
import { ShareActions } from "@/components/share/share-actions";
import { SupportContact } from "@/components/legal/site-footer";
import { OrderNotice, useOrderStatus } from "@/components/store/order-notice";
import { Input } from "@/components/ui/input";
import { cachedPremiumCatalog, fetchPremiumCatalog, giftUrl, type PremiumSeries } from "@/lib/premium";
import { EditionShelf } from "@/components/store/edition-shelf";
import { seriesCategory, sortCatalog } from "@/lib/store-catalog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadError } from "@/components/ui/load-error";
import { formatIdr } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/client";
import { useI18n, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { SeriesPoster } from "@/components/store/series-poster";
import { MAKE_YOUR_OWN_COVER, seriesCover } from "@/lib/series-covers";

/**
 * Toko: katalog seri (paket deck) bersampul seperti daftar acara di aplikasi
 * streaming. Ketuk sampul untuk membuka halaman detail seri (`/seri/:slug`)
 * berisi penjelasan, chapter dan episodenya, serta tombol beli. Seri baru
 * otomatis jadi kartu baru; sampulnya didaftarkan di `lib/series-covers`.
 * Kredit AI ada di halaman terpisah, `/kredit`.
 *
 * Pembayaran kembali ke `/store?order=<id>` (atau halaman seri), lalu halaman
 * ini menunggu webhook menandai pesanannya lunas.
 */
export default function StorePage() {
  const { t } = useI18n();
  const [searchParams] = useSearchParams();
  const { order, refresh } = useOrderStatus(searchParams.get("order"));
  const s = t.store;

  return (
    <div className="max-w-screen-sm mx-auto px-4 py-8 space-y-6">
      <header>
        <h1 className="text-3xl font-bold">{s.title}</h1>
        <p className="text-muted-foreground mt-1">{s.storeSubtitle}</p>
      </header>

      {order && <OrderNotice {...order} creditsLink />}

      <Catalog refresh={refresh} />
      <RedeemBox />
      <GiftList refresh={refresh} />

      <section className="space-y-2 rounded-xl bg-neutral-50 px-4 py-3 text-sm text-muted-foreground">
        <p>{t.legal.storeHelp}</p>
        <SupportContact />
        <p className="flex flex-wrap gap-x-3">
          <Link to="/refund" className="underline hover:text-foreground">{t.legal.refund}</Link>
          <Link to="/syarat" className="underline hover:text-foreground">{t.legal.terms}</Link>
        </p>
        <p>
          {s.creditsHint}{" "}
          <Link to="/kredit" className="underline hover:text-foreground">{s.creditsHintLink}</Link>
        </p>
      </section>
    </div>
  );
}

function Catalog({ refresh }: { refresh: number }) {
  const { t, language } = useI18n();
  const [catalog, setCatalog] = useState<PremiumSeries[] | null | "error">(() => {
    const cached = cachedPremiumCatalog();
    return cached ? sortCatalog(cached) : null;
  });
  const [retry, setRetry] = useState(0);
  const [filter, setFilter] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    fetchPremiumCatalog()
      .then((value) => { if (active) setCatalog(sortCatalog(value)); })
      .catch((cause) => {
        console.error("[toko] gagal memuat katalog", cause);
        // Isi dari cache tetap ditampilkan kalau penyegarannya gagal.
        if (active) setCatalog((current) => (Array.isArray(current) ? current : "error"));
      });
    return () => { active = false; };
  }, [refresh, retry]);

  if (catalog === null) {
    return (
      <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
        {[0, 1].map((key) => <Skeleton key={key} className="aspect-[3/4] w-full rounded-2xl" />)}
      </div>
    );
  }
  if (catalog === "error") return <LoadError title={t.store.catalogError} onRetry={() => { setCatalog(null); setRetry((v) => v + 1); }} />;
  if (catalog.length === 0) return <p className="text-center text-sm text-muted-foreground">🛍️ {t.store.premiumSoon}</p>;

  // Pilihan filter hanya yang ada isinya. "free" bukan nama kelompok, jadi diberi awalan.
  const categories = [...new Set(catalog.map((series) => seriesCategory(series, language)).filter((name) => name !== null))];
  const filters = [
    { value: null, label: t.home.all, matches: () => true },
    ...(catalog.some((series) => series.isFree) ? [{ value: "#free", label: t.home.free, matches: (series: PremiumSeries) => series.isFree }] : []),
    ...categories.map((name) => ({ value: name, label: name, matches: (series: PremiumSeries) => seriesCategory(series, language) === name })),
  ];
  const active = filters.find((item) => item.value === filter) ?? filters[0];
  const shown = catalog.filter(active.matches);
  return (
    <>
    <div role="group" aria-label={t.store.filterGroup} className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
      {filters.map((item) => (
        <button
          key={item.label}
          type="button"
          aria-pressed={item === active}
          onClick={() => setFilter(item.value)}
          className={cn(
            "shrink-0 rounded-full border px-3.5 py-2 text-sm transition-colors",
            item === active ? "border-primary bg-primary text-primary-foreground" : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50",
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
    {shown.filter((series) => seriesCover(series.slug)?.editions).map((series) => <EditionShelf key={series.id} series={series} />)}
    <section aria-labelledby="catalog-title" className="space-y-3">
      <h2 id="catalog-title" className="text-lg font-semibold">{active.value === null ? t.store.allSeries : active.label}</h2>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
        {shown.map((series) => <li key={series.id}><SeriesTile series={series} language={language} /></li>)}
        <li><MakeYourOwnTile /></li>
      </ul>
    </section>
    </>
  );
}

/** Kartu terakhir katalog: bikin deck sendiri pakai AI. */
function MakeYourOwnTile() {
  const s = useT().store;
  return (
    <Link to="/create" className="group block space-y-2">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-pink-600 shadow-lg transition-transform duration-200 group-hover:-translate-y-1 group-active:scale-[0.98]">
        <img src={MAKE_YOUR_OWN_COVER} alt="" decoding="sync" className="absolute inset-0 size-full object-cover" />
        <span className="absolute top-2.5 left-2.5 flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-pink-700 shadow-sm"><Sparkles className="size-3" />AI</span>
        <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3 pt-10 pb-3 text-base font-extrabold leading-tight text-white drop-shadow sm:text-lg">{s.makeTitle}</p>
      </div>
      <div className="space-y-0.5 px-0.5">
        <p className="text-sm text-muted-foreground">{s.makeBody}</p>
        <p className="text-sm font-semibold">{s.makeCta}</p>
      </div>
    </Link>
  );
}

/** Satu seri di katalog: sampul poster, lalu jumlah isi dan harganya. Ketuk = halaman detail. */
function SeriesTile({ series, language }: { series: PremiumSeries; language: "id" | "en" }) {
  const t = useT();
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

function RedeemBox() {
  const t = useI18n().t.premium;
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        const value = code.trim();
        if (value) navigate(`/hadiah/${encodeURIComponent(value)}`);
      }}
    >
      <label htmlFor="gift-code" className="text-sm font-medium">{t.redeemLabel}</label>
      <div className="flex gap-2">
        <Input id="gift-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder={t.redeemPlaceholder} className="h-10 font-mono uppercase" maxLength={20} />
        <Button type="submit" variant="outline" className="h-10 rounded-full" disabled={!code.trim()}>{t.redeemSubmit}</Button>
      </div>
    </form>
  );
}

type GiftRow = { code: string; product_type: string; redeemed_at: string | null; buyer_id: string };

/** Kode hadiah yang dibeli akun ini, siap dikirim ke penerimanya. */
function GiftList({ refresh }: { refresh: number }) {
  const t = useI18n().t.premium;
  const [gifts, setGifts] = useState<GiftRow[]>([]);
  useEffect(() => {
    let active = true;
    const supabase = createClient();
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) return;
      return supabase.from("gift_codes").select("code, product_type, redeemed_at, buyer_id")
        .eq("buyer_id", session.user.id).order("created_at", { ascending: false }).limit(10)
        .then(({ data }) => { if (active) setGifts(data ?? []); });
    });
    return () => { active = false; };
  }, [refresh]);

  if (gifts.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 font-semibold"><Gift className="size-4" />{t.giftsTitle}</h2>
      <ul className="space-y-2">
        {gifts.map((gift) => (
          <li key={gift.code} className="space-y-2 rounded-xl border border-neutral-200 bg-white p-3">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono font-semibold tracking-widest">{gift.code}</span>
              <span className="text-xs text-muted-foreground">{gift.redeemed_at ? t.giftRedeemed : t.giftWaiting}</span>
            </div>
            {!gift.redeemed_at && <ShareActions text={t.giftShareGeneric} url={giftUrl(gift.code)} label={t.giftShare} variant="outline" />}
          </li>
        ))}
      </ul>
    </section>
  );
}
