import { Link } from "react-router-dom";
import { Trophy } from "lucide-react";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Tombol ke jalur level seri kuis (/seri/:slug/jalur). */
export function PathLink({ seriesSlug, className }: { seriesSlug: string; className?: string }) {
  const t = useT();
  return (
    <Link
      to={`/seri/${seriesSlug}/jalur`}
      className={cn("flex items-center gap-3 rounded-2xl bg-neutral-900 p-4 text-white shadow-lg", className)}
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-neutral-900">
        <Trophy className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{t.path.open}</span>
        <span className="block text-sm text-white/70">{t.path.openHint}</span>
      </span>
    </Link>
  );
}
