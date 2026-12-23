import type { Config } from "@netlify/functions";
import { serviceClient } from "../admin";
import { dokuUpdate, findDokuTransaction } from "../doku";
import { findTransactionStatus, midtransUpdate } from "../midtrans";
import { applyPaymentUpdate, closeOrder, type ApplyResult, type PaymentUpdate } from "../orders";
import { providerConfigured, type PaymentProvider } from "../../src/lib/payment-provider";
import { reportError, supabaseError } from "../../src/lib/observability";

/**
 * Pengecekan ulang pesanan yang masih `pending`, tiap 15 menit.
 *
 * Saldo hanya bertambah lewat webhook penyedia pembayaran. Kalau
 * notifikasinya tidak pernah sampai (URL notifikasi salah di dashboard, Netlify sedang gangguan,
 * penyedia berhenti mengirim ulang), pembeli sudah membayar tapi saldonya
 * tidak masuk. Fungsi ini menanyakan status setiap pesanan pending langsung
 * ke API penyedianya (`credit_orders.provider`) dan menerapkannya dengan
 * aturan yang sama persis dengan webhook (`applyPaymentUpdate`), jadi pelunasan tetap sekali per pesanan.
 *
 * Pesanan yang belum dibayar (halaman bayar dibuka lalu ditinggal) ditutup
 * sebagai `expired` setelah umur halaman bayarnya lewat: 24 jam di Midtrans,
 * dan di DOKU 24 jam ditambah jeda satu jam.
 */
export const config: Config = { schedule: "*/15 * * * *" };

/** Pesanan semuda ini dibiarkan dulu: webhook-nya biasanya masih dalam perjalanan. */
const MIN_AGE_MINUTES = 5;
/** Lebih tua dari ini tidak dicek lagi otomatis — tanda ada yang perlu dilihat manual. */
const MAX_AGE_DAYS = 7;
const ABANDONED_AFTER_HOURS: Record<PaymentProvider, number> = { midtrans: 24, doku: 25 };
const BATCH = 50;

/** `null`: penyedianya belum punya transaksi untuk pesanan ini. */
async function findUpdate(order: { id: string; provider: PaymentProvider; provider_ref: string | null }): Promise<PaymentUpdate | null> {
  if (order.provider === "doku") {
    const transaction = order.provider_ref ? await findDokuTransaction(order.provider_ref) : null;
    return transaction && dokuUpdate(transaction);
  }
  const status = await findTransactionStatus(order.id);
  return status && midtransUpdate(status);
}

export default async function handler(): Promise<Response> {
  const admin = serviceClient();
  const providers = (["midtrans", "doku"] as const).filter(providerConfigured);
  if (providers.length === 0 || !admin) return new Response("Not configured", { status: 200 });

  const now = Date.now();
  const { data: orders, error } = await admin
    .from("credit_orders")
    .select("id, amount_idr, status, created_at, provider, provider_ref")
    .eq("status", "pending")
    .in("provider", providers)
    .lt("created_at", new Date(now - MIN_AGE_MINUTES * 60_000).toISOString())
    .gt("created_at", new Date(now - MAX_AGE_DAYS * 86_400_000).toISOString())
    .order("created_at", { ascending: true })
    .limit(BATCH);
  if (error) {
    reportError("reconcile.pesanan-tidak-terbaca", supabaseError(error));
    return new Response("Orders unavailable", { status: 200 });
  }

  const tally: Record<ApplyResult | "abandoned" | "waiting", number> = {
    fulfilled: 0, closed: 0, unchanged: 0, mismatch: 0, error: 0, abandoned: 0, waiting: 0,
  };
  for (const order of orders ?? []) {
    try {
      const update = await findUpdate(order);
      // DOKU bisa tetap menjawab "pending" untuk halaman bayar yang ditinggal.
      if (!update || (order.provider === "doku" && update.outcome === "pending")) {
        const ageHours = (now - new Date(order.created_at).getTime()) / 3_600_000;
        if (ageHours >= ABANDONED_AFTER_HOURS[order.provider as PaymentProvider]) {
          await closeOrder(admin, order.id, "expired");
          tally.abandoned++;
        } else {
          tally.waiting++;
        }
        continue;
      }
      tally[await applyPaymentUpdate(admin, order, update)]++;
    } catch (cause) {
      tally.error++;
      reportError("reconcile.status-gagal", { orderId: order.id, cause: cause instanceof Error ? cause.message : String(cause) });
    }
  }

  // Pelunasan yang baru tertangkap di sini berarti webhook-nya terlewat.
  if (tally.fulfilled > 0) reportError("reconcile.webhook-terlewat", { fulfilled: tally.fulfilled });
  console.log(JSON.stringify({ event: "reconcile.selesai", checked: orders?.length ?? 0, ...tally }));
  return new Response("OK", { status: 200 });
}
