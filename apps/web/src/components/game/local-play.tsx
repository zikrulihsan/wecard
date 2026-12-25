import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, m, useReducedMotion, type Variants } from "framer-motion";
import { ChevronLeft, X } from "lucide-react";
import { CardDisplay } from "@/components/cards/card-display";
import { CardTimer } from "@/components/game/card-timer";
import { GameProgressBar } from "@/components/game/progress-bar";
import { DeckShuffle } from "@/components/game/deck-shuffle";
import { Celebrate } from "@/components/game/celebrate";
import { SoundToggle } from "@/components/game/sound-toggle";
import { ExitConfirm } from "@/components/game/exit-confirm";
import { Button } from "@/components/ui/button";
import { trackPlayComplete, trackPlayStart, type PlayInfo } from "@/lib/analytics";
import { hasBackSide, skipsCover } from "@/lib/cards/formats";
import { deckThemeStyle, deckThemeVars } from "@/lib/deck-theme";
import { playSound } from "@/lib/game/sounds";
import { correctStreak } from "@/lib/game/streak";
import { PASS_PERCENT } from "@/lib/path/rules";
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
  play,
  seriesSlug,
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
  /** Asal permainan, untuk statistik. */
  play: PlayInfo;
  /** Seri asal kartunya, untuk memilih penutup di layar hasil. */
  seriesSlug?: string;
  onExit: () => void;
  renderDone: (results: Record<string, boolean>) => ReactNode;
}) {
  const t = useT();
  const reduceMotion = useReducedMotion();
  // Mode latihan: urutan soal dikocok tiap kali main. Semua mode dibuka
  // dengan animasi tumpukan kartu yang dikocok lalu dibagikan.
  const [cards] = useState(() => (quiz ? shuffleCards(givenCards) : givenCards));
  const [dealt, setDealt] = useState(false);
  const [index, setIndex] = useState(0);
  useLockPageBounce();
  const [coverOpened, setRevealed] = useState(false);
  // Per kartu, bukan satu nilai: kartu yang sedang keluar layar masih bisa
  // meminta pembahasannya dibuka, dan itu tidak boleh membuka kartu berikutnya.
  const [openAnswers, setOpenAnswers] = useState<Record<string, true>>({});
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [direction, setDirection] = useState(1);
  const [confirmingExit, setConfirmingExit] = useState(false);
  // Ketukan yang menyusul geseran (atau ketukan ganda) jangan sampai
  // melompati dua kartu sekaligus.
  const lastAdvanceRef = useRef(0);
  const style = deckThemeStyle(theme);

  // Sekali per permainan: komponen ini dipasang ulang (key) tiap main lagi.
  const playRef = useRef(play);
  useEffect(() => { trackPlayStart(playRef.current, cards.length); }, [cards]);
  const finished = index >= cards.length;
  useEffect(() => { if (finished) trackPlayComplete(); }, [finished]);

  if (finished) {
    return (
      <>
        <Celebrate cards={cards} results={results} seriesSlug={seriesSlug} goodPercent={quiz ? PASS_PERCENT : undefined} />
        {renderDone(results)}
      </>
    );
  }

  const card = cards[index];
  // Kartu berjawaban tidak bersampul — soalnya langsung tampil.
  const revealed = coverOpened || skipsCover(card.cardType);
  const answerRevealed = openAnswers[card.id] === true;
  const revealAnswer = () => setOpenAnswers((value) => ({ ...value, [card.id]: true }));
  const awaitingAnswer = revealed && hasBackSide(card.cardType) && !answerRevealed;
  const goNext = () => {
    playSound("slide");
    setDirection(1);
    setRevealed(false);
    setOpenAnswers({});
    setIndex((value) => value + 1);
  };
  const goPrevious = () => {
    if (index === 0) return;
    playSound("slide");
    setDirection(-1);
    setRevealed(false);
    setOpenAnswers({});
    setIndex((value) => value - 1);
  };
  // Belum ada yang dimainkan: langsung keluar tanpa bertanya.
  const exit = () => {
    if (index === 0 && !coverOpened && Object.keys(results).length === 0) onExit();
    else setConfirmingExit(true);
  };
  const answered = results[card.id] !== undefined;
  // Begitu kartu selesai dibaca (mode latihan: pembahasan tampil; mode lain:
  // kartu terbuka dan tidak menunggu jawaban), ketuk di luar kartu atau geser
  // kartunya ke kiri untuk lanjut, tanpa harus mencari tombol di bawah.
  // Ketukan di dalam kartu sengaja tidak memindahkan apa-apa, supaya pemain
  // bisa membaca dan menggulir isinya dengan tenang. Di luar mode latihan,
  // geser ke kanan kembali ke kartu sebelumnya.
  const shuffled = dealt || Boolean(reduceMotion);
  const canAdvance = shuffled && revealed && (quiz ? answerRevealed : !awaitingAnswer);
  const canGoBack = !quiz && shuffled && revealed && index > 0;
  const advance = () => {
    const now = Date.now();
    if (now - lastAdvanceRef.current < 400) return;
    lastAdvanceRef.current = now;
    goNext();
  };
  // Benar beruntun: dihitung mundur dari soal yang terakhir dijawab.
  const combo = correctStreak(cards, results, answered ? index : index - 1);

  return (
    <div
      style={deckThemeVars(theme)}
      className={cn("flex h-dvh min-h-[26rem] flex-col overflow-hidden bg-gradient-to-br", style.play)}
    >
      <header className="relative z-20 flex shrink-0 items-center gap-1 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
        <Button variant="ghost" size="icon" onClick={exit} className="shrink-0 rounded-full" aria-label={t.common.exit}>
          <X className="size-5" />
        </Button>
        <div className="min-w-20 flex-1 px-2">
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
            running={quiz ? shuffled && revealed && !answered && !answerRevealed : shuffled && revealed}
            controls={!quiz}
            onExpire={
              timer.autoAdvance ? goNext
              : quiz ? () => {
                  // Waktu habis tanpa jawaban: dihitung salah, pembahasan dibuka.
                  setResults((value) => ({ ...value, [card.id]: false }));
                  revealAnswer();
                }
              : noop
            }
          />
        )}
        <SoundToggle />
        {badge && (
          <span className="min-w-0 max-w-[8rem] truncate rounded-full bg-white/70 px-2.5 py-1 text-xs font-medium text-neutral-600">
            {badge}
          </span>
        )}
      </header>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        {!dealt && !reduceMotion ? (
          <DeckShuffle label={quiz ? t.path.levelCards(cards.length) : t.game.deckCards(cards.length)} cardClass={style.card} quizMode={quiz} onDone={() => setDealt(true)} />
        ) : (
        // initial={false}: kartu pertama sudah "dibagikan" oleh animasi kocok
        // (kartu teratas dibalik dan membesar ke ukurannya), jadi muncul tanpa
        // animasi masuk lagi.
        <AnimatePresence initial={false} custom={direction}>
          <m.div
            key={card.id}
            custom={direction}
            variants={cardVariants}
            initial="enter"
            animate="center"
            exit="exit"
            drag={canAdvance || canGoBack ? "x" : false}
            dragSnapToOrigin
            dragElastic={{ left: canAdvance ? 0.7 : 0.15, right: canGoBack ? 0.7 : 0.15 }}
            dragConstraints={{ left: 0, right: 0 }}
            dragDirectionLock
            // Kartu sedikit miring saat ditarik, seperti kartu sungguhan.
            whileDrag={{ scale: 0.98, rotate: -2 }}
            onDragEnd={(_, info) => {
              if (canAdvance && (info.offset.x < -70 || info.velocity.x < -450)) advance();
              else if (canGoBack && (info.offset.x > 70 || info.velocity.x > 450)) {
                // Klik yang menyusul geseran ke kanan jangan langsung maju lagi.
                lastAdvanceRef.current = Date.now();
                goPrevious();
              }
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
              onRevealAnswer={() => revealAnswer()}
              language={language}
              result={results[card.id]}
              onResult={(correct) => setResults((value) => ({ ...value, [card.id]: correct }))}
              quizMode={quiz}
              sounds
              streak={correctStreak(cards, results, index - 1)}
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
        className={cn("shrink-0 px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]", !shuffled && "invisible")}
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
            <Button onClick={() => revealAnswer()} variant="ghost" size="lg" className="w-full rounded-full text-muted-foreground">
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
              <Button onClick={() => revealAnswer()} size="lg" className="flex-1 rounded-full">
                {card.cardType === "opinion" ? t.game.showStance : t.game.showAnswer}
              </Button>
            ) : (
              <Button onClick={advance} size="lg" className="flex-1 rounded-full">
                {t.game.nextCard}
              </Button>
            )}
          </div>
        )}
        {!quiz && canAdvance && index < 2 && (
          <p className="mt-2 text-center text-xs text-muted-foreground">{t.game.tapSwipeHint}</p>
        )}
      </div>
      <ExitConfirm open={confirmingExit} onCancel={() => setConfirmingExit(false)} onConfirm={onExit} />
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
