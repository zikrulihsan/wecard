import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, m, useReducedMotion, type Variants } from "framer-motion";
import { ChevronLeft, X } from "lucide-react";
import { CardDisplay } from "@/components/cards/card-display";
import { CardTimer } from "@/components/game/card-timer";
import { GameProgressBar } from "@/components/game/progress-bar";
import { Button } from "@/components/ui/button";
import { hasBackSide, skipsCover } from "@/lib/cards/formats";
import { deckThemeStyle, deckThemeVars } from "@/lib/deck-theme";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { CardTimerSettings, DeckLanguage, DeckTheme, GameCard } from "@flipcard/types";

// direction: 1 = maju, -1 = mundur — sama seperti layar main yang asli.
const cardVariants: Variants = {
  enter: (direction: number) => ({ opacity: 0, scale: 0.96, x: direction * 56 }),
  center: { opacity: 1, scale: 1, x: 0, transition: { duration: 0.22, ease: "easeOut" } },
  exit: (direction: number) => ({
    opacity: 0,
    scale: 0.96,
    x: direction * -300,
    transition: { duration: 0.2, ease: "easeIn" },
  }),
};

const noop = () => {};

/**
 * Layar main yang hidup di state lokal — untuk link main dan preview deck
 * premium. Sengaja tidak memakai `useGameStore`: store itu dipersist dan
 * milik sesi pemain yang sudah login. Begitu kartu habis, `renderDone`
 * menggambar layar selesainya dengan hasil kuis.
 */
export function LocalPlay({
  theme,
  language,
  cards: givenCards,
  badge,
  timer,
  quiz = false,
  onExit,
  renderDone,
}: {
  theme: DeckTheme;
  language: DeckLanguage;
  cards: GameCard[];
  /** Label kecil di pojok kanan atas, mis. nama pemain atau "Preview". */
  badge?: string;
  /** Timer per kartu; tanpa ini (atau 0 detik) main tanpa timer. */
  timer?: CardTimerSettings;
  /**
   * Mode latihan (jalur level): kartu langsung memberi warna benar/salah,
   * progres berupa titik per soal, ada hitungan benar beruntun, dan tidak
   * ada tombol mundur.
   */
  quiz?: boolean;
  onExit: () => void;
  renderDone: (results: Record<string, boolean>) => ReactNode;
}) {
  const t = useT();
  const reduceMotion = useReducedMotion();
  // Mode latihan: urutan soal dikocok tiap kali main, dibuka dengan animasi
  // tumpukan kartu yang dikocok lalu dibagikan.
  const [cards] = useState(() => (quiz ? shuffleCards(givenCards) : givenCards));
  const [dealt, setDealt] = useState(!quiz);
  const [index, setIndex] = useState(0);
  const [coverOpened, setRevealed] = useState(false);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [direction, setDirection] = useState(1);
  const style = deckThemeStyle(theme);

  if (index >= cards.length) return <>{renderDone(results)}</>;

  const card = cards[index];
  // Kartu berjawaban tidak bersampul — soalnya langsung tampil.
  const revealed = coverOpened || skipsCover(card.cardType);
  const awaitingAnswer = revealed && hasBackSide(card.cardType) && !answerRevealed;
  const goNext = () => {
    setDirection(1);
    setRevealed(false);
    setAnswerRevealed(false);
    setIndex((value) => value + 1);
  };
  const goPrevious = () => {
    if (index === 0) return;
    setDirection(-1);
    setRevealed(false);
    setAnswerRevealed(false);
    setIndex((value) => value - 1);
  };
  const exit = () => {
    if (confirm(t.game.confirmExit)) onExit();
  };
  const answered = results[card.id] !== undefined;
  // Benar beruntun: dihitung mundur dari soal yang terakhir dijawab.
  let combo = 0;
  for (let i = answered ? index : index - 1; i >= 0; i--) {
    if (results[cards[i].id] !== true) break;
    combo += 1;
  }

  return (
    <div
      style={deckThemeVars(theme)}
      className={cn("flex h-dvh min-h-[26rem] flex-col overflow-hidden bg-gradient-to-br", style.play)}
    >
      <header className="flex shrink-0 items-center gap-1 px-4 pt-3 pb-2">
        <Button variant="ghost" size="icon" onClick={exit} className="shrink-0 rounded-full" aria-label={t.common.exit}>
          <X className="size-5" />
        </Button>
        <div className="flex-1 px-2">
          {quiz && cards.length <= 20 ? (
            <QuizDots cards={cards} index={index} results={results} />
          ) : (
            <GameProgressBar current={index} total={cards.length} />
          )}
        </div>
        {quiz && combo >= 2 && (
          <m.span
            key={combo}
            initial={{ scale: 0.6 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 400, damping: 12 }}
            aria-label={t.game.combo(combo)}
            className="shrink-0 rounded-full bg-orange-500 px-2.5 py-1 text-xs font-bold text-white shadow"
          >
            🔥 {combo}
          </m.span>
        )}
        {timer && timer.seconds > 0 && (
          <CardTimer
            key={card.id}
            seconds={timer.seconds}
            running={revealed}
            onExpire={timer.autoAdvance ? goNext : noop}
          />
        )}
        {badge && (
          <span className="max-w-[8rem] shrink-0 truncate rounded-full bg-white/70 px-2.5 py-1 text-xs font-medium text-neutral-600">
            {badge}
          </span>
        )}
      </header>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        {!dealt && !reduceMotion ? (
          <DeckShuffle count={cards.length} cardClass={style.card} onDone={() => setDealt(true)} />
        ) : (
        <AnimatePresence initial={!quiz ? false : true} custom={direction}>
          <m.div
            key={card.id}
            custom={direction}
            variants={cardVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 flex items-center justify-center px-6 py-2"
          >
            <CardDisplay
              card={card}
              isRevealed={revealed}
              onFlip={() => setRevealed(true)}
              isAnswerRevealed={answerRevealed}
              onRevealAnswer={() => setAnswerRevealed(true)}
              language={language}
              result={results[card.id]}
              onResult={(correct) => setResults((value) => ({ ...value, [card.id]: correct }))}
              quizMode={quiz}
            />
          </m.div>
        </AnimatePresence>
        )}
      </div>

      <div className={cn("shrink-0 px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]", !dealt && !reduceMotion && "invisible")}>
        {quiz && revealed ? (
          answered || answerRevealed ? (
            <Button onClick={goNext} size="lg" className="w-full rounded-full">
              {index + 1 >= cards.length ? t.game.seeResult : t.game.quizNext}
            </Button>
          ) : (
            <Button onClick={() => setAnswerRevealed(true)} variant="ghost" size="lg" className="w-full rounded-full text-muted-foreground">
              {t.game.dontKnow}
            </Button>
          )
        ) : !revealed ? (
          <Button onClick={() => setRevealed(true)} size="lg" className="w-full rounded-full">
            {t.game.openCard}
          </Button>
        ) : (
          <div className="flex items-center gap-3">
            <Button
              onClick={goPrevious}
              disabled={index === 0}
              variant="outline"
              size="lg"
              className="rounded-full"
              aria-label={t.game.previousCard}
            >
              <ChevronLeft className="size-5" />
            </Button>
            {awaitingAnswer ? (
              <Button onClick={() => setAnswerRevealed(true)} size="lg" className="flex-1 rounded-full">
                {card.cardType === "opinion" ? t.game.showStance : t.game.showAnswer}
              </Button>
            ) : (
              <Button onClick={goNext} size="lg" className="flex-1 rounded-full">
                {t.game.nextCard}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function shuffleCards<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const DECK_CARDS = 14;
const CARD_EDGE = 6;
const SHUFFLE_SECONDS = 1.6;

/**
 * Pembuka mode latihan, kocokan riffle tampak samping: tumpukan kartu
 * (terlihat dari tepinya) dibelah dua, kedua belahan dimiringkan, lalu
 * kartunya jatuh selang-seling ke tengah dan dirapikan. Kartu teratas lalu
 * diangkat jadi soal pertama. Bisa dilewati dengan mengetuk; dilewati
 * otomatis kalau pemain memilih gerak minimal.
 */
function DeckShuffle({ count, cardClass, onDone }: { count: number; cardClass: string; onDone: () => void }) {
  const t = useT();
  const [phase, setPhase] = useState<"shuffle" | "deal">("shuffle");
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);
  useEffect(() => {
    const timer = setTimeout(() => setPhase("deal"), SHUFFLE_SECONDS * 1000 + 200);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (phase !== "deal") return;
    const timer = setTimeout(() => done.current(), 420);
    return () => clearTimeout(timer);
  }, [phase]);

  const half = DECK_CARDS / 2;
  return (
    <button
      type="button"
      onClick={onDone}
      aria-label={t.game.skipShuffle}
      className="absolute inset-0 flex flex-col items-center justify-center gap-8 px-6"
    >
      <div className="relative h-40 w-[min(80vw,20rem)]" aria-hidden>
        {Array.from({ length: DECK_CARDS }, (_, i) => {
          // i = urutan awal dari bawah. Belahan bawah ke kiri, atas ke kanan.
          const left = i < half;
          const side = left ? -1 : 1;
          const inPacket = left ? i : i - half;
          // Urutan akhir: kiri dan kanan bergantian jatuh, mulai dari kiri.
          const finalIndex = inPacket * 2 + (left ? 0 : 1);
          const start = -i * CARD_EDGE;
          const lifted = -inPacket * CARD_EDGE - 14;
          const end = -finalIndex * CARD_EDGE;
          const drop = 0.38 + (finalIndex / DECK_CARDS) * 0.42;
          const top = finalIndex === DECK_CARDS - 1;
          return (
            <m.div
              key={i}
              className={cn(
                "absolute bottom-6 left-[27%] h-[5px] w-[46%] rounded-[3px] border-b border-white/70 bg-gradient-to-r",
                cardClass
              )}
              style={{ zIndex: finalIndex, originX: left ? 1 : 0 }}
              initial={{ x: 0, y: start, rotate: 0, opacity: 1 }}
              animate={
                phase === "shuffle"
                  ? {
                      x: [0, side * 72, side * 72, 0, 0],
                      y: [start, lifted, lifted, end, end],
                      rotate: [0, side * -14, side * -14, 0, 0],
                    }
                  : top
                    ? { y: end - 56, scale: 1.15, opacity: 0 }
                    : { y: end + 16, opacity: 0 }
              }
              transition={
                phase === "shuffle"
                  ? { duration: SHUFFLE_SECONDS, ease: "easeInOut", times: [0, 0.26, drop, Math.min(drop + 0.1, 0.97), 1] }
                  : { duration: 0.38, ease: "easeIn" }
              }
            />
          );
        })}
      </div>
      <m.span
        className="flex flex-col items-center gap-0.5"
        animate={{ opacity: phase === "shuffle" ? 1 : 0 }}
      >
        <span className="text-lg font-bold text-neutral-800">{t.path.levelCards(count)}</span>
        <span className="text-sm font-medium text-muted-foreground">{t.game.shuffling}…</span>
      </m.span>
    </button>
  );
}

/** Progres mode latihan: satu titik per soal, hijau benar, merah salah. */
function QuizDots({
  cards,
  index,
  results,
}: {
  cards: GameCard[];
  index: number;
  results: Record<string, boolean>;
}) {
  const t = useT();
  return (
    <div>
      <p className="mb-1.5 text-xs text-muted-foreground">
        {t.game.progress(Math.min(index + 1, cards.length), cards.length)}
      </p>
      <div className="flex gap-1" aria-hidden>
        {cards.map((item, i) => {
          const result = results[item.id];
          return (
            <m.span
              key={item.id}
              initial={false}
              animate={{ scaleY: i === index ? 1.6 : 1 }}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors",
                result === true ? "bg-emerald-500"
                  : result === false ? "bg-rose-500"
                  : i === index ? "bg-neutral-500"
                  : "bg-neutral-200"
              )}
            />
          );
        })}
      </div>
    </div>
  );
}
