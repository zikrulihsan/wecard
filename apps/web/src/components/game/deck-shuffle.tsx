import { useEffect, useRef, useState } from "react";
import { m } from "framer-motion";
import type { GameCard } from "@flipcard/types";
import { CardPreview } from "@/components/cards/card-display";
import { DECK_SCALE, PACK_LABEL_STYLE, Pack, UNWRAP_MS, packJustSeen, type PackPhase } from "@/components/game/pack";
import { CARD_AREA_CLASS, cardSizeClass } from "@/lib/cards/size";
import { playSound, soundNeedsTouch } from "@/lib/game/sounds";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Sedikit saja: tiap kartu satu lapisan gambar sebesar layar di HP. */
const DECK_CARDS = 6;
/** Tiap potongan: berapa kartu dari bawah yang ditarik, dan ke sisi mana. */
const CUTS: { from: number; take: number; side: 1 | -1 }[] = [
  { from: 0, take: 3, side: 1 },
  { from: 1, take: 3, side: -1 },
];
/** Bungkus diam sebentar; lebih singkat kalau sudah terlihat selagi soalnya dimuat. */
const PACK_MS = 600;
const PACK_SEEN_MS = 380;
const TEAR_MS = 300;
const PULL_MS = 320;
const BACK_MS = 340;
const DEAL_MS = 560;
/**
 * Jeda setelah tiap langkah, supaya sobek, keluar, kocok, dan mendarat terasa
 * satu per satu dan tidak saling menyusul.
 */
const BEAT = { torn: 120, unwrapped: 200, cut: 110, shuffled: 200 };
/** Berangkat dan berhenti pelan: gerakan yang bersambung tidak tersentak. */
const GLIDE = [0.45, 0, 0.2, 1] as const;

/**
 * Seluruh `transform` ditulis sebagai satu nilai supaya dianimasikan browser
 * di lapisan grafis, bukan per frame oleh JavaScript. Gerakannya tetap mulus
 * walau halaman sedang sibuk menyiapkan kartu.
 */
const place = (x: number, y: number, rotate: number, scale: number) =>
  `translate(${x}%, ${y}px) rotate(${rotate}deg) scale(${scale})`;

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
      // Pindah ke atas tumpukan di titik terjauhnya, lalu langsung kembali.
      timers.push(setTimeout(() => {
        deckRef.current = cutDeck(deckRef.current, cut);
        setDeck(deckRef.current);
        setPulled(null);
      }, at));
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
          {/* Urutan di DOM tetap; yang berubah hanya z-index, supaya
              animasinya tidak terputus saat kartunya pindah tumpukan. */}
          {cards.slice(0, deck.length).map((card, index) => {
            const position = deck.indexOf(card);
            const out = pulled?.cards.includes(card) ?? false;
            const side = pulled?.side ?? 1;
            /** 0 = paling atas. */
            const depth = deck.length - 1 - position;
            const under = Math.min(depth, 2);
            return (
              <m.span
                key={card.id}
                className="absolute inset-0 rounded-3xl shadow-md will-change-transform"
                style={{ zIndex: position }}
                initial={false}
                animate={{
                  // Mendarat di posisi yang sama dengan PlayCard dan CardStack.
                  transform: dealing ? place(0, under * 15, 0, 1 - under * 0.035)
                    // Di dalam bungkus kartunya rapat.
                    : packed ? place(0, 0, 0, DECK_SCALE)
                    : place(out ? side * 38 : 0, -position * 2.5 - (out ? 10 : 0), out ? side * 6 : ((index % 3) - 1) * 1.2, DECK_SCALE),
                  // Selagi bungkusnya terbang ke tengah, isinya belum terlihat.
                  opacity: phase === "pack" || (dealing && depth > 2) ? 0 : 1,
                }}
                transition={{ duration: (dealing ? DEAL_MS : phase === "unwrap" ? UNWRAP_MS : pulled ? PULL_MS : BACK_MS) / 1000, ease: GLIDE, ...(phase === "torn" && { opacity: { duration: 0 } }) }}
              >
                {depth === 0 && (
                  // Bayangan kartu di layar main, muncul pelan selagi membesar.
                  <m.span className="absolute inset-0 rounded-3xl shadow-2xl" initial={{ opacity: 0 }} animate={{ opacity: dealing ? 1 : 0 }} transition={{ duration: DEAL_MS / 1000 }} />
                )}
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
