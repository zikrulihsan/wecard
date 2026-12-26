import type { ReactNode } from "react";
import { m, type Variants } from "framer-motion";
import { CardBack } from "@/components/game/card-back";
import { CARD_AREA_CLASS, cardSizeClass } from "@/lib/cards/size";
import { cn } from "@/lib/utils";

/** Cara kartu meninggalkan layar. Dihitung saat pemain pindah kartu. */
export type CardMove = {
  /** 1 = maju, -1 = mundur. */
  direction: 1 | -1;
  /** Kartu benar: jarak dari tengah kartu ke tempat kumpulannya. */
  pile?: { x: number; y: number };
  /** Pemain memilih gerak minimal. */
  still?: boolean;
};

const FLY_SECONDS = 0.47;

const variants: Variants = {
  enter: ({ direction, still }: CardMove) =>
    still ? { opacity: 0 }
      // Maju: naik dari tumpukan di bawahnya. Mundur: kembali dari kiri.
      : direction > 0 ? { opacity: 1, scale: 0.965, y: 8 }
      : { opacity: 0, scale: 0.96, x: -56 },
  center: { opacity: 1, scale: 1, x: 0, y: 0, rotate: 0, zIndex: 1, transition: { duration: 0.22, ease: "easeOut" } },
  exit: ({ direction, pile, still }: CardMove) => {
    const top = { zIndex: 5, transitionEnd: { display: "none" } };
    if (still) return { ...top, opacity: 0, transition: { duration: 0.12 } };
    if (direction < 0) return { ...top, x: 300, scale: 0.96, opacity: 0, transition: { duration: 0.2, ease: "easeIn" } };
    if (pile) {
      return {
        ...top,
        x: [null, -34, pile.x],
        y: [null, 24, pile.y],
        rotate: [null, -7, 14],
        scale: [null, 0.7, 0.06],
        opacity: [null, 1, 0.6],
        transition: { duration: FLY_SECONDS, times: [0, 0.35, 1], ease: ["easeInOut", "easeIn"], zIndex: { duration: 0 } },
      };
    }
    return {
      ...top,
      x: -1.1 * window.innerWidth,
      y: 60,
      rotate: -20,
      transition: { duration: 0.34, ease: [0.4, 0, 0.9, 0.7], zIndex: { duration: 0 } },
    };
  },
};

/** Jarak dari tengah tempat kartu ke chip "Terkumpul". */
export function pileOffset(stage: HTMLElement | null, pile: HTMLElement | null): CardMove["pile"] {
  if (!stage || !pile) return undefined;
  const from = stage.getBoundingClientRect();
  const to = pile.getBoundingClientRect();
  return {
    x: to.left + to.width / 2 - from.left - from.width / 2,
    y: to.top + to.height / 2 - from.top - from.height / 2,
  };
}

/**
 * Satu kartu di layar main: muncul dari tumpukan, bisa digeser, lalu terbang
 * ke kumpulan (benar) atau terlempar ke kiri. Pasang di dalam AnimatePresence
 * dengan `custom={move}` yang sama dan `key` id kartu.
 */
export function PlayCard({
  move,
  canAdvance,
  canGoBack,
  onAdvance,
  onBack,
  onTapOutside,
  children,
}: {
  move: CardMove;
  canAdvance: boolean;
  canGoBack: boolean;
  onAdvance: () => void;
  onBack: () => void;
  /** Ketukan di luar kartu. */
  onTapOutside: () => void;
  children: ReactNode;
}) {
  return (
    <m.div
      custom={move}
      variants={variants}
      initial="enter"
      animate="center"
      exit="exit"
      drag={canAdvance || canGoBack ? "x" : false}
      dragSnapToOrigin
      dragElastic={{ left: canAdvance ? 0.85 : 0.15, right: canGoBack ? 0.7 : 0.15 }}
      dragConstraints={{ left: 0, right: 0 }}
      dragDirectionLock
      // Kartu sedikit miring saat ditarik, seperti kartu sungguhan.
      whileDrag={{ scale: 0.98, rotate: -3 }}
      onDragEnd={(_, info) => {
        if (canAdvance && (info.offset.x < -70 || info.velocity.x < -450)) onAdvance();
        else if (canGoBack && (info.offset.x > 70 || info.velocity.x > 450)) onBack();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onTapOutside();
      }}
      className={CARD_AREA_CLASS}
    >
      {children}
    </m.div>
  );
}

/** Kartu-kartu berikutnya yang mengintip di bawah kartu yang sedang dimainkan. */
export function CardStack({ remaining, quizMode, art, cardClass }: {
  remaining: number;
  quizMode: boolean;
  art?: string;
  cardClass: string;
}) {
  return (
    <div aria-hidden className={cn("pointer-events-none", CARD_AREA_CLASS)}>
      <div className={cn("relative", cardSizeClass(quizMode))}>
        {[2, 1].map((depth) => (
          <div
            key={depth}
            className={cn("absolute inset-0 rounded-3xl shadow-md transition-opacity duration-300", remaining < depth && "opacity-0")}
            // Tepi bawahnya terlihat 7px per kartu, berapa pun tinggi kartunya.
            style={{ transform: `translateY(${depth * 7}px) scaleX(${1 - depth * 0.035})` }}
          >
            <CardBack art={art} cardClass={cardClass} className="rounded-3xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
