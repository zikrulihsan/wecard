import { Link } from "react-router-dom";
import { ChevronRight, Trophy } from "lucide-react";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Tombol "Mulai mainkan gratis": langsung memutar level berikutnya di jalur seri kuis. */
export function PathLink({ seriesSlug, className }: { seriesSlug: string; className?: string }) {
  const t = useT();
  return (
    <Link
      to={`/seri/${seriesSlug}/jalur?main=1`}
      className={cn("group flex items-center gap-3 rounded-2xl bg-neutral-900 p-4 text-white shadow-lg transition hover:bg-neutral-800 active:scale-[0.99]", className)}
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-neutral-900">
        <Trophy className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{t.path.open}</span>
        <span className="block text-sm text-white/70">{t.path.openHint}</span>
      </span>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-neutral-900 transition group-hover:translate-x-0.5" aria-hidden>
        <ChevronRight className="size-5" />
      </span>
    </Link>
  );
}
