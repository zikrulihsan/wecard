import { useEffect, useRef, useState, type CSSProperties, type Ref } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { Garland, type LightState } from "@/components/game/play-progress";
import { OPTION_LETTERS } from "@/lib/cards/formats";
import { skyStyle } from "@/lib/game/atmosphere";
import type { SampleQuestion } from "@/lib/themes/types";
import { cn } from "@/lib/utils";

/**
 * Sekitar lima detik per kartu, hampir dua detik di antaranya untuk membaca
 * soal sebelum dijawab. Kartu pertama dijawab lebih cepat (FIRST_AIM_MS) supaya
 * pengunjung langsung sadar ini permainan. Jarinya berjalan pelan selama soal
 * dibaca, mengetuk, benar/salahnya muncul, kartunya berbalik ke jawabannya,
 * lalu digeser.
 */
const PHASES = [
  { name: "aim", ms: 1800 },
  { name: "tap", ms: 110 },
  { name: "picked", ms: 500 },
  { name: "flip", ms: 450 },
  { name: "explain", ms: 1700 },
  { name: "swipe", ms: 320 },
] as const;

const FIRST_AIM_MS = 1200;

type Phase = (typeof PHASES)[number]["name"];

const reached = (phase: Phase, from: Phase) =>
  PHASES.findIndex(({ name }) => name === phase) >= PHASES.findIndex(({ name }) => name === from);

/** Arah percikan dari pilihan yang benar. */
const SPARKS = Array.from({ length: 22 }, (_, index) => {
  const angle = (index / 22) * Math.PI * 2;
  const reach = [70, 120, 95][index % 3];
  return {
    "--spark-x": `${Math.round(Math.cos(angle) * reach)}px`,
    "--spark-y": `${Math.round(Math.sin(angle) * reach - 24)}px`,
    color: ["#ffd45e", "#f97316", "#ef5a8f", "#2a9d8f"][index % 4],
  } as CSSProperties;
});

/** Lampu di untaian progres, sebanyak kartu dalam satu permainan. */
const LIGHTS = 10;

const FACE = "absolute inset-0 flex flex-col overflow-hidden rounded-2xl bg-white shadow-lg";
// Safari lama (iOS < 15.4) hanya mengenal versi berawalan -webkit-.
const HIDDEN_BACKFACE = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" } as const;

const isRight = (item: SampleQuestion) => (item.pickedIndex ?? item.correctIndex) === item.correctIndex;

/** Tempat jari menunggu, sama dengan posisinya di HTML hasil build. */
const REST = { x: 190, y: 320 };

const translate = ({ x, y }: { x: number; y: number }) => `translate(${x}px, ${y}px)`;

type DemoLabels = { right: string; wrong: string; trick: string; answer: string; points: (score: number) => string; streak: (count: number) => string };

/**
 * Layar HP yang memainkan kartu soal sendiri, berulang. Hanya gambar bergerak:
 * isinya disembunyikan dari pembaca layar dan tidak menerima ketukan sendiri.
 * Langit, lampu, dan percikannya mengikuti layar main (PlaySky, PlayProgress,
 * burstSparks). Jamnya tidak: di sini berputar pelan terus dan tidak diulang
 * tiap kartu, supaya tidak mengalihkan mata dari kartunya. Geraknya CSS, bukan
 * framer-motion, supaya tidak menunggu kode animasinya selesai diunduh.
 */
export function PhoneDemo({ seriesSlug, questions, labels, className }: {
  seriesSlug: string;
  questions: SampleQuestion[];
  labels: DemoLabels;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const finger = useRef<HTMLDivElement>(null);
  const burst = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0);
  const { name, ms } = PHASES[step % PHASES.length];
  const phase: Phase = reduceMotion ? "explain" : name;
  const card = Math.floor(step / PHASES.length);

  useEffect(() => {
    if (!inView || reduceMotion) return;
    const timer = window.setTimeout(() => setStep((value) => value + 1), step === 0 ? FIRST_AIM_MS : ms);
    return () => window.clearTimeout(timer);
  }, [inView, reduceMotion, ms, step]);

  // Letak pilihan dihitung dari tata letaknya, bukan dari tampilannya di layar:
  // kartunya bisa sedang bergerak saat jarinya berangkat.
  useEffect(() => {
    if (!inView || reduceMotion) return;
    const moveTo = (point: { x: number; y: number }) => {
      if (finger.current) finger.current.style.transform = translate(point);
    };
    if (phase === "flip") moveTo(REST);
    if (phase === "swipe") moveTo({ x: 20, y: REST.y - 20 });
    if (phase !== "aim") return;
    let x = 0;
    let y = 0;
    let node: HTMLElement | null = target.current;
    if (!node) return;
    const { offsetWidth, offsetHeight } = node;
    while (node && node !== screen.current) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent as HTMLElement | null;
    }
    moveTo({ x: x + offsetWidth * 0.62, y: y + offsetHeight * 0.6 });
    if (burst.current) burst.current.style.transform = translate({ x: x + offsetWidth / 2, y: y + offsetHeight / 2 });
  }, [inView, reduceMotion, phase, card]);

  const position = card % questions.length;
  const clockState: CSSProperties = { animationPlayState: inView ? "running" : "paused" };
  /** Kartu di belakang hilang selama kartu di atasnya berbalik. */
  const flipping = phase === "flip";
  const answered = reached(phase, "picked");
  const won = answered && isRight(questions[position]);
  const done = questions.slice(0, answered ? position + 1 : position);
  const lights = Array.from({ length: LIGHTS }, (_, index): LightState =>
    index < done.length ? (isRight(done[index]) ? "on" : "missed") : index === position ? "current" : "off");
  const lastMiss = done.map(isRight).lastIndexOf(false);
  const streak = done.length - 1 - lastMiss;

  return (
    <div ref={ref} aria-hidden className={cn("pointer-events-none relative mx-auto w-[19rem] select-none", className)}>
      <div className="rounded-[2.5rem] bg-neutral-900 p-2.5 shadow-2xl shadow-rose-900/25">
        <div ref={screen} className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-sky-50 via-indigo-50 to-violet-50 px-3 pt-3 pb-4">
          <div className="absolute inset-0 transition-opacity duration-700" style={{ ...skyStyle(seriesSlug), opacity: 0.35 + (done.length / questions.length) * 0.5 }} />
          {!reduceMotion && (
            <div className="absolute top-1/2 left-1/2 size-[44rem] -translate-x-1/2 -translate-y-1/2">
              {/* Bagian berwarna tersapu jarumnya, seperti ClockSweep: belahan kanan dulu, lalu kiri. */}
              <div className="demo-clock-face absolute inset-0" style={clockState}>
                <div className="absolute inset-y-0 right-0 left-1/2 overflow-hidden">
                  <div className="demo-clock-right size-full origin-left bg-primary/45" style={clockState} />
                </div>
                <div className="absolute inset-y-0 right-1/2 left-0 overflow-hidden">
                  <div className="demo-clock-left size-full origin-right bg-primary/45" style={clockState} />
                </div>
              </div>
              <div className="absolute top-0 left-1/2 h-1/2 w-0.5 -translate-x-1/2 bg-white/50" />
              <div className="demo-clock-hand absolute inset-0" style={clockState}>
                <div className="absolute top-0 left-1/2 h-1/2 w-1 -translate-x-1/2 bg-white/90" />
              </div>
              <div className="absolute top-1/2 left-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow" />
            </div>
          )}
          {won && <div key={card} className="demo-glow absolute inset-0" />}
          <div className="relative mx-auto mb-2 h-4 w-16 rounded-full bg-neutral-900" />
          <div className="relative mb-1.5">
            <div className="flex h-6 items-center justify-between text-[11px]">
              <span className="rounded-full bg-white/85 px-2.5 py-1 font-semibold text-neutral-700">Kartu {position + 1} dari {LIGHTS}</span>
              {streak >= 2 && <span key={streak} className="demo-pop rounded-full bg-orange-600 px-2.5 py-1 font-bold text-white shadow">{labels.streak(streak)}</span>}
            </div>
            <Garland lights={lights} star={false} />
          </div>
          <div className="relative h-[22rem]">
            {/* Kartu berikutnya sudah ada di bawahnya, jadi begitu digeser
                langsung terlihat. */}
            {[card + 1, card].map((number) => (
              <DemoCard
                key={number}
                item={questions[number % questions.length]}
                phase={number === card ? phase : null}
                hidden={number !== card && flipping}
                labels={labels}
                targetRef={number === card ? target : undefined}
              />
            ))}
          </div>
          <div ref={burst} className="absolute top-0 left-0 z-10">
            {won && !reduceMotion && SPARKS.map((style, index) => (
              <svg key={`${card}-${index}`} viewBox="0 0 24 24" className="demo-spark absolute -mt-2 -ml-2 size-4" style={style}>
                <path d="M12 0l3.4 8.6L24 12l-8.6 3.4L12 24l-3.4-8.6L0 12l8.6-3.4z" fill="currentColor" />
              </svg>
            ))}
          </div>
          {!reduceMotion && (
            <div
              ref={finger}
              className="absolute top-0 left-0 z-10 transition-transform duration-[320ms] ease-out"
              style={{
                transform: translate(REST),
                transitionDuration: phase === "aim" ? (card === 0 ? "1000ms" : "1500ms") : undefined,
              }}
            >
              <div className={cn("-mt-4 -ml-4 transition duration-150", phase === "tap" && "scale-75", (phase === "flip" || phase === "explain") && "opacity-0")}>
                <div className="demo-finger size-8 rounded-full border-2 border-white bg-pink-500/60 shadow-lg shadow-pink-900/30" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** `phase` kosong: kartu ini masih menunggu di bawah kartu yang dimainkan. */
function DemoCard({ item, phase, hidden, labels, targetRef }: {
  item: SampleQuestion;
  phase: Phase | null;
  hidden: boolean;
  labels: DemoLabels;
  targetRef?: Ref<HTMLDivElement>;
}) {
  const answered = phase !== null && reached(phase, "picked");
  const explained = phase !== null && reached(phase, "flip");
  const pickedIndex = item.pickedIndex ?? item.correctIndex;
  const right = isRight(item);

  const stateOf = (index: number) => {
    if (phase === "tap" && index === pickedIndex) return "held";
    if (!answered) return "idle";
    if (index === item.correctIndex) return "right";
    return index === pickedIndex ? "wrong" : "muted";
  };
  const optionProps = (index: number) => {
    const state = stateOf(index);
    return {
      ref: index === pickedIndex ? targetRef : undefined,
      className: cn(
        "relative rounded-lg border transition duration-150",
        state === "idle" && "border-neutral-200 text-neutral-800",
        state === "held" && "scale-95 border-pink-500 bg-pink-50 text-neutral-900",
        state === "right" && "border-emerald-500 bg-emerald-50 font-semibold text-emerald-900",
        state === "wrong" && "border-rose-500 bg-rose-50 text-rose-900",
        state === "muted" && "border-neutral-200 text-neutral-500",
      ),
    };
  };
  const mark = (index: number) => {
    const state = stateOf(index);
    return state === "right" ? "✓" : state === "wrong" ? "✕" : null;
  };

  return (
    <div
      className={cn(
        "absolute inset-0 transition duration-[320ms] ease-in",
        phase === null && "scale-95",
        hidden && "opacity-0 duration-100",
        phase === "swipe" && "-translate-x-[125%] -rotate-12",
      )}
    >
      <div className={cn("size-full perspective-[900px]", phase === "picked" && !right && "demo-shake")}>
        <div className={cn("relative size-full transition-transform duration-[450ms] ease-in-out transform-3d", explained && "rotate-y-180")}>
          <div className={cn(FACE, "p-3.5")} style={HIDDEN_BACKFACE}>
            <p className="text-[11px] font-semibold text-pink-600">{item.subject} · {item.topic}</p>
            <div className="mt-3 space-y-2.5">
              <p className={cn("text-center font-semibold leading-snug text-neutral-900", item.question.length > 60 ? "text-[13px]" : "text-base")}>{item.question}</p>
              <div className="space-y-1.5">
                {item.options.map((option, index) => {
                  const { ref, className } = optionProps(index);
                  return (
                    <div key={option} ref={ref} className={cn(className, "flex items-start gap-1.5 px-2 py-[5px] text-[11px] leading-snug")}>
                      <span className="font-semibold">{OPTION_LETTERS[index]}.</span>
                      <span className="flex-1">{option}</span>
                      <span>{mark(index)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <div className={cn(FACE, "justify-center gap-2.5 p-3.5")} style={{ ...HIDDEN_BACKFACE, transform: "rotateY(180deg)" }}>
            <p className={cn("rounded-full py-1.5 text-center text-sm font-bold", right ? "bg-emerald-100 text-emerald-900" : "bg-rose-100 text-rose-900")}>
              {right ? labels.right : labels.wrong}
            </p>
            {item.scores ? (
              <ul className="space-y-1 text-[11px] leading-snug">
                {item.options.map((option, index) => (
                  <li key={option} className={cn("flex gap-1.5 rounded-lg px-2 py-1", index === item.correctIndex ? "bg-emerald-50 font-semibold text-emerald-900" : "text-neutral-600")}>
                    <span className="flex-1">{option}</span>
                    <span className="shrink-0 font-bold tabular-nums">{labels.points(item.scores![index])}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="py-2 text-center">
                <p className="text-[11px] font-semibold text-neutral-500">{labels.answer}</p>
                <p className="mt-1 text-xl leading-tight font-extrabold text-balance text-neutral-900">{item.options[item.correctIndex]}</p>
              </div>
            )}
            <div className="rounded-xl bg-amber-50 px-3 py-2.5">
              <p className="text-xs font-bold text-amber-800">{labels.trick}</p>
              <p className="mt-0.5 text-sm leading-snug text-neutral-800">{item.trick}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
