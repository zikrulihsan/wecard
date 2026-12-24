import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, RotateCcw } from "lucide-react";
import { CardDisplay } from "@/components/cards/card-display";
import { PrimaryCta } from "@/components/landing/cta";
import { HeroCardStack } from "@/components/landing/hero-card-stack";
import { LegalLinks, SupportContact } from "@/components/legal/site-footer";
import { deckThemeVars } from "@/lib/deck-theme";
import { useSignedIn } from "@/lib/supabase/use-signed-in";
import { CPNS_LANDING } from "@/lib/themes/cpns";
import { THEME_PAGES } from "@/lib/themes/meta";
import type { ThemeLanding } from "@/lib/themes/types";
import { cn } from "@/lib/utils";

/**
 * Landing page satu tema (misal `/cpns`). Urutannya mengikuti pertanyaan
 * calon pembeli: ini apa (hero) → soalnya seperti apa? (demo yang bisa
 * langsung dijawab) → materinya apa saja → cara latihannya → kenapa kartu
 * → tapi bagaimana kalau… (FAQ) → coba.
 *
 * Semua ajakan menuju halaman seri premiumnya, yang sudah punya preview
 * gratis tanpa akun dan tombol beli. Judul & pratinjau link untuk WhatsApp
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
  // Langsung ke soal pertama; halaman serinya muncul setelah selesai atau keluar.
  const trialPath = `/seri/${theme.seriesSlug}?campur=1`;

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
                {theme.hero.eyebrow}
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
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-center md:justify-start">
                <PrimaryCta href={trialPath}>{theme.hero.primaryCta}</PrimaryCta>
                <a
                  href="#coba"
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-neutral-300 bg-white/80 px-8 text-base font-semibold text-neutral-800 transition hover:border-pink-300 hover:text-pink-600"
                >
                  {theme.hero.secondaryCta}
                </a>
              </div>
              <p className="text-sm text-neutral-500">{theme.hero.footnote}</p>
            </div>
            <HeroCardStack
              targetId="coba"
              cards={{
                left: { ...theme.hero.cards[0], level: 2, answer: true },
                center: { ...theme.hero.cards[1], level: 2, answer: true },
                right: { ...theme.hero.cards[2], level: 2, answer: true },
              }}
            />
          </div>
        </div>
      </section>

      {/* Demo */}
      <section id="coba" className="scroll-mt-4 bg-white px-6 py-16">
        <div className="mx-auto max-w-5xl space-y-8">
          <SectionHeading
            eyebrow={theme.demo.eyebrow}
            title={theme.demo.title}
            body={theme.demo.body}
          />
          <DemoCards theme={theme} />
        </div>
      </section>

      {/* Materi */}
      <section className="bg-gradient-to-br from-rose-50 to-orange-50 px-6 py-16">
        <div className="mx-auto max-w-5xl space-y-8">
          <SectionHeading eyebrow={theme.topics.eyebrow} title={theme.topics.title} />
          <div className="grid gap-4 md:grid-cols-3">
            {theme.topics.items.map((topic) => (
              <article key={topic.code} className="space-y-2 rounded-2xl bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="text-3xl" aria-hidden>{topic.emoji}</span>
                  <div>
                    <p className="text-lg font-bold text-pink-600">{topic.code}</p>
                    <p className="text-sm font-medium text-neutral-700">{topic.name}</p>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-neutral-600">{topic.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Cara latihan */}
      <section className="relative overflow-hidden bg-neutral-950 px-6 py-16 text-white">
        <div className="absolute -top-24 right-0 size-96 rounded-full bg-pink-600/25 blur-3xl" />
        <div className="relative mx-auto grid max-w-5xl gap-10 md:grid-cols-2">
          <div className="space-y-6">
            <p className="text-sm font-semibold uppercase tracking-widest text-pink-400">
              {theme.steps.eyebrow}
            </p>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{theme.steps.title}</h2>
            <ol className="space-y-4">
              {theme.steps.items.map((step, index) => (
                <li key={step} className="flex items-center gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 to-rose-500 text-sm font-bold">
                    {index + 1}
                  </span>
                  <span className="font-medium text-neutral-100">{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <ul className="space-y-4 self-center">
            {theme.perks.map((perk) => (
              <li key={perk.title} className="flex gap-3 rounded-2xl bg-white/5 p-4">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-pink-400" />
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
            {theme.finalCta.button}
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

function SectionHeading({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold uppercase tracking-widest text-pink-600">{eyebrow}</p>
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {body && <p className="max-w-2xl leading-relaxed text-neutral-600">{body}</p>}
    </div>
  );
}

/**
 * Satu kartu demo per materi, bisa langsung dijawab. Kartunya tidak
 * dikendalikan dari luar: memilih jawaban membalik kartu ke pembahasan, dan
 * "Ulangi" memasang ulang kartunya.
 */
function DemoCards({ theme }: { theme: ThemeLanding }) {
  const [active, setActive] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const current = theme.demo.cards[active];

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-4">
      <div role="tablist" className="flex w-full gap-2 rounded-full bg-neutral-100 p-1">
        {theme.demo.cards.map((item, index) => (
          <button
            key={item.tab}
            type="button"
            role="tab"
            aria-selected={index === active}
            onClick={() => {
              setActive(index);
              setAttempt(0);
            }}
            className={cn(
              "flex-1 rounded-full py-2 text-sm font-semibold transition",
              index === active ? "bg-white text-pink-600 shadow-sm" : "text-neutral-500 hover:text-neutral-800"
            )}
          >
            {item.tab}
          </button>
        ))}
      </div>
      <div className="flex aspect-[3/4] w-full items-center justify-center">
        <CardDisplay
          key={`${current.card.id}-${attempt}`}
          card={current.card}
          isRevealed
          onFlip={() => {}}
          language="id"
        />
      </div>
      <button
        type="button"
        onClick={() => setAttempt((value) => value + 1)}
        className="inline-flex items-center gap-2 rounded-full border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-700 transition hover:border-pink-300 hover:text-pink-600"
      >
        <RotateCcw className="size-4" />
        {theme.demo.retry}
      </button>
    </div>
  );
}
