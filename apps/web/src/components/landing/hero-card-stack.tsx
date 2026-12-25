import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { m, useReducedMotion, useScroll, useTransform } from "framer-motion";
import type { DeckTheme } from "@flipcard/types";
import { DeckCard } from "./deck-card";
import { useT } from "@/lib/i18n";

export type HeroStackCard = {
  theme: DeckTheme;
  kind: string;
  deck: string;
  content: React.ReactNode;
  level?: number;
  answer?: boolean;
};

export type HeroStackCards = {
  left: HeroStackCard;
  center: HeroStackCard;
  right: HeroStackCard;
};

type HoveredCard = "left" | "center" | "right" | null;

/**
 * Preview kartu di hero memakai dua bahasa gerak yang berbeda:
 * - mobile: parallax mengikuti scroll; tap pertama membuka susunan kartu dan
 *   tap kedua menuju simulasi;
 * - desktop: hover membuka kartu yang dipilih, sedangkan klik langsung menuju
 *   simulasi;
 * - dengan `href`, satu ketukan langsung membuka halaman itu di semua layar.
 *
 * Visual yang bergerak berada di dalam tombol dengan hit-area tetap. Karena
 * itu hover kartu tengah tidak putus saat visualnya terangkat dari pointer.
 */
export function HeroCardStack({
  cards,
  href,
}: {
  /** Isi tiga kartu; bawaannya kartu contoh landing utama. */
  cards?: HeroStackCards;
  /** Halaman yang dibuka saat kartu diketuk; bawaannya simulasi di landing utama. */
  href?: string;
} = {}) {
  const stack = useT().landing.heroStack;
  const deck: HeroStackCards = cards ?? {
    left: { theme: "sky", ...stack.left, level: 1, answer: true },
    center: { theme: "pink", ...stack.center },
    right: { theme: "indigo", ...stack.right, level: 2, answer: true },
  };
  const containerRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [hoveredCard, setHoveredCard] = useState<HoveredCard>(null);
  const [activeCard, setActiveCard] = useState<HoveredCard>(null);
  const reduceMotion = useReducedMotion();
  const navigate = useNavigate();
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  const leftX = useTransform(scrollYProgress, [0, 0.5, 1], [42, 0, -28]);
  const leftY = useTransform(scrollYProgress, [0, 0.5, 1], [72, 0, -72]);
  const centerY = useTransform(scrollYProgress, [0, 0.5, 1], [48, -10, -92]);
  const rightX = useTransform(scrollYProgress, [0, 0.5, 1], [-42, 0, 28]);
  const rightY = useTransform(scrollYProgress, [0, 0.5, 1], [84, 8, -60]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const updateViewport = () => {
      setIsMobile(media.matches);
      setHoveredCard(null);
      setActiveCard(null);
    };

    updateViewport();
    media.addEventListener("change", updateViewport);
    return () => media.removeEventListener("change", updateViewport);
  }, []);

  const mobileMotion = isMobile && !reduceMotion;
  const desktopMotion = !isMobile && !reduceMotion;
  const interactionCard = reduceMotion
    ? null
    : isMobile
      ? activeCard
      : hoveredCard;
  const sideTransition = { type: "spring" as const, stiffness: 280, damping: 22 };

  function openSimulation() {
    if (href) {
      navigate(href);
      return;
    }
    setActiveCard(null);
    setHoveredCard(null);
    document.getElementById("coba-kartu")?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "center",
    });
  }

  function activateCard(card: Exclude<HoveredCard, null>) {
    if (href || !isMobile || reduceMotion || activeCard !== null) {
      openSimulation();
      return;
    }

    setActiveCard(card);
  }

  function cardLabel(name: string) {
    if (!href && isMobile && !reduceMotion && activeCard === null) {
      return stack.animate(name);
    }

    return stack.open(name);
  }

  return (
    <div
      ref={containerRef}
      className="relative mx-auto flex h-72 w-full max-w-sm items-center justify-center sm:h-96"
    >
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <m.div
          className={`relative ${
            interactionCard === "left" ? "z-20" : "z-0"
          }`}
          style={mobileMotion ? { x: leftX, y: leftY } : undefined}
        >
          <button
            type="button"
            className="pointer-events-auto block h-56 w-44 cursor-pointer text-left sm:h-64 sm:w-52"
            onMouseEnter={() => desktopMotion && setHoveredCard("left")}
            onMouseLeave={() => desktopMotion && setHoveredCard(null)}
            onClick={() => activateCard("left")}
            aria-label={cardLabel(`${deck.left.kind} ${deck.left.deck}`)}
            aria-pressed={isMobile ? activeCard === "left" : undefined}
          >
            <m.div
              className="h-full will-change-transform"
              animate={{
                x: interactionCard === "center" ? -38 : 0,
                y:
                  interactionCard === "left"
                    ? -14
                    : interactionCard
                      ? 4
                      : 0,
                scale:
                  interactionCard === "left"
                    ? 1.04
                    : interactionCard
                      ? 0.98
                      : 1,
              }}
              transition={sideTransition}
            >
              <DeckCard
                theme={deck.left.theme}
                kind={deck.left.kind}
                deck={deck.left.deck}
                level={deck.left.level}
                answer={deck.left.answer}
                className="h-full w-full -translate-x-[4.5rem] -rotate-12 text-base sm:-translate-x-24"
              >
                {deck.left.content}
              </DeckCard>
            </m.div>
          </button>
        </m.div>
      </div>

      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
        <m.div
          className="relative"
          style={mobileMotion ? { y: centerY } : undefined}
        >
          <button
            type="button"
            className="pointer-events-auto block h-56 w-44 cursor-pointer text-left sm:h-64 sm:w-52"
            onMouseEnter={() => desktopMotion && setHoveredCard("center")}
            onMouseLeave={() => desktopMotion && setHoveredCard(null)}
            onClick={() => activateCard("center")}
            aria-label={cardLabel(`${deck.center.kind} ${deck.center.deck}`)}
            aria-pressed={isMobile ? activeCard === "center" : undefined}
          >
            <m.div
              className="h-full will-change-transform"
              animate={{
                x:
                  interactionCard === "left"
                    ? 38
                    : interactionCard === "right"
                      ? -38
                      : 0,
                y:
                  interactionCard === "center"
                    ? -16
                    : interactionCard
                      ? -24
                      : 0,
                rotate:
                  interactionCard === "left"
                    ? 4
                    : interactionCard === "right"
                      ? -4
                      : 0,
                scale:
                  interactionCard === "center"
                    ? 1.04
                    : interactionCard
                      ? 1.02
                      : 1,
              }}
              transition={sideTransition}
            >
              <DeckCard
                theme={deck.center.theme}
                kind={deck.center.kind}
                deck={deck.center.deck}
                level={deck.center.level}
                answer={deck.center.answer}
                className="h-full w-full rotate-2"
              >
                {deck.center.content}
              </DeckCard>
            </m.div>
          </button>
        </m.div>
      </div>

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <m.div
          className={`relative ${
            interactionCard === "right" ? "z-20" : "z-0"
          }`}
          style={mobileMotion ? { x: rightX, y: rightY } : undefined}
        >
          <button
            type="button"
            className="pointer-events-auto block h-56 w-44 cursor-pointer text-left sm:h-64 sm:w-52"
            onMouseEnter={() => desktopMotion && setHoveredCard("right")}
            onMouseLeave={() => desktopMotion && setHoveredCard(null)}
            onClick={() => activateCard("right")}
            aria-label={cardLabel(`${deck.right.kind} ${deck.right.deck}`)}
            aria-pressed={isMobile ? activeCard === "right" : undefined}
          >
            <m.div
              className="h-full will-change-transform"
              animate={{
                x: interactionCard === "center" ? 38 : 0,
                y:
                  interactionCard === "right"
                    ? -14
                    : interactionCard
                      ? 4
                      : 0,
                scale:
                  interactionCard === "right"
                    ? 1.04
                    : interactionCard
                      ? 0.98
                      : 1,
              }}
              transition={sideTransition}
            >
              <DeckCard
                theme={deck.right.theme}
                kind={deck.right.kind}
                deck={deck.right.deck}
                level={deck.right.level}
                answer={deck.right.answer}
                className="h-full w-full translate-x-[4.5rem] rotate-12 sm:translate-x-24"
              >
                {deck.right.content}
              </DeckCard>
            </m.div>
          </button>
        </m.div>
      </div>
    </div>
  );
}
