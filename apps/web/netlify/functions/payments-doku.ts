import type { Config } from "@netlify/functions";
import { serviceClient } from "../admin";
import { dokuUpdate, validDokuNotification, type DokuTransaction } from "../doku";
import { applyPaymentUpdate } from "../orders";
import { providerConfigured } from "../../src/lib/payment-provider";
import { reportError, supabaseError } from "../../src/lib/observability";

export const config: Config = { path: "/api/payments/doku" };

/**
 * Notifikasi pembayaran dari DOKU. URL ini harus diisi untuk tiap metode bayar
 * di dashboard DOKU; `override_notification_url` dari checkout hanya bisa
 * mengganti domainnya (mis. ke deploy preview), dengan path yang sama.
 *
 * Tanda tangan HMAC mencakup seluruh isi notifikasi, jadi isinya bisa dipakai
 * langsung; DOKU sendiri meminta cek status baru dipanggil 60 detik setelah
 * pembayaran. Nominal tetap dicocokkan, dan pelunasan hanya berlaku sekali
 * per pesanan. Notifikasi yang tidak sampai ditangkap `orders-reconcile`.
 */
export default async function handler(request: Request): Promise<Response> {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const admin = serviceClient();
  if (!providerConfigured("doku") || !admin) return new Response("Not configured", { status: 503 });

  const rawBody = await request.text();
  if (!validDokuNotification(request.headers, rawBody)) {
    reportError("doku.tanda-tangan-tidak-valid", { requestId: request.headers.get("request-id") });
    return new Response("Invalid signature", { status: 401 });
  }

  let notification: DokuTransaction | null;
  try {
    notification = JSON.parse(rawBody) as DokuTransaction | null;
  } catch {
    return new Response("Invalid body", { status: 400 });
  }
  const invoice = notification?.order?.invoice_number;
  if (!notification || !invoice) return new Response("OK", { status: 200 });

  const { data: order, error } = await admin
    .from("credit_orders")
    .select("id, amount_idr, status")
    .eq("provider", "doku")
    .eq("provider_ref", invoice)
    .maybeSingle();
  if (error) {
    reportError("doku.pesanan-tidak-terbaca", { invoice, ...supabaseError(error) });
    return new Response("Order unavailable", { status: 502 });
  }
  // Pesanan bukan milik aplikasi ini (mis. transaksi tes dari dashboard).
  if (!order) return new Response("OK", { status: 200 });

  const result = await applyPaymentUpdate(admin, order, dokuUpdate(notification));
  if (result === "error") return new Response("Fulfillment failed", { status: 500 });
  return new Response("OK", { status: 200 });
}
