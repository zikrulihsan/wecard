import { useEffect } from "react";

/**
 * Layar main mengisi persis tinggi layar dan tidak pernah ter-scroll. Tapi di
 * Safari iOS, geseran yang sampai ke ujung isi kartu tetap diteruskan ke
 * halaman, dan seluruh halaman memantul (rubber band) — header dan tombol ikut
 * terseret. Selama layar main tampil, pantulan itu dimatikan.
 */
export function useLockPageBounce() {
  useEffect(() => {
    const targets = [document.documentElement, document.body];
    const previous = targets.map((el) => el.style.overscrollBehavior);
    for (const el of targets) el.style.overscrollBehavior = "none";
    return () => {
      targets.forEach((el, i) => {
        el.style.overscrollBehavior = previous[i];
      });
    };
  }, []);
}
