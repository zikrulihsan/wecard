import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { X, ChevronLeft, SkipForward } from "lucide-react";
import { useGameStore } from "@/stores/game-store";
import { CardDisplay } from "@/components/cards/card-display";
import { Celebrate } from "@/components/game/celebrate";
import { CardTimer } from "@/components/game/card-timer";
import { CardStack, PlayCard, pileOffset, type CardMove } from "@/components/game/play-card";
import { PlayProgress } from "@/components/game/play-progress";
import { PlaySky } from "@/components/game/play-sky";
import { WonFan } from "@/components/game/won-fan";
import { DeckShuffle } from "@/components/game/deck-shuffle";
import { QuizScore, scoreQuiz } from "@/components/game/quiz-score";
import { SoundToggle } from "@/components/game/sound-toggle";
import { SessionSkeleton } from "@/components/game/session-skeleton";
import { ExitConfirm } from "@/components/game/exit-confirm";
import { Button } from "@/components/ui/button";
import { trackPlayComplete } from "@/lib/analytics";
import { hasBackSide, isAnswered, skipsCover } from "@/lib/cards/formats";
import { deckThemeStyle, deckThemeVars } from "@/lib/deck-theme";
import { isCalm } from "@/lib/game/atmosphere";
import { playWarmth } from "@/lib/game/warmth";
import { seriesCover, seriesIcon } from "@/lib/series-covers";
import { correctStreak } from "@/lib/game/streak";
import { playSound, prepareSounds } from "@/lib/game/sounds";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";
import type { DeckTheme, GameCard } from "@flipcard/types";

// Gerbang hidrasi: false saat SSR/hidrasi, true setelahnya — store zustand
// baru terisi dari localStorage di client, jadi render pertama harus netral.
const emptySubscribe = () => () => {};
const useMounted = () =>
  useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

const noop = () => {};

export default function SessionPage() {
  const t = useT();
  const navigate = useNavigate();
  const params = useParams();
  const deckId = params.deckId ?? "";

  const mounted = useMounted();
  // Cara kartu berpindah. Di-set bersamaan dengan aksi store di handler yang
  // sama, jadi keduanya ter-batch dalam satu render.
  const [move, setMove] = useState<CardMove>({ direction: 1 });
  /** Kartu yang jawabannya sudah diketuk tapi belum ketahuan benar atau salah. */
  const [pickingId, setPickingId] = useState<string | null>(null);
  const [clockHost, setClockHost] = useState<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pileRef = useRef<HTMLSpanElement>(null);
  useEffect(() => { prepareSounds(); }, []);

  const {
    cards,
    currentIndex,
    isCardRevealed: coverOpened,
    isAnswerRevealed,
    results,
    isActive,
    deckId: storedDeckId,
    deckTheme,
    deckLanguage,
    seriesSlug,
    timer,
    revealCard,
    revealAnswer,
    recordResult,
    nextCard,
    previousCard,
    skipCard,
    endSession,
  } = useGameStore();

  // Pembuka kocok kartu, sama seperti jalur level: hanya saat sesi baru
  // dimulai (kartu pertama, belum dibuka, belum ada hasil). Sesi yang
  // dilanjutkan langsung ke kartunya. "pending" = belum diputuskan karena
  // store baru terisi dari localStorage setelah mount.
  const reduceMotion = useReducedMotion();
  const [intro, setIntro] = useState<"pending" | "show" | "dealt" | "done">("pending");
  // Diputuskan sekali, saat render pertama setelah store terisi (setState
  // ketika render, dijaga kondisi, supaya tidak ada render kosong tambahan).
  if (intro === "pending" && mounted && isActive) {
    const fresh = currentIndex === 0 && !coverOpened && Object.keys(results).length === 0;
    setIntro(fresh && !reduceMotion ? "show" : "done");
  }
  // Ketukan yang menyusul geseran (atau ketukan ganda) jangan sampai
  // melompati dua kartu sekaligus.
  const lastAdvanceRef = useRef(0);
  const [confirmingExit, setConfirmingExit] = useState(false);

  // Redirect if no active session or wrong deck
  useEffect(() => {
    if (!mounted) return;
    if (!isActive || storedDeckId !== deckId || cards.length === 0) {
      navigate(`/play/${deckId}`, { replace: true });
    }
  }, [mounted, isActive, storedDeckId, deckId, cards.length, navigate]);

  if (!mounted || !isActive || cards.length === 0) {
    // Kerangka yang sama dengan layar mainnya, bukan teks "Memuat..." —
    // supaya pergantian ke kartu asli tidak terasa seperti layar berganti.
    // Sebelum hidrasi selesai, tema dari store belum boleh dipakai: HTML
    // server tidak mengenalnya dan hasilnya jadi mismatch.
    return <SessionSkeleton theme={mounted ? deckTheme : undefined} />;
  }

  const isComplete = currentIndex >= cards.length;
  const currentCard = cards[currentIndex];

  if (isComplete) {
    return (
      <CompletionScreen
        deckId={deckId}
        deckTheme={deckTheme}
        cards={cards}
        results={results}
        seriesSlug={seriesSlug}
        onEnd={endSession}
      />
    );
  }

  const theme = deckThemeStyle(deckTheme);
  // Kartu berjawaban tidak bersampul — soalnya langsung tampil.
  const isCardRevealed = coverOpened || skipsCover(currentCard.cardType);
  const awaitingAnswer =
    isCardRevealed && hasBackSide(currentCard.cardType) && !isAnswerRevealed;

  const goNext = () => {
    const now = Date.now();
    if (now - lastAdvanceRef.current < 400) return;
    lastAdvanceRef.current = now;
    const pile = results[currentCard.id] === true ? pileOffset(stageRef.current, pileRef.current) : undefined;
    playSound(pile ? "collect" : "slide");
    setMove({ direction: 1, pile, still: Boolean(reduceMotion) });
    nextCard();
  };
  const dealing = intro === "pending" || intro === "show";
  // Kartu sudah selesai dibaca: ketuk di luar kartu untuk lanjut.
  const canTapAdvance = !dealing && isCardRevealed && !awaitingAnswer;
  const tapOutside = () => {
    if (canTapAdvance) goNext();
  };
  const picking = pickingId === currentCard.id && results[currentCard.id] === undefined;
  const cover = seriesCover(seriesSlug ?? "");
  const answeredIndex = results[currentCard.id] !== undefined ? currentIndex : currentIndex - 1;

  const goPrevious = () => {
    // Klik yang menyusul geseran ke kanan jangan langsung maju lagi.
    lastAdvanceRef.current = Date.now();
    playSound("slide");
    setMove({ direction: -1, still: Boolean(reduceMotion) });
    previousCard();
  };

  const goSkip = () => {
    playSound("slide");
    setMove({ direction: 1, still: Boolean(reduceMotion) });
    skipCard();
  };

  const leave = () => {
    endSession();
    navigate(`/play/${deckId}`);
  };
  // Belum ada yang dimainkan: langsung keluar tanpa bertanya. Selain itu
  // tanya lewat lembar di dalam aplikasi (bukan window.confirm, yang sering
  // ditelan browser di dalam aplikasi chat sehingga tombol X terasa mati).
  const handleExit = () => {
    if (currentIndex === 0 && !coverOpened && Object.keys(results).length === 0) leave();
    else setConfirmingExit(true);
  };

  return (
    // Layar main memenuhi layar (tanpa bottom nav, seperti jalur level):
    // tinggi dikunci ke viewport yang benar-benar terlihat supaya tidak
    // ikut ter-scroll.
    <div
      style={deckThemeVars(deckTheme)}
      className={cn(
        "relative flex flex-col h-dvh min-h-[26rem] overflow-hidden bg-gradient-to-br",
        theme.play
      )}
    >
      {/* Header */}
      <PlaySky
        seriesSlug={seriesSlug}
        cardClass={theme.card}
        warmth={playWarmth(cards, currentIndex, results)}
        won={cards.filter((card) => results[card.id] === true).length}
        clockRef={setClockHost}
      />
      <header className="relative z-20 shrink-0 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-1.5">
        <Button
          variant="ghost"
          size="icon"
          onClick={handleExit}
          className="rounded-full shrink-0 bg-white/80"
          aria-label={t.common.exit}
        >
          <X className="size-5" />
        </Button>
        <span className="mr-auto shrink-0 rounded-full bg-white/80 px-2.5 py-1.5 text-xs font-medium tabular-nums text-neutral-700">
          {t.game.progress(currentIndex + 1, cards.length)}
        </span>
        {timer.seconds > 0 && (
          <CardTimer
            key={currentCard.id}
            seconds={timer.seconds}
            // Berhenti begitu soal dijawab atau dibuka jawabannya.
            clockHost={clockHost}
            running={!dealing && isCardRevealed && !picking && !isAnswered(currentCard.cardType, isAnswerRevealed, results[currentCard.id])}
            onExpire={timer.autoAdvance ? goNext : noop}
          />
        )}
        <SoundToggle />
        </div>
        <PlayProgress
          cards={cards}
          index={currentIndex}
          results={results}
          streak={correctStreak(cards, results, answeredIndex)}
          seriesSlug={seriesSlug}
          pileRef={pileRef}
        />
      </header>

      {/* Card area — kedua kartu absolut sejak awal, jadi kartu masuk dan
          keluar tidak pernah saling mendorong lewat layout. */}
      <div ref={stageRef} className="relative z-10 flex-1 min-h-0">
        {intro === "show" ? (
          <DeckShuffle label={t.game.deckCards(cards.length)} cardClass={theme.card} art={cover?.image} onDone={() => setIntro("dealt")} />
        ) : intro !== "pending" && (
        <>
        <CardStack remaining={cards.length - currentIndex - 1} quizMode={false} art={cover?.image} cardClass={theme.card} />
        {/* Sesudah kocokan, kartu pertama sudah mendarat di tempatnya, jadi
            muncul tanpa animasi masuk lagi. */}
        <AnimatePresence initial={intro !== "dealt"} custom={move}>
          <PlayCard
            key={currentCard.id}
            move={move}
            canAdvance={isCardRevealed && !picking}
            canGoBack={isCardRevealed && !picking && currentIndex > 0}
            onAdvance={goNext}
            onBack={goPrevious}
            onTapOutside={tapOutside}
          >
            <CardDisplay
              card={currentCard}
              isRevealed={isCardRevealed}
              onFlip={() => !isCardRevealed && revealCard()}
              isAnswerRevealed={isAnswerRevealed}
              onRevealAnswer={revealAnswer}
              result={results[currentCard.id]}
              onResult={(correct) => recordResult(currentCard.id, correct)}
              language={deckLanguage}
              live={{ cardClass: theme.card, art: cover?.image, strip: cover?.banner, calm: isCalm(seriesSlug) }}
              dealIn={currentIndex > 0 && move.direction > 0}
              onPicking={() => setPickingId(currentCard.id)}
              streak={correctStreak(cards, results, currentIndex - 1)}
            />
          </PlayCard>
        </AnimatePresence>
        </>
        )}
      </div>

      {/* Action buttons — area kosongnya juga termasuk "di luar kartu". */}
      <div onClick={(event) => { if (event.target === event.currentTarget) tapOutside(); }} className={cn("relative z-10 shrink-0 px-6 pt-1 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-2", dealing && "invisible")}>
        {!isCardRevealed ? (
          <Button
            onClick={revealCard}
            size="lg"
            className="w-full rounded-full"
          >
            {t.game.openCard}
          </Button>
        ) : (
          <div className="flex items-center gap-3">
            <Button
              onClick={goPrevious}
              disabled={currentIndex === 0}
              variant="outline"
              size="lg"
              className="rounded-full"
              aria-label={t.game.previousCard}
            >
              <ChevronLeft className="size-5" />
            </Button>
            {awaitingAnswer ? (
              <Button
                onClick={revealAnswer}
                disabled={picking}
                size="lg"
                className="flex-1 rounded-full"
              >
                {currentCard.cardType === "opinion" ? t.game.showStance : t.game.showAnswer}
              </Button>
            ) : (
              <Button
                onClick={goNext}
                size="lg"
                className="flex-1 rounded-full"
              >
                {t.game.nextCard}
              </Button>
            )}
            <Button
              onClick={goSkip}
              variant="outline"
              size="lg"
              className="rounded-full"
              aria-label={t.game.skip}
            >
              <SkipForward className="size-5" />
            </Button>
          </div>
        )}
        {/* Selalu di-render agar tinggi area tombol konstan — kalau muncul
            hanya saat revealed, kartu ikut bergeser di tengah animasi flip. */}
        <p
          aria-hidden={!isCardRevealed}
          className={`text-center text-xs text-neutral-700 transition-opacity duration-200 ${
            isCardRevealed ? "opacity-100" : "opacity-0"
          }`}
        >
          {t.game.tapSwipeHint}
        </p>
      </div>
      <ExitConfirm open={confirmingExit} onCancel={() => setConfirmingExit(false)} onConfirm={leave} />
    </div>
  );
}

function CompletionScreen({
  deckId,
  deckTheme,
  cards,
  results,
  seriesSlug,
  onEnd,
}: {
  deckId: string;
  deckTheme: DeckTheme;
  cards: GameCard[];
  results: Record<string, boolean>;
  seriesSlug?: string;
  onEnd: () => void;
}) {
  const t = useT();
  const score = scoreQuiz(cards, results);
  useEffect(() => { trackPlayComplete(); }, []);

  const navigate = useNavigate();

  const handleFinish = () => {
    onEnd();
    navigate(`/play/${deckId}`);
  };

  const handleAgain = () => {
    onEnd();
    navigate(`/play/${deckId}`);
  };

  return (
    <div
      style={deckThemeVars(deckTheme)}
      className={cn(
        "flex min-h-dvh items-center justify-center px-6 bg-gradient-to-br",
        deckThemeStyle(deckTheme).finish
      )}
    >
      <Celebrate cards={cards} results={results} seriesSlug={seriesSlug} />
      <m.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md text-center space-y-6"
      >
        <WonFan cards={cards} results={results} seriesSlug={seriesSlug} theme={deckTheme} fallback={<div className="text-7xl">{seriesIcon(seriesSlug)}</div>} />
        <h1 className="text-3xl font-bold">{t.game.done}</h1>
        {score.total > 0 ? (
          <QuizScore {...score} />
        ) : (
          <p className="text-muted-foreground leading-relaxed">
            {t.game.doneTalk}
          </p>
        )}
        <div className="space-y-2">
          <Button
            onClick={handleAgain}
            size="lg"
            className="w-full rounded-full"
          >
            {t.game.playAgain}
          </Button>
          <Button
            onClick={handleFinish}
            variant="outline"
            size="lg"
            className="w-full rounded-full"
          >
            {t.game.backToDeck}
          </Button>
        </div>
      </m.div>
    </div>
  );
}
