import { Link } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Tombol ajakan utama halaman marketing.
 *
 * Warnanya pink solid dengan border yang sedikit lebih gelap. Warna eksplisit
 * dipakai agar background tidak kalah oleh varian default tombol saat class
 * digabung; CTA ini harus tetap terbaca di atas latar hero yang terang.
 */
export function PrimaryCta({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={href}
      className={cn(
        buttonVariants({ size: "lg" }),
        // `whitespace-normal` menimpa bawaan tombol: label ajakan di sini
        // panjang, dan tombol yang tidak boleh membungkus memaksa lebar
        // minimum yang membuat halaman bisa digeser ke samping di layar 320px.
        "h-auto min-h-12 whitespace-normal rounded-full border border-pink-700 bg-pink-600 px-8 py-3 text-center text-base font-semibold leading-snug text-white shadow-lg shadow-rose-500/25 [a]:hover:bg-pink-700",
        className
      )}
    >
      {children}
    </Link>
  );
}

/** Tombol kedua halaman marketing: ukuran dan bentuk sama dengan PrimaryCta, warna putih. */
export function SecondaryCta({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={href}
      className={buttonVariants({
        size: "lg",
        variant: "outline",
        className: cn(
          "h-auto min-h-12 whitespace-normal rounded-full border-neutral-300 bg-white px-8 py-3 text-center text-base font-semibold leading-snug text-neutral-800 hover:border-pink-300 hover:bg-pink-50 hover:text-pink-700",
          className
        ),
      })}
    >
      {children}
    </Link>
  );
}
