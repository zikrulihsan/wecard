/**
 * Identitas usaha dan kontak bantuan — dipakai footer, halaman Toko, dan
 * halaman Syarat, Privasi, serta Refund.
 *
 * Penyedia pembayaran biasanya memeriksa nama usaha, kontak, dan halaman kebijakan ini
 * saat meninjau akun produksi.
 */
export const BUSINESS = {
  /** Nama pemilik usaha / badan usaha yang tercatat di penyedia pembayaran. */
  legalName: "Ahsan Project",
  /** Nama produk yang dilihat pengguna. */
  productName: "FlipCard",
  /** Alamat usaha (kota cukup kalau belum punya kantor). */
  address: "Jalan Garuda Gang Karya 2 Nomor 3, Sumbawa",
  /** Email bantuan, juga dipakai untuk permintaan refund & hapus data. */
  supportEmail: "zikrulihsanmd@gmail.com",
  /**
   * Nomor WhatsApp bantuan dalam format internasional tanpa "+" atau spasi,
   * misal "6281234567890". Kosongkan ("") kalau tidak mau menampilkan WA.
   */
  supportWhatsapp: "",
  /** Jam layanan bantuan. */
  supportHours: "Senin–Jumat, 09.00–17.00 WITA",
  /** Batas waktu mengajukan refund setelah pembayaran. */
  refundWindowDays: 7,
  /** Tanggal kebijakan terakhir diperbarui. */
  policyUpdatedAt: "23 Desember 2026",
} as const;

/** Berapa lama isian bebas formulir AI disimpan sebelum dikosongkan otomatis. */
export const AI_INPUT_RETENTION_DAYS = 30;

const isPlaceholder = (value: string) => value.startsWith("[");

export function supportMailto(): string | null {
  return isPlaceholder(BUSINESS.supportEmail) ? null : `mailto:${BUSINESS.supportEmail}`;
}

export function supportWhatsappUrl(): string | null {
  const number: string = BUSINESS.supportWhatsapp;
  if (!number || isPlaceholder(number)) return null;
  return `https://wa.me/${number.replace(/\D/g, "")}`;
}

/** Nomor WA untuk ditampilkan, misal "+62 812-3456-7890" → apa adanya dengan "+". */
export function supportWhatsappLabel(): string {
  const number: string = BUSINESS.supportWhatsapp;
  return isPlaceholder(number) ? number : `+${number.replace(/\D/g, "")}`;
}
