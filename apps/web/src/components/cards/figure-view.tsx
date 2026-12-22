import { useId, type ReactNode } from "react";
import type { CardFigure, FigurePanel, FigureShape } from "@flipcard/types";
import { cn } from "@/lib/utils";

/**
 * Gambar soal figural TIU. Bentuknya disimpan sebagai deskripsi (bentuk,
 * posisi, ukuran, isi, putaran), lalu digambar di sini sebagai SVG, jadi
 * tidak ada file gambar yang perlu diunggah dan gambarnya tajam di layar apa pun.
 */

const STROKE = 3.5;

function points(list: [number, number][]): string {
  return list.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
}

function regular(sides: number, radius: number, inner?: number): [number, number][] {
  const count = inner ? sides * 2 : sides;
  return Array.from({ length: count }, (_, index) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const r = inner && index % 2 === 1 ? inner : radius;
    return [Math.cos(angle) * r, Math.sin(angle) * r];
  });
}

function ShapeSvg({ shape, stripeId }: { shape: FigureShape; stripeId: string }) {
  const x = shape.x ?? 50;
  const y = shape.y ?? 50;
  const s = shape.size ?? 56;
  const h = s / 2;
  const fill =
    shape.fill === "solid" ? "currentColor" : shape.fill === "striped" ? `url(#${stripeId})` : "#fff";
  const common = { fill, stroke: "currentColor", strokeWidth: STROKE, strokeLinejoin: "round" as const };
  let body: ReactNode;
  switch (shape.shape) {
    case "circle":
      body = <circle r={h} {...common} />;
      break;
    case "square":
      body = <rect x={-h} y={-h} width={s} height={s} {...common} />;
      break;
    case "triangle":
      body = <polygon points={points([[0, -h], [h, h * 0.76], [-h, h * 0.76]])} {...common} />;
      break;
    case "diamond":
      body = <polygon points={points([[0, -h], [h * 0.78, 0], [0, h], [-h * 0.78, 0]])} {...common} />;
      break;
    case "star":
      body = <polygon points={points(regular(5, h, h * 0.42))} {...common} />;
      break;
    case "polygon":
      body = <polygon points={points(regular(shape.sides ?? 5, h))} {...common} />;
      break;
    case "arrow":
      body = (
        <polygon
          points={points([
            [0, -h], [h * 0.62, -h * 0.12], [h * 0.24, -h * 0.12], [h * 0.24, h],
            [-h * 0.24, h], [-h * 0.24, -h * 0.12], [-h * 0.62, -h * 0.12],
          ])}
          {...common}
        />
      );
      break;
    case "half":
      // Bagian hitam menghadap atas; putaran memindahkannya ke kanan, bawah, kiri.
      body = (
        <>
          <circle r={h} fill="#fff" stroke="currentColor" strokeWidth={STROKE} />
          <path d={`M ${-h} 0 A ${h} ${h} 0 0 1 ${h} 0 Z`} fill="currentColor" stroke="currentColor" strokeWidth={STROKE} strokeLinejoin="round" />
        </>
      );
      break;
    case "line":
      body = <line x1={0} y1={-h} x2={0} y2={h} stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />;
      break;
    case "cross":
      body = (
        <path d={`M 0 ${-h} V ${h} M ${-h} 0 H ${h}`} stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
      );
      break;
    case "frame":
      body = <rect x={-h} y={-h} width={s} height={s} rx={4} fill="none" stroke="currentColor" strokeWidth={2} opacity={0.45} />;
      break;
  }
  return <g transform={`translate(${x} ${y}) rotate(${shape.rotate ?? 0})`}>{body}</g>;
}

/** Satu kotak gambar. Tanpa bingkai; bingkai diberikan oleh pemanggil. */
export function FigureSvg({ shapes, className }: { shapes: FigureShape[]; className?: string }) {
  const stripeId = `stripe-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`;
  return (
    <svg viewBox="0 0 100 100" className={cn("block size-full text-neutral-800", className)} aria-hidden>
      <defs>
        <pattern id={stripeId} width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={7} height={7} fill="#fff" />
          <line x1={0} y1={0} x2={0} y2={7} stroke="currentColor" strokeWidth={2.6} />
        </pattern>
      </defs>
      {shapes.map((shape, index) => (
        <ShapeSvg key={index} shape={shape} stripeId={stripeId} />
      ))}
    </svg>
  );
}

function Panel({ panel, highlight }: { panel: FigurePanel; highlight?: boolean }) {
  return (
    <div
      className={cn(
        "aspect-square w-full overflow-hidden rounded-lg border bg-white",
        panel === null ? "border-dashed border-primary/60 bg-primary/5" : "border-neutral-300",
        highlight && "border-primary"
      )}
    >
      {panel === null ? (
        <span className="flex size-full items-center justify-center text-xl font-bold text-primary">?</span>
      ) : (
        <FigureSvg shapes={panel} />
      )}
    </div>
  );
}

function Sign({ children }: { children: ReactNode }) {
  return <span className="shrink-0 text-lg font-bold text-neutral-500">{children}</span>;
}

/** Gambar soal: deret, analogi A : B = C : ?, atau matriks 3 × 3. */
export function FigureStimulus({ figure }: { figure: CardFigure }) {
  if (figure.kind === "matrix") {
    return (
      <div className="mx-auto grid w-full max-w-[15rem] grid-cols-3 gap-1.5">
        {figure.panels.map((panel, index) => (
          <Panel key={index} panel={panel} />
        ))}
      </div>
    );
  }
  if (figure.kind === "analogy") {
    const [a, b, c, d] = figure.panels;
    return (
      <div className="flex items-center gap-1">
        <div className="flex-1"><Panel panel={a} /></div>
        <Sign>:</Sign>
        <div className="flex-1"><Panel panel={b} /></div>
        <Sign>=</Sign>
        <div className="flex-1"><Panel panel={c} /></div>
        <Sign>:</Sign>
        <div className="flex-1"><Panel panel={d} /></div>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1.5">
      {figure.panels.map((panel, index) => (
        <div key={index} className="min-w-0 flex-1">
          <Panel panel={panel} />
        </div>
      ))}
    </div>
  );
}

/** Gambar pilihan jawaban yang kecil, untuk sisi pembahasan. */
export function FigureThumb({ shapes, className }: { shapes: FigureShape[]; className?: string }) {
  return (
    <div className={cn("aspect-square shrink-0 overflow-hidden rounded-md border border-neutral-300 bg-white", className)}>
      <FigureSvg shapes={shapes} />
    </div>
  );
}
