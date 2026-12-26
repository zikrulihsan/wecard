import type { ReactNode } from "react";
import { m, useMotionValue, useTransform, type Variants } from "framer-motion";
import type { GameCard } from "@flipcard/types";
import { CardPreview } from "@/components/cards/card-display";
import { CARD_AREA_CLASS, cardSizeClass } from "@/lib/cards/size";
import { cn } from "@/lib/utils";

/** Cara kartu meninggalkan layar. Dihitung saat pemain pindah kartu. */
export type CardMove = {
  /** 1 = maju, keluar ke kiri. -1 = mundur, keluar ke kanan. */
  direction: 1 | -1;
  /** Kecepatan jari (px/detik) saat kartu dilepas. Kosong kalau lewat tombol. */
  speed?: number;
  /** Pemain memilih gerak minimal. */
  still?: boolean;
};

/** Miringnya kartu mengikuti jauhnya dari tengah, di jari maupun saat terlempar. */
const TILT_RANGE = [-400, 400];
const TILT_DEGREES = [-16, 16];

const variants: Variants = {
  enter: ({ direction, still }: CardMove) =>
    still ? { opacity: 0 }
      // Maju: naik dari tempatnya di tumpukan (lihat stackTransform). Mundur: kembali dari kiri.
      : direction > 0 ? { opacity: 1, scale: 0.965, y: 15 }
      : { opacity: 0, scale: 0.96, x: -56 },
  center: { opacity: 1, scale: 1, x: 0, y: 0, zIndex: 1, transition: { duration: 0.22, ease: "easeOut" } },
  exit: ({ direction, speed, still }: CardMove) => {
    const top = { zIndex: 5, transitionEnd: { display: "none" } };
    if (still) return { ...top, opacity: 0, transition: { duration: 0.12 } };
    const distance = 1.25 * window.innerWidth;
    return {
      ...top,
      x: -direction * distance,
      transition: speed === undefined
        ? { duration: 0.34, ease: [0.4, 0, 0.9, 0.7], zIndex: { duration: 0 } }
        // Dilempar jari: langsung melaju ke arah yang sama, tanpa berhenti dulu.
        : { duration: Math.min(0.34, Math.max(0.18, distance / Math.max(speed, 1))), ease: [0.25, 0.45, 0.6, 1], zIndex: { duration: 0 } },
    };
  },
};

/**
 * Satu kartu di layar main: muncul dari tumpukan, mengikuti jari saat
 * digeser, lalu terus keluar ke arah geserannya. Pasang di dalam AnimatePresence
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
  /** `speed`: kecepatan geserannya, untuk diteruskan ke `move`. */
  onAdvance: (speed: number) => void;
  onBack: (speed: number) => void;
  /** Ketukan di luar kartu. */
  onTapOutside: () => void;
  children: ReactNode;
}) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, TILT_RANGE, TILT_DEGREES, { clamp: false });
  return (
    <m.div
      style={{ x, rotate }}
      custom={move}
      variants={variants}
      initial="enter"
      animate="center"
      exit="exit"
      drag={canAdvance || canGoBack ? "x" : false}
      dragSnapToOrigin
      dragElastic={{ left: canAdvance ? 1 : 0.15, right: canGoBack ? 1 : 0.15 }}
      dragConstraints={{ left: 0, right: 0 }}
      dragDirectionLock
      whileDrag={{ scale: 0.98 }}
      onDragEnd={(_, info) => {
        if (canAdvance && (info.offset.x < -70 || info.velocity.x < -450)) onAdvance(Math.abs(info.velocity.x));
        else if (canGoBack && (info.offset.x > 70 || info.velocity.x > 450)) onBack(Math.abs(info.velocity.x));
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

/** Dua kartu berikutnya, terlihat di bawah kartu yang sedang dimainkan. */
export function CardStack({ cards, index, quizMode, strip, hidden }: {
  cards: GameCard[];
  /** Kartu yang sedang dimainkan. */
  index: number;
  quizMode: boolean;
  strip?: string;
  /** Selama kartu di atasnya berbalik, supaya soal berikutnya tidak mengganggu di belakangnya. */
  hidden: boolean;
}) {
  return (
    <div aria-hidden className={cn("pointer-events-none transition-opacity duration-100 motion-reduce:transition-none", CARD_AREA_CLASS, hidden && "opacity-0")}>
      <div className={cn("relative", cardSizeClass(quizMode))}>
        {[2, 1].map((depth) => {
          const card = cards[index + depth];
          return card && (
            <div key={card.id} className="absolute inset-0 rounded-3xl shadow-md" style={{ transform: stackTransform(depth) }}>
              <CardPreview card={card} quizMode={quizMode} strip={strip} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Tepi bawahnya terlihat 7px per kartu, berapa pun tinggi kartunya. */
function stackTransform(depth: number) {
  return `translateY(calc(${depth * 7}px + ${depth * 1.75}%)) scale(${1 - depth * 0.035})`;
}
