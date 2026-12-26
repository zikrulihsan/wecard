import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Confetti } from "@/components/game/confetti";
import { scoreQuiz } from "@/components/game/quiz-score";
import { fanDuration } from "@/components/game/won-fan";
import type { GameCard } from "@flipcard/types";
import { seriesCelebration } from "@/lib/game/celebration";
import { playSound } from "@/lib/game/sounds";

/**
 * Penutup di layar hasil, setelah kipas kartunya terbuka: bunyi sekali,
 * ditambah kertas atau emoji yang menyembur sesuai serinya (lihat
 * `lib/game/celebration.ts`). Kuis dengan
 * skor di bawah `goodPercent` mendapat bunyi tenang saja, bukan sorak.
 */
export function Celebrate({
  cards,
  results,
  seriesSlug,
  goodPercent = 50,
}: {
  cards: GameCard[];
  results: Record<string, boolean>;
  seriesSlug?: string;
  goodPercent?: number;
}) {
  const { correct, total } = scoreQuiz(cards, results);
  const style = seriesCelebration(seriesSlug);
  const festive = style !== "calm" && correct * 100 >= goodPercent * total;
  const reduceMotion = useReducedMotion();
  const [wait] = useState(() => (reduceMotion ? 0 : fanDuration(cards, results)));
  const [started, setStarted] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      playSound(!festive ? "doneSoft" : style === "paper" ? "done" : "doneEmoji");
      setStarted(true);
    }, wait);
    return () => clearTimeout(timer);
  }, [festive, style, wait]);
  if (!festive || !started) return null;
  return <Confetti emojis={style === "paper" ? undefined : style} />;
}
