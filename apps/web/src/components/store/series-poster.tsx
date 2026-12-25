import { DECK_THEME_STYLES } from "@/lib/deck-theme";
import { seriesCover } from "@/lib/series-covers";
import { cn } from "@/lib/utils";
import type { DeckTheme } from "@flipcard/types";

/**
 * Sampul seri berbentuk poster 3:4. Memakai gambar dari `lib/series-covers`
 * bila ada; kalau belum, gradien tema seri dengan emoji besar. Judul (opsional)
 * ditulis di bagian bawah dengan bayangan gelap supaya terbaca di atas gambar
 * apa pun.
 */
export function SeriesPoster({
  slug,
  image,
  name,
  theme,
  showTitle = true,
  className,
  children,
}: {
  slug: string;
  /** Poster lain dari sampul serinya, mis. poster satu edisi. Dimuat saat terlihat. */
  image?: string;
  name: string;
  theme: DeckTheme;
  showTitle?: boolean;
  className?: string;
  /** Lencana di pojok kiri atas, mis. "Dimiliki". */
  children?: React.ReactNode;
}) {
  const cover = seriesCover(slug);
  const src = image ?? cover?.image;
  return (
    <div className={cn("relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-gradient-to-br shadow-lg", DECK_THEME_STYLES[theme].card, className)}>
      {src ? (
        <img src={src} alt="" loading={image ? "lazy" : undefined} decoding={image ? "async" : "sync"} className="absolute inset-0 size-full object-cover" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center pb-10 text-6xl" aria-hidden>{cover?.emoji ?? "🗂️"}</span>
      )}
      {children && <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">{children}</div>}
      {showTitle && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3 pt-10 pb-3">
          <p className="text-base font-extrabold leading-tight text-white drop-shadow sm:text-lg">{name}</p>
        </div>
      )}
    </div>
  );
}

/**
 * Banner lebar 16:9 untuk halaman detail seri, judul dan isi `children` di
 * kiri bawah. Tanpa gambar banner, poster diburamkan jadi latar dan posternya
 * sendiri tampil kecil di kanan; tanpa poster juga, cukup gradien tema.
 */
export function SeriesBanner({
  slug,
  theme,
  children,
}: {
  slug: string;
  theme: DeckTheme;
  children: React.ReactNode;
}) {
  const cover = seriesCover(slug);
  return (
    <div className={cn("relative aspect-[16/10] w-full overflow-hidden rounded-3xl bg-gradient-to-br shadow-xl sm:aspect-[16/9]", DECK_THEME_STYLES[theme].card)}>
      {cover?.banner ? (
        <img src={cover.banner} alt="" decoding="sync" className="absolute inset-0 size-full object-cover object-right" />
      ) : cover?.image ? (
        <>
          <img src={cover.image} alt="" aria-hidden decoding="async" className="absolute inset-0 size-full scale-125 object-cover opacity-70 blur-2xl" />
          <img src={cover.image} alt="" decoding="async" className="absolute top-1/2 right-5 h-[78%] -translate-y-1/2 rounded-xl object-cover shadow-xl ring-2 ring-white/40" />
        </>
      ) : null}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
      {/* Jarak tepi sama dengan teks di bawah banner (px-4, sm:px-6) supaya rata kirinya lurus. */}
      <div className="absolute inset-x-0 bottom-0 space-y-1 px-4 pt-4 pb-4 text-white sm:px-6 sm:pb-6">{children}</div>
    </div>
  );
}
