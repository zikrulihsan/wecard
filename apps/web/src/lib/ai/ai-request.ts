import { createClient } from "@/lib/supabase/client";

/** Server berhenti sebelum detik ke-60; lewat dari ini jawabannya tidak akan datang. */
const REQUEST_TIMEOUT_MS = 70_000;
const POLL_EVERY_MS = 4_000;
/** Koneksi yang gagal secepat ini berarti permintaannya tidak pernah sampai. */
const NEVER_SENT_MS = 3_000;

export class NotSignedInError extends Error {}

/**
 * Jawaban tidak diterima (koneksi putus, layar terkunci, server mati di
 * tengah jalan). Hasilnya belum tentu gagal: server bisa saja tetap
 * menyelesaikannya — cek dengan `waitForResult`.
 */
export class NoAnswerError extends Error {
  /** Kapan permintaannya dikirim (epoch ms). */
  readonly startedAt: number;
  constructor(message: string, startedAt: number, options?: ErrorOptions) {
    super(message, options);
    this.startedAt = startedAt;
  }
}

export type AiErrorBody = {
  error?: string;
  code?: string;
  limit?: number | null;
  draftId?: string;
  /** Hanya dikirim server yang dijalankan lokal. */
  hint?: string;
  detail?: string;
};

/** Kirim permintaan ke endpoint AI. Jawaban tanpa JSON berkode dianggap tidak diterima. */
export async function postAi<T>(
  path: string,
  body: unknown
): Promise<{ ok: true; data: T } | { ok: false; status: number; data: AiErrorBody }> {
  const { data: { session } } = await createClient().auth.getSession();
  if (!session) throw new NotSignedInError("Belum login");

  const startedAt = Date.now();
  let response: Response;
  let data: unknown;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    data = await response.json();
  } catch (cause) {
    throw new NoAnswerError("Jawaban server tidak diterima", startedAt, { cause });
  }
  if (response.ok) return { ok: true, data: data as T };
  const problem = (data ?? {}) as AiErrorBody;
  if (response.status >= 500 && !problem.code) {
    throw new NoAnswerError(`Server menjawab ${response.status} tanpa kode`, startedAt);
  }
  return { ok: false, status: response.status, data: problem };
}

/**
 * Setelah `NoAnswerError`: tanya database berkala sampai hasilnya muncul atau
 * server pasti sudah berhenti. `check` mengembalikan null selama belum ada.
 */
export async function waitForResult<T>({ startedAt }: NoAnswerError, check: () => Promise<T | null>): Promise<T | null> {
  const neverSent = Date.now() - startedAt < NEVER_SENT_MS;
  for (;;) {
    try {
      const found = await check();
      if (found !== null) return found;
    } catch (error) {
      console.warn("[ai] belum bisa mengecek hasil", error);
    }
    if (neverSent || Date.now() - startedAt >= REQUEST_TIMEOUT_MS) return null;
    await new Promise((resolve) => setTimeout(resolve, POLL_EVERY_MS));
  }
}
