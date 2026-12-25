/**
 * Cara bayar yang bisa dipilih di lembar bayar. Pilihannya diteruskan ke DOKU
 * (`payment.payment_method_types`), jadi pembeli langsung sampai di halaman
 * metode itu, tidak memilih dua kali.
 *
 * Hanya tampilkan yang sudah aktif di akun DOKU live. Untuk membuka QRIS
 * setelah DOKU mengaktifkannya: ubah `active` menjadi true. Urutan di sini
 * adalah urutan di layar.
 *
 * Kode: https://developers.doku.com/accept-payments/doku-checkout/supported-payment-methods
 */
const METHODS = [
  { id: "qris", group: "qris", name: "QRIS", dokuType: "QRIS", active: false },
  { id: "bri", group: "bank", name: "BRI", dokuType: "VIRTUAL_ACCOUNT_BRI", active: true },
  { id: "bni", group: "bank", name: "BNI", dokuType: "VIRTUAL_ACCOUNT_BNI", active: true },
  { id: "bsi", group: "bank", name: "BSI", dokuType: "VIRTUAL_ACCOUNT_BANK_SYARIAH_MANDIRI", active: true },
  { id: "cimb", group: "bank", name: "CIMB Niaga", dokuType: "VIRTUAL_ACCOUNT_BANK_CIMB", active: true },
  { id: "permata", group: "bank", name: "Permata", dokuType: "VIRTUAL_ACCOUNT_BANK_PERMATA", active: true },
  { id: "danamon", group: "bank", name: "Danamon", dokuType: "VIRTUAL_ACCOUNT_BANK_DANAMON", active: true },
  // VA DOKU menerima transfer antarbank (ATM Bersama, Prima, ALTO), jadi
  // pemilik rekening BCA dan Mandiri tetap bisa membayar.
  { id: "bank_lain", group: "otherBank", name: null, dokuType: "VIRTUAL_ACCOUNT_DOKU", active: true },
  { id: "indomaret", group: "store", name: "Indomaret", dokuType: "ONLINE_TO_OFFLINE_INDOMARET", active: true },
  { id: "alfamart", group: "store", name: "Alfamart", dokuType: "ONLINE_TO_OFFLINE_ALFA", active: true },
] as const;

export type PaymentMethod = (typeof METHODS)[number];
export type PaymentMethodId = PaymentMethod["id"];

export const PAYMENT_METHODS: readonly PaymentMethod[] = METHODS.filter((method) => method.active);

/** Metode aktif dengan id itu; `null` untuk nilai lain (mis. kiriman browser yang tidak dikenal). */
export function findPaymentMethod(id: unknown): PaymentMethod | null {
  return PAYMENT_METHODS.find((method) => method.id === id) ?? null;
}

const LAST_METHOD_KEY = "flipcard:payment-method";

/** Pilihan terakhir di perangkat ini, supaya tidak hilang setelah masuk dengan Google. */
export function readPaymentMethod(): PaymentMethodId | null {
  try { return findPaymentMethod(localStorage.getItem(LAST_METHOD_KEY))?.id ?? null; } catch { return null; }
}

export function savePaymentMethod(id: PaymentMethodId) {
  try { localStorage.setItem(LAST_METHOD_KEY, id); } catch { /* mode privat */ }
}
