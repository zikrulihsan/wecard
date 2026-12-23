import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { SiteFooter } from "@/components/legal/site-footer";
import { BUSINESS } from "@/lib/business";
import { LEGAL_PAGES, type LegalDoc } from "@/lib/legal/content";
import { useI18n } from "@/lib/i18n";

/**
 * Halaman Syarat, Privasi, dan Refund. Publik (tanpa login), karena penyedia
 * pembayaran dan calon pembeli membacanya sebelum punya akun.
 */
export default function LegalPage({ doc }: { doc: LegalDoc }) {
  const { t, language } = useI18n();
  const page = LEGAL_PAGES[doc];

  useEffect(() => {
    const previous = document.title;
    document.title = `${page.title} — ${BUSINESS.productName}`;
    window.scrollTo(0, 0);
    return () => { document.title = previous; };
  }, [page.title]);

  return (
    <div className="flex min-h-screen flex-col">
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
        <Link to="/" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4" />
          {t.legal.home}
        </Link>

        <h1 className="text-3xl font-bold tracking-tight">{page.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.legal.updated(BUSINESS.policyUpdatedAt)}</p>
        {language !== "id" && (
          <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{t.legal.indonesianOnly}</p>
        )}

        <p className="mt-6 leading-relaxed text-neutral-700">{page.intro}</p>

        <div className="mt-8 space-y-8">
          {page.sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="text-lg font-semibold">{section.heading}</h2>
              {section.items && (
                <ul className="list-disc space-y-2 pl-5 leading-relaxed text-neutral-700">
                  {section.items.map((item) => <li key={item}>{item}</li>)}
                </ul>
              )}
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph} className="leading-relaxed text-neutral-700">{paragraph}</p>
              ))}
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
