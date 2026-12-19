import type { SupabaseClient } from "@supabase/supabase-js";
import { orderOutcome, type MidtransStatus } from "./midtrans";
import { reportError, supabaseError } from "../src/lib/observability";

export type OrderRow = { id: string; amount_idr: number; status: string };

export type ApplyResult = "fulfilled" | "closed" | "unchanged" | "mismatch" | "error";

/**
 * Terapkan status transaksi dari API Midtrans ke satu pesanan. Dipakai
 * webhook (`payments-midtrans`) dan pengecekan ulang terjadwal
 * (`orders-reconcile`), supaya aturannya hanya ada di satu tempat:
 * nominal harus cocok, pelunasan lewat `fulfill_order` yang hanya berlaku
 * sekali per pesanan, dan pesanan gagal/kedaluwarsa hanya ditutup kalau
 * masih `pending`.
 */
export async function applyMidtransStatus(
  admin: SupabaseClient,
  order: OrderRow,
  status: MidtransStatus,
): Promise<ApplyResult> {
  if (Math.round(Number(status.gross_amount)) !== order.amount_idr) {
    reportError("midtrans.nominal-tidak-cocok", { orderId: order.id, expected: order.amount_idr, got: status.gross_amount });
    return "mismatch";
  }

  const outcome = orderOutcome(status);
  if (outcome === "paid") {
    const args = {
      p_order: order.id,
      p_provider_ref: status.transaction_id ?? null,
      p_payment_type: status.payment_type ?? null,
    };
    // fulfill_order (00011) menangani kredit, volume, seri, dan hadiah;
    // fulfill_credit_order (00010) dipakai kalau 00011 belum dijalankan.
    let { error } = await admin.rpc("fulfill_order", args);
    if (error?.code === "PGRST202") ({ error } = await admin.rpc("fulfill_credit_order", args));
    if (error) {
      reportError("midtrans.saldo-gagal-ditambah", { orderId: order.id, ...supabaseError(error) });
      return "error";
    }
    return "fulfilled";
  }

  if ((outcome === "failed" || outcome === "expired") && order.status === "pending") {
    await closeOrder(admin, order.id, outcome, status.payment_type ?? null);
    return "closed";
  }
  return "unchanged";
}

/** Tutup pesanan yang masih `pending` sebagai gagal atau kedaluwarsa. */
export async function closeOrder(
  admin: SupabaseClient,
  orderId: string,
  outcome: "failed" | "expired",
  paymentType: string | null = null,
): Promise<void> {
  await admin.from("credit_orders")
    .update({ status: outcome, payment_type: paymentType, updated_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("status", "pending");
}
