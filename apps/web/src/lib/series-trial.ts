/**
 * Coba gratis seri kartu (yang tidak berjalur), aturannya seperti tes gratis di
 * `lib/path/trial.ts`: satu kali per seri di tiap perangkat. Pengunjung memilih
 * satu edisi, memainkan kartu gratisnya sampai habis, lalu sisanya berbayar.
 *
 * Edisinya dikunci sejak dimulai. Yang keluar di tengah jalan masih boleh
 * mengulang edisi itu, tetapi tidak bisa mencicipi edisi lain.
 *
 * Batas ini hanya di tampilan. Di server (RLS), kartu gratis tiap edisi tetap
 * boleh dibaca, jadi mengubah aturan ini tidak perlu migration.
 */
export type SeriesTrial = { volumeId: string; done: boolean };

const key = (slug: string) => `flipcard:series-trial:${slug}`;

export function readSeriesTrial(slug: string): SeriesTrial | null {
  try {
    const raw = window.localStorage.getItem(key(slug));
    const trial = raw ? (JSON.parse(raw) as SeriesTrial) : null;
    return typeof trial?.volumeId === "string" ? { volumeId: trial.volumeId, done: trial.done === true } : null;
  } catch {
    return null;
  }
}

export function saveSeriesTrial(slug: string, trial: SeriesTrial) {
  try {
    window.localStorage.setItem(key(slug), JSON.stringify(trial));
  } catch {
    // Mode privat: cicipannya bisa diulang, tidak apa-apa.
  }
}
