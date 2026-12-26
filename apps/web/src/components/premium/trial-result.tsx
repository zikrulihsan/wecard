import type { ReactNode } from "react";
import { ChevronRight, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { formatIdr } from "@/lib/pricing";
import { PASS_PERCENT } from "@/lib/path/rules";
import { examPlan, isExamSeries, type Trial, type TrialVolume } from "@/lib/path/trial";
import { cn } from "@/lib/utils";

/** Batang skor per materi. */
function ScoreBars({ volumes }: { volumes: Pick<TrialVolume, "id" | "label" | "correct" | "total">[] }) {
  // Nama chapter lebih panjang daripada singkatan materi ("TIU").
  const wide = volumes.some((item) => item.label.length > 5);
  return (
    <dl className="space-y-3">
      {volumes.map((item) => (
        <div key={item.id} className={cn("grid items-center gap-3", wide ? "grid-cols-[7.5rem_minmax(0,1fr)_2rem]" : "grid-cols-[2.75rem_minmax(0,1fr)_2rem]")}>
          <dt className={cn("font-bold", wide && "text-sm leading-snug")}>{item.label}</dt>
          <dd aria-hidden className="h-3 overflow-hidden rounded-full bg-neutral-200">
            <span
              className={cn("block h-full rounded-full", item.correct / item.total >= PASS_PERCENT / 100 ? "bg-emerald-600"
                : item.correct / item.total >= 0.5 ? "bg-amber-400" : "bg-rose-500")}
              style={{ width: `${(item.correct / item.total) * 100}%` }}
            />
          </dd>
          <dd className="text-right font-bold tabular-nums">{item.correct}/{item.total}</dd>
        </div>
      ))}
    </dl>
  );
}

const weakestOf = (trial: Trial) => trial.volumes.find((item) => item.id === trial.weakestId) ?? trial.volumes[0];
const questionsOf = (trial: Trial) => trial.volumes.reduce((sum, item) => sum + item.questions, 0);

/** Hasil tes gratis: materi terlemah, rencana sampai ujian, lalu tawaran yang selalu terlihat. */
export function TrialDone({ slug, trial, priceIdr, freeCount, busy, hero, onBuy, onFree, onBack, children }: {
  slug: string;
  trial: Trial;
  priceIdr: number;
  /** Kartu yang terkumpul, di atas skornya. */
  hero?: ReactNode;
  /** Jumlah soal di level gratisnya; 0 kalau tidak ada lagi. */
  freeCount: number;
  busy: boolean;
  onBuy: () => void;
  onFree: () => void;
  onBack: () => void;
  /** Daftar soal yang salah. */
  children?: ReactNode;
}) {
  const t = useT();
  const weakest = weakestOf(trial);
  const all = questionsOf(trial);
  const plan = examPlan(slug, all);
  const perfect = trial.correct === trial.total;
  return (
    <div className="min-h-dvh bg-pink-50 px-5 pt-8 pb-52 text-neutral-900">
      <div className="mx-auto max-w-md space-y-4">
        {hero}
        <header className="space-y-1">
          <p className="font-semibold text-neutral-600">{t.trialTest.score(trial.correct, trial.total)}</p>
          <h1 className="text-3xl font-extrabold leading-tight text-balance">{perfect ? t.trialTest.perfect : isExamSeries(slug) ? t.trialTest.weakest(weakest.label) : t.trialTest.weakestGeneral(weakest.label)}</h1>
        </header>
        <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
          <ScoreBars volumes={trial.volumes} />
          <p className="text-sm text-muted-foreground">{isExamSeries(slug) ? t.trialTest.disclaimer(trial.total) : t.trialTest.disclaimerGeneral(trial.total)}</p>
        </section>
        <section className="space-y-2 rounded-2xl bg-neutral-900 p-4 text-white">
          {plan && <p className="text-sm text-white/75">{t.trialTest.planDays(plan.days)}</p>}
          <h2 className="text-2xl font-extrabold leading-tight">{plan ? t.trialTest.planTitle(plan.perDay) : t.trialTest.planNoDate(all)}</h2>
          <p className="text-sm leading-relaxed text-white/75">{t.trialTest.planBody(weakest.label, weakest.questions)}</p>
        </section>
        {children}
        <button type="button" onClick={onBack} className="w-full py-3 text-sm font-medium text-neutral-600">{t.trialTest.seeAll}</button>
      </div>
      <div className="bleed-bottom fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-md space-y-1">
          <div className="flex items-baseline justify-between gap-3 pb-1">
            <span className="text-sm text-muted-foreground">{t.trialTest.priceNote(all)}</span>
            <span className="text-lg font-bold tabular-nums">Rp {formatIdr(priceIdr)}</span>
          </div>
          <Button size="lg" className="h-12 w-full rounded-full text-base font-semibold" onClick={onBuy}>{t.trialTest.buy}</Button>
          {freeCount > 0 && (
            <button type="button" disabled={busy} onClick={onFree} className="h-11 w-full text-[15px] font-semibold disabled:opacity-60">
              {t.trialTest.freeFirst(freeCount, weakest.label)}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Pengunjung yang sudah tes dan kembali ke halaman seri: hasilnya dan langkah berikutnya. */
export function TrialCard({ slug, trial, freeCount, topicName, busy, onFree, onBuy }: {
  slug: string;
  trial: Trial;
  freeCount: number;
  topicName: string;
  busy: boolean;
  onFree: () => void;
  onBuy: () => void;
}) {
  const t = useT();
  const weakest = weakestOf(trial);
  return (
    <section className="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
      <div>
        <p className="text-sm text-muted-foreground">{t.trialTest.score(trial.correct, trial.total)}</p>
        <h2 className="text-xl font-bold leading-snug">{trial.correct === trial.total ? t.trialTest.perfect : isExamSeries(slug) ? t.trialTest.weakest(weakest.label) : t.trialTest.weakestGeneral(weakest.label)}</h2>
      </div>
      <ScoreBars volumes={trial.volumes} />
      <Button size="lg" disabled={busy} className="h-auto min-h-12 w-full whitespace-normal rounded-full bg-neutral-900 py-2 text-base text-white hover:bg-neutral-800" onClick={freeCount > 0 ? onFree : onBuy}>
        {freeCount > 0 ? <><Play className="size-4 fill-current" />{t.trialTest.free(freeCount, weakest.label)}</> : <>{t.trialTest.continueAll(weakest.label)}<ChevronRight className="size-4" /></>}
      </Button>
      {freeCount > 0 && <p className="text-center text-sm text-muted-foreground">{topicName}</p>}
    </section>
  );
}
