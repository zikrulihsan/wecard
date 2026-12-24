import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Play, Trophy } from "lucide-react";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Tombol utama seri kuis. Tanpa `to`: "Mulai mainkan gratis" membuka daftar level.
 * Dengan `to`/`title`/`hint`: langsung memutar level berikutnya (mis. "Lanjut Level 2").
 */
export function PathLink({ seriesSlug, className, to, title, hint, onClick, disabled, light = false, icon, badge }: {
  seriesSlug: string;
  className?: string;
  to?: string;
  title?: string;
  hint?: string;
  /** Tanpa pindah halaman: tombol yang langsung memutar level (halaman detail seri). */
  onClick?: () => void;
  disabled?: boolean;
  /** Pilihan kedua di bawah tombol utama: bentuk sama, warna putih. */
  light?: boolean;
  icon?: ReactNode;
  /** Label kecil di sebelah judul, mis. "Gratis". */
  badge?: string;
}) {
  const t = useT();
  const playing = Boolean(to || onClick);
  const classes = cn("group flex w-full items-center gap-3 rounded-2xl p-4 text-left transition active:scale-[0.99] disabled:opacity-60",
    light ? "bg-white text-neutral-900 shadow-sm hover:bg-neutral-50" : "bg-neutral-900 text-white shadow-lg hover:bg-neutral-800", className);
  const body = (
    <>
      <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl text-neutral-900", light ? "bg-amber-100" : "bg-amber-400")}>
        {icon ? icon : playing ? <Play className="size-5 fill-current" /> : <Trophy className="size-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-semibold">{title ?? t.path.open}</span>
          {badge && <span className="shrink-0 rounded-full bg-emerald-500 px-2 text-[11px] font-semibold leading-5 text-white">{badge}</span>}
        </span>
        {(hint ?? t.path.openHint) && <span className={cn("block truncate text-sm", light ? "text-muted-foreground" : "text-white/70")}>{hint ?? t.path.openHint}</span>}
      </span>
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full text-neutral-900 transition group-hover:translate-x-0.5", light ? "bg-neutral-100" : "bg-white")} aria-hidden>
        <ChevronRight className="size-5" />
      </span>
    </>
  );
  return onClick
    ? <button type="button" onClick={onClick} disabled={disabled} className={classes}>{body}</button>
    : <Link to={to ?? `/seri/${seriesSlug}/jalur`} className={classes}>{body}</Link>;
}
