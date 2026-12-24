/**
 * Browser di dalam aplikasi lain (iklan Instagram, Facebook, TikTok, dan
 * sejenisnya). Google menolak login dari sana, dan sesinya terpisah dari
 * Chrome atau Safari, jadi masuknya lewat kode email. Ini hanya petunjuk untuk
 * memilih tombol yang ditampilkan, bukan pemeriksaan keamanan.
 */
export function isInAppBrowser(userAgent = typeof navigator === "undefined" ? "" : navigator.userAgent): boolean {
  return /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok|\bLine\/|; wv\)/i.test(userAgent);
}
