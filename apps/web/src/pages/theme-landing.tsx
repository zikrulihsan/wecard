import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { PrimaryCta } from "@/components/landing/cta";
import { HeroCardStack } from "@/components/landing/hero-card-stack";
import { LegalLinks, SupportContact } from "@/components/legal/site-footer";
import { ScoreBars } from "@/components/premium/trial-result";
import { deckThemeVars } from "@/lib/deck-theme";
import { examPlan, readTrial } from "@/lib/path/trial";
import { useSignedIn } from "@/lib/supabase/use-signed-in";
import { CPNS_LANDING } from "@/lib/themes/cpns";
import { THEME_PAGES } from "@/lib/themes/meta";
import type { ThemeLanding } from "@/lib/themes/types";

/**
 * Landing page satu tema (misal `/cpns`). Urutannya mengikuti pertanyaan
 * calon pembeli: apa untungnya buatku (hero) → apa yang terjadi kalau
 * kuketuk (cara kerja dan contoh hasil) → isinya apa saja → kenapa di sini
 * → tapi bagaimana kalau… (FAQ) → coba.
 *
 * Semua tombol, termasuk kartu di hero, menuju satu tempat: tes gratis di
 * halaman serinya. Judul & pratinjau link untuk WhatsApp
 * diatur saat build (lib/themes/meta.ts); di sini judul tab dan deskripsi
 * dipasang lagi karena useDocumentLanguage menimpanya dengan yang umum.
 */
const THEMES = {
  cpns: CPNS_LANDING,
} satisfies Record<string, ThemeLanding>;

export type ThemeSlug = keyof typeof THEMES;

export default function ThemeLandingPage({ slug }: { slug: ThemeSlug }) {
  const theme: ThemeLanding = THEMES[slug];
  const signedIn = useSignedIn();
  // Langsung ke soal pertama; kalau tesnya sudah selesai, ke hasilnya.
  const trialPath = `/seri/${theme.seriesSlug}?campur=1`;
  const [tested] = useState(() => readTrial(theme.seriesSlug) !== null);
  const cta = tested ? theme.hero.doneCta : theme.hero.primaryCta;
  const daysLeft = examPlan(theme.seriesSlug, 0)?.days;

  useEffect(() => {
    const previous = document.title;
    document.title = theme.documentTitle;
    return () => {
      document.title = previous;
    };
  }, [theme.documentTitle]);

  useEffect(() => {
    const meta = document.querySelector('meta[name="description"]');
    const description = THEME_PAGES.find((page) => page.slug === slug)?.description;
    if (!meta || !description) return;
    const previous = meta.getAttribute("content") ?? "";
    meta.setAttribute("content", description);
    return () => meta.setAttribute("content", previous);
  }, [slug]);

  return (
    <main className="flex-1" style={deckThemeVars(theme.theme)}>
      {/* Hero */}
      <section className="relative overflow-hidden px-6 pt-10 pb-14 md:pt-16 md:pb-20">
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-pink-50 via-rose-50 to-orange-50" />
        <div className="absolute -top-10 right-0 -z-10 size-72 rounded-full bg-pink-200 opacity-40 blur-3xl" />
        <div className="mx-auto max-w-5xl">
          <Link
            to={signedIn ? "/home" : "/"}
            className="text-sm font-semibold text-pink-600 hover:underline"
          >
            FlipCard
          </Link>
          <div className="mt-8 grid items-center gap-10 md:grid-cols-[1.15fr_1fr]">
            <div className="space-y-5 text-center md:text-left">
              <p className="inline-flex rounded-full border border-pink-200 bg-white/80 px-4 py-1.5 text-sm font-medium text-neutral-700">
                {daysLeft && theme.hero.examEyebrow ? theme.hero.examEyebrow(daysLeft) : theme.hero.eyebrow}
              </p>
              <h1 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
                {theme.hero.titleLead}{" "}
                <span className="bg-gradient-to-r from-pink-500 to-rose-500 bg-clip-text text-transparent">
                  {theme.hero.titleAccent}
                </span>
              </h1>
              <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
                {theme.hero.body}
              </p>
              <div className="flex flex-col sm:flex-row sm:justify-center md:justify-start">
                <PrimaryCta href={trialPath}>{cta}</PrimaryCta>
              </div>
              <p className="text-sm text-neutral-500">{theme.hero.footnote}</p>
            </div>
            <HeroCardStack
              href={trialPath}
              cards={{
                left: { ...theme.hero.cards[0], level: 2, answer: true },
                center: { ...theme.hero.cards[1], level: 2, answer: true },
                right: { ...theme.hero.cards[2], level: 2, answer: true },
              }}
            />
          </div>
        </div>
      </section>

      {/* Cara kerja dan contoh hasil */}
      <section className="bg-white px-6 py-14 md:py-20">
        <div className="mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-[1.15fr_1fr] md:gap-16">
          <div className="space-y-8">
            <SectionHeading eyebrow={theme.result.eyebrow} title={theme.result.title} />
            <ol className="space-y-5">
              {theme.result.steps.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-pink-100 text-sm font-bold text-pink-700">
                    {index + 1}
                  </span>
                  <div>
                    <p className="pt-1.5 font-semibold text-neutral-900">{step.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-neutral-600">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="space-y-6">
            <figure className="space-y-5 rounded-3xl border border-pink-100 bg-pink-50 p-5">
              <figcaption className="inline-flex rounded-full bg-white px-3 py-1 text-sm font-medium text-neutral-600">
                {theme.result.sampleLabel}
              </figcaption>
              <div>
                <p className="text-sm font-semibold text-neutral-600">{theme.result.sampleScore}</p>
                <p className="mt-1 text-2xl font-extrabold leading-tight text-neutral-900">{theme.result.sampleTitle}</p>
              </div>
              <div className="rounded-2xl bg-white p-4 shadow-sm">
                <ScoreBars volumes={theme.result.sample} />
              </div>
            </figure>
            <PrimaryCta href={trialPath} className="w-full">{cta}</PrimaryCta>
          </div>
        </div>
      </section>

      {/* Isi paket */}
      <section className="bg-gradient-to-br from-rose-50 to-orange-50 px-6 py-14 md:py-20">
        <div className="mx-auto max-w-5xl space-y-8">
          <SectionHeading eyebrow={theme.topics.eyebrow} title={theme.topics.title} body={theme.topics.body} />
          <div className="grid gap-4 md:grid-cols-3">
            {theme.topics.items.map((topic) => (
              <article key={topic.code} className="space-y-3 rounded-2xl bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="text-3xl" aria-hidden>{topic.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-lg font-bold text-pink-600">{topic.code}</p>
                      <p className="text-sm font-semibold text-neutral-900">{topic.questions}</p>
                    </div>
                    <p className="text-sm font-medium text-neutral-700">{topic.name}</p>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-neutral-600">{topic.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Kenapa di sini */}
      <section className="relative overflow-hidden bg-neutral-950 px-6 py-14 text-white md:py-20">
        <div className="absolute -top-24 right-0 size-96 rounded-full bg-pink-600/25 blur-3xl" />
        <div className="relative mx-auto max-w-5xl space-y-8">
          <SectionHeading dark eyebrow={theme.perks.eyebrow} title={theme.perks.title} />
          <ul className="grid gap-4 md:grid-cols-3">
            {theme.perks.items.map((perk) => (
              <li key={perk.title} className="flex gap-3 rounded-2xl bg-white/5 p-4">
                <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-pink-400" />
                <div>
                  <p className="font-semibold">{perk.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-neutral-300">{perk.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-white px-6 py-16">
        <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-[1fr_1.6fr] md:gap-16">
          <SectionHeading eyebrow={theme.faq.eyebrow} title={theme.faq.title} />
          <div className="divide-y divide-neutral-200 border-y border-neutral-200">
            {theme.faq.items.map((item) => (
              <details key={item.question} className="group py-5">
                <summary className="flex cursor-pointer items-center justify-between gap-4 font-medium marker:content-none [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <span aria-hidden className="shrink-0 text-xl leading-none text-neutral-400 transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-neutral-600">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Ajakan terakhir */}
      <section className="relative overflow-hidden bg-gradient-to-br from-pink-500 via-rose-500 to-orange-400 px-6 py-16 text-white">
        <div className="absolute -right-16 -top-16 size-72 rotate-12 rounded-[2.5rem] bg-white/10" />
        <div className="relative mx-auto max-w-2xl space-y-6 text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-5xl">{theme.finalCta.title}</h2>
          <p className="text-lg text-pink-50">{theme.finalCta.body}</p>
          <Link
            to={trialPath}
            className="inline-flex h-12 items-center justify-center rounded-full bg-white px-8 text-base font-semibold text-pink-600 shadow-lg transition hover:bg-pink-50"
          >
            {cta}
          </Link>
        </div>
      </section>

      <footer className="space-y-2 px-6 py-8 text-center text-sm text-neutral-500">
        <p>{theme.disclaimer}</p>
        <LegalLinks />
        <SupportContact className="justify-center" />
        <p>
          <Link to="/" className="hover:underline">FlipCard</Link> · © {new Date().getFullYear()}
        </p>
      </footer>
    </main>
  );
}

function SectionHeading({ eyebrow, title, body, dark = false }: {
  eyebrow: string;
  title: string;
  body?: string;
  /** Di atas latar gelap. */
  dark?: boolean;
}) {
  return (
    <div className="space-y-3">
      <p className={`text-sm font-semibold uppercase tracking-widest ${dark ? "text-pink-400" : "text-pink-600"}`}>{eyebrow}</p>
      <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">{title}</h2>
      {body && <p className="max-w-2xl leading-relaxed text-neutral-600">{body}</p>}
    </div>
  );
}
