import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronLeft, Play } from "lucide-react";
import type { GameCard } from "@flipcard/types";
import { LocalPlay } from "@/components/game/local-play";
import { scoreQuiz } from "@/components/game/quiz-score";
import { Button, buttonVariants } from "@/components/ui/button";
import { toGameCards, type CardRow } from "@/lib/cards/to-game-cards";
import { useT } from "@/lib/i18n";
import samples from "@/content/cpns-contoh-format.json";

/**
 * Halaman contoh soal format baru gaya SKD (bacaan, tabel, kecukupan data,
 * perkiraan terdekat, TKP berpoin). Soalnya dibundel sebagai JSON dari
 * packages/supabase/content/cpns_bank/format_baru.py, jadi bisa dicoba
 * tanpa menyentuh database. Tidak ditautkan dari menu.
 */
export default function CpnsSamplesPage() {
  const t = useT();
  const { slug = "latihan-skd-cpns" } = useParams();
  const cards = useMemo(() => toGameCards(samples as unknown as CardRow[]), []);
  const groups = useMemo(() => {
    const map = new Map<string, GameCard[]>();
    for (const card of [...cards].sort((a, b) => a.sectionName.localeCompare(b.sectionName))) map.set(card.sectionName, [...(map.get(card.sectionName) ?? []), card]);
    return [...map.entries()];
  }, [cards]);
  const [playing, setPlaying] = useState<{ cards: GameCard[]; key: number } | null>(null);

  if (playing) {
    return (
      <LocalPlay
        key={playing.key}
        theme="pink"
        language="id"
        cards={playing.cards}
        badge={t.samples.badge}
        quiz
        onExit={() => setPlaying(null)}
        renderDone={(results) => {
          const { correct, total } = scoreQuiz(playing.cards, results);
          return (
            <div className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-sky-50 via-indigo-50 to-violet-50 px-6">
              <div className="w-full max-w-md space-y-4 text-center">
                <p className="text-5xl font-extrabold tabular-nums">
                  {correct}<span className="text-2xl text-muted-foreground">/{total}</span>
                </p>
                <p className="text-muted-foreground">{t.samples.doneBody}</p>
                <Button size="lg" className="w-full rounded-full" onClick={() => setPlaying(null)}>{t.samples.back}</Button>
              </div>
            </div>
          );
        }}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-gradient-to-br from-sky-50 via-indigo-50 to-violet-50 px-4 py-8">
      <div className="mx-auto max-w-screen-sm space-y-5">
        <Link to={`/seri/${slug}/jalur`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
          <ChevronLeft className="size-4" />{t.samples.toPath}
        </Link>
        <header className="space-y-2">
          <h1 className="text-2xl font-bold">{t.samples.title}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{t.samples.intro}</p>
        </header>
        <Button size="lg" className="w-full rounded-full" onClick={() => setPlaying({ cards, key: Date.now() })}>
          <Play className="size-4" />{t.samples.playAll(cards.length)}
        </Button>
        <ul className="space-y-2">
          {groups.map(([name, group]) => (
            <li key={name}>
              <button
                type="button"
                onClick={() => setPlaying({ cards: group, key: Date.now() })}
                className={buttonVariants({ variant: "outline", className: "h-auto w-full justify-between rounded-2xl bg-white px-4 py-3" })}
              >
                <span className="font-semibold">{name}</span>
                <span className="text-xs text-muted-foreground">{t.samples.count(group.length)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
