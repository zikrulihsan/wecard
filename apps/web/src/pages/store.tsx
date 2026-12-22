import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Check, ChevronRight, Gift, Loader2, Play } from "lucide-react";
import { ShareActions } from "@/components/share/share-actions";
import { SupportContact } from "@/components/legal/site-footer";
import { OrderNotice, useOrderStatus } from "@/components/store/order-notice";
import { GuestCheckout } from "@/components/store/guest-checkout";
import { Input } from "@/components/ui/input";
import { startCheckout } from "@/lib/checkout";
import { deckThemeStyle } from "@/lib/deck-theme";
import { fetchPremiumCatalog, giftUrl, type PremiumSeries } from "@/lib/premium";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadError } from "@/components/ui/load-error";
import { formatIdr } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/client";
import { useSignedIn } from "@/lib/supabase/use-signed-in";
import { useI18n, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Toko: hanya menjual paket deck (seri premium). Kredit AI untuk membuat
 * deck sendiri ada di halaman terpisah, `/kredit`.
 *
 * Pembelian paket langsung dari kartunya: `/api/credits/checkout` → halaman
 * bayar Midtrans → kembali ke `/store?order=<id>`, lalu halaman ini menunggu
 * webhook menandai pesanannya lunas.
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

/** Seri berjalur (latihan soal) tampil lebih dulu; urutan lain mengikuti katalog. */
function sortCatalog(catalog: PremiumSeries[]) {
  return [...catalog].sort((a, b) => Number(b.hasPath) - Number(a.hasPath));
}

function Catalog({ refresh }: { refresh: number }) {
  const t = useT();
  const [catalog, setCatalog] = useState<PremiumSeries[] | null | "error">(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    fetchPremiumCatalog()
      .then((value) => { if (active) setCatalog(sortCatalog(value)); })
      .catch((cause) => {
        console.error("[toko] gagal memuat katalog", cause);
        if (active) setCatalog("error");
      });
    return () => { active = false; };
  }, [refresh, retry]);

  if (catalog === null) return <div className="space-y-4"><Skeleton className="h-64 w-full rounded-3xl" /><Skeleton className="h-64 w-full rounded-3xl" /></div>;
  if (catalog === "error") return <LoadError title={t.store.catalogError} onRetry={() => { setCatalog(null); setRetry((v) => v + 1); }} />;
  if (catalog.length === 0) return <p className="text-center text-sm text-muted-foreground">🛍️ {t.store.premiumSoon}</p>;
  return (
    <section className="space-y-4">
      {catalog.map((series) => <PackageCard key={series.id} series={series} />)}
    </section>
  );
}

function PackageCard({ series }: { series: PremiumSeries }) {
  const t = useT();
  const s = t.store;
  const signedIn = useSignedIn();
  const [guestForm, setGuestForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const volumeCount = series.volumes.length;
  const ownedCount = series.volumes.filter((volume) => volume.owned).length;
  const itemTotal = series.volumes.reduce((sum, volume) => sum + volume.cardTotal, 0);
  const previewTotal = series.volumes.reduce((sum, volume) => sum + volume.previewCount, 0);
  const volumePrices = series.volumes.map((volume) => volume.priceIdr).filter((price) => price > 0);
  const volumePrice = volumePrices.length ? Math.min(...volumePrices) : 0;
  const separateTotal = volumePrices.reduce((sum, price) => sum + price, 0);
  const saving = volumePrices.length === volumeCount ? separateTotal - series.priceIdr : 0;
  const unit = series.hasPath ? s.unitQuestions : s.unitCards;
  const playHref = series.hasPath ? `/seri/${series.slug}/jalur` : `/seri/${series.slug}`;

  const features = [
    s.pkgItems(volumeCount, itemTotal, unit),
    series.hasPath ? s.pkgPath : null,
    series.hasPath ? s.pkgTryPath : previewTotal > 0 ? s.pkgTryCards(previewTotal) : null,
    s.pkgForever,
  ].filter((value): value is string => Boolean(value));

  async function buySeries() {
    // Tamu: beli cukup dengan email (formnya muncul di bawah tombol).
    if (!signedIn) {
      setGuestForm(true);
      return;
    }
    setBusy(true);
    setError(null);
    const result = await startCheckout({ product: "series", seriesId: series.id });
    if (result.error) {
      setBusy(false);
      setError(result.error === "already_owned" ? t.premium.alreadyOwned
        : result.error === "payments_unavailable" ? t.premium.paymentsSoon
        : t.premium.buyError);
    }
  }

  return (
    <article className="overflow-hidden rounded-3xl bg-white shadow-md ring-1 ring-neutral-200">
      <div className={cn("space-y-2 bg-gradient-to-br p-5 text-white", deckThemeStyle(series.theme).card)}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-2xl font-bold leading-tight">{series.name}</h2>
          {series.owned && (
            <span className="shrink-0 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-emerald-700">{s.pkgOwned}</span>
          )}
        </div>
        {series.description && <p className="text-sm leading-relaxed text-white/90">{series.description}</p>}
      </div>

      <div className="space-y-4 p-5">
        <ul className="space-y-1.5 text-sm">
          {features.map((feature) => (
            <li key={feature} className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>

        {series.owned ? (
          <Link to={playHref} className={buttonVariants({ size: "lg", className: "w-full rounded-full" })}>
            <Play className="size-4" />{s.pkgPlay}
          </Link>
        ) : (
          <>
            <div>
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-2xl font-bold">Rp {formatIdr(series.priceIdr)}</span>
                <span className="text-sm text-muted-foreground">{s.pkgAllVolumes}</span>
                {saving > 0 && (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">{s.pkgSave(formatIdr(saving))}</span>
                )}
              </p>
              {volumePrice > 0 && <p className="text-sm text-muted-foreground">{s.pkgOrPerVolume(formatIdr(volumePrice))}</p>}
              {ownedCount > 0 && <p className="text-sm text-muted-foreground">{s.pkgOwnedSome(ownedCount, volumeCount)}</p>}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link to={playHref} className={cn(buttonVariants({ size: "lg", variant: "outline" }), "w-full rounded-full sm:w-auto sm:flex-1 border-neutral-300 bg-white")}>
                {s.pkgTryFree}
              </Link>
              <Button size="lg" className="w-full rounded-full sm:w-auto sm:flex-1" disabled={busy} onClick={buySeries}>
                {busy ? <><Loader2 className="size-4 animate-spin" />{s.buying}</> : s.pkgBuy(formatIdr(series.priceIdr))}
              </Button>
            </div>
            {error && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
            {guestForm && signedIn === false && (
              <GuestCheckout product={{ product: "series", seriesId: series.id }} priceIdr={series.priceIdr} />
            )}
          </>
        )}

        <Link to={`/seri/${series.slug}`} className="flex items-center justify-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
          {s.pkgDetails}<ChevronRight className="size-4" />
        </Link>
      </div>
    </article>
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
