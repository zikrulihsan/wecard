import { SecondaryCta } from "@/components/landing/cta";
import { Faq } from "@/components/landing/faq";
import { SiteFooter } from "@/components/legal/site-footer";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Pricing } from "@/components/landing/pricing";
import { StoreFront } from "@/components/landing/store-front";
import { SampleCards } from "@/components/landing/sample-cards";
import { AI_GENERATION_LIMIT } from "@/lib/ai/quota";
import { useT } from "@/lib/i18n";

/**
 * Halaman marketing di `/mulai`: tujuan tautan iklan dan promosi. Halaman depan
 * situs (`/`) adalah beranda aplikasi.
 *
 * Urutannya mengikuti pertanyaan yang muncul di kepala pengunjung: ada apa di
 * sini (StoreFront, isi Toko) → kartunya seperti apa? (SampleCards) → kalau deck bawaannya nggak pas? (HowItWorks) → berapa harganya (Pricing) → tapi bagaimana kalau… (Faq)
 * → ya sudah, coba (CTA).
 *
 * Latar tiap bagian sengaja berganti (terang, gelap, hangat, putih, pink) dan
 * judulnya dibuat pendek — halaman ini dibaca sambil lalu di HP.
 *
 * Selain isi Toko, semua bagiannya statis. Judul StoreFront juga statis, jadi
 * layar pertama langsung terisi selagi katalog dimuat.
 */
export default function LandingPage() {
  const t = useT();
  return (
    <main className="flex-1">
      <StoreFront />
      <SampleCards />
      <HowItWorks />
      <Pricing />
      <Faq />

      <section className="relative overflow-hidden bg-gradient-to-br from-pink-500 via-rose-500 to-orange-400 px-6 py-20 text-white">
        <div className="absolute -right-16 -top-16 size-72 rotate-12 rounded-[2.5rem] bg-white/10" />
        <div className="absolute -bottom-20 -left-10 size-64 -rotate-12 rounded-[2.5rem] bg-white/10" />
        <div className="relative mx-auto max-w-2xl space-y-6 text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-5xl">
            {t.landing.finalCta.title}
          </h2>
          <p className="text-lg text-pink-50">
            {t.landing.finalCta.body(AI_GENERATION_LIMIT)}
          </p>
          <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
            <SecondaryCta href="/" className="border-white text-pink-700">
              {t.landing.finalCta.tryButton}
            </SecondaryCta>
            <SecondaryCta href="/register" className="border-white/70 bg-transparent text-white hover:border-white hover:bg-white/10 hover:text-white">
              {t.landing.finalCta.button}
            </SecondaryCta>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
