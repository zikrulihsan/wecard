import { useEffect, useState, type ReactNode } from "react";
import { m, useReducedMotion } from "framer-motion";
import type { GameCard } from "@flipcard/types";
import { CardPreview } from "@/components/cards/card-display";
import { scoreQuiz } from "@/components/game/quiz-score";
import { playSound } from "@/lib/game/sounds";
import { seriesCover } from "@/lib/series-covers";

const MAX_CARDS = 10;
/** Deck obrolan tidak punya skor: kipasnya sekadar kartu yang dimainkan. */
const TALK_CARDS = 5;
const START_MS = 250;
const STEP_MS = 120;

/** Kartu digambar seukuran di layar main, lalu dikecilkan ke lebar 72px. */
const CARD_WIDTH = 342;
const CARD_SCALE = 72 / CARD_WIDTH;

/** Kartu yang dijawab benar, atau kartu pertama di deck obrolan. */
function fanCards(cards: GameCard[], results: Record<string, boolean>) {
  const won = scoreQuiz(cards, results).total > 0 ? cards.filter((card) => results[card.id] === true) : cards;
  return won.slice(0, fanCount(cards, results));
}

function fanCount(cards: GameCard[], results: Record<string, boolean>) {
  const { correct, total } = scoreQuiz(cards, results);
  return Math.min(total > 0 ? correct : Math.min(cards.length, TALK_CARDS), MAX_CARDS);
}

/** Berapa lama sampai kipasnya selesai dibuka, supaya soraknya menyusul. */
export function fanDuration(cards: GameCard[], results: Record<string, boolean>) {
  const count = fanCount(cards, results);
  return count > 0 ? START_MS + count * STEP_MS + 150 : 0;
}

/** Kartu yang dijawab benar dibuka seperti kipas di layar hasil. Tanpa kartu benar: `fallback`. */
export function WonFan({
  cards,
  results,
  seriesSlug,
  fallback = null,
}: {
  cards: GameCard[];
  results: Record<string, boolean>;
  seriesSlug?: string;
  fallback?: ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  const shown = fanCards(cards, results);
  const count = shown.length;
  const [silent] = useState(reduceMotion);

  useEffect(() => {
    if (silent) return;
    const timers = Array.from({ length: count }, (_, i) =>
      setTimeout(() => playSound("count", i), START_MS + i * STEP_MS));
    return () => timers.forEach(clearTimeout);
  }, [count, silent]);

  if (count === 0) return fallback;
  const spread = Math.min(13, 64 / Math.max(count - 1, 1));
  return (
    <div aria-hidden className="relative mx-auto h-32 w-full max-w-xs">
      {shown.map((card, i) => {
        const angle = (i - (count - 1) / 2) * spread;
        return (
          <m.div
            key={card.id}
            className="absolute left-1/2 top-4 -ml-9 h-24 w-18 rounded-xl shadow-md"
            style={{ transformOrigin: "50% 190%" }}
            initial={reduceMotion ? false : { opacity: 0, y: 160, rotate: angle - 25, scale: 0.6 }}
            animate={{ opacity: 1, y: 0, rotate: angle, scale: 1 }}
            transition={{ type: "spring", stiffness: 320, damping: 22, delay: (START_MS + i * STEP_MS) / 1000 }}
          >
            <div className="absolute left-0 top-0 origin-top-left" style={{ width: CARD_WIDTH, height: CARD_WIDTH * (4 / 3), transform: `scale(${CARD_SCALE})` }}>
              <CardPreview card={card} strip={seriesCover(seriesSlug ?? "")?.banner} />
            </div>
          </m.div>
        );
      })}
    </div>
  );
}
