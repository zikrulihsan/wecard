import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import type { PaymentUpdate } from "./orders";

/**
 * DOKU Checkout (API Non-SNAP). Kunci hanya ada di env Netlify:
 *
 *   DOKU_CLIENT_ID    Client ID dari DOKU Back Office
 *   DOKU_SECRET_KEY   Secret Key dari DOKU Back Office
 *   DOKU_PRODUCTION   "true" untuk transaksi sungguhan; selain itu sandbox
 *
 * Dokumentasi: https://developers.doku.com/accept-payments/doku-checkout
 */

export const DOKU_NOTIFICATION_PATH = "/api/payments/doku";
const CHECKOUT_PATH = "/checkout/v1/payment";

/** Umur halaman bayar. */
const PAYMENT_DUE_MINUTES = 24 * 60;

function credentials() {
  const clientId = process.env.DOKU_CLIENT_ID;
  const secretKey = process.env.DOKU_SECRET_KEY;
  if (!clientId || !secretKey) throw new Error("DOKU_CLIENT_ID atau DOKU_SECRET_KEY belum diset");
  return { clientId, secretKey };
}

const baseUrl = () =>
  process.env.DOKU_PRODUCTION === "true" ? "https://api.doku.com" : "https://api-sandbox.doku.com";

/**
 * Nomor invoice untuk DOKU, disimpan di `credit_orders.provider_ref`. Id
 * pesanan (UUID, 36 karakter) tidak bisa dipakai: batasnya 30 karakter
 * tanpa simbol untuk sebagian metode bayar.
 */
export function newDokuInvoice(): string {
  return `FC${randomBytes(12).toString("hex").toUpperCase()}`;
}

/**
 * HMAC-SHA256 atas komponen header, satu per baris tanpa baris kosong di
 * akhir. `body` hanya untuk POST; GET tidak memakai Digest.
 */
export function dokuSignature(
  parts: { clientId: string; requestId: string; timestamp: string; target: string; body?: string },
  secretKey: string,
): string {
  const lines = [
    `Client-Id:${parts.clientId}`,
    `Request-Id:${parts.requestId}`,
    `Request-Timestamp:${parts.timestamp}`,
    `Request-Target:${parts.target}`,
  ];
  if (parts.body !== undefined) {
    lines.push(`Digest:${createHash("sha256").update(parts.body, "utf8").digest("base64")}`);
  }
  return `HMACSHA256=${createHmac("sha256", secretKey).update(lines.join("\n")).digest("base64")}`;
}

function signedHeaders(target: string, body?: string): Record<string, string> {
  const { clientId, secretKey } = credentials();
  const requestId = randomUUID();
  // ISO 8601 UTC tanpa milidetik, mis. 2026-12-23T03:35:12Z.
  const timestamp = `${new Date().toISOString().slice(0, 19)}Z`;
  return {
    Accept: "application/json",
    "Client-Id": clientId,
    "Request-Id": requestId,
    "Request-Timestamp": timestamp,
    Signature: dokuSignature({ clientId, requestId, timestamp, target, body }, secretKey),
  };
}

/** Buat halaman bayar DOKU dan kembalikan URL-nya. */
export async function createDokuCheckout(params: {
  invoice: string;
  amountIdr: number;
  itemName: string;
  email: string | undefined;
  finishUrl: string;
  notificationUrl: string;
  /** Kode metode DOKU. Dengan satu metode, DOKU langsung membuka halamannya tanpa daftar pilihan. */
  methodType?: string;
}): Promise<string> {
  const body = JSON.stringify({
    order: {
      amount: params.amountIdr,
      invoice_number: params.invoice,
      currency: "IDR",
      language: "ID",
      callback_url: params.finishUrl,
      callback_url_result: params.finishUrl,
      auto_redirect: true,
      // Sebagian metode DOKU menolak simbol di nama barang.
      line_items: [{
        name: params.itemName.replace(/[^\p{L}\p{N} ]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 255),
        price: params.amountIdr,
        quantity: 1,
      }],
    },
    payment: {
      payment_due_date: PAYMENT_DUE_MINUTES,
      payment_method_types: params.methodType ? [params.methodType] : undefined,
    },
    // DOKU membatasi email 128 karakter.
    customer: params.email && params.email.length <= 128 ? { email: params.email } : undefined,
    additional_info: { override_notification_url: params.notificationUrl },
  });
  const response = await fetch(`${baseUrl()}${CHECKOUT_PATH}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...signedHeaders(CHECKOUT_PATH, body) },
    body,
  });
  if (!response.ok) throw new Error(`DOKU Checkout ${response.status}: ${await response.text()}`);
  const data = (await response.json()) as { response?: { payment?: { url?: string } } };
  const url = data.response?.payment?.url;
  if (!url) throw new Error("DOKU Checkout tidak mengembalikan URL pembayaran");
  return url;
}

/** Bagian notifikasi & respons cek status yang dipakai. */
export type DokuTransaction = {
  order?: { invoice_number?: string; amount?: number | string };
  transaction?: { status?: string };
  channel?: { id?: string };
};

/**
 * Status transaksi dari API DOKU; `null` kalau DOKU belum punya transaksi
 * dengan invoice itu. Akun lama menjawab "Not Found" selama pembeli belum
 * memilih metode bayar; akun sejak Desember 2024 menjawab PENDING.
 */
export async function findDokuTransaction(invoice: string): Promise<DokuTransaction | null> {
  const target = `/orders/v1/status/${encodeURIComponent(invoice)}`;
  const response = await fetch(`${baseUrl()}${target}`, { headers: signedHeaders(target) });
  if (!response.ok) {
    const text = await response.text();
    if (response.status === 404 || /"code"\s*:\s*"[a-z_]*not_found"/i.test(text)) return null;
    throw new Error(`DOKU status ${response.status}: ${text}`);
  }
  return (await response.json()) as DokuTransaction;
}

/** Tanda tangan notifikasi dihitung dari isi mentahnya, jadi periksa sebelum `JSON.parse`. */
export function validDokuNotification(headers: Headers, rawBody: string): boolean {
  const { clientId, secretKey } = credentials();
  const requestId = headers.get("request-id");
  const timestamp = headers.get("request-timestamp");
  const signature = headers.get("signature");
  if (!requestId || !timestamp || !signature || headers.get("client-id") !== clientId) return false;
  const expected = Buffer.from(
    dokuSignature({ clientId, requestId, timestamp, target: DOKU_NOTIFICATION_PATH, body: rawBody }, secretKey),
  );
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

/**
 * Ringkas transaksi DOKU. FAILED sengaja dianggap masih menunggu: di DOKU
 * Checkout pembeli boleh mencoba metode lain di halaman bayar yang sama.
 */
export function dokuUpdate(transaction: DokuTransaction): PaymentUpdate {
  const status = transaction.transaction?.status;
  return {
    provider: "doku",
    amount: Number(transaction.order?.amount),
    outcome: status === "SUCCESS" ? "paid" : status === "EXPIRED" ? "expired" : "pending",
    providerRef: transaction.order?.invoice_number ?? null,
    paymentType: transaction.channel?.id ?? null,
  };
}
