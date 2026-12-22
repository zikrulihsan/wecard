import { useEffect, useRef, useState } from "react";
import { m } from "framer-motion";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const DECK_CARDS = 8;
/** Tiap potongan: berapa kartu dari bawah yang ditarik, dan ke sisi mana. */
const CUTS: { from: number; take: number; side: 1 | -1 }[] = [
  { from: 0, take: 3, side: 1 },
  { from: 1, take: 3, side: -1 },
  { from: 0, take: 4, side: 1 },
];
const PULL_MS = 240;
const LIFT_MS = 170;
const BACK_MS = 190;

/**
 * Pembuka mode latihan: kocokan potong seperti bandar kartu. Tumpukan
 * terlihat dari depan; segepok kartu dari bawah ditarik ke samping, naik ke
 * atas tumpukan, lalu dirapikan lagi, tiga kali bergantian kiri-kanan.
 * Setelah itu kartu teratas diangkat dan dibalik jadi soal pertama. Bisa
 * dilewati dengan mengetuk; dilewati otomatis kalau pemain memilih gerak
 * minimal.
 */
export function DeckShuffle({ label, cardClass, onDone }: { label: string; cardClass: string; onDone: () => void }) {
  const t = useT();
  const [order, setOrder] = useState(() => Array.from({ length: DECK_CARDS }, (_, i) => i));
  const orderRef = useRef(order);
  const [pulled, setPulled] = useState<{ ids: number[]; side: 1 | -1 } | null>(null);
  const [dealing, setDealing] = useState(false);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = 250;
    for (const cut of CUTS) {
      timers.push(setTimeout(() => {
        setPulled({ ids: orderRef.current.slice(cut.from, cut.from + cut.take), side: cut.side });
      }, at));
      at += PULL_MS;
      // Gepok yang ditarik pindah ke atas tumpukan selagi masih di samping.
      timers.push(setTimeout(() => {
        const current = orderRef.current;
        const ids = current.slice(cut.from, cut.from + cut.take);
        orderRef.current = [...current.filter((id) => !ids.includes(id)), ...ids];
        setOrder(orderRef.current);
      }, at));
      at += LIFT_MS;
      timers.push(setTimeout(() => setPulled(null), at));
      at += BACK_MS;
    }
    timers.push(setTimeout(() => setDealing(true), at + 120));
    timers.push(setTimeout(() => done.current(), at + 120 + 420));
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <button
      type="button"
      onClick={onDone}
      aria-label={t.game.skipShuffle}
      className="absolute inset-0 flex flex-col items-center justify-center gap-8 px-6"
      style={{ perspective: 900 }}
    >
      <div className="relative aspect-[3/4] w-[min(52vw,12.5rem)]" aria-hidden>
        {order.map((id, position) => {
          const out = pulled?.ids.includes(id) ?? false;
          const side = pulled?.side ?? 1;
          const top = position === order.length - 1;
          return (
            <m.div
              key={id}
              className={cn(
                "absolute inset-0 overflow-hidden rounded-2xl border-[3px] border-white bg-gradient-to-br shadow-md",
                cardClass
              )}
              style={{ zIndex: position }}
              initial={false}
              animate={
                dealing
                  ? top
                    ? { x: 0, y: -24, scale: 1.12, rotateY: 90, opacity: 0, rotate: 0 }
                    : { x: 0, y: 30, opacity: 0, rotate: 0 }
                  : {
                      x: out ? `${side * 64}%` : "0%",
                      y: -position * 2.5 - (out ? 12 : 0),
                      rotate: out ? side * 7 : ((id % 3) - 1) * 1.2,
                      scale: 1,
                      rotateY: 0,
                      opacity: 1,
                    }
              }
              transition={
                dealing
                  ? { duration: 0.4, ease: "easeIn" }
                  : { type: "spring", stiffness: 520, damping: 34, mass: 0.8 }
              }
            >
              {/* Punggung kartu: bingkai dalam dan pola titik halus. */}
              <span className="absolute inset-2 rounded-xl border border-white/50" />
              <span
                className="absolute inset-2 rounded-xl opacity-25"
                style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1.5px)", backgroundSize: "12px 12px" }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-sm font-extrabold tracking-wide text-white/90">
                FlipCard
              </span>
            </m.div>
          );
        })}
      </div>
      <m.span className="flex flex-col items-center gap-0.5" animate={{ opacity: dealing ? 0 : 1 }}>
        <span className="text-lg font-bold text-neutral-800">{label}</span>
        <span className="text-sm font-medium text-muted-foreground">{t.game.shuffling}…</span>
      </m.span>
    </button>
  );
}

