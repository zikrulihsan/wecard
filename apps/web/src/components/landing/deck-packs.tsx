import { Link } from "react-router-dom";
import { Check, ChevronRight } from "lucide-react";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Paket deck berbayar di landing utama. Statis (tanpa memuat katalog),
 * supaya halaman ini tetap dirender saat build; harga lengkap ada di
 * halaman seri dan Toko. Tiap kartu membuka halaman serinya, tempat
 * pengunjung bisa mencoba Level 1 gratis atau membeli tanpa daftar dulu.
 */
const PACKS = [
  { key: "cpns", href: "/seri/latihan-skd-cpns", gradient: "from-pink-500 to-rose-500" },
  { key: "english", href: "/seri/english-speaking-practice", gradient: "from-sky-500 to-indigo-500" },
] as const;

export function DeckPacks() {
  const packs = useT().landing.packs;
  return (
    <section id="paket" className="bg-white px-6 py-20">
      <div className="mx-auto max-w-4xl">
        <div className="mx-auto max-w-2xl space-y-4 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-pink-600">{packs.eyebrow}</p>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{packs.title}</h2>
          <p className="text-lg leading-relaxed text-neutral-600">{packs.body}</p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {PACKS.map((pack) => {
            const copy = packs.items[pack.key];
            return (
              <Link
                key={pack.key}
                to={pack.href}
                className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-md ring-1 ring-neutral-200 transition-shadow hover:shadow-lg"
              >
                <div className={cn("space-y-2 bg-gradient-to-br p-6 text-white", pack.gradient)}>
                  <p className="text-xs font-semibold uppercase tracking-widest text-white/80">{copy.eyebrow}</p>
                  <h3 className="text-2xl font-bold leading-tight">{copy.title}</h3>
                  <p className="text-sm leading-relaxed text-white/90">{copy.body}</p>
                </div>
                <div className="flex flex-1 flex-col gap-4 p-6">
                  <ul className="space-y-2 text-sm">
                    {copy.points.map((point) => (
                      <li key={point} className="flex gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                  <span className="mt-auto inline-flex items-center gap-1 font-semibold text-pink-600">
                    {packs.cta}
                    <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        <p className="mt-8 text-center text-sm text-neutral-500">
          {packs.storeHint}{" "}
          <Link to="/store" className="font-medium text-neutral-800 underline">{packs.storeLink}</Link>
        </p>
      </div>
    </section>
  );
}
