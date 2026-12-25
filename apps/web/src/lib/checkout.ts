import { rememberOrder, trackSale, type SaleItem } from "@/lib/analytics";
import type { PaymentMethodId } from "@/lib/payment-methods";
import { savePendingOrder } from "@/lib/pending-order";
import { createClient } from "@/lib/supabase/client";

export type CheckoutProduct =
  | { product: "credits"; packId: string }
  | { product: "volume"; categoryId: string; gift?: boolean }
  | { product: "series"; seriesId: string; gift?: boolean };

/**
 * Buka halaman bayar untuk satu produk. Harga selalu ditentukan
 * server; yang dikirim hanya produknya (`item` cuma untuk statistik). Mengembalikan kode error (mis.
 * `already_owned`) kalau ditolak, atau berpindah halaman kalau berhasil.
 */
export async function startCheckout(body: CheckoutProduct, item: { name: string; priceIdr: number }, options: { guestEmail?: string; seriesSlug?: string; method?: PaymentMethodId } = {}): Promise<{ error: string }> {
  const { guestEmail, seriesSlug, method } = options;
  try {
    const { data: { session } } = await createClient().auth.getSession();
    // Tamu boleh membeli volume/seri dengan email saja (00017).
    if (!session && !guestEmail) return { error: "unauthenticated" };
    const id = body.product === "credits" ? body.packId : body.product === "volume" ? body.categoryId : body.seriesId;
    const sale: SaleItem = { id, category: body.product, ...item };
    trackSale("begin_checkout", sale);
    const response = await fetch("/api/credits/checkout", {
      method: "POST",
      headers: session
        ? { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` }
        : { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, method, email: session ? undefined : guestEmail }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.redirectUrl) return { error: data.code ?? "unreachable" };
    if (data.orderId) rememberOrder(data.orderId, sale);
    // Hadiah diurus di Toko, bukan di halaman seri.
    if (data.orderId && seriesSlug) savePendingOrder(seriesSlug, data.orderId, data.redirectUrl);
    window.location.assign(data.redirectUrl);
    return { error: "" };
  } catch (cause) {
    console.error("[checkout] gagal membuka pembayaran", cause);
    return { error: "unreachable" };
  }
}
