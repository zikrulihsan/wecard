type WriteResult = { error: { code?: string; message?: string } | null };

/**
 * Jalankan satu penulisan, dan ulangi sekali kalau yang gagal koneksinya
 * (bukan datanya) — deck yang sudah selesai ditulis AI jangan hilang karena
 * satu gangguan jaringan.
 *
 * Baris yang ditulis wajib membawa `id` sendiri: kalau percobaan pertama
 * ternyata sudah masuk, percobaan kedua ditolak sebagai duplikat (23505), dan
 * itu berarti berhasil.
 */
export async function writeOnce<T extends WriteResult>(write: () => PromiseLike<T>): Promise<{ error: T["error"] }> {
  const first = await write();
  if (!first.error || !isTransient(first.error.code)) return { error: first.error };
  await new Promise((resolve) => setTimeout(resolve, 400));
  const second = await write();
  return { error: second.error?.code === "23505" ? null : second.error };
}

/** Tanpa kode = jaringan putus; 08/53/57 = koneksi atau kapasitas Postgres; PGRST00x = PostgREST tidak tersambung. */
function isTransient(code: string | undefined): boolean {
  return !code || /^(08|53|57|PGRST00)/.test(code);
}
