import { useEffect, useRef, useState } from "react";
import { m } from "framer-motion";
import type { GameCard } from "@flipcard/types";
import { CardPreview } from "@/components/cards/card-display";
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
/** Bungkus diam sebentar, lalu ujungnya disobek, lalu ditarik turun dari kartunya. */
const PACK_MS = 420;
const TEAR_MS = 240;
const UNWRAP_MS = 430;
const PULL_MS = 240;
const LIFT_MS = 170;
const BACK_MS = 190;
const DEAL_MS = 420;
/** Ukuran kartu selama dikocok, dibanding ukurannya di layar main. */
const DECK_SCALE = 0.58;

type Phase = "pack" | "torn" | "unwrap" | "shuffle" | "deal";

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
  const [phase, setPhase] = useState<Phase>("pack");
  const packed = phase === "pack" || phase === "torn";
  const dealing = phase === "deal";
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (waiting) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = PACK_MS;
    timers.push(setTimeout(() => {
      playSound("tear");
      setPhase("torn");
    }, at));
    at += TEAR_MS;
    timers.push(setTimeout(() => {
      playSound("slide");
      setPhase("unwrap");
    }, at));
    at += UNWRAP_MS;
    timers.push(setTimeout(() => setPhase("shuffle"), at));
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
      at += BACK_MS;
    }
    at += 120;
    timers.push(setTimeout(() => {
      playSound("slide");
      setPhase("deal");
    }, at));
    timers.push(setTimeout(() => done.current(), at + DEAL_MS + 30));
    return () => timers.forEach(clearTimeout);
  }, [waiting]);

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
            style={{ top: `calc(${50 + DECK_SCALE * 50}% + 2rem)` }}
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

/** Pinggiran bungkus yang bergerigi, di ujung atas atau bawah. */
const TEETH = 16;
function teeth(edge: "top" | "bottom") {
  const points = Array.from({ length: TEETH * 2 + 1 }, (_, i) => {
    const x = (i / (TEETH * 2)) * 100;
    const inset = i % 2 === 0 ? "3px" : "0px";
    return `${x}% ${edge === "top" ? inset : `calc(100% - ${inset})`}`;
  });
  return edge === "top"
    ? `polygon(${points.join(",")}, 100% 100%, 0% 100%)`
    : `polygon(0% 0%, 100% 0%, ${points.reverse().join(",")})`;
}
const CRIMP = "repeating-linear-gradient(90deg, rgb(255 255 255 / .38) 0 1.5px, rgb(0 0 0 / .14) 1.5px 4px)";
/** Kilau foil yang menyilang di permukaannya. */
const FOIL = "linear-gradient(100deg, rgb(0 0 0 / .28), transparent 9%, rgb(255 255 255 / .3) 17%, transparent 27%, transparent 62%, rgb(255 255 255 / .2) 72%, transparent 82%, rgb(0 0 0 / .26))";

/** Bungkus foil: ujung atasnya disobek, lalu badannya ditarik turun. */
function Pack({ art, cardClass, phase }: { art?: string; cardClass: string; phase: Phase }) {
  const open = phase !== "pack";
  return (
    <span
      className="absolute"
      // Sedikit lebih besar dari tumpukan kartu di dalamnya.
      style={{ zIndex: DECK_CARDS + 1, inset: `calc(${(1 - DECK_SCALE) * 50}% - 9px)` }}
    >
      <m.span
        className="absolute inset-0"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={phase === "unwrap"
          ? { y: "95%", rotate: -5, scale: 1, opacity: [1, 1, 0], transition: { duration: UNWRAP_MS / 1000, ease: [0.5, 0, 0.8, 0.6] } }
          : { scale: 1, opacity: 1, transition: { type: "spring", stiffness: 380, damping: 18, opacity: { duration: 0.12 } } }}
      >
        <span className={cn("absolute inset-x-0 bottom-0 top-5 overflow-hidden bg-gradient-to-br", cardClass)} style={{ clipPath: teeth("bottom") }}>
          {art
            ? <img src={art} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
            : <span className="absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(circle, white 1.5px, transparent 2px)", backgroundSize: "14px 14px" }} />}
          <span className="absolute inset-0" style={{ backgroundImage: FOIL }} />
          <span className="absolute inset-x-0 bottom-0 h-5" style={{ backgroundImage: CRIMP }} />
        </span>
        <m.span
          className={cn("absolute inset-x-0 top-0 h-5 overflow-hidden bg-gradient-to-br", cardClass)}
          style={{ clipPath: teeth("top"), transformOrigin: "0% 100%" }}
          animate={open ? { x: 46, y: -46, rotate: 24, opacity: [1, 1, 0] } : { x: 0, y: 0, rotate: 0, opacity: 1 }}
          transition={{ duration: 0.34, ease: "easeOut" }}
        >
          {/* Bagian teratas poster, supaya sambungannya tidak terlihat sebelum disobek. */}
          {art && <img src={art} alt="" draggable={false} className="absolute inset-x-0 top-0 w-full" />}
          <span className="absolute inset-0" style={{ backgroundImage: `${CRIMP}, ${FOIL}` }} />
        </m.span>
      </m.span>
    </span>
  );
}
