import { GenerationFailed, GenerationRefused } from "./provider";

/**
 * Ketahanan panggilan model: batas waktu, percobaan ulang, dan model cadangan
 * untuk semua provider.
 *
 * Function Netlify dimatikan paksa pada detik ke-60 tanpa sempat mencatat apa
 * pun, jadi seluruh percobaan harus selesai sebelum itu dan menyisakan waktu
 * untuk menyimpan deck.
 */
export const GENERATION_BUDGET_MS = 48_000;

/**
 * Kalau model utama belum menjawab selama ini, model cadangan ikut dijalankan
 * bersamaan dan jawaban yang lebih dulu jadi yang dipakai. Model utama tidak
 * dihentikan: deck besar memang bisa butuh waktu lebih lama dari ini.
 */
const HEDGE_AFTER_MS = 25_000;

/** Jeda sebelum percobaan ke-2 dan ke-3 di model yang sama. */
const RETRY_DELAYS_MS = [1500, 4000];

/** Sisa waktu yang terlalu sedikit untuk memulai percobaan baru. */
const MIN_ATTEMPT_MS = 3_000;

/** Kuota/rate limit, atau server penyedia sedang bermasalah (529: Anthropic penuh). */
const BUSY_STATUSES = new Set([408, 429, 500, 502, 503, 504, 529]);

type Verdict =
  /** Ulangi di model yang sama, lalu model cadangan. */
  | "retry"
  /** Model ini tidak bisa dipakai; langsung ke model cadangan. */
  | "next-model"
  /** Mengulang tidak akan membantu. */
  | "stop";

function statusOf(error: unknown): number | undefined {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === "number" ? status : undefined;
}

function verdictFor(error: unknown): Verdict {
  if (error instanceof GenerationRefused) return "stop";
  if (error instanceof GenerationFailed) {
    // Deck yang terpotong akan terpotong lagi; keluaran rusak biasanya tidak.
    return error.code === "truncated" ? "stop" : "retry";
  }
  const status = statusOf(error);
  if (status === undefined) return isNetworkError(error) ? "retry" : "stop";
  if (BUSY_STATUSES.has(status)) return "retry";
  // Nama model salah/dipensiunkan (404), atau model ini tidak menerima bentuk
  // permintaannya (400): model lain mungkin bisa.
  if (status === 404 || status === 400) return "next-model";
  return "stop";
}

/** Koneksi ke penyedia putus sebelum ada status HTTP. */
function isNetworkError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return /fetch failed|network|connection|socket|terminated|ECONN|ETIMEDOUT|ENOTFOUND|EAI_AGAIN/i.test(
    `${error.name} ${error.message} ${String(error.cause ?? "")}`
  );
}

function describe(error: unknown): string {
  const status = statusOf(error);
  const message = error instanceof Error ? error.message : String(error);
  const cause = error instanceof GenerationFailed && error.cause ? ` (${String(error.cause)})` : "";
  return `${status ? `${status} ` : ""}${message}${cause}`.slice(0, 200);
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve();
    const timer = setTimeout(done, ms);
    function done() {
      clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    }
    signal.addEventListener("abort", done);
  });
}

/** Selesai begitu `signal` dibatalkan, walaupun `promise` tidak menghiraukannya. */
function untilAborted<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    if (signal.aborted) abort();
    signal.addEventListener("abort", abort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
  });
}

/**
 * Jalankan `call` di model pertama; ulangi atau pindah ke model berikutnya
 * sesuai jenis kegagalannya. `call` harus sudah memeriksa keluarannya, supaya
 * JSON yang rusak pun ikut dicoba ulang.
 *
 * `failures` di hasil berisi percobaan yang gagal sebelum berhasil, untuk
 * dicatat: gangguan yang tertutupi percobaan ulang tetap perlu kelihatan.
 */
export async function runWithRecovery<T>(
  provider: string,
  models: string[],
  call: (model: string, signal: AbortSignal) => Promise<T>,
  deadline: number = Date.now() + GENERATION_BUDGET_MS
): Promise<{ result: T; model: string; failures: string[] }> {
  const failures: string[] = [];
  const controller = new AbortController();
  const { signal } = controller;
  const timer = setTimeout(
    () => controller.abort(new Error("batas waktu habis")),
    Math.max(deadline - Date.now(), 0)
  );
  let firstModelError: unknown;
  let timedOut = false;

  async function tryModel(model: string): Promise<{ result: T; model: string }> {
    for (let attempt = 0; ; attempt++) {
      try {
        return { result: await untilAborted(call(model, signal), signal), model };
      } catch (error) {
        if (signal.aborted) {
          timedOut = true;
          throw error;
        }
        failures.push(`${model}: ${describe(error)}`);
        // Cadangan yang tidak bisa dipakai jangan menutupi penyebab aslinya.
        if (model === models[0]) firstModelError = error;
        const verdict = verdictFor(error);
        if (verdict === "stop") throw new Stop(error);
        // Keluaran rusak cukup diulang sekali per model; tiap percobaan
        // memakan token sebanyak satu deck penuh.
        const retries = error instanceof GenerationFailed ? RETRY_DELAYS_MS.slice(0, 1) : RETRY_DELAYS_MS;
        const delay = retries[attempt];
        if (verdict === "next-model" || delay === undefined) throw error;
        const wait = delay + Math.random() * 500;
        if (deadline - Date.now() - wait < MIN_ATTEMPT_MS) throw error;
        await sleep(wait, signal);
      }
    }
  }

  async function tryFrom(index: number): Promise<{ result: T; model: string }> {
    const current = tryModel(models[index]);
    if (index + 1 >= models.length) return current;

    // Cadangan mulai saat model ini menyerah, atau saat ia terlalu lama.
    const hedgeTimer = new AbortController();
    const settled = current.then(
      () => "ok" as const,
      (error) => (error instanceof Stop ? ("ok" as const) : ("failed" as const))
    );
    const state = await Promise.race([
      settled,
      sleep(HEDGE_AFTER_MS, hedgeTimer.signal).then(() => "slow" as const),
    ]);
    hedgeTimer.abort();
    if (state === "ok" || deadline - Date.now() < MIN_ATTEMPT_MS) return current;
    if (state === "slow") failures.push(`${models[index]}: lambat, cadangan ikut dijalankan`);

    const backup = tryFrom(index + 1);
    return state === "failed" ? backup : firstSuccess(current, backup);
  }

  try {
    return { ...(await tryFrom(0)), failures };
  } catch (error) {
    const cause = failures.join(" → ") || (error instanceof Error ? error.message : String(error));
    if (error instanceof Stop && error.original instanceof GenerationRefused) throw error.original;
    const original = firstModelError ?? (error instanceof Stop ? error.original : error);
    if (timedOut) {
      throw new GenerationFailed("AI terlalu lama menjawab. Coba lagi, atau kurangi jumlah kartunya.", "timeout", {
        cause: `${provider} ${cause}`,
      });
    }
    if (original instanceof GenerationFailed) {
      throw new GenerationFailed(original.message, original.code, { cause: `${provider} ${cause}` });
    }
    if (BUSY_STATUSES.has(statusOf(original) ?? 0)) {
      throw new GenerationFailed("Model AI sedang penuh. Coba lagi beberapa saat lagi.", "busy", {
        cause: `${provider} ${cause}`,
      });
    }
    throw new GenerationFailed("Gagal menghubungi layanan AI. Coba lagi sebentar.", "unreachable", {
      cause: `${provider} ${cause}`,
    });
  } finally {
    clearTimeout(timer);
    // Hentikan panggilan yang kalah cepat supaya tidak terus memakan token.
    controller.abort(new Error("sudah selesai"));
  }
}

/** Kegagalan yang tidak perlu dicoba lagi di model mana pun. */
class Stop extends Error {
  readonly original: unknown;
  constructor(original: unknown) {
    super("stop");
    this.original = original;
  }
}

/**
 * Yang pertama berhasil. Penolakan filter keamanan (Stop) dari salah satunya
 * tidak menggagalkan yang lain; kalau dua-duanya gagal, Stop didahulukan.
 */
async function firstSuccess<T>(a: Promise<T>, b: Promise<T>): Promise<T> {
  try {
    return await Promise.any([a, b]);
  } catch (error) {
    const errors = (error as AggregateError).errors;
    throw errors.find((item) => item instanceof Stop) ?? errors[0];
  }
}
