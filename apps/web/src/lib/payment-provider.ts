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

/** Penyedia untuk pesanan baru; `null` kalau kuncinya belum diset. */
export function activePaymentProvider(): PaymentProvider | null {
  const provider = process.env.PAYMENT_PROVIDER?.trim().toLowerCase() === "doku" ? "doku" : "midtrans";
  return providerConfigured(provider) ? provider : null;
}
