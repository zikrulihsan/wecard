import { useEffect, useRef, useState, type CSSProperties, type Ref } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { FigureSvg } from "@/components/cards/figure-view";
import { OPTION_LETTERS } from "@/lib/cards/formats";
import type { SampleQuestion } from "@/lib/themes/types";
import { cn } from "@/lib/utils";

/**
 * Jari menuju pilihan, mengetuk, benar/salahnya muncul, caranya naik, lalu
 * kartunya digeser. Jarinya bergerak sejak awal tiap kartu, jadi tidak ada
 * saat yang diam menunggu.
 */
const PHASES = [
  { name: "aim", ms: 700 },
  { name: "tap", ms: 140 },
  { name: "picked", ms: 450 },
  { name: "explain", ms: 2400 },
  { name: "swipe", ms: 380 },
] as const;

type Phase = (typeof PHASES)[number]["name"];

const reached = (phase: Phase, from: Phase) =>
  PHASES.findIndex(({ name }) => name === phase) >= PHASES.findIndex(({ name }) => name === from);

/** Arah percikan dari pilihan yang benar. */
const SPARKS = Array.from({ length: 12 }, (_, index) => {
  const angle = (index / 12) * Math.PI * 2;
  const reach = index % 2 ? 44 : 66;
  return {
    "--spark-x": `${Math.round(Math.cos(angle) * reach)}px`,
    "--spark-y": `${Math.round(Math.sin(angle) * reach * 0.7 - 12)}px`,
    backgroundColor: ["#ffd45e", "#f97316", "#ef5a8f", "#2a9d8f"][index % 4],
  } as CSSProperties;
});

/** Tempat jari menunggu, sama dengan posisinya di HTML hasil build. */
const REST = { x: 190, y: 380 };

const translate = ({ x, y }: { x: number; y: number }) => `translate(${x}px, ${y}px)`;

type DemoLabels = { right: string; wrong: string; trick: string; points: (score: number) => string };

/**
 * Layar HP yang memainkan kartu soal sendiri, berulang. Hanya gambar bergerak:
 * isinya disembunyikan dari pembaca layar dan tidak menerima ketukan sendiri.
 * Geraknya CSS, bukan framer-motion, supaya tidak menunggu kode animasinya
 * selesai diunduh.
 */
export function PhoneDemo({ questions, labels, className }: {
  questions: SampleQuestion[];
  labels: DemoLabels;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const finger = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0);
  const { name, ms } = PHASES[step % PHASES.length];
  const phase: Phase = reduceMotion ? "explain" : name;
  const card = Math.floor(step / PHASES.length);

  useEffect(() => {
    if (!inView || reduceMotion) return;
    const timer = window.setTimeout(() => setStep((value) => value + 1), ms);
    return () => window.clearTimeout(timer);
  }, [inView, reduceMotion, ms, step]);

  // Letak pilihan dihitung dari tata letaknya, bukan dari tampilannya di layar:
  // kartunya bisa sedang bergerak saat jarinya berangkat.
  useEffect(() => {
    if (!inView || reduceMotion) return;
    const moveTo = (point: { x: number; y: number }) => {
      if (finger.current) finger.current.style.transform = translate(point);
    };
    if (phase === "explain") moveTo(REST);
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
  }, [inView, reduceMotion, phase, card]);

  const position = card % questions.length;

  return (
    <div ref={ref} aria-hidden className={cn("pointer-events-none relative mx-auto w-[19rem] select-none", className)}>
      <div className="rounded-[2.5rem] bg-neutral-900 p-2.5 shadow-2xl shadow-rose-900/25">
        <div ref={screen} className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-sky-50 via-indigo-50 to-violet-50 px-3 pt-3 pb-4">
          <div className="mx-auto mb-3 h-4 w-16 rounded-full bg-neutral-900" />
          <div className="mb-3 space-y-1.5">
            <p className="text-center text-[11px] font-semibold text-neutral-600">Kartu {position + 1} dari 10</p>
            <div className="h-1.5 overflow-hidden rounded-full bg-white">
              <div className="h-full rounded-full bg-pink-500 transition-[width] duration-500" style={{ width: `${(position + 1) * 10}%` }} />
            </div>
          </div>
          <div className="relative h-[27.5rem]">
            {/* Kartu berikutnya sudah ada di bawahnya, jadi begitu digeser
                langsung terlihat. */}
            {[card + 1, card].map((number) => (
              <DemoCard
                key={number}
                item={questions[number % questions.length]}
                phase={number === card ? phase : null}
                labels={labels}
                targetRef={number === card ? target : undefined}
              />
            ))}
          </div>
          {!reduceMotion && (
            <div
              ref={finger}
              className="absolute top-0 left-0 z-10 transition-transform duration-[380ms] ease-out"
              style={{
                transform: translate(REST),
                transitionDuration: phase === "aim" ? "620ms" : undefined,
              }}
            >
              <div className={cn("-mt-4 -ml-4 transition duration-150", phase === "tap" && "scale-75", phase === "explain" && "opacity-0")}>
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
function DemoCard({ item, phase, labels, targetRef }: {
  item: SampleQuestion;
  phase: Phase | null;
  labels: DemoLabels;
  targetRef?: Ref<HTMLDivElement>;
}) {
  const answered = phase !== null && reached(phase, "picked");
  const explained = phase !== null && reached(phase, "explain");
  const pickedIndex = item.pickedIndex ?? item.correctIndex;
  const right = pickedIndex === item.correctIndex;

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
        state === "wrong" && "demo-shake border-rose-500 bg-rose-50 text-rose-900",
        state === "muted" && "border-neutral-200 text-neutral-500",
      ),
    };
  };
  const mark = (index: number) => {
    const state = stateOf(index);
    return state === "right" ? "✓" : state === "wrong" ? "✕" : null;
  };
  const sparks = (index: number) =>
    answered && right && index === pickedIndex && (
      <span className="absolute top-1/2 left-1/2 z-10">
        {SPARKS.map((style, spark) => <span key={spark} className="demo-spark absolute size-1.5 rounded-[2px]" style={style} />)}
      </span>
    );

  return (
    <div
      className={cn(
        "absolute inset-0 flex flex-col overflow-hidden rounded-2xl bg-white shadow-lg transition duration-[380ms] ease-in",
        phase === null && "scale-95",
        phase === "swipe" && "-translate-x-[125%] -rotate-12",
      )}
    >
      <div className="flex shrink-0 flex-col px-3.5 pt-3.5 pb-2.5">
        <p className="text-[11px] font-semibold text-pink-600">{item.subject} · {item.topic}</p>
        <div className="mt-3 space-y-2.5">
          {item.figure && (
            <div className="flex gap-1.5">
              {item.figure.panels.map((panel, index) => (
                <span
                  key={index}
                  className={cn(
                    "flex aspect-square min-w-0 flex-1 items-center justify-center overflow-hidden rounded-lg border bg-white",
                    panel ? "border-neutral-300" : answered ? "border-emerald-500 bg-emerald-50" : "border-dashed border-pink-400 bg-pink-50 text-xl font-bold text-pink-600",
                  )}
                >
                  {panel ? <FigureSvg shapes={panel} />
                    : answered ? <span className="demo-pop size-full"><FigureSvg shapes={item.figure!.options[item.correctIndex]} /></span>
                    : "?"}
                </span>
              ))}
            </div>
          )}
          <p className={cn("text-center font-semibold leading-snug text-neutral-900", item.question.length > 60 ? "text-[13px]" : "text-base")}>{item.question}</p>
          {item.figure ? (
            <div className="grid grid-cols-5 gap-1.5">
              {item.figure.options.map((shapes, index) => {
                const { ref, className } = optionProps(index);
                return (
                  <div key={index} ref={ref} className={cn(className, "p-1 text-center text-[11px]")}>
                    {OPTION_LETTERS[index]} {mark(index)}
                    <FigureSvg shapes={shapes} />
                    {sparks(index)}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-1.5">
              {item.options.map((option, index) => {
                const { ref, className } = optionProps(index);
                return (
                  <div key={option} ref={ref} className={cn(className, "flex items-start gap-1.5 px-2 py-[5px] text-[11px] leading-snug")}>
                    <span className="font-semibold">{OPTION_LETTERS[index]}.</span>
                    <span className="flex-1">{option}</span>
                    {item.scores && explained
                      ? <span className="demo-pop shrink-0 font-bold tabular-nums">{labels.points(item.scores[index])}</span>
                      : <span>{mark(index)}</span>}
                    {sparks(index)}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      {/* Tepat di bawah pilihannya, supaya di HP tidak tertutup tombol ajakan. */}
      <div className={cn("mx-2 grid shrink-0 transition-[grid-template-rows] duration-300 ease-out", explained ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="overflow-hidden rounded-xl">
          <p className={cn("px-3 py-1.5 text-xs font-bold", right ? "bg-emerald-100 text-emerald-900" : "bg-rose-100 text-rose-900")}>
            {right ? labels.right : labels.wrong}
          </p>
          <p className="bg-amber-50 px-3 py-2 text-xs leading-snug text-neutral-800">
            <span className="font-bold text-amber-800">{labels.trick}:</span> {item.trick}
          </p>
        </div>
      </div>
    </div>
  );
}
