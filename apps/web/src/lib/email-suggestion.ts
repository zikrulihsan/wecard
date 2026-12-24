/**
 * Salah ketik domain yang sering terjadi. Tamu membuka paketnya dengan email
 * yang ia isi, jadi email yang salah berarti paket yang tidak bisa dibuka.
 */
const DOMAINS = ["gmail.com", "yahoo.com", "yahoo.co.id", "outlook.com", "hotmail.com", "icloud.com"];

/** Jumlah huruf yang beda (tambah, hapus, ganti, atau tertukar). */
function distance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j += 1) rows[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

/** "budi@gmial.com" → "budi@gmail.com"; `null` kalau tidak ada yang mencurigakan. */
export function suggestEmail(value: string): string | null {
  const [name, domain, extra] = value.trim().toLowerCase().split("@");
  // ymail.com dan mail.com itu penyedia sungguhan, bukan salah ketik gmail.
  if (!name || !domain || extra !== undefined || DOMAINS.includes(domain) || domain === "ymail.com" || domain === "mail.com") return null;
  const match = DOMAINS.find((known) => distance(domain, known) <= (known.length > 9 ? 2 : 1))
    ?? (/^g[a-z]{2,5}\.(com|co|con|cm)$/.test(domain) && distance(domain, "gmail.com") <= 2 ? "gmail.com" : undefined);
  return match ? `${name}@${match}` : null;
}
