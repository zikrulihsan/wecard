/** Tombol yang terakhir diketuk, supaya bungkus kartunya bisa keluar dari sana. */
let last: { element: Element; rect: DOMRect; at: number } | null = null;
/** Lebih lama dari ini, ketukannya bukan lagi yang membuka permainan. */
const FRESH_MS = 2000;

/** Dipasang sekali saat aplikasi mulai. */
export function installTapMemory() {
  window.addEventListener("click", (event) => {
    const element = event.target instanceof Element ? event.target.closest("a, button, [role=button]") : null;
    // Diukur saat diketuk: halamannya bisa sudah berganti saat dipakai.
    last = element && { element, rect: element.getBoundingClientRect(), at: performance.now() };
  }, true);
}

export function lastTap() {
  return last && performance.now() - last.at < FRESH_MS ? last : null;
}
