import { Link } from "react-router-dom";
import { ChevronRight, Play, Trophy } from "lucide-react";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Tombol utama seri kuis. Tanpa `to`: "Mulai mainkan gratis" membuka daftar level.
 * Dengan `to`/`title`/`hint`: langsung memutar level berikutnya (mis. "Lanjut Level 2").
 */
export function PathLink({ seriesSlug, className, to, title, hint, onClick, disabled }: {
  seriesSlug: string;
  className?: string;
  to?: string;
  title?: string;
  hint?: string;
  /** Tanpa pindah halaman: tombol yang langsung memutar level (halaman detail seri). */
  onClick?: () => void;
  disabled?: boolean;
}) {
  const t = useT();
  const playing = Boolean(to || onClick);
  const classes = cn("group flex w-full items-center gap-3 rounded-2xl bg-neutral-900 p-4 text-left text-white shadow-lg transition hover:bg-neutral-800 active:scale-[0.99] disabled:opacity-60", className);
  const body = (
    <>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-neutral-900">
        {playing ? <Play className="size-5 fill-current" /> : <Trophy className="size-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{title ?? t.path.open}</span>
        {(hint ?? t.path.openHint) && <span className="block truncate text-sm text-white/70">{hint ?? t.path.openHint}</span>}
      </span>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-neutral-900 transition group-hover:translate-x-0.5" aria-hidden>
        <ChevronRight className="size-5" />
      </span>
    </>
  );
  return onClick
    ? <button type="button" onClick={onClick} disabled={disabled} className={classes}>{body}</button>
    : <Link to={to ?? `/seri/${seriesSlug}/jalur`} className={classes}>{body}</Link>;
}
