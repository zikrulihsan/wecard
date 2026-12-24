import { Link } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Satu bentuk untuk semua tombol halaman marketing: tinggi, sudut, dan ukuran
 * teksnya sama, hanya warnanya yang berbeda.
 *
 * - `primary`: ajakan utama di latar terang.
 * - `outline`: pilihan kedua di latar terang.
 * - `light` / `ghost`: ajakan utama dan pilihan kedua di latar berwarna.
 */
const TONES = {
  primary: "border-pink-700 bg-pink-600 text-white shadow-lg shadow-rose-500/25 [a]:hover:bg-pink-700",
  outline: "border-neutral-300 bg-white text-neutral-800 hover:border-pink-300 hover:bg-pink-50 hover:text-pink-700",
  light: "border-white bg-white text-pink-700 [a]:hover:bg-pink-50",
  ghost: "border-white/70 bg-transparent text-white [a]:hover:bg-white/15",
};

export function CtaLink({
  href,
  tone = "primary",
  className,
  children,
}: {
  href: string;
  tone?: keyof typeof TONES;
  className?: string;
  children: React.ReactNode;
}) {
  const classes = cn(
    buttonVariants({ size: "lg" }),
    // `whitespace-normal` menimpa bawaan tombol: label ajakan di sini
    // panjang, dan tombol yang tidak boleh membungkus memaksa lebar
    // minimum yang membuat halaman bisa digeser ke samping di layar 320px.
    "h-auto min-h-12 whitespace-normal rounded-full border px-8 py-3 text-center text-base leading-snug font-semibold",
    TONES[tone],
    className
  );
  // Tautan ke bagian di halaman yang sama: `Link` tidak menggulirnya.
  if (href.startsWith("#")) return <a href={href} className={classes}>{children}</a>;
  return <Link to={href} className={classes}>{children}</Link>;
}
