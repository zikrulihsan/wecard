import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AnimatePresence,
  m,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type PanInfo,
  type Variants,
} from "framer-motion";
import { X, ChevronLeft, SkipForward } from "lucide-react";
import { useGameStore } from "@/stores/game-store";
import { CardDisplay } from "@/components/cards/card-display";
import { Celebrate } from "@/components/game/celebrate";
import { CardTimer } from "@/components/game/card-timer";
import { GameProgressBar } from "@/components/game/progress-bar";
import { DeckShuffle } from "@/components/game/deck-shuffle";
import { QuizScore, scoreQuiz } from "@/components/game/quiz-score";
import { SoundToggle } from "@/components/game/sound-toggle";
import { SessionSkeleton } from "@/components/game/session-skeleton";
import { ExitConfirm } from "@/components/game/exit-confirm";
import { Button } from "@/components/ui/button";
import { trackPlayComplete } from "@/lib/analytics";
import { hasBackSide, isAnswered, skipsCover } from "@/lib/cards/formats";
import { deckThemeStyle, deckThemeVars } from "@/lib/deck-theme";
import { seriesIcon } from "@/lib/series-covers";
import { correctStreak } from "@/lib/game/streak";
import { playSound } from "@/lib/game/sounds";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";
import type { DeckLanguage, DeckTheme, GameCard } from "@flipcard/types";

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

// direction: 1 = maju (kartu baru masuk dari kanan), -1 = mundur (dari kiri).
// Jarak masuk sengaja pendek (56px) — kartu baru lebih banyak muncul lewat
// fade + scale daripada meluncur jauh, jadi tidak terbaca "melompat".
const cardVariants: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    scale: 0.96,
    x: direction * 56,
  }),
  center: {
    opacity: 1,
    scale: 1,
    x: 0,
    transition: {
      x: { type: "spring", stiffness: 420, damping: 38, mass: 0.7 },
      opacity: { duration: 0.16, ease: "easeOut" },
      scale: { duration: 0.22, ease: "easeOut" },
    },
  },
  exit: (direction: number) => ({
    opacity: 0,
    scale: 0.96,
    x: direction * -300,
    transition: {
      x: { duration: 0.2, ease: [0.4, 0, 1, 1] },
      opacity: { duration: 0.14, ease: "easeIn" },
      scale: { duration: 0.2 },
    },
  }),
};

export default function SessionPage() {
  const t = useT();
  const navigate = useNavigate();
  const params = useParams();
  const deckId = params.deckId ?? "";

  const mounted = useMounted();
  // Arah navigasi: 1 = maju, -1 = mundur. Di-set bersamaan dengan aksi store
  // di handler yang sama, jadi keduanya ter-batch dalam satu render.
  const [direction, setDirection] = useState(1);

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
    playSound("slide");
    setDirection(1);
    nextCard();
  };
  const dealing = intro === "pending" || intro === "show";
  // Kartu sudah selesai dibaca: ketuk di luar kartu untuk lanjut.
  const canTapAdvance = !dealing && isCardRevealed && !awaitingAnswer;
  const tapOutside = (event: { target: EventTarget; currentTarget: EventTarget }) => {
    if (canTapAdvance && event.target === event.currentTarget) goNext();
  };

  const goPrevious = () => {
    // Klik yang menyusul geseran ke kanan jangan langsung maju lagi.
    lastAdvanceRef.current = Date.now();
    playSound("slide");
    setDirection(-1);
    previousCard();
  };

  const goSkip = () => {
    playSound("slide");
    setDirection(1);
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
        "flex flex-col h-dvh min-h-[26rem] overflow-hidden bg-gradient-to-br",
        theme.play
      )}
    >
      {/* Header */}
      <header className="relative z-20 shrink-0 flex items-center gap-1 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={handleExit}
          className="rounded-full shrink-0"
          aria-label={t.common.exit}
        >
          <X className="size-5" />
        </Button>
        <div className="flex-1 px-2">
          <GameProgressBar current={currentIndex} total={cards.length} />
        </div>
        {timer.seconds > 0 && (
          <CardTimer
            key={currentCard.id}
            seconds={timer.seconds}
            // Berhenti begitu soal dijawab atau dibuka jawabannya.
            running={!dealing && isCardRevealed && !isAnswered(currentCard.cardType, isAnswerRevealed, results[currentCard.id])}
            onExpire={timer.autoAdvance ? goNext : noop}
          />
        )}
        <SoundToggle />
      </header>

      {/* Card area — kedua kartu absolut sejak awal, jadi kartu masuk dan
          keluar tidak pernah saling mendorong lewat layout. */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        {intro === "show" ? (
          <DeckShuffle label={t.game.deckCards(cards.length)} cardClass={theme.card} onDone={() => setIntro("dealt")} />
        ) : intro !== "pending" && (
        // Sesudah kocokan, kartu pertama sudah mendarat di tempatnya, jadi
        // muncul tanpa animasi masuk lagi.
        <AnimatePresence initial={intro !== "dealt"} custom={direction}>
          <SwipeableCard
            key={currentCard.id}
            card={currentCard}
            direction={direction}
            isRevealed={isCardRevealed}
            isAnswerRevealed={isAnswerRevealed}
            result={results[currentCard.id]}
            canGoBack={currentIndex > 0}
            onFlip={revealCard}
            onRevealAnswer={revealAnswer}
            onResult={(correct) => recordResult(currentCard.id, correct)}
            onNext={goNext}
            onPrevious={goPrevious}
            onTapOutside={tapOutside}
            language={deckLanguage}
            streak={correctStreak(cards, results, currentIndex - 1)}
          />
        </AnimatePresence>
        )}
      </div>

      {/* Action buttons — area kosongnya juga termasuk "di luar kartu". */}
      <div onClick={tapOutside} className={cn("shrink-0 px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-2", dealing && "invisible")}>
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
          className={`text-center text-xs text-muted-foreground transition-opacity duration-200 ${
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

function SwipeableCard({
  card,
  direction,
  isRevealed,
  isAnswerRevealed,
  result,
  canGoBack,
  onFlip,
  onRevealAnswer,
  onResult,
  onNext,
  onPrevious,
  onTapOutside,
  language,
  streak,
}: {
  card: GameCard;
  direction: number;
  isRevealed: boolean;
  isAnswerRevealed: boolean;
  result: boolean | undefined;
  canGoBack: boolean;
  onFlip: () => void;
  onRevealAnswer: () => void;
  onResult: (correct: boolean) => void;
  onNext: () => void;
  onPrevious: () => void;
  onTapOutside: (event: { target: EventTarget; currentTarget: EventTarget }) => void;
  language: DeckLanguage;
  streak: number;
}) {
  // Drag menulis langsung ke motion value — tidak ada setState per frame,
  // React tidak re-render selama jari bergerak.
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 240], [-7, 7]);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    // Gabungkan jarak + kecepatan supaya flick pendek tapi cepat tetap dihitung.
    const swipe = info.offset.x + info.velocity.x * 0.2;
    if (swipe < -140) {
      onNext();
    } else if (swipe > 140 && canGoBack) {
      onPrevious();
    }
  };

  return (
    <m.div
      drag={isRevealed ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.5}
      dragMomentum={false}
      onDragEnd={handleDragEnd}
      onClick={onTapOutside}
      style={{ x, rotate, willChange: "transform, opacity" }}
      custom={direction}
      variants={cardVariants}
      initial="enter"
      animate="center"
      exit="exit"
      className="absolute inset-0 flex items-center justify-center px-6 py-2"
    >
      <CardDisplay
        card={card}
        isRevealed={isRevealed}
        onFlip={() => !isRevealed && onFlip()}
        isAnswerRevealed={isAnswerRevealed}
        onRevealAnswer={onRevealAnswer}
        result={result}
        onResult={onResult}
        language={language}
        sounds
        streak={streak}
      />
    </m.div>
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
        <div className="text-7xl">{seriesIcon(seriesSlug)}</div>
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
