import type { MomentScene } from "@/lib/themes/types";

/** HP dengan kartu soal di layarnya; muncul di setiap gambar. */
function Phone({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect x="-19" y="-34" width="38" height="68" rx="8" fill="#171717" />
      <rect x="-15" y="-29" width="30" height="58" rx="4" fill="#ffe4f1" />
      <rect x="-11" y="-21" width="22" height="34" rx="4" fill="#fff" />
      <rect x="-7" y="-16" width="14" height="3" rx="1.5" fill="#db2777" />
      <rect x="-7" y="-8" width="14" height="4" rx="2" fill="#e5e5e5" />
      <rect x="-7" y="-1" width="14" height="4" rx="2" fill="#10b981" />
      <rect x="-7" y="6" width="14" height="4" rx="2" fill="#e5e5e5" />
      <rect x="-11" y="18" width="22" height="6" rx="3" fill="#db2777" />
    </g>
  );
}

const cloud = "M-20 6C-28 6 -28 -4 -19 -4C-17 -14 -2 -15 2 -7C8 -13 19 -7 17 0C24 0 24 6 18 6Z";

/** Gambar sederhana untuk satu momen luang: benda dan pemandangan, tanpa orang. */
export function MomentIllustration({ scene, className }: { scene: MomentScene; className?: string }) {
  return (
    <svg viewBox="0 0 200 140" aria-hidden className={className} preserveAspectRatio="xMidYMid slice">
      {scene === "ojol" && (
        <>
          <rect width="200" height="140" fill="#bfe6fb" />
          <circle cx="164" cy="30" r="14" fill="#ffd166" />
          <path d={cloud} transform="translate(52 30)" fill="#fff" />
          <path d="M0 78 40 58 78 74 120 50 160 70 200 56V140H0Z" fill="#7cc6a4" />
          <path d="M0 92Q100 78 200 92V140H0Z" fill="#4ea583" />
          <rect y="106" width="200" height="34" fill="#4b5563" />
          <path d="M8 123h26M58 123h26M108 123h26M158 123h26" stroke="#fde68a" strokeWidth="4" strokeLinecap="round" />
          <path d="M46 98C46 98 26 74 26 60a20 20 0 0 1 40 0C66 74 46 98 46 98Z" fill="#e11d48" />
          <circle cx="46" cy="60" r="8" fill="#fff" />
          <path d="M128 106C120 84 126 58 154 57c26 0 34 22 30 42-1 5-4 7-8 7Z" fill="#16a34a" />
          <path d="M130 76c14-4 26-4 36 0v16c-12 3-24 3-37 1-1-6-1-12 1-17Z" fill="#1e293b" />
          <path d="M136 79c8-2 14-2 20-1" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M150 57c10 0 20 5 26 15" stroke="#bbf7d0" strokeWidth="5" strokeLinecap="round" fill="none" />
          <circle cx="170" cy="84" r="4" fill="#bbf7d0" />
          <Phone x={96} y={84} rotate={-8} />
        </>
      )}
      {scene === "antre" && (
        <>
          <rect width="200" height="140" fill="#fde9c9" />
          <rect y="104" width="200" height="36" fill="#e7b97c" />
          <rect x="20" y="18" width="70" height="36" rx="6" fill="#1f2937" />
          <text x="55" y="33" textAnchor="middle" fontSize="8" fill="#fcd34d" fontFamily="inherit">ANTREAN</text>
          <text x="55" y="48" textAnchor="middle" fontSize="14" fontWeight="700" fill="#fff" fontFamily="inherit">A 012</text>
          <g fill="#0f766e">
            <rect x="16" y="68" width="34" height="26" rx="6" /><rect x="56" y="68" width="34" height="26" rx="6" />
            <rect x="14" y="92" width="78" height="8" rx="4" />
          </g>
          <path d="M24 100v14M82 100v14" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
          <g transform="translate(6 0) rotate(5 160 74)">
            <path d="M136 36h44v72l-7-5-7 5-8-5-7 5-8-5-7 5Z" fill="#fff" />
            <text x="158" y="54" textAnchor="middle" fontSize="8" fill="#525252" fontFamily="inherit">Nomormu</text>
            <text x="158" y="76" textAnchor="middle" fontSize="17" fontWeight="800" fill="#171717" fontFamily="inherit">A 027</text>
            <path d="M144 88h28" stroke="#d4d4d4" strokeWidth="3" strokeLinecap="round" />
          </g>
          <Phone x={114} y={90} rotate={-5} />
        </>
      )}
      {scene === "istirahat" && (
        <>
          <rect width="200" height="140" fill="#fecdd3" />
          <rect x="16" y="14" width="66" height="52" rx="6" fill="#fff" />
          <rect x="21" y="19" width="56" height="42" rx="3" fill="#bae6fd" />
          <path d="M21 52 38 40 52 49 64 38 77 48V58a3 3 0 0 1-3 3H24a3 3 0 0 1-3-3Z" fill="#6ee7b7" />
          <circle cx="164" cy="36" r="19" fill="#fff" /><circle cx="164" cy="36" r="19" fill="none" stroke="#9f1239" strokeWidth="4" />
          <path d="M164 25v11h8" stroke="#171717" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <rect y="98" width="200" height="42" fill="#b45309" /><rect y="98" width="200" height="6" fill="#d97706" />
          <path d="M146 72h34v18a14 14 0 0 1-14 14h-6a14 14 0 0 1-14-14Z" fill="#fff" />
          <path d="M180 77h5a7 7 0 0 1 0 14h-6" stroke="#fff" strokeWidth="5" fill="none" />
          <ellipse cx="163" cy="73" rx="17" ry="4" fill="#78350f" />
          <ellipse cx="50" cy="106" rx="36" ry="9" fill="#fff" />
          <path d="M22 102a28 22 0 0 1 56 0Z" fill="#fbbf24" /><path d="M36 90l4 4M50 86l3 5M62 92l4 3" stroke="#b45309" strokeWidth="3" strokeLinecap="round" />
          <Phone x={114} y={84} rotate={-6} />
        </>
      )}
      {scene === "rebahan" && (
        <>
          <rect width="200" height="140" fill="#312e81" />
          <rect x="18" y="14" width="66" height="58" rx="6" fill="#1e1b4b" stroke="#a5b4fc" strokeWidth="4" />
          <path d="M62 24a15 15 0 1 0 10 24 13 13 0 0 1-10-24Z" fill="#fde68a" />
          <g fill="#fff"><circle cx="32" cy="28" r="1.8" /><circle cx="40" cy="52" r="1.8" /><circle cx="30" cy="42" r="1.3" /></g>
          <path d="M164 20v18" stroke="#c7d2fe" strokeWidth="3" /><path d="M148 58l8-22h16l8 22Z" fill="#fcd34d" />
          <path d="M140 140 156 58h16l22 82Z" fill="#fde68a" opacity=".18" />
          <rect x="0" y="92" width="200" height="48" fill="#6366f1" />
          <path d="M0 102Q50 90 100 102T200 100V140H0Z" fill="#f472b6" />
          <path d="M0 120Q50 108 100 120T200 118V140H0Z" fill="#ec4899" />
          <rect x="14" y="78" width="66" height="26" rx="13" fill="#eef2ff" />
          <Phone x={114} y={78} rotate={10} />
        </>
      )}
    </svg>
  );
}
