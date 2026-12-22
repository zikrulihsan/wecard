import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { m, useReducedMotion } from "framer-motion";
import { ChevronLeft, Crown, Layers, Lock, Medal, Play, RotateCcw, Star, Timer, Trophy, X } from "lucide-react";
import type { CardTimerSettings, GameCard } from "@flipcard/types";
import { LocalPlay } from "@/components/game/local-play";
import { scoreQuiz } from "@/components/game/quiz-score";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { Button, buttonVariants } from "@/components/ui/button";
import { CardLoader } from "@/components/ui/card-loader";
import { LoadError } from "@/components/ui/load-error";
import { OPTION_LETTERS } from "@/lib/cards/formats";
import { deckThemeStyle, deckThemeVars } from "@/lib/deck-theme";
import { useT } from "@/lib/i18n";
import {
  DAILY_GOAL,
  addPendingResult,
  clearPendingResults,
  readDailyStatus,
  readPendingResults,
  recordActivity,
  type DailyStatus,
} from "@/lib/path/activity";
import { useLevelTimer } from "@/lib/path/level-timer";
import practiceIndex from "@/content/latihan-per-jenis.json";
import {
  applyLocalResults,
  canAccessLevel,
  countStars,
  fetchDeckCards,
  fetchPathMap,
  fetchTopicCards,
  fetchTryoutCards,
  findNextStep,
  isExamUnlocked,
  isLevelUnlocked,
  isTryoutUnlocked,
  ownsAllVolumes,
  recordPathResult,
  saveLocalResults,
  type NextStep,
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
  TWO_STAR_PERCENT,
  passMark,
  pathStars,
  pickExamCards,
  pickTryoutCards,
} from "@/lib/path/rules";
import { useSignedIn } from "@/lib/supabase/use-signed-in";
import { cn } from "@/lib/utils";
import NotFound from "@/pages/not-found";

type LoadState = { status: "loading" | "error" | "ready"; map?: PathMap | null };
type Playing = {
  node: PathNode;
  cards: GameCard[];
  timer?: CardTimerSettings;
  attempt: number;
  /** Ulangi soal yang salah: tidak dinilai ke server, hanya latihan. */
  review?: boolean;
};
type Notice = { text: string; buy?: boolean };
type PracticeDeck = { slug: string; name: string; description: string; total: number; free: number };
type Practice = {
  volume: PathVolume;
  deck: PracticeDeck;
  cards: GameCard[];
  /** Semua kartu dek yang bisa dimainkan, untuk "Ulangi dek". */
  deckCards: GameCard[];
  attempt: number;
  /** Belum membeli: hanya soal gratis yang ikut. */
  sample: boolean;
  /** Ulangi soal yang salah. */
  review?: boolean;
};

/** Dek mode "Per jenis soal" (dibuat bank_build.py) untuk satu volume seri. */
function practiceDecks(seriesSlug: string, volume: PathVolume): PracticeDeck[] {
  if (practiceIndex.series !== seriesSlug) return [];
  return practiceIndex.volumes.find((item) => item.volume === volume.volume)?.decks ?? [];
}

/** Kira-kira 30 detik per soal di level biasa. */
const SECONDS_PER_LEVEL_CARD = 30;

/** "Latihan SKD CPNS · Vol. 1: TWK — Wawasan Kebangsaan" → "TWK". */
function volumeTabLabel(map: PathMap, volume: PathVolume) {
  const prefix = `${map.name} · `;
  const name = volume.name.startsWith(prefix) ? volume.name.slice(prefix.length) : volume.name;
  const afterVolume = name.replace(/^Vol\.\s*\d+:\s*/, "");
  return afterVolume.split(" — ")[0] || name;
}

/** Jawaban benar (atau terbaik, untuk soal berpoin) dalam bentuk teks. */
function answerText(card: GameCard) {
  const options = card.details?.options ?? [];
  const scores = card.details?.scores;
  const index = scores ? scores.indexOf(Math.max(...scores)) : card.details?.correctIndex ?? 0;
  return `${OPTION_LETTERS[index] ?? ""}. ${options[index] ?? card.details?.answer ?? ""}`;
}

function StarRow({ stars, className, size = "size-3" }: { stars: number; className?: string; size?: string }) {
  return (
    <span className={cn("flex items-center justify-center gap-0.5", className)} aria-hidden>
      {[1, 2, 3].map((value) => (
        <Star
          key={value}
          className={cn(size, value <= stars ? "fill-amber-400 text-amber-400" : "text-neutral-300")}
        />
      ))}
    </span>
  );
}

/** Lingkaran target harian: berapa soal hari ini dari target. */
function DailyRing({ status, className }: { status: DailyStatus; className?: string }) {
  const t = useT();
  const progress = Math.min(status.today / status.goal, 1);
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const done = status.today >= status.goal;
  return (
    <div className={cn("relative size-14 shrink-0", className)} role="img" aria-label={t.path.dailyGoal(status.today, status.goal)}>
      <svg viewBox="0 0 48 48" className="size-full -rotate-90">
        <circle cx="24" cy="24" r={radius} fill="none" strokeWidth="5" className="stroke-white/25" />
        <m.circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          className={done ? "stroke-amber-300" : "stroke-white"}
          strokeDasharray={circumference}
          initial={false}
          animate={{ strokeDashoffset: circumference * (1 - progress) }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center text-[11px] font-bold leading-none">
        {done ? "✓" : `${Math.min(status.today, status.goal)}/${status.goal}`}
      </span>
    </div>
  );
}

/**
 * Jalur level seri kuis, dibuka dari halaman seri. Tiap materi (volume) jadi
 * tab, tiap topik (section) berisi level 1..n lalu ujian bab, dan di bawahnya
 * tryout akhir. Level 1 tiap topik gratis, jadi tamu juga bisa mencoba —
 * hasilnya dititip di perangkat dan disimpan ke akun begitu ia masuk.
 * Tombol "Lanjutkan", target harian, dan hari beruntun membuat orang tahu
 * harus mulai dari mana dan punya alasan kembali besok.
 */
export default function PathPage() {
  const t = useT();
  const navigate = useNavigate();
  const { slug = "" } = useParams();
  const [searchParams] = useSearchParams();
  const signedIn = useSignedIn();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [reload, setReload] = useState(0);
  const [tab, setTab] = useState(() => Math.max(0, Number(searchParams.get("materi") ?? "1") - 1) || 0);
  const [playing, setPlaying] = useState<Playing | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"path" | "type">(() => (searchParams.get("mode") === "jenis" ? "type" : "path"));
  const [practice, setPractice] = useState<Practice | null>(null);
  const [levelTimer, setLevelTimer] = useLevelTimer();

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

  // Hasil yang dimainkan sebagai tamu disimpan ke akun begitu ia masuk.
  useEffect(() => {
    if (signedIn !== true || !state.map) return;
    const pending = readPendingResults(slug);
    if (pending.length === 0) return;
    let active = true;
    saveLocalResults(state.map, pending)
      .then((saved) => {
        clearPendingResults(slug);
        if (active && saved > 0) {
          setNotice({ text: t.path.guestSaved(saved) });
          refresh();
        }
      })
      .catch((cause) => console.error("[jalur] hasil tamu belum tersimpan", cause));
    return () => { active = false; };
  }, [signedIn, state.map, slug, refresh, t]);

  const start = useCallback(async (map: PathMap, node: PathNode) => {
    setBusy(true);
    setNotice(null);
    try {
      if (node.kind === "level") {
        const cards = await fetchTopicCards(node.topic.id, node.level.stage);
        if (cards.length === 0) throw new Error("tidak ada kartu");
        // Timer level pilihan pemain; kalau habis, soal dihitung salah dan pembahasan dibuka.
        setPlaying({ node, cards, timer: levelTimer ? { seconds: TRYOUT_SECONDS_PER_CARD, autoAdvance: false } : undefined, attempt: Date.now() });
      } else if (node.kind === "exam") {
        const cards = pickExamCards(await fetchTopicCards(node.topic.id));
        if (cards.length === 0) throw new Error("tidak ada kartu");
        // Ujian bab selalu berwaktu, setempo tryout dan SKD.
        setPlaying({ node, cards, timer: { seconds: TRYOUT_SECONDS_PER_CARD, autoAdvance: true }, attempt: Date.now() });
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
  }, [t, levelTimer]);

  const startPractice = useCallback(async (volume: PathVolume, deck: PracticeDeck) => {
    setBusy(true);
    setNotice(null);
    try {
      const cards = await fetchDeckCards(volume.id, deck.slug);
      if (cards.length === 0) {
        setNotice({ text: t.path.typeLocked, buy: true });
        return;
      }
      setPractice({
        volume,
        deck,
        cards,
        deckCards: cards,
        attempt: Date.now(),
        sample: !volume.owned && cards.length < deck.total,
      });
    } catch (cause) {
      console.error("[jalur] gagal membuka dek per jenis soal", cause);
      setNotice({ text: t.path.loadCardsError });
    } finally {
      setBusy(false);
    }
  }, [t]);

  if (state.status === "ready" && !state.map) return <NotFound />;

  // Tamu: tempelkan hasil yang dititip di perangkat supaya kemajuannya terlihat.
  const map = state.map && signedIn !== true ? applyLocalResults(state.map, readPendingResults(slug)) : state.map;
  const goBuy = () => navigate(`/seri/${slug}`);
  const goSignIn = () => navigate(`/login?redirect=${encodeURIComponent(`/seri/${slug}/jalur`)}`);

  if (practice && map) {
    const { volume, deck, cards, attempt, sample, review } = practice;
    return (
      <LocalPlay
        key={attempt}
        theme={volume.theme}
        language={map.language}
        cards={cards}
        badge={review ? t.path.reviewBadge : sample ? t.path.typeSampleBadge : deck.name}
        timer={levelTimer ? { seconds: TRYOUT_SECONDS_PER_CARD, autoAdvance: false } : undefined}
        quiz
        onExit={() => setPractice(null)}
        renderDone={(results) => (
          <PracticeDone
            seriesSlug={slug}
            practice={practice}
            results={results}
            onRetry={() => setPractice({ ...practice, cards: practice.deckCards, attempt: Date.now(), review: false })}
            onReview={(wrong) => setPractice({ ...practice, cards: wrong, attempt: Date.now(), review: true })}
            onBack={() => setPractice(null)}
            onBuy={goBuy}
          />
        )}
      />
    );
  }

  if (playing && map) {
    const { node, cards, timer, attempt, review } = playing;
    const theme = node.kind === "tryout" ? map.theme : node.volume.theme;
    const label = review ? t.path.reviewBadge
      : node.kind === "level" ? t.path.level(node.level.stage)
      : node.kind === "exam" ? t.path.exam : t.path.tryout;
    return (
      <LocalPlay
        key={attempt}
        theme={theme}
        language={map.language}
        cards={cards}
        badge={label}
        timer={timer}
        quiz
        onExit={() => setPlaying(null)}
        renderDone={(results) => review ? (
          <ReviewDone
            seriesSlug={slug}
            map={map}
            node={node}
            cards={cards}
            results={results}
            attempt={attempt}
            onBack={() => setPlaying(null)}
            onStart={(next) => start(map, next)}
            onBuy={goBuy}
          />
        ) : (
          <PathDone
            seriesSlug={slug}
            map={map}
            node={node}
            cards={cards}
            results={results}
            attempt={attempt}
            signedIn={signedIn === true}
            onSaved={refresh}
            onRetry={() => start(map, node)}
            onReview={(wrong) => setPlaying({ node, cards: wrong, attempt: Date.now(), review: true })}
            onBack={() => setPlaying(null)}
            onStart={(next) => start(map, next)}
            onSignIn={goSignIn}
            onBuy={goBuy}
          />
        )}
      />
    );
  }

  const volumeIndex = Math.min(tab, (map?.volumes.length ?? 1) - 1);
  const volume = map?.volumes[volumeIndex];
  const theme = map ? deckThemeStyle(map.theme) : null;
  const stars = map ? countStars(map) : null;
  const daily = readDailyStatus(slug);
  const nextStep = map ? findNextStep(map, volumeIndex) : null;
  const decks = volume ? practiceDecks(slug, volume) : [];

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
          state.status === "error" || !map || !theme || !volume || !stars || !nextStep ? (
            <LoadError title={t.path.notFound} onRetry={() => { setState({ status: "loading" }); refresh(); }} />
          ) : (
            <>
              <header className={cn("space-y-4 rounded-3xl bg-gradient-to-br p-5 text-white shadow-xl", theme.card)}>
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-widest text-white/80">{t.path.title}</p>
                    <h1 className="text-2xl font-bold leading-tight">{map.name}</h1>
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      <span className={cn("rounded-full px-2.5 py-0.5", daily.streak > 0 ? "bg-orange-500/90" : "bg-white/20")}>
                        🔥 {daily.streak > 0 ? t.path.streak(daily.streak) : t.path.streakStart}
                      </span>
                      <span className="flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5">
                        <Star className="size-3.5 fill-amber-300 text-amber-300" />{stars.earned}/{stars.max}
                      </span>
                    </div>
                  </div>
                  <DailyRing status={daily} />
                </div>
                <p className="text-sm leading-snug text-white/90">
                  {daily.atRisk ? t.path.streakAtRisk(daily.streak)
                    : daily.today >= daily.goal ? t.path.dailyDone
                    : t.path.dailyLeft(daily.goal - daily.today)}
                </p>
                <ContinueButton step={nextStep} fresh={stars.earned === 0} disabled={busy} onPlay={(node) => start(map, node)} onBuy={goBuy} />
              </header>

              {signedIn === false && (
                <Link
                  to={`/login?redirect=${encodeURIComponent(`/seri/${slug}/jalur`)}`}
                  className="block rounded-2xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
                >
                  {t.path.guestNote}
                </Link>
              )}

              <nav className="flex gap-2 overflow-x-auto" aria-label={t.premium.volumes}>
                {map.volumes.map((item, index) => {
                  const done = item.topics.reduce((sum, topic) => sum + topic.levels.filter((level) => level.passed).length, 0);
                  const total = item.topics.reduce((sum, topic) => sum + topic.levels.length, 0);
                  return (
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
                      <span className={cn("ml-1.5 text-xs font-medium", item.id === volume.id ? "text-white/60" : "text-neutral-400")}>
                        {done}/{total}
                      </span>
                    </button>
                  );
                })}
              </nav>

              {decks.length > 0 && (
                <div className="grid grid-cols-2 gap-1 rounded-full bg-white p-1 shadow-sm" role="tablist" aria-label={t.path.modeLabel}>
                  {(["path", "type"] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      role="tab"
                      aria-selected={mode === item}
                      onClick={() => setMode(item)}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold transition-colors",
                        mode === item ? "bg-neutral-900 text-white" : "text-neutral-600"
                      )}
                    >
                      {item === "path" ? <Medal className="size-4" /> : <Layers className="size-4" />}
                      {item === "path" ? t.path.modePath : t.path.modeType}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                role="switch"
                aria-checked={levelTimer}
                onClick={() => setLevelTimer(!levelTimer)}
                className="flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left shadow-sm"
              >
                <Timer className="size-5 shrink-0 text-neutral-500" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{t.path.timerTitle}</span>
                  <span className="block text-xs text-muted-foreground">{t.path.timerHint(TRYOUT_SECONDS_PER_CARD)}</span>
                </span>
                <span
                  aria-hidden
                  className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", levelTimer ? "bg-emerald-500" : "bg-neutral-200")}
                >
                  <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", levelTimer ? "left-[1.375rem]" : "left-0.5")} />
                </span>
              </button>

              {mode === "type" && decks.length > 0 ? (
                <section className="space-y-3">
                  <p className="text-sm leading-relaxed text-muted-foreground">{t.path.typeIntro}</p>
                  <ul className="space-y-3">
                    {decks.map((deck) => (
                      <li key={deck.slug}>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => startPractice(volume, deck)}
                          className="flex w-full items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-sm transition-transform active:scale-[0.99] disabled:opacity-60"
                        >
                          <span className="min-w-0 flex-1 space-y-1">
                            <span className="block font-semibold leading-snug">{deck.name}</span>
                            <span className="block text-xs leading-relaxed text-muted-foreground">{deck.description}</span>
                            <span className="block text-xs font-medium text-neutral-500">
                              {volume.owned ? t.path.typeCount(deck.total) : t.path.typeCountFree(deck.total, deck.free)}
                            </span>
                          </span>
                          {volume.owned || deck.free > 0
                            ? <Play className="size-5 shrink-0 text-primary" />
                            : <Lock className="size-5 shrink-0 text-neutral-400" />}
                        </button>
                      </li>
                    ))}
                  </ul>
                  {!volume.owned && (
                    <Link to={`/seri/${slug}`} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm shadow-sm">
                      <Crown className="size-5 shrink-0 text-amber-500" />
                      <span className="flex-1 text-muted-foreground">{t.path.typePaidNote}</span>
                      <span className="shrink-0 font-semibold text-primary">{t.path.buy}</span>
                    </Link>
                  )}
                </section>
              ) : (
                <>
                <section className="space-y-3">
                  {volume.topics.map((topic) => (
                    <TopicPath
                      key={topic.id}
                      volume={volume}
                      topic={topic}
                      disabled={busy}
                      highlight={nextStep.kind === "play" && nextStep.node.kind === "level" && nextStep.node.topic.id === topic.id ? nextStep.node.level.stage : null}
                      onLevel={(level) => openLevel(map, volume, topic, level)}
                      onExam={() => openExam(map, volume, topic)}
                    />
                  ))}
                </section>

                {!volume.owned && (
                  <Link to={`/seri/${slug}`} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm shadow-sm">
                    <Crown className="size-5 shrink-0 text-amber-500" />
                    <span className="flex-1 text-muted-foreground">{t.path.paidNote}</span>
                    <span className="shrink-0 font-semibold text-primary">{t.path.buy}</span>
                  </Link>
                )}

                <TryoutCard map={map} disabled={busy} onOpen={() => openTryout(map)} />
                </>
              )}

              <p className="text-center text-xs text-muted-foreground">{t.path.rules(PASS_PERCENT)}</p>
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

/** Tombol utama di peta: langsung ke langkah berikutnya, tanpa mencari. */
function ContinueButton({
  step,
  fresh,
  disabled,
  onPlay,
  onBuy,
}: {
  step: NextStep;
  /** Belum pernah lulus level apa pun: tombolnya "Mulai dari sini". */
  fresh: boolean;
  disabled: boolean;
  onPlay: (node: PathNode) => void;
  onBuy: () => void;
}) {
  const t = useT();
  if (step.kind === "done") {
    return <p className="rounded-2xl bg-white/20 px-4 py-3 text-center font-semibold">{t.path.allDone}</p>;
  }
  if (step.kind === "buy") {
    return (
      <button
        type="button"
        onClick={onBuy}
        className="flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left text-neutral-900 shadow-lg active:scale-[0.98]"
      >
        <Crown className="size-6 shrink-0 text-amber-500" />
        <span className="min-w-0 flex-1">
          <span className="block font-bold">{t.path.freeDoneTitle}</span>
          <span className="block text-xs text-neutral-500">{t.path.freeDoneHint}</span>
        </span>
      </button>
    );
  }
  const { node } = step;
  const title = node.kind === "level" ? `${node.topic.name} · ${t.path.level(node.level.stage)}`
    : node.kind === "exam" ? `${node.topic.name} · ${t.path.exam}` : t.path.tryout;
  const meta = node.kind === "level"
    ? t.path.levelMeta(node.level.cardTotal, Math.max(1, Math.round((node.level.cardTotal * SECONDS_PER_LEVEL_CARD) / 60)))
    : node.kind === "exam" ? t.path.examHint(Math.min(node.topic.exam.cardTotal, 15)) : "";
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onPlay(node)}
      className="flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left text-neutral-900 shadow-lg transition-transform active:scale-[0.98] disabled:opacity-70"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-white">
        <Play className="size-5 fill-white" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
          {fresh ? t.path.startHere : t.path.continue}
        </span>
        <span className="block truncate font-bold">
          {node.kind === "level" && <span aria-hidden>{node.topic.icon ?? "📘"} </span>}{title}
        </span>
        {meta && <span className="block text-xs text-neutral-500">{meta}</span>}
      </span>
    </button>
  );
}

function TopicPath({
  volume,
  topic,
  disabled,
  highlight,
  onLevel,
  onExam,
}: {
  volume: PathVolume;
  topic: PathTopic;
  disabled: boolean;
  /** Level yang jadi langkah berikutnya di seluruh jalur; hanya ia yang berdenyut. */
  highlight: number | null;
  onLevel: (level: PathLevel) => void;
  onExam: () => void;
}) {
  const t = useT();
  const theme = deckThemeStyle(volume.theme);
  const examOpen = volume.owned && isExamUnlocked(topic);
  const passedCount = topic.levels.filter((level) => level.passed).length;
  const reduceMotion = useReducedMotion();
  return (
    <article className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
      <header className="flex items-center gap-2">
        <span className="text-xl" aria-hidden>{topic.icon ?? "📘"}</span>
        <h2 className="flex-1 font-semibold leading-snug">{topic.name}</h2>
        {topic.exam.passed ? (
          <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
            <Medal className="size-3.5" />{t.path.examBadge}
          </span>
        ) : (
          <span className="text-xs font-medium text-muted-foreground">{passedCount}/{topic.levels.length}</span>
        )}
      </header>
      <ol className="relative flex items-start">
        {/* Garis jalur di belakang lingkaran level. */}
        <span aria-hidden className="absolute inset-x-[12.5%] top-6 h-1 rounded-full bg-neutral-100" />
        <span
          aria-hidden
          className={cn("absolute left-[12.5%] top-6 h-1 rounded-full bg-gradient-to-r transition-all", theme.card)}
          style={{ width: `${(Math.min(passedCount, topic.levels.length) / (topic.levels.length || 1)) * 75}%` }}
        />
        {topic.levels.map((level) => {
          const access = canAccessLevel(volume, level);
          const unlocked = access && isLevelUnlocked(topic, level);
          const current = unlocked && !level.passed;
          return (
            <li key={level.stage} className="relative flex flex-1 flex-col items-center gap-1">
              {/* Denyut dan label "Gratis" di luar tombol: tidak terpotong, tidak menimpa angka. */}
              <div className="relative size-12">
                {current && highlight === level.stage && !reduceMotion && (
                  <m.span
                    aria-hidden
                    className={cn("pointer-events-none absolute inset-0 rounded-full bg-gradient-to-br", theme.card)}
                    style={{ willChange: "transform, opacity" }}
                    // Mulai dari tak terlihat lalu muncul pelan sambil membesar:
                    // kalau langsung pekat di awal, tiap putaran terlihat seperti
                    // kilatan yang meloncat, terutama di iPhone.
                    initial={{ scale: 1, opacity: 0 }}
                    animate={{ scale: [1, 1.4], opacity: [0, 0.28, 0] }}
                    transition={{
                      scale: { duration: 2.4, repeat: Infinity, ease: [0.25, 0.1, 0.25, 1] },
                      opacity: { duration: 2.4, repeat: Infinity, times: [0, 0.3, 1], ease: "easeInOut" },
                    }}
                  />
                )}
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onLevel(level)}
                  aria-label={`${t.path.level(level.stage)} · ${t.path.levelCards(level.cardTotal)}${!access ? ` · ${t.path.lockedPaid}` : ""}`}
                  className={cn(
                    "relative flex size-12 items-center justify-center rounded-full text-base font-bold transition-transform active:scale-95",
                    (level.passed || current) && cn("bg-gradient-to-br shadow", theme.card),
                    level.passed && "text-white",
                    current && "p-[3px] text-neutral-900",
                    !unlocked && "bg-neutral-100 text-neutral-400"
                  )}
                >
                  {current ? (
                    <span className="flex size-full items-center justify-center rounded-full bg-white">{level.stage}</span>
                  ) : unlocked || level.passed ? level.stage : !access ? <Crown className="size-4 text-amber-500" /> : <Lock className="size-4" />}
                </button>
                {level.free && !volume.owned && (
                  <span className="pointer-events-none absolute -top-2 left-1/2 z-10 -translate-x-1/2 rounded-full bg-emerald-500 px-1.5 text-[10px] font-semibold leading-4 text-white ring-2 ring-white">
                    {t.path.free}
                  </span>
                )}
              </div>
              <StarRow stars={level.stars} />
              <span className="text-[11px] text-muted-foreground">{t.path.levelCards(level.cardTotal)}</span>
            </li>
          );
        })}
        <li className="relative flex flex-1 flex-col items-center gap-1">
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
            {examOpen || topic.exam.passed ? <Medal className="size-5" /> : !volume.owned ? <Crown className="size-4 text-amber-500" /> : <Lock className="size-4" />}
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

type ActivityOutcome = ReturnType<typeof recordActivity>;

/**
 * Catatan aktivitas per percobaan. Disimpan di luar komponen supaya render
 * ganda (StrictMode) tidak menghitung soal yang sama dua kali.
 */
const recordedAttempts = new Map<number, ActivityOutcome>();

function useActivityOnce(seriesSlug: string, attempt: number, answered: number, extra?: () => void) {
  const [outcome] = useState(() => {
    const known = recordedAttempts.get(attempt);
    if (known) return known;
    const result = recordActivity(seriesSlug, answered);
    recordedAttempts.set(attempt, result);
    extra?.();
    return result;
  });
  return outcome;
}

/** Target harian dan hari beruntun di layar selesai. */
function DailyProgress({ outcome }: { outcome: ActivityOutcome }) {
  const t = useT();
  const { before, after } = outcome;
  const reached = before.today < DAILY_GOAL && after.today >= DAILY_GOAL;
  const streakUp = after.streak > before.streak;
  const progress = Math.min(after.today / after.goal, 1);
  return (
    <m.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      className={cn("space-y-2 rounded-2xl px-4 py-3 text-left", reached ? "bg-amber-100" : "bg-white/70")}
    >
      <div className="flex items-center justify-between text-sm font-semibold">
        <span>{reached ? t.path.dailyReached : t.path.dailyGoal(after.today, after.goal)}</span>
        <span className="text-orange-600">🔥 {t.path.streak(after.streak)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-neutral-200">
        <m.div
          className="h-full origin-left rounded-full bg-gradient-to-r from-amber-400 to-orange-500"
          initial={{ scaleX: Math.min(before.today / before.goal, 1) }}
          animate={{ scaleX: progress }}
          transition={{ delay: 0.7, duration: 0.6, ease: "easeOut" }}
        />
      </div>
      {streakUp && <p className="text-xs text-neutral-600">{t.path.streakUp(after.streak)}</p>}
    </m.div>
  );
}

/** Daftar soal yang salah dengan jawaban benarnya, dan tombol ulangi. */
function WrongList({ wrong, onReview }: { wrong: GameCard[]; onReview: () => void }) {
  const t = useT();
  const shown = wrong.slice(0, 4);
  return (
    <div className="space-y-2 rounded-2xl bg-white/70 px-4 py-3 text-left">
      <p className="text-sm font-semibold">{t.path.wrongTitle(wrong.length)}</p>
      <ul className="space-y-2">
        {shown.map((card) => (
          <li key={card.id} className="text-xs leading-relaxed">
            <p className="line-clamp-2 text-neutral-500">{card.content}</p>
            <p className="font-semibold text-emerald-700">✓ {answerText(card)}</p>
          </li>
        ))}
      </ul>
      {wrong.length > shown.length && (
        <p className="text-xs text-muted-foreground">{t.path.wrongMore(wrong.length - shown.length)}</p>
      )}
      <Button variant="outline" className="w-full rounded-full" onClick={onReview}>
        <RotateCcw className="size-4" />{t.path.reviewWrong(wrong.length)}
      </Button>
    </div>
  );
}

function markExamPassed(map: PathMap, topicId: string): PathMap {
  return {
    ...map,
    volumes: map.volumes.map((volume) => ({
      ...volume,
      topics: volume.topics.map((topic) => topic.id === topicId
        ? { ...topic, exam: { ...topic.exam, passed: true, stars: Math.max(topic.exam.stars, 1) } }
        : topic),
    })),
  };
}

/** Langkah sesudah lulus: level berikutnya, topik gratis lain, ujian, atau beli. */
function nextAfterPass(map: PathMap, node: PathNode): { node?: PathNode; buy?: boolean } | null {
  if (node.kind === "level") {
    const following = node.topic.levels.find((level) => level.stage > node.level.stage);
    if (following && canAccessLevel(node.volume, following)) {
      return { node: { kind: "level", volume: node.volume, topic: node.topic, level: following } };
    }
    if (!following && node.volume.owned) {
      return { node: { kind: "exam", volume: node.volume, topic: node.topic } };
    }
  }
  if (node.kind === "tryout") return null;
  // Topik ini mentok (berbayar atau sudah habis): cari langkah terbuka lain.
  const passedMap = node.kind === "level"
    ? applyLocalResults(map, [{ sectionId: node.topic.id, stage: node.level.stage, correct: node.level.cardTotal, total: node.level.cardTotal }])
    : markExamPassed(map, node.topic.id);
  const step = findNextStep(passedMap);
  if (step.kind === "play") return { node: step.node };
  if (step.kind === "buy") return { buy: true };
  return null;
}

/** Layar selesai: skor, bintang, target harian, soal yang salah, langkah berikutnya. */
function PathDone({
  seriesSlug,
  map,
  node,
  cards,
  results,
  attempt,
  signedIn,
  onSaved,
  onRetry,
  onReview,
  onBack,
  onStart,
  onSignIn,
  onBuy,
}: {
  seriesSlug: string;
  map: PathMap;
  node: PathNode;
  cards: GameCard[];
  results: Record<string, boolean>;
  attempt: number;
  signedIn: boolean;
  onSaved: () => void;
  onRetry: () => void;
  onReview: (wrong: GameCard[]) => void;
  onBack: () => void;
  onStart: (node: PathNode) => void;
  onSignIn: () => void;
  onBuy: () => void;
}) {
  const t = useT();
  const { correct, total } = scoreQuiz(cards, results);
  const stars = pathStars(correct, total);
  const passed = stars >= 1;
  const wrong = cards.filter((card) => results[card.id] !== true);
  const answered = Object.keys(results).length;
  const activity = useActivityOnce(seriesSlug, attempt, answered, () => {
    // Tamu: titip hasil level di perangkat, disimpan ke akun setelah masuk.
    if (!signedIn && node.kind === "level" && total > 0) {
      addPendingResult(seriesSlug, { sectionId: node.topic.id, stage: node.level.stage, correct, total });
    }
  });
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
  const improved = node.kind === "level" && node.level.bestTotal !== null && stars > node.level.stars;

  const next = passed ? nextAfterPass(map, node) : null;
  const nextLabel = !next ? "" : next.buy ? t.path.unlockMore
    : next.node?.kind === "level" && node.kind === "level" && next.node.topic.id === node.topic.id ? t.path.nextLevel(next.node.level.stage)
    : next.node?.kind === "level" ? t.path.nextTopic(next.node.topic.name)
    : next.node?.kind === "exam" ? t.path.toExam
    : next.node?.kind === "tryout" ? t.path.toTryout : "";

  return (
    <div style={deckThemeVars(theme)} className={cn("flex min-h-dvh justify-center overflow-y-auto bg-gradient-to-br px-6 py-10", deckThemeStyle(theme).finish)}>
      <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="my-auto w-full max-w-md space-y-5 text-center">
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
        <div className="space-y-1">
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="text-5xl font-extrabold tabular-nums">
            {correct}<span className="text-2xl text-muted-foreground">/{total}</span>
          </p>
          <p className="leading-relaxed text-muted-foreground">
            {!passed ? t.path.failedBody(correct, total, passMark(total))
              : improved ? t.path.improved
              : stars >= 3 ? t.path.perfect
              : t.path.nextStarHint(Math.ceil(((stars === 1 ? TWO_STAR_PERCENT : 100) * total) / 100), stars + 1)}
          </p>
        </div>
        {node.kind === "exam" && passed && (
          <p className="flex items-center justify-center gap-2 font-semibold text-amber-700">
            <Medal className="size-5" />{t.path.badgeEarned(node.topic.name)}
          </p>
        )}

        <DailyProgress outcome={activity} />

        {saved === "saving" && <p className="text-xs text-muted-foreground">{t.path.saving}</p>}
        {saved && saved !== "saving" && !saved.ok && (
          <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{t.path.notSaved}</p>
        )}

        <div className="space-y-2">
          {!passed && (
            <Button size="lg" className="w-full rounded-full" onClick={onRetry}>{t.path.retry}</Button>
          )}
          {next && (
            <Button
              size="lg"
              className="w-full rounded-full"
              disabled={saved === "saving"}
              onClick={() => (next.node ? onStart(next.node) : onBuy())}
            >
              {nextLabel}
            </Button>
          )}
          {passed && stars < 3 && (
            <Button size="lg" variant="outline" className="w-full rounded-full" onClick={onRetry}>{t.path.retryForStars}</Button>
          )}
        </div>

        {wrong.length > 0 && <WrongList wrong={wrong} onReview={() => onReview(wrong)} />}

        {!signedIn && (
          <button
            type="button"
            onClick={onSignIn}
            className="w-full rounded-2xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
          >
            {t.path.guestSaveCta}
          </button>
        )}
        <button type="button" onClick={onBack} className={buttonVariants({ variant: "ghost", className: "w-full rounded-full" })}>
          {t.path.backToMap}
        </button>
      </m.div>
    </div>
  );
}

/** Selesai mengulang soal yang salah: tidak dinilai, cukup lihat hasilnya. */
function ReviewDone({
  seriesSlug,
  map,
  node,
  cards,
  results,
  attempt,
  onBack,
  onStart,
  onBuy,
}: {
  seriesSlug: string;
  map: PathMap;
  node: PathNode;
  cards: GameCard[];
  results: Record<string, boolean>;
  attempt: number;
  onBack: () => void;
  onStart: (node: PathNode) => void;
  onBuy: () => void;
}) {
  const t = useT();
  const { correct, total } = scoreQuiz(cards, results);
  const activity = useActivityOnce(seriesSlug, attempt, Object.keys(results).length);
  const step = findNextStep(map);
  const theme = node.kind === "tryout" ? map.theme : node.volume.theme;
  return (
    <div style={deckThemeVars(theme)} className={cn("flex min-h-dvh justify-center overflow-y-auto bg-gradient-to-br px-6 py-10", deckThemeStyle(theme).finish)}>
      <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="my-auto w-full max-w-md space-y-5 text-center">
        <div className="text-6xl">{correct === total ? "💪" : "📚"}</div>
        <h1 className="text-3xl font-bold">{correct === total ? t.path.reviewAllRight : t.path.reviewDone}</h1>
        <p className="text-muted-foreground">{t.path.reviewBody(correct, total)}</p>
        <DailyProgress outcome={activity} />
        <div className="space-y-2">
          {step.kind === "play" && (
            <Button size="lg" className="w-full rounded-full" onClick={() => onStart(step.node)}>{t.path.continue}</Button>
          )}
          {step.kind === "buy" && (
            <Button size="lg" className="w-full rounded-full" onClick={onBuy}>{t.path.unlockMore}</Button>
          )}
          <button type="button" onClick={onBack} className={buttonVariants({ variant: "ghost", className: "w-full rounded-full" })}>
            {t.path.backToMap}
          </button>
        </div>
      </m.div>
    </div>
  );
}

/** Akhir satu putaran mode "Per jenis soal": skor, soal yang salah, lalu ulangi atau kembali. */
function PracticeDone({
  seriesSlug,
  practice,
  results,
  onRetry,
  onReview,
  onBack,
  onBuy,
}: {
  seriesSlug: string;
  practice: Practice;
  results: Record<string, boolean>;
  onRetry: () => void;
  onReview: (wrong: GameCard[]) => void;
  onBack: () => void;
  onBuy: () => void;
}) {
  const t = useT();
  const { volume, deck, cards, attempt, sample, review } = practice;
  const { correct, total } = scoreQuiz(cards, results);
  const activity = useActivityOnce(seriesSlug, attempt, Object.keys(results).length);
  const wrong = cards.filter((card) => results[card.id] !== true);
  const good = total > 0 && correct / total >= PASS_PERCENT / 100;
  return (
    <div style={deckThemeVars(volume.theme)} className={cn("flex min-h-dvh justify-center overflow-y-auto bg-gradient-to-br px-6 py-10", deckThemeStyle(volume.theme).finish)}>
      <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="my-auto w-full max-w-md space-y-5 text-center">
        <div className="text-6xl">{correct === total ? "💪" : good ? "👍" : "📚"}</div>
        <div className="space-y-1">
          <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">{deck.name}</p>
          <p className="text-5xl font-extrabold tabular-nums">{correct}/{total}</p>
        </div>
        <p className="text-muted-foreground">{review ? t.path.reviewBody(correct, total) : t.path.typeDoneBody(correct, total)}</p>
        {sample && <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{t.path.typeSampleNote(cards.length, deck.total)}</p>}
        <DailyProgress outcome={activity} />
        {!review && wrong.length > 0 && <WrongList wrong={wrong} onReview={() => onReview(wrong)} />}
        <div className="space-y-2">
          {sample && (
            <Button size="lg" className="w-full rounded-full" onClick={onBuy}>{t.path.typeUnlock(deck.total)}</Button>
          )}
          <Button size="lg" variant={sample ? "outline" : "default"} className="w-full rounded-full" onClick={onRetry}>
            <RotateCcw className="size-4" />{t.path.typeRetry}
          </Button>
          <button type="button" onClick={onBack} className={buttonVariants({ variant: "ghost", className: "w-full rounded-full" })}>
            {t.path.typeBack}
          </button>
        </div>
      </m.div>
    </div>
  );
}
