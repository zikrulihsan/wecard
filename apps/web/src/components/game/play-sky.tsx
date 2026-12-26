import { useEffect, type Ref } from "react";
import { m, useAnimationControls, useReducedMotion } from "framer-motion";
import { skyStyle } from "@/lib/game/atmosphere";
import { cn } from "@/lib/utils";

/**
 * Latar layar main. Langitnya makin terasa seiring permainan (`warmth`,
 * 0 sampai 1) dan berpendar sesaat tiap ada kartu benar. `clockRef` adalah
 * tempat CardTimer menggambar jam yang berputar.
 */
export function PlaySky({
  seriesSlug,
  cardClass,
  warmth,
  won,
  clockRef,
}: {
  seriesSlug?: string;
  /** Gradien tema, untuk deck tanpa seri. */
  cardClass: string;
  warmth: number;
  /** Jumlah kartu benar; pendarnya muncul tiap angka ini naik. */
  won: number;
  clockRef: Ref<HTMLDivElement>;
}) {
  const reduceMotion = useReducedMotion();
  const glow = useAnimationControls();
  useEffect(() => {
    if (won > 0 && !reduceMotion) glow.start({ opacity: [0, 0.7, 0], transition: { duration: 0.8 } });
  }, [won, glow, reduceMotion]);
  const sky = skyStyle(seriesSlug);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className={cn("absolute inset-0 transition-opacity duration-700", !sky && cn("bg-gradient-to-br", cardClass))}
        style={{ ...sky, opacity: warmth * 0.65 }}
      />
      {/* Memudar masuk sekali, supaya warna latar tidak meloncat dari PackScreen. */}
      <m.div ref={clockRef} className="absolute inset-0" initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} />
      <m.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={glow}
        style={{ backgroundImage: "radial-gradient(circle at 50% 55%, #ffe9a8, #ffe9a800 65%)" }}
      />
    </div>
  );
}
