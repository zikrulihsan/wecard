import { useEffect, useRef, useState } from "react";
import { m } from "framer-motion";
import type { GameCard } from "@flipcard/types";
import { CardPreview } from "@/components/cards/card-display";
import { DECK_SCALE, PACK_LABEL_STYLE, Pack, UNWRAP_MS, packJustSeen, type PackPhase } from "@/components/game/pack";
import { CARD_AREA_CLASS, cardSizeClass } from "@/lib/cards/size";
import { playSound, soundNeedsTouch } from "@/lib/game/sounds";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const DECK_CARDS = 8;
/** Tiap potongan: berapa kartu dari bawah yang ditarik, dan ke sisi mana. */
const CUTS: { from: number; take: number; side: 1 | -1 }[] = [
  { from: 0, take: 3, side: 1 },
  { from: 1, take: 4, side: -1 },
];
/** Bungkus diam sebentar; lebih singkat kalau sudah terlihat selagi soalnya dimuat. */
const PACK_MS = 600;
const PACK_SEEN_MS = 380;
const TEAR_MS = 260;
/**
 * Jeda setelah tiap langkah, supaya sobek, keluar, kocok, dan mendarat terasa
 * satu per satu dan tidak saling menyusul.
 */
const BEAT = { torn: 170, unwrapped: 280, cut: 110, shuffled: 320 };
const PULL_MS = 240;
const LIFT_MS = 170;
const BACK_MS = 190;
const DEAL_MS = 440;
/** Gepok yang ditarik pindah ke atas tumpukan. Urutannya dari bawah ke atas. */
function cutDeck<T>(deck: T[], { from, take }: { from: number; take: number }): T[] {
  const pulled = deck.slice(from, from + take);
  return [...deck.filter((item) => !pulled.includes(item)), ...pulled];
}

/** Susunan awal yang, setelah semua potongan, menaruh kartu pertama paling atas. */
function startingDeck(cards: GameCard[]): GameCard[] {
  const slots = cards.slice(0, DECK_CARDS).map((_, slot) => slot);
  const deck: GameCard[] = [];
  CUTS.reduce<number[]>(cutDeck, slots).reverse().forEach((slot, i) => {
    deck[slot] = cards[i];
  });
  return deck;
}

/**
 * Pembuka permainan: kartu dikeluarkan dari bungkus bergambar sampul seri,
 * lalu dikocok potong seperti bandar kartu, dengan kartu soal yang sungguh
 * akan dimainkan. Segepok kartu dari bawah ditarik ke samping, naik ke atas
 * tumpukan, lalu dirapikan lagi, sekali ke kanan dan sekali ke kiri. Setelah itu kartu teratas, yaitu soal pertama, membesar tepat ke
 * tempatnya dan sisanya turun jadi tumpukan di bawahnya. Kalau link main
 * dibuka langsung, browser menahan suara sampai layar disentuh, jadi
 * bungkusnya menunggu satu ketukan dulu. Bisa dilewati dengan mengetuk;
 * dilewati otomatis kalau pemain memilih gerak minimal.
 */
export function DeckShuffle({
  label,
  cards,
  strip,
  art,
  cardClass,
  quizMode = false,
  onDone,
}: {
  label: string;
  /** Urut sesuai permainan: yang pertama mendarat paling atas. */
  cards: GameCard[];
  /** Banner seri untuk hiasan di atas soal. */
  strip?: string;
  /** Poster seri untuk gambar bungkusnya. */
  art?: string;
  /** Gradien tema deck, untuk bungkus tanpa poster. */
  cardClass: string;
  /** Sama dengan `quizMode` di CardDisplay: menentukan ukuran kartu soalnya. */
  quizMode?: boolean;
  onDone: () => void;
}) {
  const t = useT();
  const [deck, setDeck] = useState(() => startingDeck(cards));
  const [waiting, setWaiting] = useState(soundNeedsTouch);
  const deckRef = useRef(deck);
  const [pulled, setPulled] = useState<{ cards: GameCard[]; side: 1 | -1 } | null>(null);
  const [phase, setPhase] = useState<PackPhase>("pack");
  const packed = phase === "pack" || phase === "torn";
  const dealing = phase === "deal";
  const [hold] = useState(() => (packJustSeen() ? PACK_SEEN_MS : PACK_MS));
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (waiting) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = hold;
    timers.push(setTimeout(() => {
      playSound("tear");
      setPhase("torn");
    }, at));
    at += TEAR_MS + BEAT.torn;
    timers.push(setTimeout(() => {
      playSound("slide");
      setPhase("unwrap");
    }, at));
    at += UNWRAP_MS;
    timers.push(setTimeout(() => setPhase("shuffle"), at));
    at += BEAT.unwrapped;
    for (const cut of CUTS) {
      timers.push(setTimeout(() => {
        playSound("shuffle");
        setPulled({ cards: deckRef.current.slice(cut.from, cut.from + cut.take), side: cut.side });
      }, at));
      at += PULL_MS;
      // Pindah ke atas selagi masih di samping.
      timers.push(setTimeout(() => {
        deckRef.current = cutDeck(deckRef.current, cut);
        setDeck(deckRef.current);
      }, at));
      at += LIFT_MS;
      timers.push(setTimeout(() => setPulled(null), at));
      at += BACK_MS + BEAT.cut;
    }
    at += BEAT.shuffled;
    timers.push(setTimeout(() => {
      playSound("slide");
      setPhase("deal");
    }, at));
    timers.push(setTimeout(() => done.current(), at + DEAL_MS + 30));
    return () => timers.forEach(clearTimeout);
  }, [waiting, hold]);

  return (
    <div className="absolute inset-0">
      {/* Bingkai dan ukuran yang sama dengan kartu di layar main; selama
          dikocok kartunya hanya dikecilkan. */}
      <span aria-hidden className={cn("isolate", CARD_AREA_CLASS)}>
        <span className={cn("relative block", cardSizeClass(quizMode))}>
          {deck.map((card, position) => {
            const out = pulled?.cards.includes(card) ?? false;
            const side = pulled?.side ?? 1;
            /** 0 = paling atas. */
            const depth = deck.length - 1 - position;
            return (
              <m.span
                key={card.id}
                className="absolute inset-0 rounded-3xl shadow-md"
                style={{ zIndex: position }}
                initial={false}
                animate={
                  dealing
                    // Mendarat di posisi yang sama dengan PlayCard dan CardStack.
                    ? { x: 0, y: Math.min(depth, 2) * 15, rotate: 0, scale: 1 - Math.min(depth, 2) * 0.035, opacity: depth > 2 ? 0 : 1 }
                    : {
                        x: out ? `${side * 38}%` : "0%",
                        // Di dalam bungkus kartunya rapat, lalu terangkat keluar.
                        y: packed ? 0 : -position * 2.5 - (out ? 12 : 0) - (phase === "unwrap" ? 26 : 0),
                        rotate: packed ? 0 : out ? side * 7 : ((cards.indexOf(card) % 3) - 1) * 1.2,
                        scale: DECK_SCALE,
                        opacity: 1,
                      }
                }
                transition={
                  dealing
                    ? { duration: DEAL_MS / 1000, ease: [0.4, 0, 0.2, 1] }
                    : { type: "spring", stiffness: 520, damping: 34, mass: 0.8 }
                }
              >
                <CardPreview card={card} quizMode={quizMode} strip={strip} />
              </m.span>
            );
          })}
          {(packed || phase === "unwrap") && <Pack art={art} cardClass={cardClass} phase={phase} />}
          <m.span
            className="absolute inset-x-0 flex flex-col items-center gap-0.5"
            style={PACK_LABEL_STYLE}
            animate={{ opacity: dealing ? 0 : 1 }}
          >
            <span className="text-lg font-bold text-neutral-800">{label}</span>
            <span className="text-sm font-medium text-neutral-600">{waiting ? t.game.tapToShuffle : phase === "shuffle" || dealing ? `${t.game.shuffling}…` : t.game.unwrapping}</span>
          </m.span>
        </span>
      </span>
      <button
        type="button"
        onClick={waiting ? () => setWaiting(false) : onDone}
        aria-label={waiting ? t.game.tapToShuffle : t.game.skipShuffle}
        className="absolute inset-0"
      />
    </div>
  );
}
