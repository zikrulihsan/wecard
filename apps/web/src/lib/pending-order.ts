import { useEffect, useRef } from "react";

/**
 * Pesanan terakhir yang halaman bayarnya sudah dibuka di perangkat ini, per
 * seri. Dipakai supaya pembeli yang kembali sebelum selesai (menekan Kembali,
 * pindah ke aplikasi bank, membayar di Indomaret) bisa melanjutkan pesanan
 * yang sama, dan melihat paketnya terbuka tanpa mencari tautannya.
 */
export type PendingOrder = { orderId: string; url: string; at: number };

const key = (slug: string) => `flipcard:pending-order:${slug}`;
/** Halaman bayar berlaku 24 jam; setelah lunas pun tamu mungkin baru masuk besoknya. */
const KEEP_MS = 7 * 24 * 60 * 60 * 1000;
const PAY_PAGE_MS = 24 * 60 * 60 * 1000;

export function savePendingOrder(slug: string, orderId: string, url: string) {
  try { localStorage.setItem(key(slug), JSON.stringify({ orderId, url, at: Date.now() })); } catch { /* mode privat */ }
}

export function readPendingOrder(slug: string): PendingOrder | null {
  try {
    const saved = JSON.parse(localStorage.getItem(key(slug)) ?? "null") as PendingOrder | null;
    if (!saved || typeof saved.orderId !== "string" || Date.now() - saved.at > KEEP_MS) return null;
    return saved;
  } catch {
    return null;
  }
}

export function clearPendingOrder(slug: string) {
  try { localStorage.removeItem(key(slug)); } catch { /* mode privat */ }
}

/** URL halaman bayar yang masih berlaku; hanya https. */
export function resumeUrl(order: PendingOrder | null): string | null {
  if (!order || Date.now() - order.at > PAY_PAGE_MS) return null;
  return typeof order.url === "string" && order.url.startsWith("https://") ? order.url : null;
}

/** Dipanggil saat halaman dipulihkan browser setelah tombol Kembali dari halaman bayar. */
export function useBackFromPayment(callback: () => void) {
  const latest = useRef(callback);
  useEffect(() => { latest.current = callback; });
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => { if (event.persisted) latest.current(); };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);
}
