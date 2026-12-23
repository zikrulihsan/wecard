import { Link } from "react-router-dom";
import { ChevronRight, Play, Trophy } from "lucide-react";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Tombol utama seri kuis. Tanpa `to`: "Mulai mainkan gratis" membuka daftar level.
 * Dengan `to`/`title`/`hint`: langsung memutar level berikutnya (mis. "Lanjut Level 2").
 */
export function PathLink({ seriesSlug, className, to, title, hint }: { seriesSlug: string; className?: string; to?: string; title?: string; hint?: string }) {
  const t = useT();
  return (
    <Link
      to={to ?? `/seri/${seriesSlug}/jalur`}
      className={cn("group flex items-center gap-3 rounded-2xl bg-neutral-900 p-4 text-white shadow-lg transition hover:bg-neutral-800 active:scale-[0.99]", className)}
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-neutral-900">
        {to ? <Play className="size-5 fill-current" /> : <Trophy className="size-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{title ?? t.path.open}</span>
        <span className="block truncate text-sm text-white/70">{hint ?? t.path.openHint}</span>
      </span>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-neutral-900 transition group-hover:translate-x-0.5" aria-hidden>
        <ChevronRight className="size-5" />
      </span>
    </Link>
  );
}
