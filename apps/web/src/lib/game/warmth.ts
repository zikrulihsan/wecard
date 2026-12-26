import type { GameCard } from "@flipcard/types";
import { hasAnswerSide } from "@/lib/cards/formats";
import { correctStreak } from "@/lib/game/streak";

/** Seberapa terasa suasana latarnya (0 sampai 1): naik tiap benar, paling cepat saat beruntun. */
export function playWarmth(cards: GameCard[], index: number, results: Record<string, boolean>) {
  const scored = cards.some((card) => hasAnswerSide(card.cardType) && !card.details?.openEnded);
  // Kartu obrolan tidak punya benar atau salah: naik seiring kartunya.
  if (!scored) return 0.12 + 0.7 * (index / Math.max(cards.length, 1));
  const current = cards[index];
  const streak = correctStreak(cards, results, current && results[current.id] !== undefined ? index : index - 1);
  const won = cards.filter((card) => results[card.id] === true).length;
  return Math.min(1, 0.15 + 0.2 * Math.min(streak, 4) + 0.4 * (won / cards.length));
}
