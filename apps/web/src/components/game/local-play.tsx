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
import { useLockPageBounce } from "@/lib/game/use-lock-page-bounce";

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
  useLockPageBounce();
  const [coverOpened, setRevealed] = useState(false);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [direction, setDirection] = useState(1);
  // Ketukan yang menyusul geseran (atau ketukan ganda) jangan sampai
  // melompati dua kartu sekaligus.
  const lastAdvanceRef = useRef(0);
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
  // Mode latihan: begitu pembahasan tampil, ketuk di luar kartu atau geser
  // kartunya ke kiri untuk lanjut, tanpa harus mencari tombol di bawah.
  // Ketukan di dalam kartu sengaja tidak memindahkan apa-apa, supaya pemain
  // bisa membaca dan menggulir pembahasan dengan tenang.
  const canAdvance = quiz && dealt && revealed && answerRevealed;
  const advance = () => {
    const now = Date.now();
    if (now - lastAdvanceRef.current < 400) return;
    lastAdvanceRef.current = now;
    goNext();
  };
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
            // Mode latihan: waktu berhenti begitu soal dijawab atau dibuka
            // pembahasannya, dan tidak berjalan selama kartu dikocok.
            running={quiz ? dealt && revealed && !answered && !answerRevealed : revealed}
            controls={!quiz}
            onExpire={
              timer.autoAdvance ? goNext
              : quiz ? () => {
                  // Waktu habis tanpa jawaban: dihitung salah, pembahasan dibuka.
                  setResults((value) => ({ ...value, [card.id]: false }));
                  setAnswerRevealed(true);
                }
              : noop
            }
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
            drag={canAdvance ? "x" : false}
            dragSnapToOrigin
            dragElastic={{ left: 0.7, right: 0.15 }}
            dragConstraints={{ left: 0, right: 0 }}
            dragDirectionLock
            // Kartu sedikit miring saat ditarik, seperti kartu sungguhan.
            whileDrag={{ scale: 0.98, rotate: -2 }}
            onDragEnd={(_, info) => {
              if (info.offset.x < -70 || info.velocity.x < -450) advance();
            }}
            onClick={(event) => {
              if (canAdvance && event.target === event.currentTarget) advance();
            }}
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

      <div
        // Area kosong di sekitar tombol juga termasuk "di luar kartu".
        onClick={(event) => {
          if (canAdvance && event.target === event.currentTarget) advance();
        }}
        className={cn("shrink-0 px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]", !dealt && !reduceMotion && "invisible")}
      >
        {quiz && revealed ? (
          answered || answerRevealed ? (
            <>
              <Button onClick={advance} size="lg" className="w-full rounded-full">
                {index + 1 >= cards.length ? t.game.seeResult : t.game.quizNext}
              </Button>
              {canAdvance && index < 2 && (
                <p className="mt-2 text-center text-xs text-muted-foreground">{t.game.quizSwipeHint}</p>
              )}
            </>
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

const DECK_CARDS = 8;
/** Tiap potongan: berapa kartu dari bawah yang ditarik, dan ke sisi mana. */
const CUTS: { from: number; take: number; side: 1 | -1 }[] = [
  { from: 0, take: 3, side: 1 },
  { from: 1, take: 3, side: -1 },
  { from: 0, take: 4, side: 1 },
];
const PULL_MS = 240;
const LIFT_MS = 170;
const BACK_MS = 190;

/**
 * Pembuka mode latihan: kocokan potong seperti bandar kartu. Tumpukan
 * terlihat dari depan; segepok kartu dari bawah ditarik ke samping, naik ke
 * atas tumpukan, lalu dirapikan lagi, tiga kali bergantian kiri-kanan.
 * Setelah itu kartu teratas diangkat dan dibalik jadi soal pertama. Bisa
 * dilewati dengan mengetuk; dilewati otomatis kalau pemain memilih gerak
 * minimal.
 */
function DeckShuffle({ count, cardClass, onDone }: { count: number; cardClass: string; onDone: () => void }) {
  const t = useT();
  const [order, setOrder] = useState(() => Array.from({ length: DECK_CARDS }, (_, i) => i));
  const orderRef = useRef(order);
  const [pulled, setPulled] = useState<{ ids: number[]; side: 1 | -1 } | null>(null);
  const [dealing, setDealing] = useState(false);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = 250;
    for (const cut of CUTS) {
      timers.push(setTimeout(() => {
        setPulled({ ids: orderRef.current.slice(cut.from, cut.from + cut.take), side: cut.side });
      }, at));
      at += PULL_MS;
      // Gepok yang ditarik pindah ke atas tumpukan selagi masih di samping.
      timers.push(setTimeout(() => {
        const current = orderRef.current;
        const ids = current.slice(cut.from, cut.from + cut.take);
        orderRef.current = [...current.filter((id) => !ids.includes(id)), ...ids];
        setOrder(orderRef.current);
      }, at));
      at += LIFT_MS;
      timers.push(setTimeout(() => setPulled(null), at));
      at += BACK_MS;
    }
    timers.push(setTimeout(() => setDealing(true), at + 120));
    timers.push(setTimeout(() => done.current(), at + 120 + 420));
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <button
      type="button"
      onClick={onDone}
      aria-label={t.game.skipShuffle}
      className="absolute inset-0 flex flex-col items-center justify-center gap-8 px-6"
      style={{ perspective: 900 }}
    >
      <div className="relative aspect-[3/4] w-[min(52vw,12.5rem)]" aria-hidden>
        {order.map((id, position) => {
          const out = pulled?.ids.includes(id) ?? false;
          const side = pulled?.side ?? 1;
          const top = position === order.length - 1;
          return (
            <m.div
              key={id}
              className={cn(
                "absolute inset-0 overflow-hidden rounded-2xl border-[3px] border-white bg-gradient-to-br shadow-md",
                cardClass
              )}
              style={{ zIndex: position }}
              initial={false}
              animate={
                dealing
                  ? top
                    ? { x: 0, y: -24, scale: 1.12, rotateY: 90, opacity: 0, rotate: 0 }
                    : { x: 0, y: 30, opacity: 0, rotate: 0 }
                  : {
                      x: out ? `${side * 64}%` : "0%",
                      y: -position * 2.5 - (out ? 12 : 0),
                      rotate: out ? side * 7 : ((id % 3) - 1) * 1.2,
                      scale: 1,
                      rotateY: 0,
                      opacity: 1,
                    }
              }
              transition={
                dealing
                  ? { duration: 0.4, ease: "easeIn" }
                  : { type: "spring", stiffness: 520, damping: 34, mass: 0.8 }
              }
            >
              {/* Punggung kartu: bingkai dalam dan pola titik halus. */}
              <span className="absolute inset-2 rounded-xl border border-white/50" />
              <span
                className="absolute inset-2 rounded-xl opacity-25"
                style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1.5px)", backgroundSize: "12px 12px" }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-sm font-extrabold tracking-wide text-white/90">
                FlipCard
              </span>
            </m.div>
          );
        })}
      </div>
      <m.span className="flex flex-col items-center gap-0.5" animate={{ opacity: dealing ? 0 : 1 }}>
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
