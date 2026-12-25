import { useEffect, useRef, useState } from "react";
import { m, useInView, useReducedMotion } from "framer-motion";
import type { SampleQuestion } from "@/lib/themes/types";
import { cn } from "@/lib/utils";

/** Soal tampil, jawaban dipilih, lalu kartu berbalik ke caranya. */
const PHASES = [
  { name: "question", ms: 2400 },
  { name: "picked", ms: 1100 },
  { name: "trick", ms: 4200 },
] as const;

const HIDDEN_BACKFACE = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" } as const;

/**
 * Layar HP yang memainkan kartu soal sendiri, berulang. Hanya gambar bergerak:
 * isinya disembunyikan dari pembaca layar dan tidak menerima ketukan sendiri.
 */
export function PhoneDemo({ questions, correctLabel, trickLabel, className }: {
  questions: SampleQuestion[];
  correctLabel: string;
  trickLabel: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0);
  const phase = PHASES[step % PHASES.length];
  const index = Math.floor(step / PHASES.length) % questions.length;
  const item = questions[index];

  useEffect(() => {
    if (!inView || reduceMotion) return;
    const timer = window.setTimeout(() => setStep((value) => value + 1), phase.ms);
    return () => window.clearTimeout(timer);
  }, [inView, reduceMotion, phase, step]);

  // Tanpa gerak: langsung tunjukkan jawaban yang benar di sisi soal.
  const picked = reduceMotion || phase.name !== "question";
  const flipped = !reduceMotion && phase.name === "trick";

  return (
    <div ref={ref} aria-hidden className={cn("pointer-events-none relative mx-auto w-64 select-none", className)}>
      <div className="rounded-[2.5rem] bg-neutral-900 p-2.5 shadow-2xl shadow-rose-900/25">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-sky-50 via-indigo-50 to-violet-50 px-3.5 pt-3 pb-4">
          <div className="mx-auto mb-3 h-4 w-16 rounded-full bg-neutral-900" />
          <div className="mb-3 space-y-1.5">
            <p className="text-center text-[11px] font-semibold text-neutral-600">Kartu {index + 1} dari 10</p>
            <div className="h-1.5 overflow-hidden rounded-full bg-white">
              <div className="h-full rounded-full bg-pink-500 transition-[width] duration-500" style={{ width: `${(index + 1) * 10}%` }} />
            </div>
          </div>
          <m.div
            key={index}
            initial={step === 0 ? false : { x: 60, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            style={{ perspective: "1000px" }}
          >
            <m.div
              className="relative h-80"
              initial={false}
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
              style={{ transformStyle: "preserve-3d" }}
            >
              <div className="absolute inset-0 flex flex-col rounded-2xl bg-white p-4 shadow-lg" style={HIDDEN_BACKFACE}>
                <p className="text-[11px] font-semibold text-pink-600">{item.subject} · {item.topic}</p>
                <p className={cn("my-auto text-center font-semibold leading-snug text-neutral-900", item.question.length > 30 ? "text-sm" : "text-lg")}>{item.question}</p>
                <div className="space-y-1.5">
                  {item.options.map((option, optionIndex) => {
                    const right = picked && optionIndex === item.correctIndex;
                    return (
                      <div
                        key={option}
                        className={cn(
                          "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors duration-200",
                          right ? "border-emerald-500 bg-emerald-50 font-semibold text-emerald-900"
                            : picked ? "border-neutral-100 text-neutral-400" : "border-neutral-200 text-neutral-800",
                        )}
                      >
                        <span className="font-semibold">{"ABCDE"[optionIndex]}.</span>
                        <span className="flex-1">{option}</span>
                        {right && <span>✓</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
              <div
                className="absolute inset-0 flex flex-col justify-center gap-4 rounded-2xl bg-white p-4 text-center shadow-lg"
                style={{ ...HIDDEN_BACKFACE, transform: "rotateY(180deg)" }}
              >
                <p className="mx-auto rounded-full bg-emerald-600 px-4 py-1.5 text-sm font-bold text-white">{correctLabel}</p>
                <p className="text-2xl font-extrabold text-neutral-900">{item.options[item.correctIndex]}</p>
                <div className="rounded-xl bg-amber-50 p-3 text-left">
                  <p className="text-xs font-bold text-amber-800">{trickLabel}</p>
                  <p className="mt-1 text-sm leading-snug text-neutral-800">{item.trick}</p>
                </div>
              </div>
            </m.div>
          </m.div>
        </div>
      </div>
    </div>
  );
}
