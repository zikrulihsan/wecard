import type { Config } from "@netlify/functions";
import { serviceClient } from "../admin";
import { applyPaymentUpdate, findPaymentUpdate } from "../orders";
import { providerConfigured, type PaymentProvider } from "../../src/lib/payment-provider";
import { reportError, supabaseError } from "../../src/lib/observability";

export const config: Config = { path: "/api/orders/check" };

/** Satu pesanan ditanyakan ke penyedianya paling sering sekali per jeda ini. */
const MIN_INTERVAL_SECONDS = 20;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * Tanyakan satu pesanan `pending` langsung ke Midtrans/DOKU. Dipanggil halaman
 * setelah bayar kalau webhook belum datang, supaya pembeli tidak menunggu
 * `orders-reconcile` (tiap 15 menit).
 *
 * Tanpa login karena tamu juga memakainya. Yang dikirim browser hanya id
 * pesanan; status dan nominalnya dari penyedia, dengan aturan yang sama dengan
 * webhook. Hasilnya dibaca lewat `order_status`, jadi jawabannya selalu kosong.
 */
export default async function handler(request: Request): Promise<Response> {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const body = (await request.json().catch(() => null)) as { orderId?: unknown } | null;
  const orderId = body?.orderId;
  if (typeof orderId !== "string" || !UUID.test(orderId)) return new Response("Invalid order", { status: 400 });

  const admin = serviceClient();
  const providers = (["midtrans", "doku"] as const).filter(providerConfigured);
  if (providers.length === 0 || !admin) return new Response("Not configured", { status: 503 });

  // Mengambil giliran dan membaca pesanannya dalam satu langkah, jadi
  // permintaan yang bersamaan atau berulang tidak diteruskan ke penyedia.
  const now = Date.now();
  const { data: order, error } = await admin
    .from("credit_orders")
    .update({ updated_at: new Date(now).toISOString() })
    .eq("id", orderId)
    .eq("status", "pending")
    .in("provider", providers)
    .lt("updated_at", new Date(now - MIN_INTERVAL_SECONDS * 1000).toISOString())
    .select("id, amount_idr, status, provider, provider_ref")
    .maybeSingle();
  if (error) {
    reportError("cek-pesanan.tidak-terbaca", { orderId, ...supabaseError(error) });
    return new Response("Order unavailable", { status: 502 });
  }
  if (!order) return new Response(null, { status: 204 });

  try {
    const update = await findPaymentUpdate(order as typeof order & { provider: PaymentProvider });
    const result = update ? await applyPaymentUpdate(admin, order, update) : "unchanged";
    if (result === "fulfilled") {
      console.log(JSON.stringify({ event: "cek-pesanan.lunas", orderId, provider: order.provider }));
    }
  } catch (cause) {
    reportError("cek-pesanan.status-gagal", { orderId, cause: cause instanceof Error ? cause.message : String(cause) });
    return new Response("Provider unavailable", { status: 502 });
  }
  return new Response(null, { status: 204 });
}
