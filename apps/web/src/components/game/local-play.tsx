import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, useReducedMotion } from "framer-motion";
import { ChevronLeft, X } from "lucide-react";
import { CardDisplay } from "@/components/cards/card-display";
import { CardTimer } from "@/components/game/card-timer";
import { CardStack, PlayCard, pileOffset, type CardMove } from "@/components/game/play-card";
import { PlayProgress } from "@/components/game/play-progress";
import { PlaySky } from "@/components/game/play-sky";
import { DeckShuffle } from "@/components/game/deck-shuffle";
import { Celebrate } from "@/components/game/celebrate";
import { SoundToggle } from "@/components/game/sound-toggle";
import { ExitConfirm } from "@/components/game/exit-confirm";
import { Button } from "@/components/ui/button";
import { trackPlayComplete, trackPlayStart, type PlayInfo } from "@/lib/analytics";
import { hasBackSide, isAnswered, skipsCover } from "@/lib/cards/formats";
import { deckThemeStyle, deckThemeVars } from "@/lib/deck-theme";
import { isCalm } from "@/lib/game/atmosphere";
import { playSound, prepareSounds } from "@/lib/game/sounds";
import { correctStreak } from "@/lib/game/streak";
import { playWarmth } from "@/lib/game/warmth";
import { PASS_PERCENT } from "@/lib/path/rules";
import { seriesCover } from "@/lib/series-covers";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { CardTimerSettings, DeckLanguage, DeckTheme, GameCard } from "@flipcard/types";
import { useLockPageBounce } from "@/lib/game/use-lock-page-bounce";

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
   * Mode latihan (jalur level): kartu memakai seluruh tinggi layar, urutan
   * soalnya dikocok, dan tidak ada tombol mundur.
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
  const [move, setMove] = useState<CardMove>({ direction: 1 });
  /** Kartu yang jawabannya sudah diketuk tapi belum ketahuan benar atau salah. */
  const [pickingId, setPickingId] = useState<string | null>(null);
  const [clockHost, setClockHost] = useState<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pileRef = useRef<HTMLSpanElement>(null);
  useEffect(() => { prepareSounds(); }, []);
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
    const pile = results[card.id] === true ? pileOffset(stageRef.current, pileRef.current) : undefined;
    playSound(pile ? "collect" : "slide");
    setMove({ direction: 1, pile, still: Boolean(reduceMotion) });
    setRevealed(false);
    setOpenAnswers({});
    setIndex((value) => value + 1);
  };
  const goPrevious = () => {
    if (index === 0) return;
    playSound("slide");
    setMove({ direction: -1, still: Boolean(reduceMotion) });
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
  const picking = pickingId === card.id && !answered;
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
  const cover = seriesCover(seriesSlug ?? "");
  const won = cards.filter((item) => results[item.id] === true).length;

  return (
    <div
      style={deckThemeVars(theme)}
      className={cn("relative flex h-dvh min-h-[26rem] flex-col overflow-hidden bg-gradient-to-br", style.play)}
    >
      <PlaySky
        seriesSlug={seriesSlug}
        cardClass={style.card}
        warmth={playWarmth(cards, index, results)}
        won={won}
        clockRef={setClockHost}
      />
      <header className="relative z-20 shrink-0 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-1.5">
        <Button variant="ghost" size="icon" onClick={exit} className="shrink-0 rounded-full bg-white/80" aria-label={t.common.exit}>
          <X className="size-5" />
        </Button>
        <span className="mr-auto shrink-0 rounded-full bg-white/80 px-2.5 py-1.5 text-xs font-medium tabular-nums text-neutral-700">
          {t.game.progress(index + 1, cards.length)}
        </span>
        {timer && timer.seconds > 0 && (
          <CardTimer
            key={card.id}
            seconds={timer.seconds}
            // Waktu berhenti begitu soal dijawab atau dibuka jawabannya, dan
            // tidak berjalan selama kartu dikocok.
            clockHost={clockHost}
            running={shuffled && revealed && !picking && !isAnswered(card.cardType, answerRevealed, results[card.id])}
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
          <span className="min-w-0 max-w-[8rem] truncate rounded-full bg-white/80 px-2.5 py-1.5 text-xs font-medium text-neutral-700">
            {badge}
          </span>
        )}
        </div>
        <PlayProgress cards={cards} index={index} results={results} streak={combo} seriesSlug={seriesSlug} pileRef={pileRef} />
      </header>

      <div ref={stageRef} className="relative z-10 min-h-0 flex-1">
        {!dealt && !reduceMotion ? (
          <DeckShuffle label={quiz ? t.path.levelCards(cards.length) : t.game.deckCards(cards.length)} cardClass={style.card} art={cover?.image} quizMode={quiz} onDone={() => setDealt(true)} />
        ) : (
        <>
        <CardStack remaining={cards.length - index - 1} quizMode={quiz} art={cover?.image} cardClass={style.card} />
        {/* initial={false}: kartu pertama sudah "dibagikan" oleh animasi kocok
            (kartu teratas dibalik dan membesar ke ukurannya), jadi muncul
            tanpa animasi masuk lagi. */}
        <AnimatePresence initial={false} custom={move}>
          <PlayCard
            key={card.id}
            move={move}
            canAdvance={canAdvance}
            canGoBack={canGoBack}
            onAdvance={advance}
            onBack={() => {
              // Klik yang menyusul geseran ke kanan jangan langsung maju lagi.
              lastAdvanceRef.current = Date.now();
              goPrevious();
            }}
            onTapOutside={() => { if (canAdvance) advance(); }}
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
              live={{ cardClass: style.card, art: cover?.image, strip: cover?.banner, calm: isCalm(seriesSlug) }}
              dealIn={index > 0 && move.direction > 0}
              onPicking={() => setPickingId(card.id)}
              streak={correctStreak(cards, results, index - 1)}
            />
          </PlayCard>
        </AnimatePresence>
        </>
        )}
      </div>

      <div
        // Area kosong di sekitar tombol juga termasuk "di luar kartu".
        onClick={(event) => {
          if (canAdvance && event.target === event.currentTarget) advance();
        }}
        className={cn("relative z-10 shrink-0 px-6 pt-1 pb-[max(1rem,env(safe-area-inset-bottom))]", !shuffled && "invisible")}
      >
        {quiz && revealed ? (
          answered || answerRevealed ? (
            <>
              <Button onClick={advance} size="lg" className="w-full rounded-full">
                {index + 1 >= cards.length ? t.game.seeResult : t.game.quizNext}
              </Button>
              {canAdvance && index < 2 && (
                <p className="mt-2 text-center text-xs text-neutral-700">{t.game.quizSwipeHint}</p>
              )}
            </>
          ) : (
            <Button onClick={() => revealAnswer()} disabled={picking} variant="ghost" size="lg" className="w-full rounded-full bg-white/80 text-neutral-600">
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
              <Button onClick={() => revealAnswer()} disabled={picking} size="lg" className="flex-1 rounded-full">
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
          <p className="mt-2 text-center text-xs text-neutral-700">{t.game.tapSwipeHint}</p>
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
