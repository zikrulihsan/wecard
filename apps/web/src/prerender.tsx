import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { MotionProvider } from "@/components/motion-provider";
import { LanguageOverride } from "@/lib/i18n";
import ThemeLandingPage, { type ThemeSlug } from "@/pages/theme-landing";

/**
 * Isi halaman tema sebagai HTML, dipanggil vite.config.ts saat build. Halaman
 * iklan jadi langsung terbaca begitu HTML dan CSS-nya sampai; React
 * menggantinya dengan versi yang hidup setelah JavaScript selesai diunduh.
 */
export function renderThemePage(slug: string) {
  return renderToString(
    <StaticRouter location={`/${slug}`}>
      <MotionProvider>
        <LanguageOverride language="id"><ThemeLandingPage slug={slug as ThemeSlug} /></LanguageOverride>
      </MotionProvider>
    </StaticRouter>,
  );
}
