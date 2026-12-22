import { Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Kepala halaman yang sama di semua halaman deck: tombol kembali berbentuk
 * pil di kiri (berisi nama halaman tujuannya), dan slot opsional di kanan
 * (mis. sakelar bahasa). Dipakai halaman seri, jalur level, deck, bikin
 * deck, dan tinjau deck supaya posisinya identik dan tidak saling tumpuk.
 */
export function BackLink({
  href,
  children,
  right,
  className,
}: {
  href: string;
  children?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}) {
  const t = useT();
  return (
    <div className={cn("mb-4 flex min-h-10 items-center justify-between gap-3", className)}>
      <Link
        to={href}
        className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-white/85 py-2 pr-4 pl-2.5 text-sm font-medium text-neutral-700 shadow-sm ring-1 ring-neutral-200 backdrop-blur transition hover:text-foreground hover:ring-neutral-300"
      >
        <ChevronLeft className="size-4 shrink-0" />
        <span className="truncate">{children ?? t.common.back}</span>
      </Link>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}
