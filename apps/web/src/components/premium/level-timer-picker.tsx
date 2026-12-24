import { Timer } from "lucide-react";
import { timerLabel } from "@/lib/game/timer-settings";
import { useT } from "@/lib/i18n";
import { LEVEL_TIMER_OPTIONS } from "@/lib/path/level-timer";
import { SECONDS_PER_CARD } from "@/lib/path/rules";
import { cn } from "@/lib/utils";

/** Pilihan waktu per soal untuk latihan (seri berjalur). */
export function LevelTimerPicker({ value, onChange }: { value: number; onChange: (seconds: number) => void }) {
  const t = useT();
  return (
    <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <Timer aria-hidden className="size-5 shrink-0 text-neutral-500" />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">{t.path.timerTitle}</h3>
          <p className="text-xs text-muted-foreground">{t.path.timerHint(SECONDS_PER_CARD)}</p>
        </div>
      </div>
      <div role="radiogroup" aria-label={t.path.timerTitle} className="grid grid-cols-5 gap-1.5">
        {LEVEL_TIMER_OPTIONS.map((seconds) => (
          <button
            key={seconds}
            type="button"
            role="radio"
            aria-checked={value === seconds}
            onClick={() => onChange(seconds)}
            className={cn(
              "h-11 whitespace-nowrap rounded-full text-xs font-medium min-[360px]:text-sm transition-colors",
              value === seconds ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
            )}
          >
            {timerLabel(seconds, t.picker)}
          </button>
        ))}
      </div>
    </section>
  );
}
