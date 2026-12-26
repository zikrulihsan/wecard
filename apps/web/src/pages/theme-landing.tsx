import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Check, Flag, Lock, Play } from "lucide-react";
import { PrimaryCta } from "@/components/landing/cta";
import { MomentIllustration } from "@/components/landing/moment-scene";
import { PhoneDemo } from "@/components/landing/phone-demo";
import { LegalLinks, SupportContact } from "@/components/legal/site-footer";
import { deckThemeVars } from "@/lib/deck-theme";
import { examPlan, readTrial } from "@/lib/path/trial";
import { CPNS_LANDING } from "@/lib/themes/cpns";
import { THEME_PAGES } from "@/lib/themes/meta";
import type { ThemeLanding } from "@/lib/themes/types";
import { cn } from "@/lib/utils";
import { warmSeries } from "@/pages/preloaded";

/**
 * Landing page satu tema (misal `/cpns`), dibuat untuk pengunjung dari iklan
 * di HP. Alurnya: kenapa harus peduli (hero dengan HP yang memainkan kartunya)
 * → kapan memakainya → apa yang didapat dari tiap kartu → isinya seberapa
 * banyak → harganya → sisa keraguan → main.
 *
 * Hanya ada satu ajakan. Di HP tombolnya menetap di bawah layar sejak awal,
 * jadi tidak pernah muncul atau hilang saat digulir; di layar lebar ada di hero
 * dan penutup. Tujuannya kartu pertama di halaman serinya.
 *
 * Judul & pratinjau link untuk WhatsApp diatur saat build (lib/themes/meta.ts);
 * di sini judul tab dan deskripsi dipasang lagi karena useDocumentLanguage
 * menimpanya dengan yang umum.
 */
const THEMES = {
  cpns: CPNS_LANDING,
} satisfies Record<string, ThemeLanding>;

export type ThemeSlug = keyof typeof THEMES;

export default function ThemeLandingPage({ slug }: { slug: ThemeSlug }) {
  const theme: ThemeLanding = THEMES[slug];
  // Langsung ke soal pertama; kalau 10 kartunya sudah dimainkan, ke halaman serinya.
  const playPath = `/seri/${theme.seriesSlug}?campur=1`;
  const [played] = useState(() => readTrial(theme.seriesSlug) !== null);
  const cta = played ? theme.cta.doneLabel : theme.cta.label;
  const daysLeft = examPlan(theme.seriesSlug, 0)?.days;

  useEffect(() => {
    const previous = document.title;
    document.title = theme.documentTitle;
    return () => {
      document.title = previous;
    };
  }, [theme.documentTitle]);

  // Halaman soalnya disiapkan selagi pengunjung membaca, supaya tombolnya
  // langsung membuka kartu.
  useEffect(() => {
    const timer = window.setTimeout(() => { warmSeries(theme.seriesSlug).catch(() => {}); }, 1500);
    return () => window.clearTimeout(timer);
  }, [theme.seriesSlug]);

  useEffect(() => {
    const meta = document.querySelector('meta[name="description"]');
    const description = THEME_PAGES.find((page) => page.slug === slug)?.description;
    if (!meta || !description) return;
    const previous = meta.getAttribute("content") ?? "";
    meta.setAttribute("content", description);
    return () => meta.setAttribute("content", previous);
  }, [slug]);

  return (
    <main className="flex-1 bg-white pb-28 text-neutral-900 md:pb-0" style={deckThemeVars(theme.theme)}>
      <section className="overflow-hidden bg-gradient-to-br from-pink-100 via-rose-50 to-orange-100 px-5 pt-5 pb-12 md:py-16">
        <div className="mx-auto max-w-5xl">
          <Link to="/" className="font-bold text-pink-600 hover:underline">FlipCard</Link>
          <div className="mt-6 grid items-center gap-8 md:mt-10 md:grid-cols-[1.15fr_1fr]">
            <div className="space-y-4 text-center md:text-left">
              <p className="text-sm font-semibold text-pink-700">
                {daysLeft && theme.hero.examEyebrow ? theme.hero.examEyebrow(daysLeft) : theme.hero.eyebrow}
              </p>
              <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-balance sm:text-5xl md:text-6xl">
                {theme.hero.titleLead}{" "}
                <span className="text-pink-600">{theme.hero.titleAccent}</span>
              </h1>
              <p className="text-lg leading-relaxed text-neutral-700">{theme.hero.body}</p>
              <div className="hidden space-y-3 pt-2 md:block">
                <PrimaryCta href={playPath}>{cta}</PrimaryCta>
                <p className="text-sm text-neutral-600">{theme.cta.note}</p>
              </div>
            </div>
            <Link to={playPath} aria-label={cta} className="mx-auto block rounded-[2.5rem]">
              <PhoneDemo questions={theme.hero.demo} correctLabel={theme.hero.demoCorrect} trickLabel={theme.hero.demoTrick} />
            </Link>
          </div>
        </div>
      </section>

      <Section>
        <Heading title={theme.moments.title} body={theme.moments.body} />
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {theme.moments.items.map((item) => (
            <li key={item.scene}>
              <MomentIllustration scene={item.scene} className="aspect-[10/7] w-full rounded-2xl" />
              <p className="mt-2.5 font-bold">{item.label}</p>
              <p className="text-sm leading-snug text-neutral-600">{item.detail}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section className="bg-amber-50">
        <Heading title={theme.tricks.title} body={theme.tricks.body} />
        <ul className="grid gap-4 md:grid-cols-3">
          {theme.tricks.items.map((item) => (
            <li key={item.subject} className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm">
              <div className="space-y-1 p-4">
                <p className="text-sm font-bold text-pink-600">{item.subject}</p>
                <p className="text-lg font-semibold leading-snug">{item.question}</p>
              </div>
              <div className="flex-1 bg-neutral-900 p-4 text-white">
                <p className="text-sm font-bold text-amber-300">{theme.tricks.label}</p>
                <p className="mt-1 leading-snug">{item.trick}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section>
        <div className="grid items-center gap-8 md:grid-cols-2">
          <div className="space-y-6">
            <Heading title={theme.path.title} body={theme.path.body} />
            <dl className="divide-y divide-neutral-200">
              {theme.path.items.map((item) => (
                <div key={item.code} className="flex items-baseline gap-3 py-3">
                  <dt className="flex-1"><span className="font-bold text-pink-600">{item.code}</span> <span className="text-neutral-700">{item.name}</span></dt>
                  <dd className="shrink-0 font-bold tabular-nums">{item.questions}</dd>
                </div>
              ))}
            </dl>
          </div>
          <LevelPath />
        </div>
      </Section>

      <Section className="bg-pink-50">
        <Heading title={theme.offer.title} />
        <div className="grid gap-4 md:grid-cols-[1fr_1.6fr]">
          <div className="space-y-1 rounded-2xl bg-white p-5">
            <h3 className="text-xl font-bold">{theme.offer.free.title}</h3>
            <p className="text-neutral-700">{theme.offer.free.body}</p>
          </div>
          <div className="space-y-4 rounded-2xl border-2 border-pink-600 bg-white p-5">
            <div>
              <h3 className="text-xl font-bold">{theme.offer.full.title}</h3>
              <p className="mt-1 text-4xl font-extrabold tabular-nums">{theme.offer.full.price}</p>
              <p className="text-sm text-neutral-600">{theme.offer.full.note}</p>
            </div>
            <ul className="space-y-2">
              {theme.offer.full.points.map((point) => (
                <li key={point} className="flex gap-2"><Check aria-hidden className="mt-0.5 size-5 shrink-0 text-emerald-600" />{point}</li>
              ))}
            </ul>
            <p className="text-sm text-neutral-600">{theme.offer.full.single}</p>
          </div>
        </div>
      </Section>

      <Section>
        <Heading title={theme.faq.title} />
        <div className="divide-y divide-neutral-200 border-y border-neutral-200">
          {theme.faq.items.map((item) => (
            <details key={item.question} className="group py-4">
              <summary className="flex cursor-pointer items-center justify-between gap-4 font-semibold marker:content-none [&::-webkit-details-marker]:hidden">
                {item.question}
                <span aria-hidden className="shrink-0 text-xl leading-none text-neutral-400 transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 leading-relaxed text-neutral-700">{item.answer}</p>
            </details>
          ))}
        </div>
      </Section>

      <section className="bg-pink-600 px-5 py-14 text-center text-white">
        <div className="mx-auto max-w-xl space-y-3">
          <h2 className="text-3xl font-extrabold tracking-tight text-balance md:text-5xl">{theme.finalCta.title}</h2>
          <p className="text-lg text-pink-50">{theme.finalCta.body}</p>
          <Link to={playPath} className="mt-3 hidden h-12 items-center rounded-full bg-white px-8 font-semibold text-pink-700 hover:bg-pink-50 md:inline-flex">
            {cta}
          </Link>
        </div>
      </section>

      <footer className="space-y-2 px-5 py-8 text-center text-sm text-neutral-600">
        <p>{theme.disclaimer}</p>
        <LegalLinks />
        <SupportContact className="justify-center" />
        <p>
          <Link to="/" className="hover:underline">FlipCard</Link> · © {new Date().getFullYear()}
        </p>
      </footer>

      <div className="bleed-bottom fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center md:hidden">
        <PrimaryCta href={playPath} className="w-full shadow-none">{cta}</PrimaryCta>
        <p className="mt-1.5 text-xs text-neutral-600">{theme.cta.note}</p>
      </div>
    </main>
  );
}

function Section({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("px-5 py-12 md:py-20", className)}>
      <div className="mx-auto max-w-5xl space-y-6 md:space-y-10">{children}</div>
    </section>
  );
}

function Heading({ title, body }: { title: string; body?: string }) {
  return (
    <div className="space-y-2">
      <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-balance md:text-4xl">{title}</h2>
      {body && <p className="max-w-2xl text-lg leading-relaxed text-neutral-700">{body}</p>}
    </div>
  );
}

/** Gambar jalur level: dua selesai, satu sedang dimainkan, sisanya menunggu. */
const PATH_NODES = [
  { x: 50, y: 40, state: "done" },
  { x: 170, y: 70, state: "done" },
  { x: 250, y: 150, state: "now" },
  { x: 150, y: 215, state: "next" },
  { x: 60, y: 280, state: "end" },
] as const;

function LevelPath() {
  return (
    <div aria-hidden className="relative mx-auto aspect-[300/330] w-full max-w-xs">
      <svg viewBox="0 0 300 330" className="absolute inset-0 size-full">
        <path d="M50 40C95 40 130 48 170 70S250 110 250 150 200 205 150 215 60 240 60 280" fill="none" stroke="#fbcfe8" strokeWidth="16" strokeLinecap="round" />
        <path d="M50 40C95 40 130 48 170 70S250 110 250 150" fill="none" stroke="#34d399" strokeWidth="16" strokeLinecap="round" />
      </svg>
      {PATH_NODES.map(({ x, y, state }, index) => (
        <div key={index} className="absolute flex w-24 -translate-x-1/2 -translate-y-7 flex-col items-center gap-1" style={{ left: `${(x / 300) * 100}%`, top: `${(y / 330) * 100}%` }}>
          <span className={cn(
            "flex size-14 items-center justify-center rounded-full border-4 border-white text-white shadow-md",
            state === "done" ? "bg-emerald-600" : state === "now" ? "bg-pink-600" : "bg-neutral-400",
          )}>
            {state === "done" ? <Check className="size-6" strokeWidth={3} /> : state === "now" ? <Play className="size-6 fill-current" /> : state === "next" ? <Lock className="size-5" /> : <Flag className="size-6" />}
          </span>
          <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold shadow-sm">{state === "end" ? "Ujian bab" : `Level ${index + 1}`}</span>
        </div>
      ))}
    </div>
  );
}
