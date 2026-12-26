import { cn } from "@/lib/utils";

/** Punggung kartu: sampul serinya, atau warna tema dengan pola titik untuk deck tanpa seri. */
export function CardBack({
  art,
  cardClass,
  className,
}: {
  /** Poster 3:4 seri. */
  art?: string;
  /** Gradien tema deck. */
  cardClass: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "absolute inset-0 block overflow-hidden rounded-2xl border-[3px] border-white bg-gradient-to-br",
        cardClass,
        className
      )}
    >
      {art ? (
        <img src={art} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
      ) : (
        <>
          <span
            className="absolute inset-2 rounded-[inherit] opacity-25"
            style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1.5px)", backgroundSize: "12px 12px" }}
          />
          <span className="absolute inset-0 flex items-center justify-center text-sm font-extrabold tracking-wide text-white/90">
            FlipCard
          </span>
        </>
      )}
      <span className="absolute inset-2 rounded-xl border border-white/50" />
    </span>
  );
}
