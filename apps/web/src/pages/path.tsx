import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { m } from "framer-motion";
import { ChevronLeft, Lock, Medal, Star, Trophy, X } from "lucide-react";
import type { CardTimerSettings, GameCard } from "@flipcard/types";
import { LocalPlay } from "@/components/game/local-play";
import { scoreQuiz } from "@/components/game/quiz-score";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { Button, buttonVariants } from "@/components/ui/button";
import { CardLoader } from "@/components/ui/card-loader";
import { LoadError } from "@/components/ui/load-error";
import { deckThemeStyle, deckThemeVars } from "@/lib/deck-theme";
import { useT } from "@/lib/i18n";
import {
  canAccessLevel,
  countStars,
  fetchPathMap,
  fetchTopicCards,
  fetchTryoutCards,
  isExamUnlocked,
  isLevelUnlocked,
  isTryoutUnlocked,
  ownsAllVolumes,
  recordPathResult,
  type PathLevel,
  type PathMap,
  type PathNode,
  type PathTopic,
  type PathVolume,
  type RecordOutcome,
} from "@/lib/path/api";
import {
  PASS_PERCENT,
  TRYOUT_SECONDS_PER_CARD,
  passMark,
  pathStars,
  pickExamCards,
  pickTryoutCards,
} from "@/lib/path/rules";
import { useSignedIn } from "@/lib/supabase/use-signed-in";
import { cn } from "@/lib/utils";
import NotFound from "@/pages/not-found";

type LoadState = { status: "loading" | "error" | "ready"; map?: PathMap | null };
type Playing = { node: PathNode; cards: GameCard[]; timer?: CardTimerSettings; attempt: number };
type Notice = { text: string; buy?: boolean };

/** "Latihan SKD CPNS · Vol. 1: TWK — Wawasan Kebangsaan" → "TWK". */
function volumeTabLabel(map: PathMap, volume: PathVolume) {
  const prefix = `${map.name} · `;
  const name = volume.name.startsWith(prefix) ? volume.name.slice(prefix.length) : volume.name;
  const afterVolume = name.replace(/^Vol\.\s*\d+:\s*/, "");
  return afterVolume.split(" — ")[0] || name;
}

function StarRow({ stars, className }: { stars: number; className?: string }) {
  return (
    <span className={cn("flex items-center justify-center gap-0.5", className)} aria-hidden>
      {[1, 2, 3].map((value) => (
        <Star
          key={value}
          className={cn("size-3", value <= stars ? "fill-amber-400 text-amber-400" : "text-neutral-300")}
        />
      ))}
    </span>
  );
}

/**
 * Jalur level seri kuis, dibuka dari halaman seri. Tiap materi (volume) jadi
 * tab, tiap topik (section) berisi level 1..n lalu ujian bab, dan di bawahnya
 * tryout akhir. Level 1 tiap topik gratis, jadi tamu juga bisa mencoba —
 * progresnya baru tersimpan setelah masuk.
 */
export default function PathPage() {
  const t = useT();
  const navigate = useNavigate();
  const { slug = "" } = useParams();
  const signedIn = useSignedIn();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [reload, setReload] = useState(0);
  const [tab, setTab] = useState(0);
  const [playing, setPlaying] = useState<Playing | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetchPathMap(slug)
      .then((map) => { if (active) setState({ status: "ready", map }); })
      .catch((cause) => {
        console.error("[jalur] gagal memuat peta", cause);
        if (active) setState({ status: "error" });
      });
    return () => { active = false; };
    // signedIn ikut dependensi: progres dan kepemilikan berubah setelah masuk.
  }, [slug, reload, signedIn]);

  const refresh = useCallback(() => setReload((value) => value + 1), []);

  const start = useCallback(async (map: PathMap, node: PathNode) => {
    setBusy(true);
    setNotice(null);
    try {
      if (node.kind === "level") {
        const cards = await fetchTopicCards(node.topic.id, node.level.stage);
        if (cards.length === 0) throw new Error("tidak ada kartu");
        setPlaying({ node, cards, attempt: Date.now() });
      } else if (node.kind === "exam") {
        const cards = pickExamCards(await fetchTopicCards(node.topic.id));
        if (cards.length === 0) throw new Error("tidak ada kartu");
        setPlaying({ node, cards, attempt: Date.now() });
      } else {
        const cards = pickTryoutCards(await fetchTryoutCards(map));
        if (cards.length === 0) throw new Error("tidak ada kartu");
        setPlaying({ node, cards, timer: { seconds: TRYOUT_SECONDS_PER_CARD, autoAdvance: true }, attempt: Date.now() });
      }
    } catch (cause) {
      console.error("[jalur] gagal membuka soal", cause);
      setNotice({ text: t.path.loadCardsError });
    } finally {
      setBusy(false);
    }
  }, [t]);

  if (state.status === "ready" && !state.map) return <NotFound />;

  const map = state.map;

  if (playing && map) {
    const { node, cards, timer, attempt } = playing;
    const theme = node.kind === "tryout" ? map.theme : node.volume.theme;
    const label = node.kind === "level" ? t.path.level(node.level.stage)
      : node.kind === "exam" ? t.path.exam : t.path.tryout;
    return (
      <LocalPlay
        key={attempt}
        theme={theme}
        language={map.language}
        cards={cards}
        badge={label}
        timer={timer}
        onExit={() => setPlaying(null)}
        renderDone={(results) => (
          <PathDone
            map={map}
            node={node}
            cards={cards}
            results={results}
            signedIn={signedIn === true}
            onSaved={refresh}
            onRetry={() => start(map, node)}
            onBack={() => setPlaying(null)}
            onStart={(next) => start(map, next)}
            onSignIn={() => navigate(`/login?redirect=${encodeURIComponent(`/seri/${slug}/jalur`)}`)}
            onBuy={() => navigate(`/seri/${slug}`)}
          />
        )}
      />
    );
  }

  const volume = map?.volumes[Math.min(tab, (map?.volumes.length ?? 1) - 1)];
  const theme = map ? deckThemeStyle(map.theme) : null;
  const stars = map ? countStars(map) : null;

  function openLevel(map: PathMap, volume: PathVolume, topic: PathTopic, level: PathLevel) {
    if (!canAccessLevel(volume, level)) {
      setNotice({ text: t.path.lockedPaid, buy: true });
      return;
    }
    if (!isLevelUnlocked(topic, level)) {
      setNotice({ text: t.path.lockedPrevious });
      return;
    }
    start(map, { kind: "level", volume, topic, level });
  }

  function openExam(map: PathMap, volume: PathVolume, topic: PathTopic) {
    if (!volume.owned) {
      setNotice({ text: t.path.lockedPaid, buy: true });
      return;
    }
    if (!isExamUnlocked(topic)) {
      setNotice({ text: t.path.lockedLevels });
      return;
    }
    start(map, { kind: "exam", volume, topic });
  }

  function openTryout(map: PathMap) {
    if (!ownsAllVolumes(map)) {
      setNotice({ text: t.path.lockedPaid, buy: true });
      return;
    }
    if (!isTryoutUnlocked(map)) {
      setNotice({ text: t.path.tryoutLocked });
      return;
    }
    start(map, { kind: "tryout" });
  }

  return (
    <div
      style={map ? deckThemeVars(map.theme) : undefined}
      className="relative min-h-dvh bg-gradient-to-br from-sky-50 via-indigo-50 to-violet-50 px-4 py-8 pb-28"
    >
      <LanguageSwitcher className="absolute top-4 right-4" />
      <div className="mx-auto max-w-screen-sm space-y-5">
        <Link to={`/seri/${slug}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
          <ChevronLeft className="size-4" />{map?.name ?? "FlipCard"}
        </Link>
        {state.status === "loading" ? <CardLoader label={t.path.loading} /> :
          state.status === "error" || !map || !theme || !volume || !stars ? (
            <LoadError title={t.path.notFound} onRetry={() => { setState({ status: "loading" }); refresh(); }} />
          ) : (
            <>
              <header className={cn("space-y-2 rounded-3xl bg-gradient-to-br p-6 text-white shadow-xl", theme.card)}>
                <p className="text-xs font-semibold uppercase tracking-widest text-white/80">{t.path.title}</p>
                <h1 className="text-2xl font-bold leading-tight">{map.name}</h1>
                <p className="flex items-center gap-1.5 text-sm font-medium">
                  <Star className="size-4 fill-amber-300 text-amber-300" />{t.path.stars(stars.earned, stars.max)}
                </p>
                <p className="text-sm leading-relaxed text-white/90">{t.path.rules(PASS_PERCENT)}</p>
              </header>

              {!ownsAllVolumes(map) && (
                <Link to={`/seri/${slug}`} className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-sm shadow-sm">
                  <span className="text-muted-foreground">{t.path.lockedPaid}</span>
                  <span className="shrink-0 font-semibold text-primary">{t.path.buy}</span>
                </Link>
              )}

              {signedIn === false && (
                <Link
                  to={`/login?redirect=${encodeURIComponent(`/seri/${slug}/jalur`)}`}
                  className="block rounded-2xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
                >
                  {t.path.signInToSave}
                </Link>
              )}

              <nav className="flex gap-2 overflow-x-auto" aria-label={t.premium.volumes}>
                {map.volumes.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(index)}
                    className={cn(
                      "shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                      item.id === volume.id ? "bg-neutral-900 text-white" : "bg-white text-neutral-600 shadow-sm"
                    )}
                    aria-pressed={item.id === volume.id}
                  >
                    {volumeTabLabel(map, item)}
                  </button>
                ))}
              </nav>

              <section className="space-y-3">
                {volume.topics.map((topic) => (
                  <TopicPath
                    key={topic.id}
                    volume={volume}
                    topic={topic}
                    disabled={busy}
                    onLevel={(level) => openLevel(map, volume, topic, level)}
                    onExam={() => openExam(map, volume, topic)}
                  />
                ))}
              </section>

              <TryoutCard map={map} disabled={busy} onOpen={() => openTryout(map)} />
            </>
          )}
      </div>

      {(notice || busy) && (
        <div className="fixed inset-x-0 bottom-0 z-20 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <m.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            role="status"
            className="mx-auto flex max-w-screen-sm items-center gap-3 rounded-2xl bg-neutral-900 px-4 py-3 text-sm text-white shadow-xl"
          >
            {busy ? <span className="flex-1">{t.path.loading}</span> : (
              <>
                <span className="flex-1">{notice?.text}</span>
                {notice?.buy && (
                  <Link to={`/seri/${slug}`} className="shrink-0 font-semibold text-amber-300">{t.path.buy}</Link>
                )}
                <button type="button" onClick={() => setNotice(null)} aria-label={t.path.close} className="shrink-0">
                  <X className="size-4" />
                </button>
              </>
            )}
          </m.div>
        </div>
      )}
    </div>
  );
}

function TopicPath({
  volume,
  topic,
  disabled,
  onLevel,
  onExam,
}: {
  volume: PathVolume;
  topic: PathTopic;
  disabled: boolean;
  onLevel: (level: PathLevel) => void;
  onExam: () => void;
}) {
  const t = useT();
  const theme = deckThemeStyle(volume.theme);
  const examOpen = volume.owned && isExamUnlocked(topic);
  return (
    <article className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
      <header className="flex items-center gap-2">
        <span className="text-xl" aria-hidden>{topic.icon ?? "📘"}</span>
        <h2 className="flex-1 font-semibold leading-snug">{topic.name}</h2>
        {topic.exam.passed && (
          <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
            <Medal className="size-3.5" />{t.path.examBadge}
          </span>
        )}
      </header>
      <ol className="flex items-start">
        {topic.levels.map((level) => {
          const access = canAccessLevel(volume, level);
          const unlocked = access && isLevelUnlocked(topic, level);
          const current = unlocked && !level.passed;
          return (
            <li key={level.stage} className="flex flex-1 items-start">
              <div className="flex w-full flex-col items-center gap-1">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onLevel(level)}
                  aria-label={`${t.path.level(level.stage)} · ${t.path.levelCards(level.cardTotal)}${!access ? ` · ${t.path.lockedPaid}` : ""}`}
                  className={cn(
                    "relative flex size-12 items-center justify-center rounded-full text-base font-bold transition-transform active:scale-95",
                    level.passed && cn("bg-gradient-to-br text-white shadow", theme.card),
                    current && "bg-white text-neutral-900 ring-4 ring-primary/60",
                    !unlocked && "bg-neutral-100 text-neutral-400"
                  )}
                >
                  {unlocked ? level.stage : <Lock className="size-4" />}
                  {level.free && !volume.owned && (
                    <span className="absolute -top-1.5 rounded-full bg-emerald-500 px-1.5 text-[10px] font-semibold leading-4 text-white">
                      {t.path.free}
                    </span>
                  )}
                </button>
                <StarRow stars={level.stars} />
                <span className="text-[11px] text-muted-foreground">{t.path.levelCards(level.cardTotal)}</span>
              </div>
            </li>
          );
        })}
        <li className="flex flex-1 flex-col items-center gap-1">
          <button
            type="button"
            disabled={disabled}
            onClick={onExam}
            aria-label={`${t.path.exam} · ${t.path.examHint(topic.exam.cardTotal)}`}
            className={cn(
              "flex size-12 items-center justify-center rounded-full transition-transform active:scale-95",
              topic.exam.passed ? "bg-amber-400 text-white shadow"
                : examOpen ? "bg-white text-amber-600 ring-4 ring-amber-300"
                : "bg-neutral-100 text-neutral-400"
            )}
          >
            {examOpen || topic.exam.passed ? <Medal className="size-5" /> : <Lock className="size-4" />}
          </button>
          <StarRow stars={topic.exam.stars} />
          <span className="text-[11px] text-muted-foreground">{t.path.exam}</span>
        </li>
      </ol>
    </article>
  );
}

function TryoutCard({ map, disabled, onOpen }: { map: PathMap; disabled: boolean; onOpen: () => void }) {
  const t = useT();
  const count = Math.min(map.tryout.cardTotal, 110);
  const minutes = Math.round((count * TRYOUT_SECONDS_PER_CARD) / 60);
  const open = ownsAllVolumes(map) && isTryoutUnlocked(map);
  return (
    <article className="space-y-3 rounded-2xl bg-neutral-900 p-5 text-white shadow-lg">
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-neutral-900">
          <Trophy className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{t.path.tryout}</h2>
          <p className="mt-0.5 text-sm text-white/70">{t.path.tryoutHint(count, minutes)}</p>
          {!open && <p className="mt-1 text-xs text-white/60">{t.path.tryoutLocked}</p>}
        </div>
        {map.tryout.stars > 0 && <StarRow stars={map.tryout.stars} />}
      </div>
      <Button
        size="lg"
        variant={open ? "default" : "secondary"}
        className="w-full rounded-full"
        disabled={disabled}
        onClick={onOpen}
      >
        {open ? t.path.start : <><Lock className="size-4" />{t.path.tryout}</>}
      </Button>
    </article>
  );
}

/** Layar selesai: skor, bintang, simpan progres, dan langkah berikutnya. */
function PathDone({
  map,
  node,
  cards,
  results,
  signedIn,
  onSaved,
  onRetry,
  onBack,
  onStart,
  onSignIn,
  onBuy,
}: {
  map: PathMap;
  node: PathNode;
  cards: GameCard[];
  results: Record<string, boolean>;
  signedIn: boolean;
  onSaved: () => void;
  onRetry: () => void;
  onBack: () => void;
  onStart: (node: PathNode) => void;
  onSignIn: () => void;
  onBuy: () => void;
}) {
  const t = useT();
  const { correct, total } = scoreQuiz(cards, results);
  const stars = pathStars(correct, total);
  const passed = stars >= 1;
  const [saved, setSaved] = useState<RecordOutcome | "saving" | null>(signedIn ? "saving" : null);
  const sent = useRef(false);

  useEffect(() => {
    if (!signedIn || sent.current) return;
    sent.current = true;
    recordPathResult(map, node, correct, total)
      .then((outcome) => {
        if (!outcome.ok) console.error("[jalur] progres tidak tersimpan", outcome.code);
        setSaved(outcome);
        onSaved();
      })
      .catch((cause) => {
        console.error("[jalur] progres tidak tersimpan", cause);
        setSaved({ ok: false, code: "network" });
      });
  }, [signedIn, map, node, correct, total, onSaved]);

  const theme = node.kind === "tryout" ? map.theme : node.volume.theme;
  const title = node.kind === "tryout" ? t.path.tryoutDone : passed ? t.path.passedTitle : t.path.failedTitle;

  // Langkah berikutnya setelah lulus.
  let next: { label: string; node?: PathNode; buy?: boolean } | null = null;
  if (passed && node.kind === "level") {
    const following = node.topic.levels.find((level) => level.stage > node.level.stage);
    if (following) {
      next = canAccessLevel(node.volume, following)
        ? { label: t.path.nextLevel(following.stage), node: { kind: "level", volume: node.volume, topic: node.topic, level: following } }
        : { label: t.path.buy, buy: true };
    } else {
      next = node.volume.owned
        ? { label: t.path.toExam, node: { kind: "exam", volume: node.volume, topic: node.topic } }
        : { label: t.path.buy, buy: true };
    }
  }

  return (
    <div style={deckThemeVars(theme)} className={cn("flex min-h-dvh items-center justify-center bg-gradient-to-br px-6", deckThemeStyle(theme).finish)}>
      <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md space-y-5 text-center">
        <div className="flex justify-center gap-2" aria-label={`${stars}/3`}>
          {[1, 2, 3].map((value) => (
            <m.span
              key={value}
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.15 * value, type: "spring", stiffness: 260, damping: 14 }}
            >
              <Star className={cn("size-12", value <= stars ? "fill-amber-400 text-amber-400" : "text-neutral-300")} />
            </m.span>
          ))}
        </div>
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="leading-relaxed text-muted-foreground">
          {passed ? t.path.passedBody(correct, total) : t.path.failedBody(correct, total, passMark(total))}
        </p>
        {node.kind === "exam" && passed && (
          <p className="flex items-center justify-center gap-2 font-semibold text-amber-700">
            <Medal className="size-5" />{t.path.badgeEarned(node.topic.name)}
          </p>
        )}
        {saved === "saving" && <p className="text-xs text-muted-foreground">{t.path.saving}</p>}
        {saved && saved !== "saving" && !saved.ok && (
          <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{t.path.notSaved}</p>
        )}
        <div className="space-y-2">
          {!signedIn && (
            <Button size="lg" className="w-full rounded-full" onClick={onSignIn}>{t.path.signInToSave}</Button>
          )}
          {signedIn && next && (
            <Button
              size="lg"
              className="w-full rounded-full"
              disabled={saved === "saving"}
              onClick={() => (next.node ? onStart(next.node) : onBuy())}
            >
              {next.label}
            </Button>
          )}
          {!passed && (
            <Button size="lg" className="w-full rounded-full" onClick={onRetry}>{t.path.retry}</Button>
          )}
          {passed && stars < 3 && (
            <Button size="lg" variant="outline" className="w-full rounded-full" onClick={onRetry}>{t.path.retry}</Button>
          )}
          <button type="button" onClick={onBack} className={buttonVariants({ variant: "ghost", className: "w-full rounded-full" })}>
            {t.path.backToMap}
          </button>
        </div>
      </m.div>
    </div>
  );
}
