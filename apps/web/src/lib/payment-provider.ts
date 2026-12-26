/**
 * Penyedia pembayaran. Hanya untuk kode server (membaca `process.env`).
 *
 *   PAYMENT_PROVIDER   "doku" mengirim pesanan BARU ke DOKU; selain itu Midtrans
 *
 * Tiap pesanan mencatat penyedianya di `credit_orders.provider`, jadi pesanan
 * yang sudah terlanjur dibuka di penyedia lama tetap bisa lunas setelah
 * sakelarnya dipindah, selama kunci penyedia lama belum dicabut.
 */
export type PaymentProvider = "midtrans" | "doku";

export function providerConfigured(provider: PaymentProvider): boolean {
  return provider === "doku"
    ? Boolean(process.env.DOKU_CLIENT_ID && process.env.DOKU_SECRET_KEY)
    : Boolean(process.env.MIDTRANS_SERVER_KEY);
}

/** Uang sungguhan, bukan sandbox. */
function isProduction(provider: PaymentProvider): boolean {
  return process.env[provider === "doku" ? "DOKU_PRODUCTION" : "MIDTRANS_PRODUCTION"] === "true";
}

/**
 * Bolehkah email ini membuat pesanan? Deploy preview memakai database yang
 * sama dengan situs live, jadi pesanan sandbox yang "lunas" membuka paket
 * sungguhan tanpa bayar. Karena itu di sandbox hanya email di
 * `PAYMENT_TEST_EMAILS` (dipisah koma) yang boleh; kosong berarti tidak ada.
 */
export function mayCheckout(provider: PaymentProvider, email: string | null | undefined): boolean {
  if (isProduction(provider)) return true;
  const allowed = (process.env.PAYMENT_TEST_EMAILS ?? "").split(",").map((item) => item.trim().toLowerCase()).filter(Boolean);
  return Boolean(email) && allowed.includes(email!.trim().toLowerCase());
}

/** Penyedia untuk pesanan baru; `null` kalau kuncinya belum diset. */
export function activePaymentProvider(): PaymentProvider | null {
  const provider = process.env.PAYMENT_PROVIDER?.trim().toLowerCase() === "doku" ? "doku" : "midtrans";
  return providerConfigured(provider) ? provider : null;
}
