import { DEFAULT_SITE_URL } from "@/lib/themes/meta";

/**
 * Login Google langsung dari flipcard.id.
 *
 * Lewat `signInWithOAuth`, Google mengembalikan pengguna ke
 * `<project-ref>.supabase.co`, dan alamat itulah yang tampil di layar "Pilih
 * akun". Di sini Google mengembalikan ID token ke `/callback` milik kita,
 * lalu Supabase menukarnya dengan sesi (`signInWithIdToken`). Client ID-nya
 * sama, jadi akun lama tetap dikenali.
 */

// Client ID bersifat publik; Client Secret tidak dipakai di alur ini.
const clientId: string | undefined = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const REQUEST_KEY = "flipcard:google-request";

type GoogleRequest = { state: string; nonce: string };

/**
 * Hanya di domain utama: Google menolak redirect URI yang tidak terdaftar,
 * dan alamat Deploy Preview berubah-ubah. Di tempat lain tombolnya tetap
 * memakai `signInWithOAuth`.
 */
export function usesDirectGoogleSignIn() {
  return Boolean(clientId) && window.location.origin === DEFAULT_SITE_URL;
}

function randomToken() {
  return toHex(crypto.getRandomValues(new Uint8Array(32)));
}

function toHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Menyiapkan state dan nonce untuk satu percobaan login, lalu memberi URL Google.
 * `loginHint`: email yang ditawarkan lebih dulu di layar Google.
 */
export async function createGoogleSignInUrl(loginHint?: string) {
  const request: GoogleRequest = { state: randomToken(), nonce: randomToken() };
  // Supabase membandingkan SHA-256 dari nonce asli dengan nonce di ID token.
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(request.nonce));
  sessionStorage.setItem(REQUEST_KEY, JSON.stringify(request));

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: clientId ?? "",
    redirect_uri: `${window.location.origin}/callback`,
    response_type: "id_token",
    scope: "openid email profile",
    state: request.state,
    nonce: toHex(new Uint8Array(digest)),
    ...(loginHint ? { login_hint: loginHint } : {}),
  }).toString();
  return url.toString();
}

/**
 * ID token dari fragment `/callback`, hanya kalau `state`-nya cocok dengan
 * login yang dimulai di tab ini. Catatannya sekali pakai.
 */
export function takeGoogleIdToken(fragment: URLSearchParams): { token: string; nonce: string } | null {
  const stored = sessionStorage.getItem(REQUEST_KEY);
  sessionStorage.removeItem(REQUEST_KEY);
  const token = fragment.get("id_token");
  if (!stored || !token) return null;
  const request = JSON.parse(stored) as GoogleRequest;
  return fragment.get("state") === request.state ? { token, nonce: request.nonce } : null;
}
