import { useEffect, useRef, useState, type ReactNode } from "react";
import { m, useAnimationControls, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { Eye, EyeOff, Volume2, Square } from "lucide-react";
import type { CardDetails, CardFigure, FigureShape, GameCard } from "@flipcard/types";
import { FigureStimulus, FigureSvg, FigureThumb } from "@/components/cards/figure-view";
import {
  CARD_FORMAT_EMOJI,
  OPTION_LETTERS,
  difficultyForLevel,
  hasAnswerSide,
  hasBackSide,
  isAutoGraded,
  skipsCover,
} from "@/lib/cards/formats";
import { cardSizeClass } from "@/lib/cards/size";
import { STANCE_COPY, stanceOf } from "@/lib/cards/stance";
import { shuffle } from "@/lib/game/shuffle";
import { playSound } from "@/lib/game/sounds";
import { burstSparks } from "@/lib/game/sparks";
import { CardBack } from "@/components/game/card-back";
import { cn } from "@/lib/utils";
import { LOCALES, guessTextLanguage, useT, type Language } from "@/lib/i18n";

type LiveCard = {
  /** Gradien tema deck, untuk punggung kartu tanpa poster. */
  cardClass: string;
  /** Poster seri untuk punggung kartu. */
  art?: string;
  /** Banner seri untuk hiasan di atas soal. */
  strip?: string;
  /** Seri yang tenang (Sirah): tanpa percikan dan emoji pesta. */
  calm?: boolean;
};

interface CardDisplayProps {
  card: GameCard;
  isRevealed: boolean;
  onFlip: () => void;
  /**
   * Sisi jawaban kartu kuis. Kalau tidak dikendalikan dari luar, kartu
   * menyimpan statusnya sendiri (dipakai mode coba & demo landing).
   */
  isAnswerRevealed?: boolean;
  onRevealAnswer?: () => void;
  /** Hasil yang sudah tercatat untuk kartu ini (true = benar). */
  result?: boolean;
  onResult?: (correct: boolean) => void;
  /**
   * Bahasa isi kartu, untuk suara "Bacakan". Kalau tidak diketahui (sesi lama
   * yang tersimpan sebelum bahasa deck dicatat), ditebak dari teksnya.
   */
  language?: Language;
  /**
   * Mode latihan (jalur level): pilihan langsung berwarna benar/salah,
   * kartu baru dibalik ke pembahasan sesaat kemudian, label format dan
   * bintang kesulitan diganti nama topik supaya tidak bentrok dengan
   * bintang level.
   */
  quizMode?: boolean;
  /**
   * Diisi di layar main saja: bunyi, gerakan mengikuti jari, jeda sebelum
   * jawaban ketahuan, percikan, dan gambar serinya.
   */
  live?: LiveCard;
  /** Kartu dibagikan dari tumpukan: soalnya dibalik dari punggung kartu. */
  dealIn?: boolean;
  /** Jawaban diketuk, hasilnya menyusul sesaat lagi lewat `onResult`. */
  onPicking?: () => void;
  /** Benar beruntun sebelum kartu ini, untuk menaikkan nada jawaban benar. */
  streak?: number;
}

/** Jeda antara warna benar/salah muncul dan kartu dibalik ke pembahasan. */
const QUIZ_FLIP_DELAY_MS = 750;
/** Jeda menahan napas antara pilihan diketuk dan benar/salahnya muncul. */
const HOLD_MS = 380;
/** Isi yang lebih panjang dari ini butuh seluruh tinggi kartu, tanpa hiasan. */
const STRIP_MAX_CHARS = 230;

const difficultyStyles: Record<
  GameCard["difficulty"],
  { bg: string; badge: string }
> = {
  easy: {
    bg: "from-green-400 to-emerald-500",
    badge: "bg-green-100 text-green-700",
  },
  medium: {
    bg: "from-amber-400 to-orange-500",
    badge: "bg-amber-100 text-amber-800",
  },
  hard: {
    bg: "from-rose-500 to-pink-600",
    badge: "bg-rose-100 text-rose-700",
  },
};

// Label kesulitan dibaca berbeda tergantung tipe kartu (lihat kamus
// `card.talkDifficulty` vs `card.plainDifficulty`). Di kartu talk ia menandai
// bobot emosional ("Intimate"), tapi di kartu action yang menantang itu tidak
// masuk akal — apalagi sejak deck bisa berisi tantangan saja untuk dimainkan
// bersama anak.

export function CardDisplay({
  card,
  isRevealed,
  onFlip,
  isAnswerRevealed,
  onRevealAnswer,
  result,
  onResult,
  language,
  quizMode = false,
  live,
  dealIn = false,
  onPicking,
  streak = 0,
}: CardDisplayProps) {
  const t = useT();
  const [localAnswer, setLocalAnswer] = useState(false);
  const answerShown = isAnswerRevealed ?? localAnswer;
  const showAnswer = () => {
    if (onRevealAnswer) onRevealAnswer();
    else setLocalAnswer(true);
  };

  const [localResult, setLocalResult] = useState<boolean | undefined>();
  const currentResult = result ?? localResult;
  const reduceMotion = useReducedMotion();
  const body = useAnimationControls();
  /** `from`: tombol yang diketuk, asal percikannya. */
  const record = (correct: boolean, from?: Element) => {
    const changed = currentResult !== correct;
    setLocalResult(correct);
    if (live && changed) {
      playSound(correct ? "correct" : "wrong", streak);
      if (correct && from && !live.calm) burstSparks(from.getBoundingClientRect(), streak);
      if (!reduceMotion) {
        body.start(correct
          ? { y: [0, -10, 0], scale: [1, 1.02, 1], transition: { duration: 0.42, ease: "easeOut" } }
          : { rotate: [0, -2.2, 1.8, -1, 0], transition: { duration: 0.46 } });
      }
    }
    onResult?.(correct);
  };

  // Pilihan pemain di pilihan ganda / mitos-fakta, untuk ditampilkan lagi di
  // sisi jawaban. Hidup selama kartu ini tampil saja.
  const [picked, setPicked] = useState<number | null>(null);
  /** Pilihan yang sudah diketuk tapi benar/salahnya belum muncul. */
  const [held, setHeld] = useState<number | null>(null);
  const holdTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(holdTimer.current), []);
  /** Warna benar/salah tampil dulu di pilihannya sebelum kartu dibalik. */
  const showsFeedback = quizMode || !!live;

  const difficulty = card.level
    ? difficultyForLevel(card.level)
    : card.difficulty;
  const style = difficultyStyles[difficulty];
  const openEnded = !!card.details?.openEnded;
  const type = openEnded
    ? { emoji: "", label: t.card.openEndedLabel, hint: t.card.openEndedHint }
    : { emoji: CARD_FORMAT_EMOJI[card.cardType], ...t.formats[card.cardType] };
  const difficultyLabel =
    card.cardType === "talk"
      ? t.card.talkDifficulty[difficulty]
      : t.card.plainDifficulty[card.difficulty];
  const details = card.details ?? {};
  // Kartu opinion tidak punya jawaban, tapi tetap dibalik sekali lagi untuk
  // memperlihatkan sisi yang harus dibela pembuka.
  const withAnswer = hasBackSide(card.cardType);
  const opinion = card.cardType === "opinion";

  // 0 = sampul, 180 = pertanyaan, 360 = jawaban. Dua sisi fisik cukup:
  // sisi depan (0/360) berganti isi dari sampul ke jawaban saat ia sedang
  // membelakangi layar, jadi pergantiannya tidak pernah terlihat.
  // Kartu berjawaban tidak bersampul: soalnya langsung tampil (lihat
  // skipsCover), jadi kartunya dianggap sudah terbuka sejak awal.
  const opened = isRevealed || skipsCover(card.cardType);
  const rotation = !opened ? 0 : withAnswer && answerShown ? 360 : 180;
  const lastRotation = useRef(dealIn && skipsCover(card.cardType) ? 0 : rotation);
  useEffect(() => {
    if (lastRotation.current === rotation) return;
    lastRotation.current = rotation;
    if (!live) return;
    playSound("flip");
    // Kartu terangkat selagi berputar, seperti dibalik dengan tangan.
    if (!reduceMotion) body.start({ y: [0, -20, 0], scale: [1, 1.04, 1], transition: { duration: 0.6, ease: "easeInOut" } });
  }, [rotation, live, reduceMotion, body]);
  // Sisi yang sedang membelakangi layar memang tak terlihat (backface hidden),
  // tapi Safari iOS tetap menghitungnya saat menentukan elemen mana yang
  // disentuh. Karena sisi belakang ada di atas dalam DOM, geseran jari di sisi
  // jawaban justru menggulir kotak soal yang tersembunyi, sehingga pembahasan
  // terpotong dan tak bisa digulir. Sisi yang membelakangi dibuat tak bisa
  // disentuh sama sekali.
  const frontFacing = rotation !== 180;

  // Mengetuk kartu soal = membaliknya ke jawaban. Pilihan ganda & mitos-fakta
  // dikecualikan: di sana jawaban dibuka dengan memilih, supaya ketukan yang
  // meleset tidak membocorkan jawabannya.
  const flip = () => {
    if (
      opened &&
      hasAnswerSide(card.cardType) &&
      !isAutoGraded(card.cardType) &&
      !answerShown
    ) {
      showAnswer();
    } else {
      onFlip();
    }
  };

  const pick = (index: number, correct: boolean, button: Element) => {
    if (answerShown || held !== null || (showsFeedback && picked !== null)) return;
    if (!live || reduceMotion) {
      settle(index, correct, button);
      return;
    }
    playSound("tap");
    setHeld(index);
    onPicking?.();
    holdTimer.current = window.setTimeout(() => {
      setHeld(null);
      settle(index, correct, button);
    }, HOLD_MS);
  };

  const settle = (index: number, correct: boolean, button: Element) => {
    setPicked(index);
    record(correct, button);
    if (!showsFeedback) {
      showAnswer();
      return;
    }
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(correct ? 15 : [30, 40, 30]);
    }
  };

  // Layar main: warna benar/salah tampil dulu di pilihan, baru kartu
  // dibalik. Ref supaya timer tidak ikut diulang tiap render.
  const showAnswerRef = useRef(showAnswer);
  useEffect(() => {
    showAnswerRef.current = showAnswer;
  });
  useEffect(() => {
    if (!showsFeedback || picked === null || answerShown) return;
    const timer = window.setTimeout(() => showAnswerRef.current(), QUIZ_FLIP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [showsFeedback, picked, answerShown]);

  // Kartu miring sedikit ke arah jari.
  const tiltX = useSpring(useMotionValue(0), { stiffness: 260, damping: 22 });
  const tiltY = useSpring(useMotionValue(0), { stiffness: 260, damping: 22 });
  const lean = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!live || reduceMotion) return;
    const box = event.currentTarget.getBoundingClientRect();
    tiltX.set(-((event.clientY - box.top) / box.height - 0.5) * 9);
    tiltY.set(((event.clientX - box.left) / box.width - 0.5) * 11);
  };
  const settleTilt = () => {
    tiltX.set(0);
    tiltY.set(0);
  };

  const badge = quizMode ? null : card.level ? (
    <span
      className="text-sm tracking-tight text-amber-500"
      aria-label={t.common.levelOf(card.level)}
    >
      {"★".repeat(card.level)}
      <span className="text-neutral-300">{"★".repeat(5 - card.level)}</span>
    </span>
  ) : (
    <span
      className={cn(
        "text-xs px-2.5 py-1 rounded-full font-medium",
        style.badge
      )}
    >
      {difficultyLabel}
    </span>
  );

  return (
    <div
      className={cn(
        "cursor-pointer no-select",
        cardSizeClass(quizMode),
        // touch-manipulation mematikan zoom ketuk-dua-kali di iOS, yang mudah
        // terpicu saat kartu diketuk cepat untuk dibalik.
        "touch-manipulation"
      )}
      style={{ perspective: "1200px" }}
      onClick={flip}
      onPointerDown={lean}
      onPointerMove={lean}
      onPointerUp={settleTilt}
      onPointerCancel={settleTilt}
      onPointerLeave={settleTilt}
    >
      <m.div className="relative w-full h-full" animate={body} style={{ rotateX: tiltX, rotateY: tiltY, transformStyle: "preserve-3d" }}>
      <m.div
        // Tanpa animasi saat muncul: kartu tanpa sampul langsung di sisi soal,
        // bukan berputar dari sampul. Kecuali saat dibagikan dari tumpukan.
        initial={dealIn && !reduceMotion ? { rotateY: 0 } : false}
        className="relative w-full h-full will-change-transform"
        animate={{ rotateY: rotation }}
        // Di layar main kartunya sedikit kebablasan sebelum rebah.
        transition={reduceMotion ? { duration: 0 } : { duration: 0.6, ease: live ? [0.4, 0, 0.3, 1.12] : [0.4, 0, 0.2, 1] }}
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Sisi depan: sampul sebelum dibuka, jawaban setelah dibalik lagi */}
        {withAnswer && answerShown ? (
          <Face facing={frontFacing} shine={!!live}>
            <FaceHeader
              strip={live && stripFits(card, true) ? live.strip : undefined}
              label={opinion ? t.card.stanceHeader : quizMode ? card.sectionName : openEnded ? t.card.openEndedHeader : t.card.answerHeader}
              badge={badge}
            />
            <div className="flex-1 min-h-0 touch-pan-y overflow-y-auto -mx-2 px-2">
              {opinion ? (
                <StanceBody card={card} language={language} />
              ) : (
                <AnswerBody
                  card={card}
                  details={details}
                  picked={picked}
                  quizMode={quizMode}
                  calm={live?.calm}
                />
              )}
            </div>
            {hasAnswerSide(card.cardType) && !isAutoGraded(card.cardType) && !openEnded && (
              <SelfGrade value={currentResult} onChange={record} />
            )}
          </Face>
        ) : live ? (
          <div className={cn("absolute inset-0 rounded-3xl shadow-2xl", !frontFacing && "pointer-events-none")} style={HIDDEN_BACKFACE}>
            <CardBack art={live.art} cardClass={live.cardClass} className="rounded-3xl" />
            {!skipsCover(card.cardType) && (
              <div className="absolute inset-x-6 bottom-8 text-center">
                <span className="inline-block rounded-2xl bg-white/95 px-5 py-2.5 text-neutral-800 shadow-lg">
                  <span className="block text-sm font-bold">{type.emoji} {type.label} · {difficultyLabel}</span>
                  <span className="block text-xs text-neutral-600">{t.card.tapToOpen}</span>
                </span>
              </div>
            )}
          </div>
        ) : (
          <div
            className={cn(
              "absolute inset-0 rounded-3xl shadow-2xl flex items-center justify-center p-8",
              "bg-gradient-to-br",
              style.bg,
              !frontFacing && "pointer-events-none"
            )}
            style={HIDDEN_BACKFACE}
          >
            <div className="text-center text-white space-y-4">
              <div className="text-6xl">{type.emoji}</div>
              <div className="text-sm uppercase tracking-widest font-semibold opacity-90">
                {type.label}
              </div>
              {card.level && (
                <div className="text-lg tracking-tight" aria-hidden>
                  {"★".repeat(card.level)}
                  <span className="opacity-40">
                    {"★".repeat(5 - card.level)}
                  </span>
                </div>
              )}
              <div className="text-xs opacity-75 mt-6">{t.card.tapToOpen}</div>
            </div>
          </div>
        )}

        {/* Sisi belakang: pertanyaan / isi kartu */}
        <Face back facing={!frontFacing} shine={!!live}>
          <FaceHeader
            strip={live && stripFits(card, false) ? live.strip : undefined}
            label={
              quizMode ? card.sectionName : (
                <>
                  {type.emoji} {type.label}
                </>
              )
            }
            badge={badge}
          />
          <div className="flex-1 min-h-0 touch-pan-y overflow-y-auto -mx-2 px-2 flex flex-col">
            <QuestionBody
              card={card}
              details={details}
              active={opened && !answerShown && held === null && !(showsFeedback && picked !== null)}
              onPick={pick}
              language={language}
              feedback={showsFeedback ? picked : null}
              held={held}
            />
          </div>
          <div className="text-xs text-neutral-400 text-center pt-3 mt-3 border-t border-neutral-100">
            {withAnswer && !answerShown ? type.hint : quizMode ? null : card.sectionName}
          </div>
        </Face>
      </m.div>
      </m.div>
    </div>
  );
}

/** Hiasan di atas kartu hanya kalau isinya pendek, supaya tidak ada yang jadi harus digulir. */
function stripFits(card: GameCard, answer: boolean) {
  const details = card.details ?? {};
  if (card.cardType === "listening" || card.cardType === "ordering" || card.cardType === "opinion") return false;
  if (details.passage || details.table || details.statements || details.figure || details.optionFigures || details.scores) return false;
  const text = answer
    ? [card.content, details.answer, details.explanation, details.pattern]
    : [card.content, ...(details.options ?? []), ...(details.clues ?? [])];
  return text.reduce((sum, part) => sum + (part?.length ?? 0), 0) <= STRIP_MAX_CHARS;
}

// Safari lama (iOS < 15.4) hanya mengenal versi berawalan -webkit-.
const HIDDEN_BACKFACE = {
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
} as const;

function Face({
  back,
  facing,
  shine = false,
  children,
}: {
  back?: boolean;
  /** Sisi ini sedang menghadap layar. Kalau tidak, ia tak menerima sentuhan. */
  facing: boolean;
  /** Kilau yang menyapu sekali tiap sisi ini terbuka. */
  shine?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      aria-hidden={!facing}
      className={cn(
        "absolute inset-0 rounded-3xl shadow-2xl bg-white flex flex-col p-6 sm:p-8",
        !facing && "pointer-events-none"
      )}
      style={{
        ...HIDDEN_BACKFACE,
        transform: back ? "rotateY(180deg)" : undefined,
      }}
    >
      {children}
      {shine && facing && (
        <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
          <span className="card-shine absolute inset-0" />
        </span>
      )}
    </div>
  );
}

function FaceHeader({ label, badge, strip }: { label: ReactNode; badge: ReactNode; strip?: string }) {
  if (strip) {
    return (
      <>
        {/* Layar pendek: hiasannya hilang, labelnya tetap. */}
        <div
          className="relative -mx-6 -mt-6 mb-4 hidden h-20 shrink-0 items-end justify-between gap-2 overflow-hidden rounded-t-3xl bg-cover bg-[50%_60%] px-6 pb-3 sm:-mx-8 sm:-mt-8 sm:px-8 [@media(min-height:600px)]:flex"
          style={{ backgroundImage: `url("${strip}")` }}
        >
          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
          <span className="relative max-w-[60%] text-xs font-bold uppercase tracking-wider text-white">{label}</span>
          {badge && <span className="relative rounded-full bg-white/95 px-1.5 py-0.5">{badge}</span>}
        </div>
        <div className="[@media(min-height:600px)]:hidden">
          <FaceHeader label={label} badge={badge} />
        </div>
      </>
    );
  }
  return (
    <div className="flex items-center justify-between gap-2 mb-4 shrink-0">
      <span className="text-xs uppercase tracking-widest font-semibold text-neutral-500">
        {label}
      </span>
      {badge}
    </div>
  );
}

/** Teks panjang (soal cerita, studi kasus) mengecil supaya tetap muat. */
function mainTextClass(text: string) {
  if (text.length > 220) return "text-base";
  if (text.length > 120) return "text-lg";
  return "text-xl md:text-2xl";
}

function stop(event: React.SyntheticEvent) {
  event.stopPropagation();
}

function QuestionBody({
  card,
  details,
  active,
  onPick,
  language,
  feedback = null,
  held = null,
}: {
  card: GameCard;
  details: CardDetails;
  active: boolean;
  onPick: (index: number, correct: boolean, button: Element) => void;
  language?: Language;
  /** Layar main: pilihan yang baru dipilih, untuk mewarnai benar/salah. */
  feedback?: number | null;
  /** Pilihan yang sudah diketuk, sebelum benar/salahnya muncul. */
  held?: number | null;
}) {
  const t = useT();
  const prompt = (
    <p
      className={cn(
        "font-medium text-center leading-relaxed text-neutral-800",
        mainTextClass(card.content)
      )}
    >
      {card.content}
    </p>
  );

  switch (card.cardType) {
    case "multiple_choice": {
      const scores = details.scores;
      const best = scores ? Math.max(...scores) : null;
      const isBest = (index: number) =>
        scores && best !== null ? scores[index] === best : index === details.correctIndex;
      const hasStimulus = !!(details.passage || details.table || details.statements || details.figure);
      const optionFigures = details.optionFigures;
      return (
        <div className={cn("space-y-4", !hasStimulus && "my-auto")}>
          <Stimulus details={details} />
          {hasStimulus ? (
            <p className="text-base font-semibold leading-relaxed text-neutral-900">{card.content}</p>
          ) : prompt}
          <div className={optionFigures ? "grid grid-cols-5 gap-1.5" : "space-y-2"}>
            {(details.options ?? []).map((option, index) => {
              const state =
                held !== null ? (index === held ? "held" : "muted")
                  : feedback === null ? "idle"
                  : isBest(index) ? "right"
                  : index === feedback ? (scores && scores[index] >= 3 ? "close" : "wrong")
                  : "muted";
              return (
                <m.button
                  key={index}
                  type="button"
                  disabled={!active}
                  onClick={(event) => {
                    stop(event);
                    onPick(index, isBest(index), event.currentTarget);
                  }}
                  animate={
                    state === "wrong" || state === "close" ? { x: [0, -7, 7, -5, 5, 0] }
                      : state === "held" ? { scale: 0.955 }
                      : state === "right" && index === feedback ? { scale: [0.98, 1.08, 1] }
                      : { x: 0, scale: 1 }
                  }
                  transition={{ duration: 0.4 }}
                  aria-label={optionFigures ? `${OPTION_LETTERS[index]}. ${option}` : undefined}
                  className={cn(
                    optionFigures
                      ? "flex flex-col items-center gap-1 rounded-xl border p-1 text-xs transition-colors"
                      : "w-full flex items-start gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors",
                    state === "idle" && "border-neutral-200 text-neutral-800 hover:border-primary/50 hover:bg-primary/5",
                    state === "held" && "border-primary bg-primary/10 text-neutral-900",
                    state === "right" && "border-emerald-500 bg-emerald-50 text-emerald-900",
                    state === "wrong" && "border-rose-500 bg-rose-50 text-rose-900",
                    state === "close" && "border-amber-400 bg-amber-50 text-amber-900",
                    state === "muted" && "border-neutral-100 text-neutral-400 opacity-50"
                  )}
                >
                  {optionFigures ? (
                    <>
                      <span className="font-semibold">
                        {OPTION_LETTERS[index]}
                        {state === "right" && " ✓"}
                        {state === "wrong" && " ✕"}
                      </span>
                      <span className="block aspect-square w-full overflow-hidden rounded-md bg-white">
                        <FigureSvg shapes={optionFigures[index]} />
                      </span>
                    </>
                  ) : (
                  <>
                  <span className={cn("font-semibold", state === "idle" ? "text-neutral-500" : "")}>
                    {OPTION_LETTERS[index]}.
                  </span>
                  <span className="flex-1">{option}</span>
                  {state === "right" && <span aria-hidden>✓</span>}
                  {state === "wrong" && <span aria-hidden>✕</span>}
                  {state === "close" && scores && <span aria-hidden className="text-xs font-semibold">{scores[index]}</span>}
                  </>
                  )}
                </m.button>
              );
            })}
          </div>
        </div>
      );
    }

    case "true_false":
      return (
        <div className="my-auto space-y-6">
          {prompt}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: t.card.factChoice, value: true },
              { label: t.card.mythChoice, value: false },
            ].map((choice, index) => {
              const right = choice.value === details.isTrue;
              const state = held !== null ? (index === held ? "held" : "muted")
                : feedback === null ? "idle"
                : right ? "right"
                : index === feedback ? "wrong" : "muted";
              return (
              <button
                key={choice.label}
                type="button"
                disabled={!active}
                onClick={(event) => {
                  stop(event);
                  onPick(index, right, event.currentTarget);
                }}
                className={cn(
                  "rounded-xl border py-3 text-sm font-semibold transition",
                  state === "idle" && "border-neutral-200 text-neutral-800 hover:border-primary/50 hover:bg-primary/5",
                  state === "held" && "scale-95 border-primary bg-primary/10 text-neutral-900",
                  state === "right" && "border-emerald-500 bg-emerald-50 text-emerald-900",
                  state === "wrong" && "border-rose-500 bg-rose-50 text-rose-900",
                  state === "muted" && "border-neutral-100 text-neutral-400 opacity-50"
                )}
              >
                {choice.label}
              </button>
              );
            })}
          </div>
        </div>
      );

    case "clue":
      return (
        <ClueQuestion card={card} clues={details.clues ?? []} active={active} />
      );

    case "ordering":
      return <OrderingQuestion card={card} items={details.items ?? []} />;

    case "listening":
      return (
        <ListeningQuestion
          passage={card.content}
          questions={details.questions ?? []}
          active={active}
          language={language}
        />
      );

    default:
      return <div className="my-auto">{prompt}</div>;
  }
}

/**
 * Stimulus soal gaya SKD: bacaan/kasus, tabel data, dan pernyataan bernomor
 * (kecukupan data). Tabel bisa digeser ke samping kalau kolomnya banyak.
 */
function Stimulus({ details }: { details: CardDetails }) {
  const { passage, table, statements, figure } = details;
  if (!passage && !table && !statements && !figure) return null;
  return (
    <div className="space-y-3">
      {figure && <FigureStimulus figure={figure} />}
      {passage && (
        <p className="whitespace-pre-line rounded-xl bg-amber-50 px-3 py-2.5 text-sm leading-relaxed text-neutral-800">
          {passage}
        </p>
      )}
      {table && (
        <div className="-mx-1 overflow-x-auto px-1" onClick={stop}>
          {table.caption && <p className="mb-1 text-xs font-semibold text-neutral-500">{table.caption}</p>}
          <table className="w-full border-collapse text-xs tabular-nums">
            <thead>
              <tr>
                {table.headers.map((header, index) => (
                  <th
                    key={index}
                    className={cn(
                      "border border-neutral-200 bg-neutral-100 px-2 py-1.5 font-semibold text-neutral-700",
                      index === 0 ? "text-left" : "text-right"
                    )}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, index) => (
                    <td
                      key={index}
                      className={cn(
                        "border border-neutral-200 px-2 py-1.5 text-neutral-800",
                        index === 0 ? "text-left font-medium" : "text-right"
                      )}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {statements && (
        <ol className="space-y-1.5 text-sm leading-relaxed text-neutral-800">
          {statements.map((statement, index) => (
            <li key={index} className="flex gap-2 rounded-lg bg-neutral-50 px-3 py-2">
              <span className="shrink-0 font-semibold text-neutral-500">({index + 1})</span>
              <span>{statement}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function ClueQuestion({
  card,
  clues,
  active,
}: {
  card: GameCard;
  clues: string[];
  active: boolean;
}) {
  const t = useT();
  const [shown, setShown] = useState(1);
  return (
    <div className="my-auto space-y-4">
      <p className="font-medium text-center text-lg text-neutral-800">
        {card.content}
      </p>
      <ol className="space-y-2">
        {clues.slice(0, shown).map((clue, index) => (
          <m.li
            key={index}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl bg-neutral-50 px-3 py-2 text-sm text-neutral-800"
          >
            <span className="font-semibold text-neutral-500">
              {t.card.clue(index + 1)}
            </span>{" "}
            {clue}
          </m.li>
        ))}
      </ol>
      {shown < clues.length && (
        <button
          type="button"
          disabled={!active}
          onClick={(event) => {
            stop(event);
            setShown((value) => value + 1);
          }}
          className="w-full rounded-full border border-dashed border-neutral-300 py-2 text-sm font-medium text-neutral-600 hover:border-primary/50"
        >
          {t.card.nextClue(shown, clues.length)}
        </button>
      )}
    </div>
  );
}

function OrderingQuestion({ card, items }: { card: GameCard; items: string[] }) {
  // Diacak sekali per kartu, dan dijamin tidak sama dengan urutan benarnya.
  const [scrambled] = useState(() => {
    let result = shuffle(items);
    for (let i = 0; i < 5 && result.every((item, j) => item === items[j]); i++) {
      result = shuffle(items);
    }
    return result;
  });

  return (
    <div className="my-auto space-y-4">
      <p className="font-medium text-center text-lg text-neutral-800">
        {card.content}
      </p>
      <ul className="space-y-2">
        {scrambled.map((item, index) => (
          <li
            key={index}
            className="flex gap-3 rounded-xl border border-neutral-200 px-3 py-2 text-sm text-neutral-800"
          >
            <span className="font-semibold text-neutral-500">
              {OPTION_LETTERS[index] ?? index + 1}
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ListeningQuestion({
  passage,
  questions,
  active,
  language,
}: {
  passage: string;
  questions: { question: string }[];
  active: boolean;
  language?: Language;
}) {
  const t = useT();
  const [hidden, setHidden] = useState(false);
  const speech = useSpeech(passage, language);
  const stopSpeech = speech.stop;

  // Jawaban dibuka → hentikan suara. Pindah kartu ditangani unmount.
  useEffect(() => {
    if (!active) stopSpeech();
  }, [active, stopSpeech]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-amber-50 p-4">
        <p
          className={cn(
            "font-semibold leading-relaxed text-neutral-800 transition",
            passage.length > 110 ? "text-base" : "text-lg",
            hidden && "blur-md select-none"
          )}
        >
          {passage}
        </p>
        <div className="mt-3 flex gap-2">
          {speech.supported && (
            <button
              type="button"
              disabled={!active}
              onClick={(event) => {
                stop(event);
                speech.toggle();
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 shadow-sm"
            >
              {speech.speaking ? (
                <Square className="size-3.5" />
              ) : (
                <Volume2 className="size-3.5" />
              )}
              {speech.speaking ? t.card.stopReading : t.card.readAloud}
            </button>
          )}
          <button
            type="button"
            disabled={!active}
            onClick={(event) => {
              stop(event);
              setHidden((value) => !value);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 shadow-sm"
          >
            {hidden ? (
              <Eye className="size-3.5" />
            ) : (
              <EyeOff className="size-3.5" />
            )}
            {hidden ? t.card.showText : t.card.hideText}
          </button>
        </div>
      </div>
      <div>
        <div className="mb-2 inline-block rounded-md bg-neutral-800 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
          {t.card.questions}
        </div>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-neutral-700">
          {questions.map((item, index) => (
            <li key={index}>{item.question}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function AnswerBody({
  card,
  details,
  picked,
  quizMode = false,
  calm = false,
}: {
  card: GameCard;
  details: CardDetails;
  picked: number | null;
  quizMode?: boolean;
  calm?: boolean;
}) {
  const t = useT();
  const explanation = details.explanation && (
    <p className="whitespace-pre-line rounded-xl bg-neutral-50 px-3 py-2.5 text-sm leading-relaxed text-neutral-600">
      💡 {details.explanation}
    </p>
  );

  const big = (text: string) => (
    <p
      className={cn(
        "font-semibold text-center leading-relaxed text-neutral-900",
        mainTextClass(text)
      )}
    >
      {text}
    </p>
  );

  switch (card.cardType) {
    case "quiz":
    case "clue":
      return (
        <div className="min-h-full flex flex-col justify-center gap-4">
          {card.cardType === "quiz" && (
            <p className="text-center text-sm text-neutral-500">{card.content}</p>
          )}
          {big(details.answer ?? "")}
          {explanation}
        </div>
      );

    case "multiple_choice": {
      const options = details.options ?? [];
      const correct = details.correctIndex ?? 0;
      if (quizMode) {
        return (
          <QuizAnswer
            card={card}
            options={options}
            correct={correct}
            scores={details.scores}
            picked={picked}
            explanation={explanation}
            pattern={details.pattern}
            optionFigures={details.optionFigures}
            figure={details.figure}
            calm={calm}
          />
        );
      }
      if (details.scores) {
        return (
          <ScoredAnswer
            card={card}
            options={options}
            scores={details.scores}
            picked={picked}
            explanation={explanation}
          />
        );
      }
      return (
        <div className="min-h-full flex flex-col justify-center gap-4">
          <p className="text-center text-sm text-neutral-500">{card.content}</p>
          {details.optionFigures?.[correct] && (
            <FigureThumb shapes={details.optionFigures[correct]} className="mx-auto w-24" />
          )}
          {big(`${OPTION_LETTERS[correct]}. ${options[correct] ?? ""}`)}
          {picked !== null && (
            <Verdict
              correct={picked === correct}
              picked={`${OPTION_LETTERS[picked]}. ${options[picked]}`}
            />
          )}
          {explanation}
        </div>
      );
    }

    case "true_false": {
      return (
        <div className="min-h-full flex flex-col justify-center gap-4">
          <p className="text-center text-sm text-neutral-500">{card.content}</p>
          {big(details.isTrue ? t.card.factVerdict : t.card.mythVerdict)}
          {picked !== null && (
            <Verdict
              correct={(picked === 0) === details.isTrue}
              picked={picked === 0 ? t.card.fact : t.card.myth}
            />
          )}
          {explanation}
        </div>
      );
    }

    case "ordering":
      return (
        <div className="min-h-full flex flex-col justify-center gap-4">
          <ol className="space-y-2">
            {(details.items ?? []).map((item, index) => (
              <li
                key={index}
                className="flex gap-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-neutral-800"
              >
                <span className="font-bold text-emerald-700">{index + 1}</span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
          {explanation}
        </div>
      );

    case "listening":
      return (
        <div className="space-y-3">
          <ol className="space-y-2.5">
            {(details.questions ?? []).map((item, index) => (
              <li key={index} className="text-sm">
                <p className="text-neutral-500">
                  {index + 1}. {item.question}
                </p>
                <p className="font-semibold text-neutral-900 pl-4">
                  {item.answer}
                </p>
              </li>
            ))}
          </ol>
          {explanation}
        </div>
      );

    default:
      return null;
  }
}

function StanceBody({
  card,
  language,
}: {
  card: GameCard;
  language?: Language;
}) {
  const t = useT();
  const stance = stanceOf(card);
  const copy = STANCE_COPY[language ?? guessTextLanguage(card.content)][stance];
  const agree = stance === "agree";

  return (
    <div className="min-h-full flex flex-col justify-center gap-3">
      <p className="text-center text-sm text-neutral-500">{card.content}</p>
      <p
        className={cn(
          "rounded-2xl py-3 text-center text-2xl font-extrabold tracking-wide",
          agree ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
        )}
      >
        <span aria-hidden>{agree ? "👍" : "👎"}</span> {copy.label}
      </p>
      <p className="text-center text-xs leading-relaxed text-neutral-500">
        {t.card.stanceRule}
      </p>
      <div>
        <div className="mb-1.5 inline-block rounded-md bg-neutral-800 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
          {t.card.stancePhrases}
        </div>
        <ul className="space-y-0.5 text-sm italic text-neutral-700">
          {copy.phrases.map((phrase) => (
            <li key={phrase}>“{phrase}”</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * Sisi jawaban soal berpoin (gaya TKP): tidak ada yang salah mutlak, jadi yang
 * ditampilkan poin pilihan pemain dan poin semua pilihan, terbaik disorot.
 */
function ScoredAnswer({
  card,
  options,
  scores,
  picked,
  explanation,
}: {
  card: GameCard;
  options: string[];
  scores: number[];
  picked: number | null;
  explanation: ReactNode;
}) {
  const t = useT();
  const best = Math.max(...scores);
  const pickedScore = picked !== null ? scores[picked] : null;
  return (
    <div className="min-h-full flex flex-col justify-center gap-3">
      <p className="text-center text-sm text-neutral-500 line-clamp-3">{card.content}</p>
      {pickedScore !== null && picked !== null && (
        <p
          className={cn(
            "rounded-xl px-3 py-2 text-center text-sm font-medium",
            pickedScore === best
              ? "bg-emerald-50 text-emerald-700"
              : pickedScore >= 3
                ? "bg-amber-50 text-amber-800"
                : "bg-rose-50 text-rose-700"
          )}
        >
          {t.card.scoredVerdict(OPTION_LETTERS[picked], pickedScore, best)}
        </p>
      )}
      <ul className="space-y-1.5">
        {options.map((option, index) => (
          <li
            key={index}
            className={cn(
              "flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-sm",
              scores[index] === best
                ? "bg-emerald-50 text-emerald-900"
                : "text-neutral-700",
              index === picked && "ring-1 ring-neutral-300"
            )}
          >
            <span className="font-semibold text-neutral-500">
              {OPTION_LETTERS[index]}.
            </span>
            <span className="flex-1">{option}</span>
            <span className="shrink-0 font-semibold tabular-nums">
              {t.card.points(scores[index])}
            </span>
          </li>
        ))}
      </ul>
      {explanation}
    </div>
  );
}

/**
 * Sisi pembahasan mode latihan: vonis besar di atas (benar / belum tepat /
 * dilewati), jawaban terbaik, lalu pembahasannya. Soal berpoin (TKP)
 * menampilkan poin pilihan pemain dan pilihan terbaik.
 */
function QuizAnswer({
  card,
  options,
  correct,
  scores,
  picked,
  explanation,
  pattern,
  optionFigures,
  figure,
  calm,
}: {
  card: GameCard;
  options: string[];
  correct: number;
  scores?: number[];
  picked: number | null;
  explanation: ReactNode;
  pattern?: string;
  optionFigures?: FigureShape[][];
  figure?: CardFigure;
  calm: boolean;
}) {
  const t = useT();
  const best = scores ? Math.max(...scores) : null;
  const bestIndex = scores && best !== null ? scores.indexOf(best) : correct;
  const pickedScore = scores && picked !== null ? scores[picked] : null;
  const right = picked !== null && (scores ? pickedScore === best : picked === correct);
  const tone = picked === null ? "skip" : right ? "right" : scores && pickedScore !== null && pickedScore >= 3 ? "close" : "wrong";
  const title =
    tone === "skip" ? t.card.quizSkipped
      : tone === "right" ? (calm ? t.card.quizRightCalm : t.card.quizRight)
      : tone === "close" ? t.card.quizClose
      : t.card.quizWrong;
  return (
    <div className="min-h-full flex flex-col justify-center gap-3 pb-2">
      <m.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 320, damping: 18, delay: 0.25 }}
        className={cn(
          "rounded-2xl px-4 py-3 text-center",
          tone === "right" && "bg-emerald-500 text-white",
          tone === "close" && "bg-amber-400 text-amber-950",
          tone === "wrong" && "bg-rose-500 text-white",
          tone === "skip" && "bg-neutral-200 text-neutral-700"
        )}
      >
        <p className="text-xl font-extrabold">{title}</p>
        {scores && pickedScore !== null && best !== null && (
          <p className="text-sm font-medium opacity-90">{t.card.quizPoints(pickedScore, best)}</p>
        )}
        {!scores && picked !== null && !right && (
          <p className="text-sm font-medium opacity-90">{t.card.quizYouPicked(`${OPTION_LETTERS[picked]}. ${options[picked] ?? ""}`)}</p>
        )}
      </m.div>
      {/* Soal bergambar: gambar soalnya ikut tampil supaya pembahasan mudah diikuti. */}
      {figure && (
        <div className="mx-auto w-full max-w-[16rem]">
          <FigureStimulus figure={figure} />
        </div>
      )}
      <p className="text-center text-xs text-neutral-500 line-clamp-3">{card.content}</p>
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
          {scores ? t.card.quizBestAnswer : t.card.quizRightAnswer}
        </p>
        <div className="flex items-center gap-3">
          {optionFigures?.[bestIndex] && <FigureThumb shapes={optionFigures[bestIndex]} className="w-14" />}
          <p className="text-base font-semibold text-neutral-900">
            {OPTION_LETTERS[bestIndex]}. {options[bestIndex] ?? ""}
          </p>
        </div>
      </div>
      {scores && (
        <ul className="grid grid-cols-5 gap-1 text-center text-[11px]">
          {options.map((_, index) => (
            <li
              key={index}
              className={cn(
                "rounded-md py-1 font-semibold tabular-nums",
                index === bestIndex ? "bg-emerald-100 text-emerald-800"
                  : index === picked ? "bg-neutral-200 text-neutral-800"
                  : "bg-neutral-50 text-neutral-500"
              )}
            >
              {OPTION_LETTERS[index]} · {scores[index]}
            </li>
          ))}
        </ul>
      )}
      {explanation}
      {pattern && (
        <p className="rounded-xl border border-dashed border-primary/40 px-3 py-2 text-xs leading-relaxed text-neutral-700">
          <span className="font-semibold text-primary">{t.card.quizPattern}</span> {pattern}
        </p>
      )}
    </div>
  );
}

function Verdict({ correct, picked }: { correct: boolean; picked: string }) {
  const t = useT();
  return (
    <p
      className={cn(
        "rounded-xl px-3 py-2 text-center text-sm font-medium",
        correct ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
      )}
    >
      {correct ? t.card.correct : t.card.wrong(picked)}
    </p>
  );
}

function SelfGrade({
  value,
  onChange,
}: {
  value: boolean | undefined;
  onChange: (correct: boolean, button: Element) => void;
}) {
  const t = useT();
  return (
    <div className="shrink-0 pt-3 mt-3 border-t border-neutral-100">
      <p className="text-center text-xs text-neutral-400 mb-2">
        {t.card.selfGradeQuestion}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {[
          { label: t.card.selfGradeRight, correct: true, on: "bg-emerald-500 text-white border-emerald-500" },
          { label: t.card.selfGradeWrong, correct: false, on: "bg-rose-500 text-white border-rose-500" },
        ].map((option) => (
          <button
            key={option.label}
            type="button"
            onClick={(event) => {
              stop(event);
              onChange(option.correct, event.currentTarget);
            }}
            className={cn(
              "rounded-full border py-1.5 text-sm font-medium transition-colors",
              value === option.correct
                ? option.on
                : "border-neutral-200 text-neutral-700"
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Bacakan teks dengan suara bawaan perangkat (Web Speech API). */
function useSpeech(text: string, language?: Language) {
  const supported =
    typeof window !== "undefined" && "speechSynthesis" in window;
  const [speaking, setSpeaking] = useState(false);

  const [controls] = useState(() => ({
    stop() {
      if (!supported) return;
      window.speechSynthesis.cancel();
      setSpeaking(false);
    },
  }));

  useEffect(() => () => controls.stop(), [controls]);

  return {
    supported,
    speaking,
    stop: controls.stop,
    toggle() {
      if (!supported) return;
      if (speaking) {
        controls.stop();
        return;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      // Suara mengikuti bahasa deck-nya, bukan bahasa aplikasi — suara
      // Inggris yang membacakan teks Indonesia nyaris tidak bisa dipahami.
      utterance.lang = LOCALES[language ?? guessTextLanguage(text)];
      utterance.rate = 0.9;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
      setSpeaking(true);
    },
  };
}
