import type { Ref } from "react";
import { m, useReducedMotion } from "framer-motion";
import type { GameCard } from "@flipcard/types";
import { GameProgressBar } from "@/components/game/progress-bar";
import { hasAnswerSide } from "@/lib/cards/formats";
import { lightShape } from "@/lib/game/atmosphere";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Lebih dari ini lampunya terlalu rapat untuk dilihat satu per satu. */
const MAX_LIGHTS = 20;
/** Deck obrolan yang panjang: sepuluh lampu mewakili seluruh deck. */
const TALK_LIGHTS = 10;

type LightState = "on" | "missed" | "current" | "off";

/** Kartu yang bisa benar atau salah, jadi bisa dikumpulkan. */
export function isScored(card: GameCard) {
  return hasAnswerSide(card.cardType) && !card.details?.openEnded;
}

/**
 * Baris progres layar main: untaian lampu, benar beruntun, dan tempat kartu
 * benar terkumpul (`pileRef`, tujuan terbangnya kartu).
 */
export function PlayProgress({
  cards,
  index,
  results,
  streak,
  seriesSlug,
  pileRef,
}: {
  cards: GameCard[];
  index: number;
  results: Record<string, boolean>;
  streak: number;
  seriesSlug?: string;
  pileRef: Ref<HTMLSpanElement>;
}) {
  const t = useT();
  const reduceMotion = useReducedMotion();
  const scored = cards.some(isScored);
  // Baru bertambah saat kartunya sudah pindah ke kumpulan.
  const won = cards.slice(0, index).filter((card) => results[card.id] === true).length;

  let lights: LightState[] | null = null;
  if (!scored) {
    const count = Math.min(cards.length, TALK_LIGHTS);
    const lit = Math.floor((index / cards.length) * count);
    lights = Array.from({ length: count }, (_, i) => (i < lit ? "on" : i === lit ? "current" : "off"));
  } else if (cards.length <= MAX_LIGHTS) {
    lights = cards.map((card, i) => {
      const result = results[card.id];
      if (result === true) return "on";
      if (result === false) return "missed";
      if (i === index) return "current";
      // Kartu tanpa benar/salah di deck campuran: menyala begitu lewat.
      return i < index && !isScored(card) ? "on" : "off";
    });
  }

  return (
    <div className="flex h-9 items-center gap-2">
      <div className="min-w-0 flex-1">
        {lights ? <Garland lights={lights} star={lightShape(seriesSlug) === "star"} /> : <GameProgressBar current={index} total={cards.length} bare />}
      </div>
      {scored && streak >= 2 && (
        <m.span
          key={`streak-${streak}`}
          initial={reduceMotion ? false : { scale: 0.6 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 400, damping: 12 }}
          aria-label={t.game.combo(streak)}
          className="shrink-0 rounded-full bg-orange-600 px-2.5 py-1 text-xs font-bold text-white shadow"
        >
          {t.game.comboShort(streak)}
        </m.span>
      )}
      {scored && (
        <m.span
          ref={pileRef}
          key={`won-${won}`}
          initial={false}
          animate={reduceMotion || won === 0 ? { scale: 1 } : { scale: [1, 1.2, 1] }}
          // Berdenyut saat kartunya sampai.
          transition={{ duration: 0.3, delay: 0.42 }}
          className="shrink-0 rounded-full bg-white/85 px-2.5 py-1 text-xs font-semibold tabular-nums text-neutral-800"
        >
          {t.game.collected(won)}
        </m.span>
      )}
    </div>
  );
}

/** Untaian lampu: satu per kartu, menyala kalau benar. */
function Garland({ lights, star }: { lights: LightState[]; star: boolean }) {
  const count = lights.length;
  /** Kabelnya melengkung: paling rendah di tengah (persen dari tinggi). */
  const sag = (x: number) => 18 + 34 * (1 - (2 * x - 1) ** 2);
  return (
    <div aria-hidden className="relative h-9">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
        <path d="M0 18Q50 86 100 18" fill="none" stroke="#a98a6d" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      {lights.map((state, i) => {
        const x = (i + 0.5) / count;
        return (
          <span
            key={i}
            className={cn(
              "absolute flex size-3 -translate-x-1/2 items-center justify-center transition-[color,filter] duration-300",
              state === "on" ? "text-amber-400 [filter:drop-shadow(0_0_5px_#fbbf24)]"
                : state === "missed" ? "text-neutral-500"
                : state === "current" ? "text-white"
                : "text-stone-300"
            )}
            style={{ left: `${x * 100}%`, top: `${sag(x)}%` }}
          >
            <svg viewBox="0 0 24 24" className="size-full overflow-visible">
              {star ? (
                <path d="M12 0l3.4 8.6L24 12l-8.6 3.4L12 24l-3.4-8.6L0 12l8.6-3.4z" fill="currentColor" stroke={state === "current" ? "#57534e" : "none"} strokeWidth="3" />
              ) : (
                <circle cx="12" cy="12" r="10" fill="currentColor" stroke={state === "current" ? "#57534e" : "none"} strokeWidth="4" />
              )}
            </svg>
          </span>
        );
      })}
    </div>
  );
}
