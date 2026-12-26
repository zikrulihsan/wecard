import type { CSSProperties } from "react";
import { seriesCelebration } from "@/lib/game/celebration";

/**
 * Suasana layar main per seri: warna langit yang makin terasa selama bermain
 * (diambil dari langit di sampulnya) dan bentuk lampu di untaian progres.
 * Seri baru cukup didaftarkan di sini; tanpa entri, langitnya memakai warna
 * tema deck dan lampunya bulat.
 */
type Atmosphere = {
  /** Warna langit dari atas ke bawah. */
  sky: [string, string, string];
  light?: "bulb" | "star";
};

const BY_SERIES: Record<string, Atmosphere> = {
  "sirah-nabawiyah": { sky: ["#062b3a", "#0f766e", "#f0b45c"], light: "star" },
  "latihan-skd-cpns": { sky: ["#0e1f4d", "#3560a8", "#ffc27a"] },
  "siap-wawancara": { sky: ["#1767b0", "#4fb0e0", "#e2f4fb"] },
  "english-speaking-practice": { sky: ["#0a1c4a", "#1f4e9e", "#8fb8e8"] },
  "edisi-ngobrol": { sky: ["#2a0f33", "#7a2f5f", "#f2a65a"] },
  "nongkrong-seru": { sky: ["#5b1d2a", "#d2562f", "#ffcf7a"] },
  "kenal-diri": { sky: ["#1e1147", "#5b3a9e", "#f3a7a0"], light: "star" },
  "jago-fokus": { sky: ["#0e1f4d", "#3560a8", "#ffc27a"], light: "star" },
  "kalau-kamu": { sky: ["#2b8fae", "#8fd3d6", "#fff0c2"] },
  "ramadan-keluarga": { sky: ["#0a2a26", "#1d6650", "#e8b65a"], light: "star" },
};

export function skyStyle(slug?: string): CSSProperties | undefined {
  const sky = slug ? BY_SERIES[slug]?.sky : undefined;
  return sky && { backgroundImage: `linear-gradient(${sky[0]}, ${sky[1]} 55%, ${sky[2]})` };
}

export function lightShape(slug?: string) {
  return (slug && BY_SERIES[slug]?.light) || "bulb";
}

/** Seri yang tidak dirayakan ramai-ramai: tanpa percikan dan emoji pesta. */
export function isCalm(slug?: string) {
  return seriesCelebration(slug) === "calm";
}
