import { randomUUID } from "node:crypto";
import type { Config } from "@netlify/functions";
import { authenticatedClient } from "../auth";
import { serviceClient } from "../admin";
import { createDokuCheckout, DOKU_NOTIFICATION_PATH, newDokuInvoice } from "../doku";
import { createSnapTransaction } from "../midtrans";
import { activePaymentProvider, mayCheckout } from "../../src/lib/payment-provider";
import { reportError, supabaseError } from "../../src/lib/observability";
import type { SupabaseClient } from "@supabase/supabase-js";
import { findCreditPack } from "../../src/lib/credits";
import { findPaymentMethod } from "../../src/lib/payment-methods";

export const config: Config = { path: "/api/credits/checkout" };

/**
 * Mulai pembelian: paket kredit, satu volume deck premium, atau satu seri —
 * untuk diri sendiri atau sebagai hadiah. Harga diambil di server (daftar
 * paket, `categories.price_idr`, `series.price_idr`); yang dikirim browser
 * hanya produknya dan cara bayarnya. Pesanan dicatat dengan service_role (user tidak bisa
 * menulis `credit_orders` sendiri), lalu browser diarahkan ke halaman bayar
 * Midtrans atau DOKU (`PAYMENT_PROVIDER`). Saldo/akses baru diberikan saat
 * webhook menerima pelunasan.
 */
export default async function handler(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return Response.json({ error: "Metode tidak diizinkan", code: "method_not_allowed" }, { status: 405 });
  }
  const auth = await authenticatedClient(request);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

  // Tamu (00017): volume atau seri untuk diri sendiri, cukup dengan email.
  // Aksesnya diberikan saat pemilik email itu masuk (`claim_guest_orders`).
  const guestEmail = auth ? null : normalizeEmail(body?.email);
  if (!auth) {
    if (!guestEmail) return Response.json({ error: "Belum login", code: "unauthenticated" }, { status: 401 });
    if (body?.product === "credits" || body?.packId || body?.gift === true) {
      return Response.json({ error: "Masuk dulu untuk membeli ini.", code: "unauthenticated" }, { status: 401 });
    }
  }

  const admin = serviceClient();
  const provider = activePaymentProvider();
  if (!provider || !admin) {
    return Response.json({ error: "Pembelian kredit belum dibuka.", code: "payments_unavailable" }, { status: 503 });
  }

  if (!mayCheckout(provider, auth ? auth.user.email : guestEmail)) {
    return Response.json({ error: "Pembayaran di sini hanya untuk uji coba.", code: "payments_unavailable" }, { status: 403 });
  }

  const product = await resolveProduct(admin, auth?.user.id ?? null, body);
  if ("error" in product) {
    return Response.json({ error: product.message, code: product.error }, { status: product.status });
  }

  // Nomor invoice DOKU dicatat sejak awal; notifikasinya dicocokkan lewat ini.
  const invoice = provider === "doku" ? newDokuInvoice() : null;
  const payment = { provider, provider_ref: invoice };
  // Id dibuat di sini supaya pesanan dan halaman bayarnya bisa dibuat bersamaan:
  // pembeli menunggu yang terlama, bukan jumlah keduanya. URL-nya baru
  // dikirim ke browser setelah pesanannya tersimpan.
  const orderId = randomUUID();
  const origin = new URL(request.url).origin;
  const purchase = {
    amountIdr: product.order.amount_idr,
    itemName: product.itemName,
    email: auth ? auth.user.email : guestEmail ?? undefined,
    // Kredit AI kembali ke halaman Kredit, hadiah ke Toko (kodenya ada di
    // sana), dan paket untuk diri sendiri ke serinya supaya bisa langsung main.
    finishUrl: `${origin}/${product.returnPath}?order=${orderId}`,
  };
  // Tanpa pilihan yang dikenal (hadiah, kredit, halaman versi lama), DOKU menampilkan semua metode.
  const methodType = findPaymentMethod(body?.method)?.dokuType;
  const openPayment = async () => invoice
    ? createDokuCheckout({ ...purchase, invoice, notificationUrl: `${origin}${DOKU_NOTIFICATION_PATH}`, methodType })
    : (await createSnapTransaction({ ...purchase, orderId, itemId: product.order.pack_id })).redirect_url;

  const [{ error: orderError }, page] = await Promise.all([
    admin
      .from("credit_orders")
      // Kolom produk baru ada sejak 00011; pesanan kredit tidak membutuhkannya
      // (bawaannya 'credits'), jadi pembelian kredit tetap jalan sebelum itu.
      .insert(auth
        ? { id: orderId, user_id: auth.user.id, ...payment, ...withoutCreditDefaults(product.order) }
        : { id: orderId, user_id: null, buyer_email: guestEmail, ...payment, ...product.order }),
    openPayment().then((url) => ({ url }), (error: unknown) => ({ error })),
  ]);
  if (orderError) {
    reportError("checkout.pesanan-gagal", { userId: auth?.user.id ?? "tamu", ...supabaseError(orderError) });
    return Response.json({ error: "Pesanan belum bisa dibuat. Coba lagi.", code: "save_failed" }, { status: 500 });
  }
  if ("error" in page) {
    await admin.from("credit_orders").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", orderId);
    reportError(`checkout.${provider}-gagal`, {
      userId: auth?.user.id ?? "tamu",
      orderId,
      cause: page.error instanceof Error ? page.error.message : String(page.error),
    });
    return Response.json({ error: "Layanan pembayaran sedang bermasalah. Coba lagi sebentar.", code: "unreachable" }, { status: 502 });
  }
  return Response.json({ orderId, redirectUrl: page.url });
}

type ProductOrder = {
  pack_id: string;
  amount_idr: number;
  product_type: "credits" | "volume" | "series";
  credits?: number;
  category_id?: string;
  series_id?: string;
  is_gift?: boolean;
};

type Resolved =
  | { order: ProductOrder; itemName: string; returnPath: string }
  | { error: string; message: string; status: number };

async function resolveProduct(
  admin: SupabaseClient,
  userId: string | null,
  body: Record<string, unknown> | null,
): Promise<Resolved> {
  const invalid = { error: "invalid_input", message: "Produk tidak dikenal.", status: 400 };
  // Versi lama halaman Toko hanya mengirim { packId }.
  const kind = body?.product ?? (body?.packId ? "credits" : undefined);
  const gift = body?.gift === true;

  if (kind === "credits") {
    const pack = findCreditPack(body?.packId);
    if (!pack) return invalid;
    return {
      order: { pack_id: pack.id, amount_idr: pack.priceIdr, product_type: "credits", credits: pack.credits },
      itemName: `${pack.credits} kredit FlipCard`,
      returnPath: "kredit",
    };
  }

  if (kind === "volume" && typeof body?.categoryId === "string") {
    const { data: deck } = await admin
      .from("categories")
      .select("id, name, price_idr, is_free, is_active, created_by, series_id")
      .eq("id", body.categoryId)
      .maybeSingle();
    if (!deck || deck.is_free || !deck.is_active || deck.created_by || !deck.price_idr) return invalid;
    if (!gift && userId && (await ownsVolume(admin, userId, deck.id))) {
      return { error: "already_owned", message: "Kamu sudah punya deck ini.", status: 409 };
    }
    const { data: parent } = !gift && deck.series_id
      ? await admin.from("series").select("slug").eq("id", deck.series_id).maybeSingle()
      : { data: null };
    return {
      order: { pack_id: `volume:${deck.id}`, amount_idr: deck.price_idr, product_type: "volume", category_id: deck.id, is_gift: gift },
      itemName: deck.name,
      returnPath: parent?.slug ? `seri/${parent.slug}` : "store",
    };
  }

  if (kind === "series" && typeof body?.seriesId === "string") {
    const seriesId = body.seriesId;
    const checkOwned = !gift && userId;
    const [{ data: series }, { data: paid }, owned] = await Promise.all([
      admin.from("series").select("id, slug, name, price_idr, is_active").eq("id", seriesId).maybeSingle(),
      // Seri yang semua volumenya gratis tidak dijual (migration 00019).
      admin.from("categories").select("id")
        .eq("series_id", seriesId).eq("is_active", true).eq("is_free", false)
        .is("created_by", null).limit(1),
      checkOwned
        ? admin.from("series_purchases").select("series_id").eq("user_id", userId).eq("series_id", seriesId).maybeSingle()
        : null,
    ]);
    if (!series || !series.is_active || !paid?.length) return invalid;
    if (owned?.data) return { error: "already_owned", message: "Kamu sudah punya seri ini.", status: 409 };
    return {
      order: { pack_id: `series:${series.id}`, amount_idr: series.price_idr, product_type: "series", series_id: series.id, is_gift: gift },
      itemName: `Seri ${series.name}`,
      returnPath: gift ? "store" : `seri/${series.slug}`,
    };
  }

  return invalid;
}

async function ownsVolume(admin: SupabaseClient, userId: string, categoryId: string): Promise<boolean> {
  const { data: purchase } = await admin.from("purchases").select("id")
    .eq("user_id", userId).eq("category_id", categoryId).eq("status", "completed").maybeSingle();
  if (purchase) return true;
  const { data: deck } = await admin.from("categories").select("series_id").eq("id", categoryId).maybeSingle();
  if (!deck?.series_id) return false;
  const { data: series } = await admin.from("series_purchases").select("series_id")
    .eq("user_id", userId).eq("series_id", deck.series_id).maybeSingle();
  return Boolean(series);
}

function withoutCreditDefaults(order: ProductOrder) {
  if (order.product_type !== "credits") return order;
  const rest: Partial<ProductOrder> = { ...order };
  delete rest.product_type;
  return rest;
}

/** Email tamu: dipangkas, huruf kecil, dan bentuknya masuk akal. */
function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}
