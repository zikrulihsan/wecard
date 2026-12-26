import { cn } from "@/lib/utils";

/**
 * Sisa waktu sebagai latar: seluruh layar jadi muka jam, dan bagian terangnya
 * habis tersapu searah jarum jam mulai dari atas, dengan garis putih sebagai
 * jarumnya. Hanya `transform` yang
 * bergerak (dua belahan yang diputar), supaya ringan di HP lama.
 */
export function ClockSweep({ left, hurry, stopped }: {
  /** Sisa waktu, 1 sampai 0. */
  left: number;
  /** Detik-detik terakhir. */
  hurry: boolean;
  stopped: boolean;
}) {
  const gone = (1 - Math.max(0, Math.min(1, left))) * 360;
  const half = cn(
    "absolute inset-y-0 w-full transition-[transform,background-color] duration-300 ease-linear will-change-transform motion-reduce:transition-none",
    hurry ? "bg-rose-400/45" : "bg-primary/25"
  );
  return (
    <div
      aria-hidden
      className={cn("absolute left-1/2 top-1/2 size-[230vmax] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-500", stopped && "opacity-40")}
    >
      {/* Belahan kanan habis lebih dulu, lalu belahan kiri. */}
      <div className="absolute inset-y-0 left-1/2 right-0 overflow-hidden">
        <div className={cn(half, "left-0 origin-left border-l-4 border-white/70")} style={{ transform: `rotate(${Math.min(gone, 180)}deg)` }} />
      </div>
      <div className="absolute inset-y-0 left-0 right-1/2 overflow-hidden">
        <div className={cn(half, "right-0 origin-right", gone > 180 && "border-r-4 border-white/70")} style={{ transform: `rotate(${Math.max(gone - 180, 0)}deg)` }} />
      </div>
    </div>
  );
}
