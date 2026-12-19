import type { Config } from "@netlify/functions";
import { serviceClient } from "../admin";
import { findTransactionStatus } from "../midtrans";
import { applyMidtransStatus, closeOrder, type ApplyResult } from "../orders";
import { reportError, supabaseError } from "../../src/lib/observability";

/**
 * Pengecekan ulang pesanan yang masih `pending`, tiap 15 menit.
 *
 * Saldo hanya bertambah lewat webhook Midtrans. Kalau notifikasinya tidak
 * pernah sampai (URL notifikasi salah di dashboard, Netlify sedang gangguan,
 * Midtrans berhenti mengirim ulang), pembeli sudah membayar tapi saldonya
 * tidak masuk. Fungsi ini menanyakan status setiap pesanan pending langsung
 * ke API Midtrans dan menerapkannya dengan aturan yang sama persis dengan
 * webhook (`applyMidtransStatus`), jadi pelunasan tetap sekali per pesanan.
 *
 * Pesanan yang tidak pernah punya transaksi di Midtrans (halaman bayar
 * dibuka lalu ditinggal) ditutup sebagai `expired` setelah 24 jam, sama
 * dengan umur bawaan halaman bayar Snap.
 */
export const config: Config = { schedule: "*/15 * * * *" };

/** Pesanan semuda ini dibiarkan dulu: webhook-nya biasanya masih dalam perjalanan. */
const MIN_AGE_MINUTES = 5;
/** Lebih tua dari ini tidak dicek lagi otomatis — tanda ada yang perlu dilihat manual. */
const MAX_AGE_DAYS = 7;
const ABANDONED_AFTER_HOURS = 24;
const BATCH = 50;

export default async function handler(): Promise<Response> {
  const admin = serviceClient();
  if (!process.env.MIDTRANS_SERVER_KEY || !admin) return new Response("Not configured", { status: 200 });

  const now = Date.now();
  const { data: orders, error } = await admin
    .from("credit_orders")
    .select("id, amount_idr, status, created_at")
    .eq("status", "pending")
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
      const status = await findTransactionStatus(order.id);
      if (!status) {
        const ageHours = (now - new Date(order.created_at).getTime()) / 3_600_000;
        if (ageHours >= ABANDONED_AFTER_HOURS) {
          await closeOrder(admin, order.id, "expired");
          tally.abandoned++;
        } else {
          tally.waiting++;
        }
        continue;
      }
      tally[await applyMidtransStatus(admin, order, status)]++;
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
