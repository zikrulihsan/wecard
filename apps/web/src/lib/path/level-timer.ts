import { useState } from "react";

const LEVEL_TIMER_KEY = "flipcard:path-level-timer";

/** Pilihan timer latihan, disimpan di perangkat. Nyala sampai pemain mematikannya. */
export function useLevelTimer(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(() => {
    try {
      return localStorage.getItem(LEVEL_TIMER_KEY) !== "0";
    } catch {
      return true;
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
