import { useEffect } from "react";
import { Confetti } from "@/components/game/confetti";
import { scoreQuiz } from "@/components/game/quiz-score";
import { seriesCelebration } from "@/lib/game/celebration";
import { playSound } from "@/lib/game/sounds";

/**
 * Penutup di layar hasil: bunyi sekali, ditambah kertas atau emoji yang
 * berjatuhan sesuai serinya (lihat `lib/game/celebration.ts`). Kuis dengan
 * skor di bawah `goodPercent` mendapat bunyi tenang saja, bukan sorak.
 */
export function Celebrate({
  cards,
  results,
  seriesSlug,
  goodPercent = 50,
}: {
  cards: Parameters<typeof scoreQuiz>[0];
  results: Record<string, boolean>;
  seriesSlug?: string;
  goodPercent?: number;
}) {
  const { correct, total } = scoreQuiz(cards, results);
  const style = seriesCelebration(seriesSlug);
  const festive = style !== "calm" && correct * 100 >= goodPercent * total;
  useEffect(() => {
    playSound(!festive ? "doneSoft" : style === "paper" ? "done" : "doneEmoji");
  }, [festive, style]);
  if (!festive) return null;
  return <Confetti emojis={style === "paper" ? undefined : style} />;
}
