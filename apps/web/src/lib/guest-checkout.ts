import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { SIGNUP_REDIRECT_KEY } from "@/lib/oauth";

/**
 * Beli tanpa akun (migration 00017). Tamu mengisi email, membayar, lalu
 * masuk dengan Google atau link cadangan di email itu. Begitu masuk dengan email yang sama
 * (Google atau link), pesanan lunasnya dipindahkan ke akun
 * lewat `claim_guest_orders`.
 */

const EMAIL_KEY = "flipcard:guest-email";
const SENT_KEY = "flipcard:guest-link-sent";

export function isValidEmail(value: string): boolean {
  const email = value.trim();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function saveGuestEmail(email: string) {
  try { localStorage.setItem(EMAIL_KEY, email.trim().toLowerCase()); } catch { /* mode privat */ }
}

export function readGuestEmail(): string | null {
  try { return localStorage.getItem(EMAIL_KEY); } catch { return null; }
}

/**
 * Kirim link masuk sekali pakai, untuk pembeli tamu yang emailnya bukan akun
 * Google (setelah bayar dan di halaman masuk). Akun dibuat kalau belum ada. Link
 * mendarat di `/callback` (yang sudah terdaftar di Redirect URLs Supabase),
 * lalu ke `redirect`. Link harus dibuka di browser yang sama (alur PKCE), dan
 * hanya link terbaru yang berlaku.
 */
export async function sendSignInLink(email: string, redirect = "/store"): Promise<boolean> {
  try {
    localStorage.setItem(SIGNUP_REDIRECT_KEY, redirect);
  } catch { /* tetap kirim */ }
  const { error } = await createClient().auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/callback` },
  });
  if (error) console.error("[masuk] link masuk gagal dikirim", error);
  return !error;
}

/**
 * Masuk dengan kode angka dari email yang sama dengan link-nya
 * (`{{ .Token }}` di template). Berbeda dari link, kode diketik di browser
 * tempat pembelinya membayar, jadi jalan juga di browser dalam aplikasi.
 */
export async function verifySignInCode(email: string, code: string): Promise<"ok" | "invalid" | "unreachable"> {
  try {
    const { error } = await createClient().auth.verifyOtp({ email: email.trim().toLowerCase(), token: code, type: "email" });
    if (!error) return "ok";
    return isAuthRetryableFetchError(error) ? "unreachable" : "invalid";
  } catch {
    return "unreachable";
  }
}

/** Link untuk pesanan ini sudah dikirim otomatis (cegah kirim ganda saat muat ulang). */
export function linkSentFor(orderId: string): boolean {
  try { return sessionStorage.getItem(SENT_KEY) === orderId; } catch { return false; }
}

export function markLinkSent(orderId: string) {
  try { sessionStorage.setItem(SENT_KEY, orderId); } catch { /* abaikan */ }
}

/**
 * Pindahkan pesanan tamu yang sudah lunas ke akun yang baru masuk.
 * Mengembalikan jumlah pesanan yang diambil (0 kalau tidak ada atau
 * migration 00017 belum dijalankan).
 */
export async function claimGuestOrders(): Promise<number> {
  const { data, error } = await createClient().rpc("claim_guest_orders");
  if (error) {
    if (error.code !== "PGRST202") console.error("[tamu] gagal mengambil pesanan", error);
    return 0;
  }
  return typeof data === "number" ? data : 0;
}
