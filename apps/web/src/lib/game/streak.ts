/** Benar beruntun, dihitung mundur dari kartu ke-`last`. */
export function correctStreak(cards: { id: string }[], results: Record<string, boolean>, last: number): number {
  let streak = 0;
  for (let i = last; i >= 0 && results[cards[i].id] === true; i--) streak += 1;
  return streak;
}
