import { useState } from "react";

const LEVEL_TIMER_KEY = "flipcard:path-level-timer";

/** Pilihan timer di level, disimpan di perangkat. Default mati. */
export function useLevelTimer(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(() => {
    try {
      return localStorage.getItem(LEVEL_TIMER_KEY) === "1";
    } catch {
      return false;
    }
  });
  const set = (value: boolean) => {
    setOn(value);
    try {
      localStorage.setItem(LEVEL_TIMER_KEY, value ? "1" : "0");
    } catch {
      // Penyimpanan diblokir: pilihan berlaku sampai halaman ditutup.
    }
  };
  return [on, set];
}
