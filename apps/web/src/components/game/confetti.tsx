import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

const COLORS = ["#f43f5e", "#f59e0b", "#10b981", "#0ea5e9", "#8b5cf6", "#facc15"];
const PAPER_PIECES = 110;
const EMOJI_PIECES = 40;
/** Lama semburan sampai habis; di akhir memudar. */
const DURATION_MS = 2900;
const FADE_MS = 700;
/** Waktu sampai puncak semburan. */
const RISE_SECONDS = 0.95;

/**
 * Kertas warna-warni, atau `emojis`, menyembur dari kiri dan kanan bawah layar hasil. Sekali jalan, tidak
 * menghalangi sentuhan, dan tidak tampil kalau pemain memilih gerak minimal.
 */
export function Confetti({ emojis }: { emojis?: string[] }) {
  const reduceMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const draw = canvas?.getContext("2d");
    if (!canvas || !draw) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    draw.scale(ratio, ratio);

    const random = (min: number, max: number) => min + Math.random() * (max - min);
    const sprites = emojis?.map((emoji) => emojiSprite(emoji, ratio));
    const pieces = Array.from({ length: sprites ? EMOJI_PIECES : PAPER_PIECES }, (_, i) => ({
      side: i % 2 ? 1 : -1,
      // Bergantian sedikit supaya terasa menyembur, bukan serentak.
      delay: random(0, 0.3),
      reach: random(0.12, 0.95) * width,
      rise: random(0.45, 1) * height, // tinggi puncaknya di atas titik tembak
      sway: random(10, 34),
      swaySpeed: random(2, 4.5),
      phase: random(0, Math.PI * 2),
      spin: random(-5, 5),
      flip: random(5, 11),
      width: random(6, 10),
      height: random(9, 15),
      color: COLORS[i % COLORS.length],
      sprite: sprites?.[i % sprites.length],
      size: random(22, 36),
    }));

    let start: number | undefined;
    let frame = requestAnimationFrame(function tick(now) {
      start ??= now;
      const elapsed = now - start;
      draw.clearRect(0, 0, width, height);
      if (elapsed >= DURATION_MS) return;
      const time = elapsed / 1000;
      draw.globalAlpha = Math.min(1, (DURATION_MS - elapsed) / FADE_MS);
      for (const piece of pieces) {
        const age = time - piece.delay;
        if (age < 0) continue;
        // Melesat lalu melambat ke samping; naik ke puncak lalu jatuh.
        const out = 1 - Math.exp(-2.4 * age);
        const x = piece.side < 0 ? -10 + piece.reach * out : width + 10 - piece.reach * out;
        const fall = age / RISE_SECONDS;
        const y = height * 0.85 - piece.rise * (2 * fall - fall * fall);
        if (y > height + 40) continue;
        draw.save();
        draw.translate(x + Math.sin(piece.phase + piece.swaySpeed * time) * piece.sway * out, y);
        if (piece.sprite) {
          // Emoji hanya bergoyang, tidak berputar penuh, supaya tetap terbaca.
          draw.rotate(Math.sin(piece.phase + piece.swaySpeed * time) * 0.35);
          draw.drawImage(piece.sprite, -piece.size / 2, -piece.size / 2, piece.size, piece.size);
          draw.restore();
          continue;
        }
        draw.rotate(piece.phase + piece.spin * time);
        // Kertas berbolak-balik: tingginya menipis lalu melebar lagi.
        draw.scale(1, Math.cos(piece.phase + piece.flip * time));
        draw.fillStyle = piece.color;
        draw.fillRect(-piece.width / 2, -piece.height / 2, piece.width, piece.height);
        draw.restore();
      }
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [reduceMotion, emojis]);

  if (reduceMotion) return null;
  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-50 size-full" />;
}

/** Emoji digambar sekali ke kanvas kecil; menulis teks di tiap frame berat di HP. */
function emojiSprite(emoji: string, ratio: number): HTMLCanvasElement {
  const size = 40 * ratio;
  const sprite = document.createElement("canvas");
  sprite.width = size;
  sprite.height = size;
  const draw = sprite.getContext("2d");
  if (draw) {
    draw.font = `${size * 0.76}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    draw.textAlign = "center";
    draw.textBaseline = "middle";
    draw.fillText(emoji, size / 2, size * 0.54);
  }
  return sprite;
}
