import { useState } from "react";
import { SECONDS_PER_CARD } from "@/lib/path/rules";
import type { CardTimerSettings } from "@flipcard/types";

const LEVEL_TIMER_KEY = "flipcard:path-level-timer";

/** Pilihan detik per soal saat latihan; 0 = tanpa timer. Ujian bab selalu `SECONDS_PER_CARD`. */
export const LEVEL_TIMER_OPTIONS = [0, 30, SECONDS_PER_CARD, 90, 120];

/** Timer latihan: kalau waktunya habis, soal dihitung salah dan pembahasannya dibuka. */
export function levelTimerSettings(seconds: number): CardTimerSettings | undefined {
  return seconds > 0 ? { seconds, autoAdvance: false } : undefined;
}

function readLevelTimer(): number {
  try {
    // Kunci "1" adalah simpanan lama (hanya nyala/mati), jadi ikut ke bawaan.
    const saved = localStorage.getItem(LEVEL_TIMER_KEY);
    const seconds = Number(saved);
    return saved !== null && LEVEL_TIMER_OPTIONS.includes(seconds) ? seconds : SECONDS_PER_CARD;
  } catch {
    return SECONDS_PER_CARD;
  }
}

/** Detik per soal untuk latihan, disimpan di perangkat. */
export function useLevelTimer(): [number, (seconds: number) => void] {
  const [seconds, setSeconds] = useState(readLevelTimer);
  const set = (value: number) => {
    setSeconds(value);
    try {
      localStorage.setItem(LEVEL_TIMER_KEY, String(value));
    } catch {
      // Penyimpanan diblokir: pilihan berlaku sampai halaman ditutup.
    }
  };
  return [seconds, set];
}
