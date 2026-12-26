import type { ReactNode } from "react";
import { ChevronRight, Play, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { formatIdr } from "@/lib/pricing";
import { PASS_PERCENT } from "@/lib/path/rules";
import { MIXED_PICK, SECOND_ROUND_CARDS, clearWeakest, examPlan, isExamSeries, type Trial, type TrialVolume } from "@/lib/path/trial";
import { cn } from "@/lib/utils";

/** Batang skor per materi. */
function ScoreBars({ volumes }: { volumes: Pick<TrialVolume, "id" | "label" | "correct" | "total">[] }) {
  // Nama chapter lebih panjang daripada singkatan materi ("TIU").
  const wide = volumes.some((item) => item.label.length > 5);
  return (
    <dl className="space-y-3">
      {volumes.map((item) => (
        <div key={item.id} className={cn("grid items-center gap-3", wide ? "grid-cols-[7.5rem_minmax(0,1fr)_auto]" : "grid-cols-[2.75rem_minmax(0,1fr)_auto]")}>
          <dt className={cn("font-bold", wide && "text-sm leading-snug")}>{item.label}</dt>
          <dd aria-hidden className="h-3 overflow-hidden rounded-full bg-neutral-200">
            <span
              className={cn("block h-full rounded-full", item.correct / item.total >= PASS_PERCENT / 100 ? "bg-emerald-600"
                : item.correct / item.total >= 0.5 ? "bg-amber-400" : "bg-rose-500")}
              style={{ width: `${(item.correct / item.total) * 100}%` }}
            />
          </dd>
          <dd className="min-w-8 text-right font-bold tabular-nums">{item.correct}/{item.total}</dd>
        </div>
      ))}
    </dl>
  );
}

const weakestOf = (trial: Trial) => trial.volumes.find((item) => item.id === trial.weakestId) ?? trial.volumes[0];
const questionsOf = (trial: Trial) => trial.volumes.reduce((sum, item) => sum + item.questions, 0);

/** Putaran gratis kedua: pemain memilih materinya. Skor putaran pertama ada di tiap baris. */
export function TrialPicker({ trial, names, onPick }: {
  trial: Trial;
  /** Nama panjang tiap materi, mis. "Wawasan Kebangsaan". */
  names: Record<string, string>;
  onPick: (pick: string) => void;
}) {
  const t = useT();
  const weakest = clearWeakest(trial.volumes);
  const row = "flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-4 text-left shadow-sm transition-transform hover:border-pink-300 active:scale-[0.99]";
  return (
    <ul className="space-y-2.5">
      {trial.volumes.map((item) => (
        <li key={item.id}>
          <button type="button" className={row} onClick={() => onPick(item.id)}>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-lg font-bold leading-tight">{item.label}</span>
                {item.id === weakest && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">{t.trialTest.pickWeakest}</span>}
              </span>
              {names[item.id] && <span className="block text-sm leading-snug text-neutral-700">{names[item.id]}</span>}
              <span className="block text-sm leading-snug text-muted-foreground">{t.trialTest.pickScore(item.correct, item.total)}</span>
            </span>
            <Play aria-hidden className="size-5 shrink-0 fill-current text-pink-600" />
          </button>
        </li>
      ))}
      <li>
        <button type="button" className={row} onClick={() => onPick(MIXED_PICK)}>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-bold leading-tight">{t.trialTest.pickMixed}</span>
            <span className="block text-sm leading-snug text-muted-foreground">
              {t.trialTest.pickMixedNote(SECOND_ROUND_CARDS / trial.volumes.length, trial.volumes.map((item) => item.label))}
            </span>
          </span>
          <Shuffle aria-hidden className="size-5 shrink-0 text-pink-600" />
        </button>
      </li>
    </ul>
  );
}

/** Hasil putaran pertama di seri dengan putaran pilihan: langsung ajakan main lagi. */
export function TrialPickScreen({ trial, names, priceIdr, hero, onPick, onBuy, onBack, children }: {
  trial: Trial;
  names: Record<string, string>;
  priceIdr: number;
  hero?: ReactNode;
  onPick: (pick: string) => void;
  onBuy: () => void;
  onBack: () => void;
  children?: ReactNode;
}) {
  const t = useT();
  return (
    <div className="min-h-dvh bg-pink-50 px-5 pt-8 pb-10 text-neutral-900">
      <div className="mx-auto max-w-md space-y-4">
        {hero}
        <header className="space-y-1">
          <p className="font-semibold text-neutral-600">{t.trialTest.score(trial.correct, trial.total)}</p>
          <h1 className="text-3xl font-extrabold leading-tight text-balance">{t.trialTest.pickTitle}</h1>
          <p className="text-neutral-700">{t.trialTest.pickNote(SECOND_ROUND_CARDS)}</p>
        </header>
        <TrialPicker trial={trial} names={names} onPick={onPick} />
        {children}
        <div>
          <button type="button" onClick={onBuy} className="h-12 w-full text-[15px] font-semibold text-pink-700">{t.trialTest.buyAllNow(formatIdr(priceIdr))}</button>
          <button type="button" onClick={onBack} className="w-full py-3 text-sm font-medium text-neutral-600">{t.trialTest.seeAll}</button>
        </div>
      </div>
    </div>
  );
}

/** Kartu di halaman seri selama putaran pilihannya belum dimainkan. */
export function TrialPickCard({ trial, names, onPick }: { trial: Trial; names: Record<string, string>; onPick: (pick: string) => void }) {
  const t = useT();
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-xl font-bold leading-snug">{t.trialTest.pickTitle}</h2>
        <p className="text-sm text-muted-foreground">{t.trialTest.pickNote(SECOND_ROUND_CARDS)}</p>
      </div>
      <TrialPicker trial={trial} names={names} onPick={onPick} />
    </section>
  );
}

/** Hasil tes gratis: materi terlemah, rencana sampai ujian, lalu tawaran yang selalu terlihat. */
export function TrialDone({ slug, trial, priceIdr, freeCount, hero, single, onBuy, onFree, onBack, children }: {
  slug: string;
  trial: Trial;
  priceIdr: number;
  /** Kartu yang terkumpul, di atas skornya. */
  hero?: ReactNode;
  /** Jumlah soal di level gratisnya; 0 kalau tidak ada lagi. */
  freeCount: number;
  /** Materi yang tadi dipilih sendiri: ditawarkan lebih dulu, lalu paket lengkap. */
  single?: { priceIdr: number; all: number; onBuy: () => void };
  onBuy: () => void;
  onFree: () => void;
  onBack: () => void;
  /** Daftar soal yang salah. */
  children?: ReactNode;
}) {
  const t = useT();
  const weakest = weakestOf(trial);
  const all = single?.all ?? questionsOf(trial);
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
            <span className="text-sm text-muted-foreground">{single ? t.trialTest.volumeNote(weakest.questions, weakest.label) : t.trialTest.priceNote(all)}</span>
            {!single && <span className="text-lg font-bold tabular-nums">Rp {formatIdr(priceIdr)}</span>}
          </div>
          <Button size="lg" className="h-12 w-full rounded-full text-base font-semibold" onClick={single ? single.onBuy : onBuy}>
            {single ? t.trialTest.buyVolume(weakest.label, formatIdr(single.priceIdr)) : t.trialTest.buy}
          </Button>
          {single && (
            <button type="button" onClick={onBuy} className="h-11 w-full text-[15px] font-semibold">
              {t.trialTest.buyFull(all, formatIdr(priceIdr))}
            </button>
          )}
          {freeCount > 0 && (
            <button type="button" onClick={onFree} className="h-11 w-full text-[15px] font-semibold">
              {t.trialTest.freeFirst(freeCount, weakest.label)}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Pengunjung yang sudah tes dan kembali ke halaman seri: hasilnya dan langkah berikutnya. */
export function TrialCard({ slug, trial, freeCount, topicName, onFree, onBuy }: {
  slug: string;
  trial: Trial;
  freeCount: number;
  topicName: string;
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
      <Button size="lg" className="h-auto min-h-12 w-full whitespace-normal rounded-full bg-neutral-900 py-2 text-base text-white hover:bg-neutral-800" onClick={freeCount > 0 ? onFree : onBuy}>
        {freeCount > 0 ? <><Play className="size-4 fill-current" />{t.trialTest.free(freeCount, weakest.label)}</> : <>{t.trialTest.continueAll(weakest.label)}<ChevronRight className="size-4" /></>}
      </Button>
      {freeCount > 0 && <p className="text-center text-sm text-muted-foreground">{topicName}</p>}
    </section>
  );
}
