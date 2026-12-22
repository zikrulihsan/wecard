import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronLeft, Play, Timer } from "lucide-react";
import type { GameCard } from "@flipcard/types";
import { LocalPlay } from "@/components/game/local-play";
import { scoreQuiz } from "@/components/game/quiz-score";
import { Button } from "@/components/ui/button";
import { CardLoader } from "@/components/ui/card-loader";
import { toGameCards, type CardRow } from "@/lib/cards/to-game-cards";
import { useT } from "@/lib/i18n";
import { useLevelTimer } from "@/lib/path/level-timer";
import { TRYOUT_SECONDS_PER_CARD } from "@/lib/path/rules";
import { cn } from "@/lib/utils";

/** Baris soal di cpns-pratinjau.json (dibuat build.py dari packages/supabase/content/cpns_bank). */
type ReviewRow = CardRow & { materi: string; path_level: number; sort: number; order: number };

type Topic = { slug: string; name: string; materi: string; levels: GameCard[][] };

/** Baris soal di bank-soal-pratinjau.json (dibuat bank_build.py). */
type BankRow = CardRow & { materi: string; order: number; sort: number; free: boolean };

type Deck = { slug: string; name: string; materi: string; cards: GameCard[]; free: number };

const BANK = "BANK";
const BANK_ORDER = ["TWK", "TIU", "TKP"];

/**
 * Pratinjau semua soal bank CPNS langsung dari file soal di repo, tanpa
 * membaca atau menulis database. Dipakai untuk meninjau soal sebelum seed
 * dijalankan di produksi. Progres tidak disimpan. Tidak ditautkan dari menu.
 */
export default function CpnsReviewPage() {
  const t = useT();
  const { slug = "latihan-skd-cpns" } = useParams();
  const [rows, setRows] = useState<ReviewRow[] | null>(null);
  const [materi, setMateri] = useState("TWK");
  const [playing, setPlaying] = useState<{ cards: GameCard[]; title: string } | null>(null);
  const [timerOn, setTimerOn] = useLevelTimer();
  const [bankRows, setBankRows] = useState<BankRow[] | null>(null);

  useEffect(() => {
    let alive = true;
    // Dimuat terpisah supaya ~0,5 MB soal tidak ikut bundel halaman lain.
    import("@/content/cpns-pratinjau.json").then((module) => {
      if (alive) setRows(module.default as unknown as ReviewRow[]);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (materi !== BANK || bankRows) return;
    let alive = true;
    import("@/content/bank-soal-pratinjau.json").then((module) => {
      if (alive) setBankRows(module.default as unknown as BankRow[]);
    });
    return () => {
      alive = false;
    };
  }, [materi, bankRows]);

  const decks = useMemo<Deck[]>(() => {
    if (!bankRows) return [];
    const cards = new Map(toGameCards(bankRows).map((card) => [card.id, card]));
    const map = new Map<string, Deck>();
    for (const row of [...bankRows].sort((a, b) => a.order - b.order || a.sort - b.sort)) {
      const card = cards.get(row.id);
      if (!card) continue;
      const deck = map.get(row.section_slug) ?? { slug: row.section_slug, name: row.section_name, materi: row.materi, cards: [], free: 0 };
      deck.cards.push(card);
      if (row.free) deck.free += 1;
      map.set(row.section_slug, deck);
    }
    // Urutan tampil mengikuti SKD (TWK, TIU, TKP), bukan urutan id dek.
    return [...map.values()].sort((a, b) => BANK_ORDER.indexOf(a.materi) - BANK_ORDER.indexOf(b.materi));
  }, [bankRows]);

  const topics = useMemo<Topic[]>(() => {
    if (!rows) return [];
    const cards = new Map(toGameCards(rows).map((card) => [card.id, card]));
    const map = new Map<string, Topic>();
    for (const row of rows) {
      const card = cards.get(row.id);
      if (!card) continue;
      const topic = map.get(row.section_slug) ?? { slug: row.section_slug, name: row.section_name, materi: row.materi, levels: [[], [], []] };
      topic.levels[row.path_level - 1]?.push(card);
      map.set(row.section_slug, topic);
    }
    return [...map.values()];
  }, [rows]);

  if (playing) {
    return (
      <LocalPlay
        theme="pink"
        language="id"
        cards={playing.cards}
        badge={t.cpnsReview.badge}
        timer={timerOn ? { seconds: TRYOUT_SECONDS_PER_CARD, autoAdvance: false } : undefined}
        quiz
        onExit={() => setPlaying(null)}
        renderDone={(results) => {
          const { correct, total } = scoreQuiz(playing.cards, results);
          return (
            <div className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-sky-50 via-indigo-50 to-violet-50 px-6">
              <div className="w-full max-w-md space-y-4 text-center">
                <p className="text-sm font-medium text-muted-foreground">{playing.title}</p>
                <p className="text-5xl font-extrabold tabular-nums">
                  {correct}<span className="text-2xl text-muted-foreground">/{total}</span>
                </p>
                <Button size="lg" className="w-full rounded-full" onClick={() => setPlaying(null)}>{t.cpnsReview.back}</Button>
              </div>
            </div>
          );
        }}
      />
    );
  }

  const shown = topics.filter((topic) => topic.materi === materi);
  const total = topics.reduce((sum, topic) => sum + topic.levels.flat().length, 0);
  const play = (cards: GameCard[], title: string) => setPlaying({ cards, title });

  return (
    <div className="min-h-dvh bg-gradient-to-br from-sky-50 via-indigo-50 to-violet-50 px-4 py-8">
      <div className="mx-auto max-w-screen-sm space-y-5">
        <Link to={`/seri/${slug}/jalur`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
          <ChevronLeft className="size-4" />{t.cpnsReview.toPath}
        </Link>
        <header className="space-y-2">
          <h1 className="text-2xl font-bold">{t.cpnsReview.title(total || 420)}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{t.cpnsReview.intro}</p>
        </header>

        {!rows ? (
          <CardLoader label={t.cpnsReview.loading} />
        ) : (
          <>
            <nav className="flex flex-wrap gap-2" aria-label={t.cpnsReview.materi}>
              {["TWK", "TIU", "TKP", BANK].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setMateri(item)}
                  aria-pressed={item === materi}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                    item === materi ? "bg-neutral-900 text-white" : "bg-white text-neutral-600 shadow-sm"
                  )}
                >
                  {item === BANK ? t.cpnsReview.bankTab : item}
                </button>
              ))}
            </nav>
            <button
              type="button"
              role="switch"
              aria-checked={timerOn}
              onClick={() => setTimerOn(!timerOn)}
              className="flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left shadow-sm"
            >
              <Timer className="size-5 shrink-0 text-neutral-500" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{t.path.timerTitle}</span>
                <span className="block text-xs text-muted-foreground">{t.path.timerHint(TRYOUT_SECONDS_PER_CARD)}</span>
              </span>
              <span aria-hidden className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", timerOn ? "bg-emerald-500" : "bg-neutral-200")}>
                <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", timerOn ? "left-[1.375rem]" : "left-0.5")} />
              </span>
            </button>
            {materi === BANK ? (
              !bankRows ? (
                <CardLoader label={t.cpnsReview.loading} />
              ) : (
                <>
                  <p className="text-sm leading-relaxed text-muted-foreground">{t.cpnsReview.bankIntro}</p>
                  {BANK_ORDER.map((group) => (
                    <section key={group} className="space-y-3">
                      <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">{t.cpnsReview.bankGroup(group)}</h2>
                      <ul className="space-y-3">
                        {decks.filter((deck) => deck.materi === group).map((deck) => (
                          <li key={deck.slug} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
                            <div className="min-w-0 flex-1">
                              <h3 className="font-semibold leading-snug">{deck.name}</h3>
                              <p className="text-xs text-muted-foreground">{t.cpnsReview.bankFree(deck.free)}</p>
                            </div>
                            <Button size="sm" className="shrink-0 rounded-full" onClick={() => play(deck.cards, deck.name)}>
                              <Play className="size-3.5" />{t.cpnsReview.playTopic(deck.cards.length)}
                            </Button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </>
              )
            ) : (
              <ul className="space-y-3">
                {shown.map((topic) => (
                  <li key={topic.slug} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-2">
                      <h2 className="flex-1 font-semibold leading-snug">{topic.name}</h2>
                      <button
                        type="button"
                        onClick={() => play(topic.levels.flat(), topic.name)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-pink-600 hover:underline"
                      >
                        <Play className="size-3.5" />{t.cpnsReview.playTopic(topic.levels.flat().length)}
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {topic.levels.map((cards, index) => (
                        <Button
                          key={index}
                          variant="outline"
                          className="h-auto flex-col gap-0 rounded-xl py-2"
                          disabled={!cards.length}
                          onClick={() => play(cards, `${topic.name} · ${t.path.level(index + 1)}`)}
                        >
                          <span className="font-semibold">{t.path.level(index + 1)}</span>
                          <span className="text-[11px] font-normal text-muted-foreground">{t.path.levelCards(cards.length)}</span>
                        </Button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}
