import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { m, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import type { DeckTheme } from "@flipcard/types";
import { PlaySky } from "@/components/game/play-sky";
import { Button, buttonVariants } from "@/components/ui/button";
import { CARD_AREA_CLASS, cardSizeClass } from "@/lib/cards/size";
import { deckThemeStyle, deckThemeVars } from "@/lib/deck-theme";
import { prepareSounds } from "@/lib/game/sounds";
import { useT } from "@/lib/i18n";
import { seriesCover } from "@/lib/series-covers";
import { cn } from "@/lib/utils";

/** `loading`: soalnya masih diunduh. Sisanya langkah-langkah di DeckShuffle. */
export type PackPhase = "loading" | "pack" | "torn" | "unwrap" | "shuffle" | "deal";

/** Ukuran kartu di dalam bungkus dan selama dikocok, dibanding di layar main. */
export const DECK_SCALE = 0.58;
export const UNWRAP_MS = 560;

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

/** Bungkus yang sedang ada di layar, dan kapan yang terakhir hilang. */
let packsOnScreen = 0;
let packGoneAt = -Infinity;

/** Dibaca saat render: bungkusnya sudah terlihat di layar sebelumnya, jadi tidak perlu muncul lagi dari awal. */
export function packJustSeen() {
  return packsOnScreen > 0 || performance.now() - packGoneAt < 150;
}

/** Bungkus foil: ujung atasnya disobek, lalu badannya ditarik turun. */
export function Pack({ art, cardClass, phase }: { art?: string; cardClass: string; phase: PackPhase }) {
  const reduceMotion = useReducedMotion();
  const [seen] = useState(packJustSeen);
  useEffect(() => {
    packsOnScreen++;
    return () => {
      packsOnScreen--;
      packGoneAt = performance.now();
    };
  }, []);
  const open = phase !== "pack" && phase !== "loading";
  return (
    <span
      className="absolute"
      // Sedikit lebih besar dari tumpukan kartu di dalamnya.
      style={{ zIndex: 20, inset: `calc(${(1 - DECK_SCALE) * 50}% - 9px)` }}
    >
      <m.span
        className="absolute inset-0 will-change-transform"
        // `transform` satu nilai, alasannya sama dengan `place` di DeckShuffle.
        initial={seen || reduceMotion ? false : { transform: "translateY(36px) rotate(0deg) scale(0.88)", opacity: 0 }}
        animate={phase === "unwrap"
          ? { transform: "translateY(110%) rotate(-5deg) scale(1)", opacity: [1, 1, 0], transition: { duration: UNWRAP_MS / 1000, ease: [0.5, 0, 0.6, 1] } }
          : { transform: "translateY(0px) rotate(0deg) scale(1)", opacity: 1, transition: { duration: 0.32, ease: [0.2, 0.9, 0.3, 1], opacity: { duration: 0.14 } } }}
      >
        <span className={cn("absolute inset-x-0 bottom-0 top-5 overflow-hidden bg-gradient-to-br", cardClass)} style={{ clipPath: teeth("bottom") }}>
          {art
            ? <img src={art} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
            : <span className="absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(circle, white 1.5px, transparent 2px)", backgroundSize: "14px 14px" }} />}
          <span className="absolute inset-0" style={{ backgroundImage: FOIL }} />
          <span className="absolute inset-x-0 bottom-0 h-5" style={{ backgroundImage: CRIMP }} />
          {phase === "loading" && !reduceMotion && (
            // Kilau yang lewat berulang selagi soalnya dimuat. Bungkusnya
            // sendiri diam, jadi tidak meloncat saat DeckShuffle mengambil alih.
            <m.span
              className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent will-change-transform"
              initial={{ transform: "translateX(-120%) skewX(-14deg)" }}
              animate={{ transform: "translateX(260%) skewX(-14deg)" }}
              transition={{ duration: 0.9, delay: 0.35, ease: "easeInOut", repeat: Infinity, repeatDelay: 0.5 }}
            />
          )}
        </span>
        <m.span
          className={cn("absolute inset-x-0 top-0 h-5 overflow-hidden bg-gradient-to-br will-change-transform", cardClass)}
          style={{ clipPath: teeth("top"), transformOrigin: "0% 100%" }}
          initial={false}
          animate={open ? { transform: "translate(46px, -46px) rotate(24deg)", opacity: [1, 1, 0] } : { transform: "translate(0px, 0px) rotate(0deg)", opacity: 1 }}
          transition={{ duration: 0.42, ease: "easeOut" }}
        >
          {/* Bagian teratas poster, supaya sambungannya tidak terlihat sebelum disobek. */}
          {art && <img src={art} alt="" draggable={false} className="absolute inset-x-0 top-0 w-full" />}
          <span className="absolute inset-0" style={{ backgroundImage: `${CRIMP}, ${FOIL}` }} />
        </m.span>
      </m.span>
    </span>
  );
}

/** Tempat tulisan di bawah bungkus atau tumpukan kartu. */
export const PACK_LABEL_STYLE = { top: `calc(${50 + DECK_SCALE * 50}% + 2rem)` };

/** Paling cepat bungkusnya diganti layar main: setelah selesai muncul. */
export const packShown = () => new Promise<void>((resolve) => setTimeout(resolve, 200));

const noop = () => {};

/**
 * Layar main selagi soalnya masih diunduh. Muncul seketika saat tombol mulai
 * diketuk, dengan bungkus di tempat yang persis sama seperti di DeckShuffle,
 * jadi begitu soalnya siap bungkus itu tinggal dibuka.
 */
export function PackScreen({ theme, seriesSlug, quizMode = false, onExit }: {
  theme?: DeckTheme;
  seriesSlug?: string;
  /** Sama dengan `quiz` di LocalPlay. */
  quizMode?: boolean;
  onExit?: () => void;
}) {
  const t = useT();
  const style = deckThemeStyle(theme);
  useEffect(() => { prepareSounds(); }, []);
  const [seen] = useState(packJustSeen);
  // Di atas halaman yang ditinggalkan, supaya halaman itu memudar dan bukan
  // terpotong.
  return createPortal(
    <m.div
      // Gradien temanya tembus pandang; warna dasarnya menutup halaman di bawahnya.
      style={{ ...(theme && deckThemeVars(theme)), backgroundColor: "var(--background)" }}
      initial={seen ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className={cn("fixed inset-0 z-50 flex h-dvh min-h-[26rem] touch-none flex-col overflow-hidden bg-gradient-to-br", style.play)}
    >
      <PlaySky seriesSlug={seriesSlug} cardClass={style.card} warmth={0.15} won={0} clockRef={noop} />
      <header className="relative z-20 shrink-0 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Button variant="ghost" size="icon" onClick={onExit} className={cn("rounded-full bg-white/80", !onExit && "invisible")} aria-label={t.common.exit}>
          <X className="size-5" />
        </Button>
        <div className="h-9" />
      </header>
      <div className="relative z-10 min-h-0 flex-1">
        <div className={CARD_AREA_CLASS}>
          <div className={cn("relative", cardSizeClass(quizMode))}>
            <Pack art={seriesCover(seriesSlug ?? "")?.image} cardClass={style.card} phase="loading" />
            <p role="status" className="absolute inset-x-0 text-center text-sm font-medium text-neutral-600" style={PACK_LABEL_STYLE}>
              {/* Baris jumlah kartunya menyusul, di DeckShuffle. */}
              <span aria-hidden className="block text-lg">&nbsp;</span>
              <span className="mt-0.5 block">{t.game.preparing}</span>
            </p>
          </div>
        </div>
      </div>
      {/* Setinggi tombol di layar main, supaya bungkusnya tidak bergeser. */}
      <div aria-hidden className="invisible shrink-0 px-6 pt-1 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className={buttonVariants({ size: "lg", className: "w-full" })} />
        {!quizMode && <p className="mt-2 text-center text-xs">{t.game.tapSwipeHint}</p>}
      </div>
    </m.div>,
    document.body
  );
}
