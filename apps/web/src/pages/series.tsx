import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { m } from "framer-motion";
import { Check, ChevronRight, Gift, Lock, Play } from "lucide-react";
import { SeriesBanner } from "@/components/store/series-poster";
import { seriesCover, seriesIcon } from "@/lib/series-covers";
import { readSeriesTrial, saveSeriesTrial } from "@/lib/series-trial";
import PathPage from "@/pages/path";
import { CheckoutSheet } from "@/components/store/checkout-sheet";
import { OrderNotice, useOrderStatus } from "@/components/store/order-notice";
import { WonFan } from "@/components/game/won-fan";
import { LocalPlay } from "@/components/game/local-play";
import { PackScreen, packShown } from "@/components/game/pack";
import { trackOfferOpen, trackSale, type OfferSource } from "@/lib/analytics";
import { prepareSounds } from "@/lib/game/sounds";
import { assignStances } from "@/lib/cards/stance";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { BackLink } from "@/components/nav/back-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { CardLoader } from "@/components/ui/card-loader";
import { LoadError } from "@/components/ui/load-error";
import { toGameCards } from "@/lib/cards/to-game-cards";
import { startCheckout, type CheckoutProduct } from "@/lib/checkout";
import { deckThemeStyle, deckThemeVars } from "@/lib/deck-theme";
import { clearPendingOrder, readPendingOrder, resumeUrl, useBackFromPayment } from "@/lib/pending-order";
import { formatIdr } from "@/lib/pricing";
import { cachedPremiumCatalog, fetchPremiumCatalog, shortVolumeName, type PremiumSeries, type PremiumVolume } from "@/lib/premium";
import { createClient } from "@/lib/supabase/client";
import { useSignedIn } from "@/lib/supabase/use-signed-in";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import NotFound from "@/pages/not-found";
import type { DeckTheme, GameCard } from "@flipcard/types";

type State = { status: "loading" | "error" | "ready"; series?: PremiumSeries | null };

/** Satu episode = satu section di volume (chapter). Section bantu (urutan ≥ 90) tidak ditampilkan. */
type Episode = { id: string; name: string; description: string | null; icon: string | null; categoryId: string };

/** "Vol. 1: TWK — Wawasan Kebangsaan" → "TWK — Wawasan Kebangsaan". */
function chapterTitle(series: PremiumSeries, volume: PremiumVolume) {
  return shortVolumeName(series, volume).replace(/^Vol\.\s*\d+\s*:\s*/, "");
}

/** Layar selesai: catat sekali saat tampil. */
function Finished({ onFinish, children }: { onFinish: () => void; children: ReactNode }) {
  const finish = useRef(onFinish);
  useEffect(() => { finish.current(); }, []);
  return children;
}

/**
 * Halaman detail seri — dibuka dari sampulnya di Toko, bisa dibuka tanpa akun
 * dan dibagikan ke grup. Bentuknya seperti halaman acara di aplikasi
 * streaming: sampul dan penjelasan singkat, lalu isi seri sebagai chapter
 * (volume) dan episode (section). Kartu gratisnya (`is_free_preview`) bisa
 * dicoba sekali untuk satu edisi (lib/series-trial.ts), lalu ada tombol beli
 * volume / seri / hadiah.
 */
export default function SeriesPage() {
  const { t, language } = useI18n();
  const { slug = "" } = useParams();
  const signedIn = useSignedIn();
  const [state, setState] = useState<State>(() => {
    const cached = cachedPremiumCatalog()?.find((series) => series.slug === slug);
    return cached ? { status: "ready", series: cached } : { status: "loading" };
  });
  // Supaya bunyinya sudah siap saat tombol mulai diketuk.
  useEffect(() => { prepareSounds(); }, []);
  const [retry, setRetry] = useState(0);
  const [preview, setPreview] = useState<{ volume: PremiumVolume; cards: GameCard[] } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  // Lembar bayar: `null` tertutup, `volumeId` null berarti paket lengkap.
  // ?beli=1 atau ?beli=<volume>: kembali dari masuk dengan Google di lembar ini.
  const wantsToBuy = searchParams.get("beli");
  const [offer, setOffer] = useState<{ volumeId: string | null } | null>(
    () => (wantsToBuy ? { volumeId: wantsToBuy === "1" ? null : wantsToBuy } : null)
  );
  const [pending, setPending] = useState(() => readPendingOrder(slug));
  const [failedSeen, setFailedSeen] = useState(false);
  const returnedOrder = searchParams.get("order");
  const orderId = returnedOrder ?? pending?.orderId ?? null;
  const { order, refresh } = useOrderStatus(orderId);
  useBackFromPayment(() => {
    setBusy(null);
    setPending(readPendingOrder(slug));
  });
  const [episodes, setEpisodes] = useState<Episode[]>([]);

  useEffect(() => {
    let active = true;
    fetchPremiumCatalog()
      .then((catalog) => { if (active) setState({ status: "ready", series: catalog.find((s) => s.slug === slug) ?? null }); })
      .catch((cause) => {
        console.error("[seri] gagal memuat katalog", cause);
        // Isi dari cache tetap ditampilkan kalau penyegarannya gagal.
        if (active) setState((current) => (current.status === "ready" ? current : { status: "error" }));
      });
    return () => { active = false; };
    // signedIn ikut dependensi: status "sudah dimiliki" berubah setelah masuk.
  }, [slug, retry, signedIn, refresh]);

  const viewed = state.series;
  const viewedId = useRef<string | null>(null);
  useEffect(() => {
    if (!viewed || viewedId.current === viewed.id) return;
    viewedId.current = viewed.id;
    trackSale("view_item", { id: viewed.id, name: viewed.name, category: "series", priceIdr: viewed.priceIdr });
  }, [viewed]);

  // Pesanan yang sudah tuntas (lunas di akun, atau gagal) tidak perlu diingat.
  // Pesanan tamu yang lunas tetap diingat sampai ia masuk.
  const settled = order?.state === "failed" || (order?.state === "paid" && !order.guest);
  useEffect(() => { if (settled) clearPendingOrder(slug); }, [settled, slug]);

  useEffect(() => {
    if (!wantsToBuy) return;
    trackOfferOpen(slug, "resume_login");
    setSearchParams((params) => {
      params.delete("beli");
      return params;
    }, { replace: true });
  }, [wantsToBuy, slug, setSearchParams]);

  // Episode tiap chapter. Gagal dimuat pun halaman tetap jalan, hanya tanpa daftar episode.
  const volumeIds = state.series?.volumes.map((volume) => volume.id).join(",") ?? "";
  useEffect(() => {
    if (!volumeIds) return;
    let active = true;
    createClient()
      .from("sections")
      .select("id, name, description, icon, sort_order, category_id")
      .in("category_id", volumeIds.split(","))
      .lt("sort_order", 90)
      .order("sort_order", { ascending: true })
      .then(({ data, error: fetchError }) => {
        if (!active) return;
        if (fetchError) console.error("[seri] gagal memuat episode", fetchError);
        setEpisodes((data ?? []).map((row) => ({ id: row.id, name: row.name, description: row.description, icon: row.icon, categoryId: row.category_id })));
      });
    return () => { active = false; };
  }, [volumeIds]);

  // Bilah harga di bawah layar, selama tombol di kartu harganya tidak terlihat.
  // Dari rak edisi di Toko (#edisi-2): langsung ke edisi yang diketuk.
  const { hash } = useLocation();
  const ready = Boolean(state.series);
  useEffect(() => {
    if (ready && /^#edisi-\d+$/.test(hash)) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [ready, hash]);

  // Coba gratis hanya sekali per seri: edisi yang dipilih pertama, sampai selesai.
  const [tried, setTried] = useState(() => readSeriesTrial(slug));
  const canTry = (volume: PremiumVolume) =>
    !volume.owned && volume.previewCount > 0 && (!tried || (tried.volumeId === volume.id && !tried.done));
  function markTried(volumeId: string, done: boolean) {
    const trial = { volumeId, done };
    saveSeriesTrial(slug, trial);
    setTried(trial);
  }

  /** Soalnya sedang diunduh: bungkus kartunya sudah tampil, berwarna tema ini. */
  const [opening, setOpening] = useState<DeckTheme | null>(null);
  const openingId = useRef(0);
  async function openPreview(volume: PremiumVolume) {
    const id = ++openingId.current;
    setOpening(volume.theme);
    // Bungkus kartunya langsung tampil; soalnya diunduh di belakangnya.
    const [{ data, error: fetchError }] = await Promise.all([createClient()
      .from("cards")
      .select("id, content_text, card_type, difficulty, special_kind, details, level, sort_order, section:sections!inner(name, slug, sort_order, category_id)")
      .eq("section.category_id", volume.id)
      .eq("is_free_preview", true), packShown()]);
    if (id !== openingId.current) return;
    setOpening(null);
    if (fetchError || !data) {
      console.error("[seri] gagal mengambil kartu preview", fetchError);
      setError(t.premium.buyError);
      return;
    }
    const rows = data
      .map((row) => {
        const section = Array.isArray(row.section) ? row.section[0] : row.section;
        return { ...row, section_name: section?.name ?? "", section_slug: section?.slug ?? "", sectionOrder: section?.sort_order ?? 0 };
      })
      .sort((a, b) => a.sectionOrder - b.sectionOrder || a.sort_order - b.sort_order);
    markTried(volume.id, false);
    setPreview({ volume, cards: assignStances(toGameCards(rows)) });
  }

  // ?coba=<nomor volume>: langsung main kartu gratisnya, dari tombol di halaman utama.
  const [tryVolume, setTryVolume] = useState(() => Number(searchParams.get("coba")) || null);
  const openPreviewRef = useRef(openPreview);
  const canTryRef = useRef(canTry);
  useEffect(() => { openPreviewRef.current = openPreview; canTryRef.current = canTry; });
  useEffect(() => {
    if (!tryVolume || !viewed) return;
    const volume = viewed.volumes.find((item) => item.volume === tryVolume);
    setSearchParams((params) => { params.delete("coba"); return params; }, { replace: true });
    // Yang sudah membeli atau sudah mencoba melihat halaman serinya.
    const opening = volume && canTryRef.current(volume) ? openPreviewRef.current(volume) : Promise.resolve();
    void opening.finally(() => setTryVolume(null));
  }, [tryVolume, viewed, setSearchParams]);

  if (state.status === "ready" && !state.series) return <NotFound />;

  function openOffer(from: OfferSource, volumeId: string | null = null) {
    setOffer({ volumeId });
    trackOfferOpen(slug, from);
  }

  /** Hadiah tidak lewat lembar bayar: pembelinya sudah masuk dan sudah memilih. */
  async function buyGift(product: CheckoutProduct, priceIdr: number, name: string) {
    setBusy("gift");
    setError(null);
    const result = await startCheckout(product, { name, priceIdr });
    if (result.error) {
      setBusy(null);
      setError(result.error === "payments_unavailable" ? t.premium.paymentsSoon : t.premium.buyError);
    }
  }

  // Dibuka dari tombol main di halaman lain: bungkusnya tampil sejak katalog dimuat.
  const autoPlay = searchParams.get("main") === "1" || searchParams.get("campur") === "1";
  const pack = (opening || (tryVolume && state.status !== "error") || (autoPlay && state.status === "loading")) && (
    <PackScreen
      theme={opening ?? state.series?.volumes[0]?.theme}
      seriesSlug={slug}
      quizMode={autoPlay}
      onExit={() => {
        openingId.current++;
        setOpening(null);
        setTryVolume(null);
        setSearchParams({}, { replace: true });
      }}
    />
  );

  if (preview && state.series) {
    const series = state.series;
    const { volume, cards } = preview;
    return (
      <LocalPlay
        theme={volume.theme}
        language={series.language}
        cards={cards}
        play={{ source: "series_preview", deck: slug }}
        seriesSlug={slug}
        badge={t.premium.previewBadge}
        onExit={() => setPreview(null)}
        renderDone={(results) => (
          <Finished key={volume.id} onFinish={() => markTried(volume.id, true)}>
          <div style={deckThemeVars(volume.theme)} className={cn("flex min-h-dvh items-center justify-center bg-gradient-to-br px-6", deckThemeStyle(volume.theme).finish)}>
            <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md space-y-5 text-center">
              <WonFan cards={cards} results={results} seriesSlug={slug} fallback={<div className="text-7xl">{seriesIcon(slug)}</div>} />
              <h1 className="text-3xl font-bold">{t.premium.previewDoneTitle}</h1>
              <p className="leading-relaxed text-muted-foreground">{t.premium.previewDoneBody(volume.cardTotal - volume.previewCount)}</p>
              <Button size="lg" className="w-full rounded-full" onClick={() => { setPreview(null); openOffer("trial_result"); }}>{t.checkout.offerCta(formatIdr(series.priceIdr))}</Button>
              <Button size="lg" variant="outline" className="w-full rounded-full bg-white" onClick={() => { setPreview(null); openOffer("trial_result", volume.id); }}>{t.premium.previewDoneBuy(formatIdr(volume.priceIdr))}</Button>
              <Button size="lg" variant="ghost" className="w-full rounded-full" onClick={() => setPreview(null)}>{t.common.back}</Button>
            </m.div>
          </div>
          </Finished>
        )}
      />
    );
  }

  function renderHeader(series: PremiumSeries) {
    return (
      <header className="space-y-4">
        <SeriesBanner slug={series.slug} theme={series.theme}>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-white/85">
            {seriesCover(series.slug)?.category[language] ?? t.premium.eyebrow}
          </p>
          <h1 className="max-w-[70%] text-2xl font-extrabold leading-tight drop-shadow sm:text-4xl">{series.name}</h1>
          <p className="text-sm text-white/90">
            {(seriesCover(series.slug)?.editions ? t.store.tileMetaEditions : t.store.tileMeta)(series.volumes.length, series.volumes.reduce((sum, volume) => sum + volume.cardTotal, 0), series.hasPath ? t.store.unitQuestions : t.store.unitCards)}
          </p>
        </SeriesBanner>
        {series.description && <p className="px-4 leading-relaxed text-neutral-700 sm:px-6">{series.description}</p>}
      </header>
    );
  }

  function renderBuy(series: PremiumSeries) {
    return (
      <>
      {series.owned ? (
        <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <Check className="size-4" />{series.isFree ? t.premium.seriesFree : t.premium.seriesOwned}
        </p>
      ) : (
        <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm sm:p-6">
          {series.hasPath ? (
            // Seri berjalur: sebut apa yang terbuka, karena Level 1 sudah gratis.
            <div className="space-y-2">
              <p className="font-semibold">{t.premium.pathIncludesTitle}</p>
              <ul className="space-y-1.5 text-sm text-neutral-700">
                {(series.slug === "latihan-skd-cpns" ? [t.premium.pathIncludesByType, ...t.premium.pathIncludes] : t.premium.pathIncludes).map((line) => (
                  <li key={line} className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />{line}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{t.premium.seriesIncludes}</p>
          )}
          <Button size="lg" className="h-12 w-full rounded-full text-base" onClick={() => openOffer("card")}>
            {t.checkout.offerCta(formatIdr(series.priceIdr))}
          </Button>
          <p className="text-center text-xs text-muted-foreground">{t.checkout.onceShort}</p>
          {signedIn && (
            <button
              type="button"
              disabled={busy !== null}
              className="mx-auto flex items-center gap-1.5 py-1 text-sm font-medium text-neutral-600 hover:text-foreground disabled:opacity-60"
              onClick={() => buyGift({ product: "series", seriesId: series.id, gift: true }, series.priceIdr, series.name)}
            >
              <Gift className="size-4" />{t.premium.giftSeries}
            </button>
          )}
        </div>
      )}

      {error && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        </>
    );
  }

  const itemTotal = (series: PremiumSeries) => series.volumes.reduce((sum, volume) => sum + volume.cardTotal, 0);

  /** Bilah harga: diam di tempat selama digulir, tidak muncul dan hilang. */
  function buyBar(series: PremiumSeries) {
    if (series.owned || order?.state === "paid") return null;
    return (
      <div className="bleed-bottom fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-screen-sm items-center gap-3">
          <p className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-sm text-muted-foreground">{t.checkout.barTitle(itemTotal(series), series.hasPath)}</span>
            <span className="block text-lg font-bold tabular-nums">Rp {formatIdr(series.priceIdr)}</span>
          </p>
          <Button size="lg" className="h-11 rounded-full px-6 text-base" onClick={() => openOffer("bar")}>{t.checkout.barCta}</Button>
        </div>
      </div>
    );
  }

  function sheet(series: PremiumSeries) {
    if (series.owned) return null;
    return (
      <CheckoutSheet
        series={series}
        volumeId={offer?.volumeId ?? null}
        open={offer !== null && signedIn !== null}
        signedIn={signedIn === true}
        onClose={() => setOffer(null)}
      />
    );
  }

  /** Status pesanan: selalu setelah kembali dari halaman bayar, dan untuk pesanan tersimpan yang perlu ditindaklanjuti. */
  function renderOrder() {
    if (!order || (order.state === "failed" && failedSeen)) return null;
    if (!returnedOrder && order.state !== "pending" && order.state !== "paid") return null;
    if (order.state === "pending" && !returnedOrder && !resumeUrl(pending)) return null;
    return (
      <OrderNotice
        {...order}
        returnTo={`/seri/${slug}`}
        failedText={t.checkout.failed}
        resume={pending?.orderId === orderId ? resumeUrl(pending) : null}
        onDismiss={() => {
          clearPendingOrder(slug);
          setPending(null);
          setFailedSeen(true);
          setSearchParams((params) => { params.delete("order"); return params; }, { replace: true });
        }}
      />
    );
  }

  const series = state.series;
  const theme = series ? deckThemeStyle(series.theme) : null;
  const editions = series ? seriesCover(series.slug)?.editions : undefined;

  // Seri berjalur (CPNS): halaman detail sekaligus daftar level dan per jenis
  // soal, seperti aplikasi streaming. Header dan kartu beli tetap dari sini.
  if (state.status === "ready" && series?.hasPath) {
    return (
      <>
      <PathPage
        embed={{
          slug: series.slug,
          top: (
            <>
              <BackLink href="/store" right={<LanguageSwitcher />}>{t.store.title}</BackLink>
              {renderOrder()}
              {renderHeader(series)}
            </>
          ),
          middle: <div className="space-y-3">{renderBuy(series)}</div>,
          bar: buyBar(series),
          onBuy: (from) => openOffer(from),
          refresh,
        }}
      />
      {sheet(series)}
      </>
    );
  }

  return (
    <div className="relative min-h-dvh bg-gradient-to-br from-sky-50 via-indigo-50 to-violet-50 px-4 pt-8 pb-32">
      {pack}
      <div className="mx-auto max-w-screen-sm space-y-6">
        <BackLink href="/store" right={<LanguageSwitcher />}>{t.store.title}</BackLink>
        {state.status === "loading" ? <CardLoader label={t.premium.loading} /> :
          state.status === "error" || !series || !theme ? (
            <LoadError title={t.premium.notFoundTitle} onRetry={() => { setState({ status: "loading" }); setRetry((v) => v + 1); }} />
          ) : (
            <>
              {renderOrder()}

              {renderHeader(series)}

              <div className="space-y-3">{renderBuy(series)}</div>

              <section className="space-y-3">
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold">{editions ? t.premium.editions : t.premium.chapters}</h2>
                  {!tried && series.volumes.length > 1 && series.volumes.every((volume) => !volume.owned) && (
                    <p className="text-sm text-muted-foreground">{t.premium.tryOnce}</p>
                  )}
                </div>
                {series.volumes.map((volume) => {
                  const list = episodes.filter((episode) => episode.categoryId === volume.id);
                  return (
                  <article key={volume.id} id={`edisi-${volume.volume}`} className="scroll-mt-4 space-y-4 rounded-2xl bg-white p-4 shadow-sm sm:p-6">
                    <div className="flex items-start gap-3">
                      {editions?.[volume.volume - 1] ? (
                        <img src={editions[volume.volume - 1]} alt="" loading="lazy" decoding="async" className="aspect-[3/4] w-20 shrink-0 rounded-xl object-cover" />
                      ) : (
                        <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-lg font-bold text-white", deckThemeStyle(volume.theme).card)}>
                          {volume.volume}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">{(editions ? t.premium.edition : t.premium.chapter)(volume.volume)}</p>
                        <h3 className="font-semibold leading-snug">{chapterTitle(series, volume)}</h3>
                        {volume.description && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{volume.description}</p>}
                        <p className="mt-1 text-xs text-muted-foreground">
                          {volume.isFree || !canTry(volume) ? `${volume.cardTotal} ${t.store.unitCards}`
                            : series.hasPath ? t.premium.volumePathCards(volume.cardTotal, volume.previewCount) : t.premium.volumeCards(volume.cardTotal, volume.previewCount)}
                        </p>
                      </div>
                      {volume.isFree ? null : volume.owned ? <Check aria-label={t.premium.owned} className="size-5 text-emerald-600" /> : <Lock aria-hidden className="size-4 text-neutral-400" />}
                    </div>

                    {list.length > 0 && (
                      <ol className="divide-y divide-neutral-100 overflow-hidden rounded-xl border border-neutral-100">
                        {list.map((episode, index) => {
                          const body = (
                            <>
                              {/* Isi edisi dikelompokkan per tema, bukan urutan, jadi tidak bernomor. */}
                              {!editions && <span className="w-6 shrink-0 text-center text-sm font-bold tabular-nums text-muted-foreground">{index + 1}</span>}
                              <span className="text-xl" aria-hidden>{episode.icon ?? "🗂️"}</span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-sm font-medium leading-snug">{episode.name}</span>
                                <span className="block text-xs text-muted-foreground">{(editions && episode.description) || (editions ? t.premium.part : t.premium.episode)(index + 1)}</span>
                              </span>
                              {volume.owned
                                ? <Play aria-hidden className="size-4 shrink-0 fill-current text-neutral-400" />
                                : <ChevronRight aria-hidden className="size-4 shrink-0 text-neutral-300" />}
                            </>
                          );
                          const rowClass = "flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-neutral-50";
                          return (
                            <li key={episode.id}>
                              {volume.owned ? (
                                <Link to={`/play/${volume.id}`} className={rowClass}>{body}</Link>
                              ) : (
                                <button type="button" className={rowClass} disabled={busy !== null} onClick={() => (canTry(volume) ? openPreview(volume) : openOffer("locked", volume.id))}>{body}</button>
                              )}
                            </li>
                          );
                        })}
                      </ol>
                    )}

                    {volume.owned ? (
                      <Link to={`/play/${volume.id}`} className={buttonVariants({ size: "lg", className: "w-full rounded-full" })}>
                        <Play className="size-4" />{t.premium.play}
                      </Link>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {series.hasPath ? (
                          // Seri berjalur: coba gratis lewat Level 1 di jalur (10 soal, progres
                          // tersimpan), bukan memutar semua soal gratis sekaligus.
                          <Link
                            to={`/seri/${series.slug}/jalur?materi=${volume.volume}`}
                            className={cn(buttonVariants({ variant: "outline" }), "flex-1 rounded-full border-neutral-300 bg-white")}
                          >
                            {t.premium.tryPathFree}
                          </Link>
                        ) : canTry(volume) && (
                          <Button variant="outline" className="flex-1 rounded-full" disabled={busy !== null} onClick={() => openPreview(volume)}>
                            {t.premium.tryFree(volume.previewCount)}
                          </Button>
                        )}
                        <Button className="flex-1 rounded-full" disabled={busy !== null} onClick={() => openOffer("card", volume.id)}>
                          {t.premium.buyVolume(formatIdr(volume.priceIdr))}
                        </Button>
                        {signedIn && (
                          <Button variant="ghost" size="icon" className="rounded-full" disabled={busy !== null} aria-label={t.premium.gift} onClick={() => buyGift({ product: "volume", categoryId: volume.id, gift: true }, volume.priceIdr, volume.name)}>
                            <Gift className="size-4" />
                          </Button>
                        )}
                      </div>
                    )}
                  </article>
                  );
                })}
              </section>
            </>
          )}
      </div>
      {state.status === "ready" && series && buyBar(series)}
      {series && sheet(series)}
    </div>
  );
}

