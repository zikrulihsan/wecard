import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { m } from "framer-motion";
import { Check, ChevronRight, Gift, Lock, Play } from "lucide-react";
import { SeriesBanner } from "@/components/store/series-poster";
import { seriesCover } from "@/lib/series-covers";
import PathPage from "@/pages/path";
import { GuestCheckout } from "@/components/store/guest-checkout";
import { LocalPlay } from "@/components/game/local-play";
import { trackSale } from "@/lib/analytics";
import { assignStances } from "@/lib/cards/stance";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { BackLink } from "@/components/nav/back-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { CardLoader } from "@/components/ui/card-loader";
import { LoadError } from "@/components/ui/load-error";
import { toGameCards } from "@/lib/cards/to-game-cards";
import { startCheckout, type CheckoutProduct } from "@/lib/checkout";
import { deckThemeStyle, deckThemeVars } from "@/lib/deck-theme";
import { formatIdr } from "@/lib/pricing";
import { fetchPremiumCatalog, shortVolumeName, type PremiumSeries, type PremiumVolume } from "@/lib/premium";
import { createClient } from "@/lib/supabase/client";
import { useSignedIn } from "@/lib/supabase/use-signed-in";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import NotFound from "@/pages/not-found";
import type { GameCard } from "@flipcard/types";

type State = { status: "loading" | "error" | "ready"; series?: PremiumSeries | null };

/** Satu episode = satu section di volume (chapter). Section bantu (urutan ≥ 90) tidak ditampilkan. */
type Episode = { id: string; name: string; icon: string | null; categoryId: string };

/** "Vol. 1: TWK — Wawasan Kebangsaan" → "TWK — Wawasan Kebangsaan". */
function chapterTitle(series: PremiumSeries, volume: PremiumVolume) {
  return shortVolumeName(series, volume).replace(/^Vol\.\s*\d+\s*:\s*/, "");
}

/**
 * Halaman detail seri — dibuka dari sampulnya di Toko, bisa dibuka tanpa akun
 * dan dibagikan ke grup. Bentuknya seperti halaman acara di aplikasi
 * streaming: sampul dan penjelasan singkat, lalu isi seri sebagai chapter
 * (volume) dan episode (section). Ada preview gratis tiap volume (kartu
 * `is_free_preview`, dibatasi RLS) dan tombol beli volume / seri / hadiah.
 */
export default function SeriesPage() {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const { slug = "" } = useParams();
  const signedIn = useSignedIn();
  const [state, setState] = useState<State>({ status: "loading" });
  const [retry, setRetry] = useState(0);
  const [preview, setPreview] = useState<{ volume: PremiumVolume; cards: GameCard[] } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Tamu yang menekan Beli: form email untuk produk itu (00017).
  const [guestBuy, setGuestBuy] = useState<{ product: CheckoutProduct; priceIdr: number; name: string } | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);

  useEffect(() => {
    let active = true;
    fetchPremiumCatalog()
      .then((catalog) => { if (active) setState({ status: "ready", series: catalog.find((s) => s.slug === slug) ?? null }); })
      .catch((cause) => {
        console.error("[seri] gagal memuat katalog", cause);
        if (active) setState({ status: "error" });
      });
    return () => { active = false; };
    // signedIn ikut dependensi: status "sudah dimiliki" berubah setelah masuk.
  }, [slug, retry, signedIn]);

  const viewed = state.series;
  const viewedId = useRef<string | null>(null);
  useEffect(() => {
    if (!viewed || viewedId.current === viewed.id) return;
    viewedId.current = viewed.id;
    trackSale("view_item", { id: viewed.id, name: viewed.name, category: "series", priceIdr: viewed.priceIdr });
  }, [viewed]);

  // Episode tiap chapter. Gagal dimuat pun halaman tetap jalan, hanya tanpa daftar episode.
  const volumeIds = state.series?.volumes.map((volume) => volume.id).join(",") ?? "";
  useEffect(() => {
    if (!volumeIds) return;
    let active = true;
    createClient()
      .from("sections")
      .select("id, name, icon, sort_order, category_id")
      .in("category_id", volumeIds.split(","))
      .lt("sort_order", 90)
      .order("sort_order", { ascending: true })
      .then(({ data, error: fetchError }) => {
        if (!active) return;
        if (fetchError) console.error("[seri] gagal memuat episode", fetchError);
        setEpisodes((data ?? []).map((row) => ({ id: row.id, name: row.name, icon: row.icon, categoryId: row.category_id })));
      });
    return () => { active = false; };
  }, [volumeIds]);

  if (state.status === "ready" && !state.series) return <NotFound />;

  async function openPreview(volume: PremiumVolume) {
    setBusy(`preview:${volume.id}`);
    const { data, error: fetchError } = await createClient()
      .from("cards")
      .select("id, content_text, card_type, difficulty, special_kind, details, level, sort_order, section:sections!inner(name, slug, sort_order, category_id)")
      .eq("section.category_id", volume.id)
      .eq("is_free_preview", true);
    setBusy(null);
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
    setPreview({ volume, cards: assignStances(toGameCards(rows)) });
  }

  async function buy(product: CheckoutProduct, priceIdr: number, name: string) {
    if (!signedIn) {
      // Hadiah tetap butuh akun; beli untuk diri sendiri cukup dengan email.
      if ("gift" in product && product.gift) {
        navigate(`/login?redirect=${encodeURIComponent(`/seri/${slug}`)}`);
        return;
      }
      setGuestBuy({ product, priceIdr, name });
      return;
    }
    const key = "categoryId" in product ? product.categoryId : "seriesId" in product ? product.seriesId : "";
    setBusy(`${product.product}:${key}:${"gift" in product && product.gift ? "gift" : "self"}`);
    setError(null);
    const result = await startCheckout(product, { name, priceIdr });
    if (result.error) {
      setBusy(null);
      setError(result.error === "already_owned" ? t.premium.alreadyOwned
        : result.error === "payments_unavailable" ? t.premium.paymentsSoon
        : t.premium.buyError);
    }
  }

  if (preview && state.series) {
    const series = state.series;
    const { volume, cards } = preview;
    return (
      <LocalPlay
        theme={volume.theme}
        language={series.language}
        cards={cards}
        play={{ source: "series_preview", deck: slug }}
        badge={t.premium.previewBadge}
        onExit={() => setPreview(null)}
        renderDone={() => (
          <div style={deckThemeVars(volume.theme)} className={cn("flex min-h-dvh items-center justify-center bg-gradient-to-br px-6", deckThemeStyle(volume.theme).finish)}>
            <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md space-y-5 text-center">
              <div className="text-7xl">✨</div>
              <h1 className="text-3xl font-bold">{t.premium.previewDoneTitle}</h1>
              <p className="leading-relaxed text-muted-foreground">{t.premium.previewDoneBody(volume.cardTotal - volume.previewCount)}</p>
              <Button size="lg" className="w-full rounded-full" onClick={() => setPreview(null)}>{t.premium.backToSeries}</Button>
            </m.div>
          </div>
        )}
      />
    );
  }

  function renderHeader(series: PremiumSeries) {
    return (
      <header className="space-y-4">
        <SeriesBanner slug={series.slug} theme={series.theme}>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-white/85">
            {seriesCover(series.slug)?.category[language] ?? t.premium.eyebrow} · {series.language.toUpperCase()}
          </p>
          <h1 className="max-w-[70%] text-2xl font-extrabold leading-tight drop-shadow sm:text-4xl">{series.name}</h1>
          <p className="text-sm text-white/90">
            {t.store.tileMeta(series.volumes.length, series.volumes.reduce((sum, volume) => sum + volume.cardTotal, 0), series.hasPath ? t.store.unitQuestions : t.store.unitCards)}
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
                {t.premium.pathIncludes.map((line) => (
                  <li key={line} className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />{line}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{t.premium.seriesIncludes}</p>
          )}
          <div className="flex gap-2">
            <Button size="lg" className="flex-1 rounded-full" disabled={busy !== null} onClick={() => buy({ product: "series", seriesId: series.id }, series.priceIdr, series.name)}>
              {t.premium.buySeries(formatIdr(series.priceIdr))}
            </Button>
            {signedIn && (
              <Button size="lg" variant="outline" className="rounded-full" disabled={busy !== null} aria-label={t.premium.gift} onClick={() => buy({ product: "series", seriesId: series.id, gift: true }, series.priceIdr, series.name)}>
                <Gift className="size-4" />
              </Button>
            )}
          </div>
        </div>
      )}

      {error && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

      {guestBuy && signedIn === false && (
        <div ref={(node) => node?.scrollIntoView({ behavior: "smooth", block: "center" })}>
          <GuestCheckout key={JSON.stringify(guestBuy.product)} product={guestBuy.product} name={guestBuy.name} priceIdr={guestBuy.priceIdr} />
        </div>
      )}
        </>
    );
  }

  const series = state.series;
  const theme = series ? deckThemeStyle(series.theme) : null;

  // Seri berjalur (CPNS): halaman detail sekaligus daftar level dan per jenis
  // soal, seperti aplikasi streaming. Header dan kartu beli tetap dari sini.
  if (state.status === "ready" && series?.hasPath) {
    return (
      <PathPage
        embed={{
          slug: series.slug,
          top: (
            <>
              <BackLink href="/store" right={<LanguageSwitcher />}>{t.store.title}</BackLink>
              {renderHeader(series)}
            </>
          ),
          middle: <div id="beli" className="scroll-mt-4 space-y-3">{renderBuy(series)}</div>,
          onBuy: () => document.getElementById("beli")?.scrollIntoView({ behavior: "smooth", block: "center" }),
        }}
      />
    );
  }

  return (
    <div className="relative min-h-dvh bg-gradient-to-br from-sky-50 via-indigo-50 to-violet-50 px-4 py-8">
      <div className="mx-auto max-w-screen-sm space-y-6">
        <BackLink href="/store" right={<LanguageSwitcher />}>{t.store.title}</BackLink>
        {state.status === "loading" ? <CardLoader label={t.premium.loading} /> :
          state.status === "error" || !series || !theme ? (
            <LoadError title={t.premium.notFoundTitle} onRetry={() => { setState({ status: "loading" }); setRetry((v) => v + 1); }} />
          ) : (
            <>
              {renderHeader(series)}

              {renderBuy(series)}

              <section className="space-y-3">
                <h2 className="text-lg font-semibold">{t.premium.chapters}</h2>
                {series.volumes.map((volume) => {
                  const list = episodes.filter((episode) => episode.categoryId === volume.id);
                  return (
                  <article key={volume.id} className="space-y-4 rounded-2xl bg-white p-4 shadow-sm sm:p-6">
                    <div className="flex items-start gap-3">
                      <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-lg font-bold text-white", deckThemeStyle(volume.theme).card)}>
                        {volume.volume}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">{t.premium.chapter(volume.volume)}</p>
                        <h3 className="font-semibold leading-snug">{chapterTitle(series, volume)}</h3>
                        {volume.description && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{volume.description}</p>}
                        <p className="mt-1 text-xs text-muted-foreground">
                          {volume.isFree ? `${volume.cardTotal} ${t.store.unitCards}`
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
                              <span className="w-6 shrink-0 text-center text-sm font-bold tabular-nums text-muted-foreground">{index + 1}</span>
                              <span className="text-xl" aria-hidden>{episode.icon ?? "🃏"}</span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-sm font-medium leading-snug">{episode.name}</span>
                                <span className="block text-xs text-muted-foreground">{t.premium.episode(index + 1)}</span>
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
                                <button type="button" className={rowClass} disabled={busy !== null || volume.previewCount === 0} onClick={() => openPreview(volume)}>{body}</button>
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
                        ) : (
                          <Button variant="outline" className="flex-1 rounded-full" disabled={busy !== null || volume.previewCount === 0} onClick={() => openPreview(volume)}>
                            {t.premium.tryFree(volume.previewCount)}
                          </Button>
                        )}
                        <Button className="flex-1 rounded-full" disabled={busy !== null} onClick={() => buy({ product: "volume", categoryId: volume.id }, volume.priceIdr, volume.name)}>
                          {t.premium.buyVolume(formatIdr(volume.priceIdr))}
                        </Button>
                        {signedIn && (
                          <Button variant="ghost" size="icon" className="rounded-full" disabled={busy !== null} aria-label={t.premium.gift} onClick={() => buy({ product: "volume", categoryId: volume.id, gift: true }, volume.priceIdr, volume.name)}>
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
    </div>
  );
}

