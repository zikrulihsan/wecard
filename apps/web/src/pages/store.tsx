import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Check, CheckCircle2, ChevronRight, Clock, Coins, Gift, Loader2, XCircle } from "lucide-react";
import { ShareActions } from "@/components/share/share-actions";
import { SupportContact } from "@/components/legal/site-footer";
import { Input } from "@/components/ui/input";
import { startCheckout } from "@/lib/checkout";
import { deckThemeStyle } from "@/lib/deck-theme";
import { fetchPremiumCatalog, giftUrl, type PremiumSeries } from "@/lib/premium";
import { PathLink } from "@/components/premium/path-link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { invalidateAiAccess, useAiAccess } from "@/lib/ai/access-client";
import { CREDIT_PACKS, FREE_CARD_SWAPS, FREE_REGENERATIONS } from "@/lib/credits";
import { formatIdr } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/client";
import { LOCALES, useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type LedgerRow = { id: string; delta: number; reason: string; created_at: string };
type OrderState = "checking" | "pending" | "paid" | "failed";

// Paket dengan harga per kredit termurah diberi tanda "paling hemat".
const BEST_VALUE = CREDIT_PACKS.reduce((best, pack) =>
  pack.priceIdr / pack.credits < best.priceIdr / best.credits ? pack : best
).id;

/**
 * Toko kredit. Pembelian: tombol beli → `/api/credits/checkout` → halaman
 * bayar Midtrans → kembali ke `/store?order=<id>`, lalu halaman ini menunggu
 * webhook menandai pesanannya lunas. Saldo hanya bertambah lewat webhook,
 * bukan dari halaman ini.
 */
export default function StorePage() {
  const { t, language } = useI18n();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get("order");
  const [history, setHistory] = useState<LedgerRow[] | null>(null);
  const [buying, setBuying] = useState<string | null>(null);
  const [buyError, setBuyError] = useState(false);
  const [order, setOrder] = useState<{ state: OrderState; credits?: number; productType?: string; gift?: boolean } | null>(
    orderId ? { state: "checking" } : null
  );
  const [refresh, setRefresh] = useState(0);
  const { access, error } = useAiAccess(refresh);

  useEffect(() => {
    let active = true;
    createClient().from("credit_ledger")
      .select("id, delta, reason, created_at")
      .order("created_at", { ascending: false })
      .limit(10)
      .then(({ data }) => { if (active) setHistory(data ?? []); });
    return () => { active = false; };
  }, [refresh]);

  // Kembali dari Midtrans: tanyakan status pesanan sampai lunas/gagal.
  // Webhook biasanya datang dalam hitungan detik; setelah ±2 menit berhenti
  // bertanya dan biarkan statusnya "menunggu".
  useEffect(() => {
    if (!orderId) return;
    let active = true;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout>;
    const check = async () => {
      // `*`: kolom produk (00011) boleh belum ada.
      const { data } = await createClient().from("credit_orders")
        .select("*").eq("id", orderId).maybeSingle();
      if (!active) return;
      if (data?.status === "paid") {
        setOrder({ state: "paid", credits: data.credits, productType: data.product_type ?? "credits", gift: data.is_gift === true });
        invalidateAiAccess();
        setRefresh((value) => value + 1);
        return;
      }
      if (data?.status === "failed" || data?.status === "expired") {
        setOrder({ state: "failed" });
        return;
      }
      setOrder({ state: "pending" });
      attempts += 1;
      if (attempts < 40) timer = setTimeout(check, 3000);
    };
    check();
    return () => { active = false; clearTimeout(timer); };
  }, [orderId]);

  async function buy(packId: string) {
    setBuying(packId);
    setBuyError(false);
    const result = await startCheckout({ product: "credits", packId });
    if (result.error) {
      setBuyError(true);
      setBuying(null);
    }
  }

  const s = t.store;
  const dateFormat = new Intl.DateTimeFormat(LOCALES[language], { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="max-w-screen-sm mx-auto px-4 py-8 space-y-6">
      <header>
        <h1 className="text-3xl font-bold">{s.title}</h1>
        <p className="text-muted-foreground mt-1">{s.subtitle}</p>
      </header>

      {order && <OrderNotice {...order} />}

      <Card className="p-5">
        <div className="flex items-center gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
            <Coins className="size-6" />
          </span>
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">{s.balanceLabel}</p>
            {error ? <p className="text-sm text-destructive">{s.loadError}</p> :
              !access ? <Skeleton className="mt-1 h-8 w-24" /> :
              <p className="text-3xl font-bold">{access.unlimited ? s.balanceUnlimited : access.balance}</p>}
          </div>
        </div>
      </Card>

      <ul className="space-y-2 text-sm">
        {s.rules(FREE_REGENERATIONS, FREE_CARD_SWAPS).map((rule) => (
          <li key={rule} className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-pink-600" />
            <span className="text-muted-foreground">{rule}</span>
          </li>
        ))}
      </ul>

      <section className="space-y-3">
        <h2 className="font-semibold">{s.packsTitle}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {CREDIT_PACKS.map((pack) => {
            const best = pack.id === BEST_VALUE;
            return (
              <Card key={pack.id} className={cn("relative space-y-3 p-5", best && "ring-2 ring-pink-300")}>
                {best && (
                  <span className="absolute top-3 right-3 rounded-full bg-pink-100 px-2 py-0.5 text-xs font-medium text-pink-700">
                    {s.bestValue}
                  </span>
                )}
                <div>
                  <p className="text-2xl font-bold">{s.packName(pack.credits)}</p>
                  <p className="text-sm text-muted-foreground">
                    {s.packPerDeck(formatIdr(Math.round(pack.priceIdr / pack.credits)))}
                  </p>
                </div>
                <Button
                  type="button"
                  size="lg"
                  className="w-full rounded-full"
                  variant={best ? "default" : "outline"}
                  disabled={!access?.paymentsEnabled || buying !== null}
                  onClick={() => buy(pack.id)}
                >
                  {buying === pack.id ? <><Loader2 className="size-4 animate-spin" />{s.buying}</> : s.buy(formatIdr(pack.priceIdr))}
                </Button>
              </Card>
            );
          })}
        </div>
        {access && !access.paymentsEnabled && <p className="text-sm text-muted-foreground">{s.soon}</p>}
        {buyError && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{s.buyError}</p>}
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">{s.historyTitle}</h2>
        {history === null ? <Skeleton className="h-20 w-full" /> :
          history.length === 0 ? <p className="text-sm text-muted-foreground">{s.historyEmpty}</p> : (
            <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white">
              {history.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p>{s.reasons[row.reason] ?? row.reason}</p>
                    <p className="text-xs text-muted-foreground">{dateFormat.format(new Date(row.created_at))}</p>
                  </div>
                  <span className={cn("shrink-0 font-semibold tabular-nums", row.delta > 0 ? "text-emerald-600" : "text-neutral-500")}>
                    {row.delta > 0 ? `+${row.delta}` : row.delta}
                  </span>
                </li>
              ))}
            </ul>
          )}
      </section>

      <PremiumCatalog refresh={refresh} />
      <RedeemBox />
      <GiftList refresh={refresh} />

      <section className="space-y-2 rounded-xl bg-neutral-50 px-4 py-3 text-sm text-muted-foreground">
        <p>{t.legal.storeHelp}</p>
        <SupportContact />
        <p className="flex flex-wrap gap-x-3">
          <Link to="/refund" className="underline hover:text-foreground">{t.legal.refund}</Link>
          <Link to="/syarat" className="underline hover:text-foreground">{t.legal.terms}</Link>
        </p>
      </section>
    </div>
  );
}

function OrderNotice({ state, credits, productType, gift }: { state: OrderState; credits?: number; productType?: string; gift?: boolean }) {
  const { t } = useI18n();
  const s = t.store;
  const paidText = productType && productType !== "credits"
    ? gift ? t.premium.orderPaidGift : t.premium.orderPaidPremium
    : s.orderPaid(credits ?? 0);
  const config = {
    checking: { icon: Loader2, text: s.orderChecking, className: "bg-neutral-50 text-neutral-700", spin: true },
    pending: { icon: Clock, text: s.orderPending, className: "bg-amber-50 text-amber-800", spin: false },
    paid: { icon: CheckCircle2, text: paidText, className: "bg-emerald-50 text-emerald-800", spin: false },
    failed: { icon: XCircle, text: s.orderFailed, className: "bg-destructive/10 text-destructive", spin: false },
  }[state];
  const Icon = config.icon;
  return (
    <div role="status" className={cn("flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium", config.className)}>
      <Icon className={cn("size-4 shrink-0", config.spin && "animate-spin")} />
      {config.text}
    </div>
  );
}

/** Seri premium yang dijual — detail & pembelian ada di halaman seri. */
function PremiumCatalog({ refresh }: { refresh: number }) {
  const { t } = useI18n();
  const [catalog, setCatalog] = useState<PremiumSeries[] | null>(null);
  useEffect(() => {
    let active = true;
    fetchPremiumCatalog()
      .then((value) => { if (active) setCatalog(value); })
      .catch(() => { if (active) setCatalog([]); });
    return () => { active = false; };
  }, [refresh]);

  if (catalog === null) return <Skeleton className="h-24 w-full" />;
  if (catalog.length === 0) return <p className="text-center text-sm text-muted-foreground">🛍️ {t.store.premiumSoon}</p>;
  return (
    <section className="space-y-3">
      <h2 className="font-semibold">{t.premium.catalogTitle}</h2>
      {catalog.map((series) => {
        const owned = series.volumes.filter((volume) => volume.owned).length;
        return (
          <div key={series.id} className="space-y-2">
          <Link
            to={`/seri/${series.slug}`}
            className={cn("flex items-center gap-3 rounded-2xl bg-gradient-to-br p-4 text-white shadow-md transition-shadow hover:shadow-lg", deckThemeStyle(series.theme).card)}
          >
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-wide text-white/80">{t.premium.eyebrow} · {series.volumes.length} {t.premium.volumes.toLowerCase()}</p>
              <p className="font-semibold">{series.name}</p>
              <p className="text-sm text-white/85">
                {series.owned ? t.premium.seriesOwned : owned > 0 ? `${owned}/${series.volumes.length} ${t.premium.owned.toLowerCase()}` : t.premium.buySeries(formatIdr(series.priceIdr))}
              </p>
            </div>
            <ChevronRight className="size-5 shrink-0 text-white/80" />
          </Link>
          {series.hasPath && <PathLink seriesSlug={series.slug} />}
          </div>
        );
      })}
    </section>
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
