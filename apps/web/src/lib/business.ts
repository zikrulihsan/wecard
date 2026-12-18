/**
 * Identitas usaha dan kontak bantuan — dipakai footer, halaman Toko, dan
 * halaman Syarat, Privasi, serta Refund.
 *
 * TODO sebelum jualan: ganti semua nilai bertanda [ISI ...] dengan data asli.
 * Midtrans biasanya memeriksa nama usaha, kontak, dan halaman kebijakan ini
 * saat meninjau akun produksi.
 */
export const BUSINESS = {
  /** Nama pemilik usaha / badan usaha yang tercatat di Midtrans. */
  legalName: "[ISI NAMA USAHA / NAMA PEMILIK]",
  /** Nama produk yang dilihat pengguna. */
  productName: "FlipCard",
  /** Alamat usaha (kota cukup kalau belum punya kantor). */
  address: "[ISI ALAMAT USAHA]",
  /** Email bantuan, juga dipakai untuk permintaan refund & hapus data. */
  supportEmail: "[ISI EMAIL BANTUAN]",
  /**
   * Nomor WhatsApp bantuan dalam format internasional tanpa "+" atau spasi,
   * misal "6281234567890". Kosongkan ("") kalau tidak mau menampilkan WA.
   */
  supportWhatsapp: "[ISI NOMOR WA, format 62xxx]",
  /** Jam layanan bantuan. */
  supportHours: "Senin–Jumat, 09.00–17.00 WITA",
  /** Batas waktu mengajukan refund setelah pembayaran. */
  refundWindowDays: 7,
  /** Tanggal kebijakan terakhir diperbarui. */
  policyUpdatedAt: "[ISI TANGGAL, mis. 1 Januari 2027]",
} as const;

/** Berapa lama isian bebas formulir AI disimpan sebelum dikosongkan otomatis. */
export const AI_INPUT_RETENTION_DAYS = 30;

const isPlaceholder = (value: string) => value.startsWith("[");

export function supportMailto(): string | null {
  return isPlaceholder(BUSINESS.supportEmail) ? null : `mailto:${BUSINESS.supportEmail}`;
}

export function supportWhatsappUrl(): string | null {
  const number = BUSINESS.supportWhatsapp;
  if (!number || isPlaceholder(number)) return null;
  return `https://wa.me/${number.replace(/\D/g, "")}`;
}

/** Nomor WA untuk ditampilkan, misal "+62 812-3456-7890" → apa adanya dengan "+". */
export function supportWhatsappLabel(): string {
  const number = BUSINESS.supportWhatsapp;
  return isPlaceholder(number) ? number : `+${number.replace(/\D/g, "")}`;
}
