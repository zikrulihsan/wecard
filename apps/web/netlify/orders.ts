import type { SupabaseClient } from "@supabase/supabase-js";
import { dokuUpdate, findDokuTransaction } from "./doku";
import { findTransactionStatus, midtransUpdate } from "./midtrans";
import type { PaymentProvider } from "../src/lib/payment-provider";
import { reportError, supabaseError } from "../src/lib/observability";

export type OrderRow = { id: string; amount_idr: number; status: string };

export type ApplyResult = "fulfilled" | "closed" | "unchanged" | "mismatch" | "error";

/** Status transaksi dari Midtrans atau DOKU, dalam bentuk yang sama. */
export type PaymentUpdate = {
  provider: PaymentProvider;
  amount: number;
  outcome: "paid" | "pending" | "failed" | "expired";
  providerRef: string | null;
  paymentType: string | null;
};

/**
 * Tanyakan status pesanan ke penyedianya. `null`: penyedia belum punya
 * transaksi untuk pesanan ini.
 */
export async function findPaymentUpdate(
  order: { id: string; provider: PaymentProvider; provider_ref: string | null },
): Promise<PaymentUpdate | null> {
  if (order.provider === "doku") {
    const transaction = order.provider_ref ? await findDokuTransaction(order.provider_ref) : null;
    return transaction && dokuUpdate(transaction);
  }
  const status = await findTransactionStatus(order.id);
  return status && midtransUpdate(status);
}

/**
 * Terapkan status transaksi dari penyedia pembayaran ke satu pesanan. Dipakai
 * webhook (`payments-midtrans`, `payments-doku`), pengecekan dari halaman
 * setelah bayar (`orders-check`), dan pengecekan ulang terjadwal
 * (`orders-reconcile`), supaya aturannya hanya ada di satu tempat:
 * nominal harus cocok, pelunasan lewat `fulfill_order` yang hanya berlaku
 * sekali per pesanan, dan pesanan gagal/kedaluwarsa hanya ditutup kalau
 * masih `pending`.
 */
export async function applyPaymentUpdate(
  admin: SupabaseClient,
  order: OrderRow,
  update: PaymentUpdate,
): Promise<ApplyResult> {
  if (Math.round(update.amount) !== order.amount_idr) {
    reportError(`${update.provider}.nominal-tidak-cocok`, { orderId: order.id, expected: order.amount_idr, got: update.amount });
    return "mismatch";
  }

  const { outcome } = update;
  if (outcome === "paid") {
    const args = {
      p_order: order.id,
      p_provider_ref: update.providerRef,
      p_payment_type: update.paymentType,
    };
    // fulfill_order (00011) menangani kredit, volume, seri, dan hadiah;
    // fulfill_credit_order (00010) dipakai kalau 00011 belum dijalankan.
    let { error } = await admin.rpc("fulfill_order", args);
    if (error?.code === "PGRST202") ({ error } = await admin.rpc("fulfill_credit_order", args));
    if (error) {
      reportError(`${update.provider}.saldo-gagal-ditambah`, { orderId: order.id, ...supabaseError(error) });
      return "error";
    }
    return "fulfilled";
  }

  if ((outcome === "failed" || outcome === "expired") && order.status === "pending") {
    await closeOrder(admin, order.id, outcome, update.paymentType);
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
