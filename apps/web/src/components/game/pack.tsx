import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { m, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import type { DeckTheme } from "@flipcard/types";
import { PlaySky } from "@/components/game/play-sky";
import { Button, buttonVariants } from "@/components/ui/button";
import { CARD_AREA_CLASS, cardSizeClass } from "@/lib/cards/size";
import { deckThemeStyle, deckThemeVars } from "@/lib/deck-theme";
import { lastTap } from "@/lib/game/last-tap";
import { playSound, prepareSounds } from "@/lib/game/sounds";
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

const FLIGHT_MS = 420;
/** Lintasan yang terakhir dimulai, supaya bisa diteruskan kalau layarnya berganti di tengah jalan. */
let flight: { at: number; frames: Keyframe[] } | null = null;

/**
 * Bungkusnya keluar dari tombol yang diketuk: langsung melesat, bersamaan
 * dengan tombolnya yang tertekan, lalu membesar ke tengah layar dan mengendap
 * di tempatnya.
 * Tanpa ketukan (link main dibuka langsung) bungkusnya naik dari bawah.
 */
function flightFrames(target: DOMRect): Keyframe[] {
  const tap = lastTap();
  const from = tap?.rect;
  const x = from ? from.left + from.width / 2 - (target.left + target.width / 2) : 0;
  const y = from ? from.top + from.height / 2 - (target.top + target.height / 2) : target.height * 0.6;
  const scale = from ? Math.min(0.45, Math.max(0.16, Math.min(from.width / target.width, from.height / target.height))) : 0.5;
  const tilt = x > 20 ? 12 : -12;
  tap?.element.animate([{ scale: 1 }, { scale: 0.96, offset: 0.3 }, { scale: 1 }], { duration: 160, easing: "ease-out" });
  const place = (dx: number, dy: number, rotate: number, size: number) =>
    `translate(${dx}px, ${dy}px) rotate(${rotate}deg) scale(${size})`;
  return [
    { transform: place(x, y, tilt, scale), opacity: 0, easing: "linear" },
    { transform: place(x * 0.9, y * 0.9, tilt, scale * 1.2), opacity: 1, offset: 0.05, easing: "cubic-bezier(0.12, 0.6, 0.3, 1)" },
    { transform: place(0, -8, 1.5, 1.04), opacity: 1, offset: 0.68, easing: "cubic-bezier(0.4, 0, 0.3, 1)" },
    { transform: place(0, 0, 0, 1), opacity: 1 },
  ];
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
  const flyer = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const element = flyer.current;
    if (!element || reduceMotion) return;
    const now = performance.now();
    if (!flight || now - flight.at >= FLIGHT_MS) {
      if (seen) return;
      flight = { at: now, frames: flightFrames(element.getBoundingClientRect()) };
      playSound("launch");
    }
    // Dijalankan browser di lapisan grafis, jadi tetap mulus selagi soalnya disiapkan.
    const animation = element.animate(flight.frames, { duration: FLIGHT_MS });
    animation.currentTime = now - flight.at;
    return () => animation.cancel();
  }, [seen, reduceMotion]);
  const open = phase !== "pack" && phase !== "loading";
  return (
    <span
      ref={flyer}
      className="absolute will-change-transform"
      // Sedikit lebih besar dari tumpukan kartu di dalamnya.
      style={{ zIndex: 20, inset: `calc(${(1 - DECK_SCALE) * 50}% - 9px)` }}
    >
      <m.span
        className="absolute inset-0 will-change-transform"
        // `transform` satu nilai, alasannya sama dengan `place` di DeckShuffle.
        initial={false}
        animate={phase === "unwrap"
          ? { transform: "translateY(110%) rotate(-5deg) scale(1)", opacity: [1, 1, 0], transition: { duration: UNWRAP_MS / 1000, ease: [0.5, 0, 0.6, 1] } }
          : { transform: "translateY(0px) rotate(0deg) scale(1)", opacity: 1 }}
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
              transition={{ duration: 0.9, delay: FLIGHT_MS / 1000, ease: "easeInOut", repeat: Infinity, repeatDelay: 0.5 }}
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

/** Paling cepat bungkusnya diganti layar main: setelah sampai di tengah. */
export const packShown = () => new Promise<void>((resolve) => setTimeout(resolve, FLIGHT_MS));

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
    <div
      style={theme && deckThemeVars(theme)}
      className="fixed inset-0 z-50 flex h-dvh min-h-[26rem] touch-none flex-col overflow-hidden"
    >
      {/* Hanya latarnya yang memudar masuk: bungkusnya terbang di atas halaman
          yang masih terlihat. */}
      <m.div
        // Gradien temanya tembus pandang; warna dasarnya menutup halaman di bawahnya.
        style={{ backgroundColor: "var(--background)" }}
        initial={seen ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.32, ease: "easeOut" }}
        className={cn("absolute inset-0 bg-gradient-to-br", style.play)}
      >
        <PlaySky seriesSlug={seriesSlug} cardClass={style.card} warmth={0.15} won={0} clockRef={noop} />
      </m.div>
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
            <p role="status" className={cn("absolute inset-x-0 text-center text-sm font-medium text-neutral-600", !seen && "play-arrive")} style={PACK_LABEL_STYLE}>
              {/* Baris jumlah kartunya menyusul, di DeckShuffle. */}
              <span aria-hidden className="block text-lg">&nbsp;</span>
              <span className="mt-0.5 block">{t.game.preparing}</span>
            </p>
          </div>
        </div>
      </div>
      {/* Setinggi tombol di layar main, supaya bungkusnya tidak bergeser. */}
      <div aria-hidden className="invisible shrink-0 px-6 pt-1 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className={buttonVariants({ size: "lg", className: "flex w-full" })} />
        {!quizMode && <p className="mt-2 text-center text-xs">{t.game.tapSwipeHint}</p>}
      </div>
    </div>,
    document.body
  );
}
