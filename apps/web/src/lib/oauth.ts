export const OAUTH_REDIRECT_KEY = "flipcard:oauth-redirect";

/**
 * Tujuan setelah link masuk dari email dibuka. Disimpan di localStorage (bukan
 * sessionStorage seperti OAuth) karena tautan email biasanya terbuka di
 * tab baru. Tidak dimasukkan ke `emailRedirectTo` supaya URL-nya tetap persis
 * `/callback` yang terdaftar di Redirect URLs Supabase.
 */
export const SIGNUP_REDIRECT_KEY = "flipcard:signup-redirect";

/** Diambil sekali: tujuan dari link masuk email. */
export function takeSignupRedirect(): string | null {
  try {
    const value = localStorage.getItem(SIGNUP_REDIRECT_KEY);
    localStorage.removeItem(SIGNUP_REDIRECT_KEY);
    return value;
  } catch {
    return null;
  }
}
