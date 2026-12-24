import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Clock, Loader2, Mail, XCircle } from "lucide-react";
import { EmailCodeForm } from "@/components/auth/email-code-form";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { invalidateAiAccess } from "@/lib/ai/access-client";
import { trackPurchase } from "@/lib/analytics";
import { isInAppBrowser } from "@/lib/in-app-browser";
import { linkSentFor, markLinkSent, readGuestEmail, sendSignInLink } from "@/lib/guest-checkout";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type OrderState = "checking" | "pending" | "paid" | "failed";
export type OrderInfo = { state: OrderState; orderId?: string; credits?: number; productType?: string; gift?: boolean; guest?: boolean };

type OrderRow = { status?: string; credits?: number; product_type?: string; is_gift?: boolean; guest?: boolean };

/**
 * Baca status pesanan. `order_status` (00017) juga bisa dipakai tamu; kalau
 * migration itu belum jalan, baca tabelnya langsung (hanya untuk pemiliknya).
 */
async function readOrder(orderId: string): Promise<OrderRow | null> {
  const supabase = createClient();
  const viaRpc = await supabase.rpc("order_status", { p_order: orderId });
  if (!viaRpc.error) return (viaRpc.data as OrderRow | null) ?? null;
  // `*`: kolom produk (00011) boleh belum ada.
  const { data } = await supabase.from("credit_orders").select("*").eq("id", orderId).maybeSingle();
  return data ?? null;
}

const POLL_MS = 3000;
const STOP_AFTER_MS = 150_000;
/**
 * Kapan server ikut diminta mengecek ke penyedia pembayaran, dihitung sejak
 * halaman dibuka. DOKU meminta jeda 60 detik setelah pembayaran.
 */
const PROVIDER_CHECKS_MS = [60_000, 90_000, 120_000];

async function checkWithProvider(orderId: string): Promise<void> {
  await fetch("/api/orders/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId }),
  }).catch(() => undefined);
}

/**
 * Status pesanan setelah kembali dari halaman bayar (`?order=<id>`): tanyakan
 * sampai lunas/gagal. Webhook biasanya datang dalam hitungan detik; kalau
 * tidak, server menanyakannya ke penyedia (`/api/orders/check`). Setelah
 * 2,5 menit berhenti bertanya dan biarkan statusnya "menunggu". `refresh`
 * naik sekali saat lunas, supaya halaman memuat ulang saldo/katalog.
 */
export function useOrderStatus(orderId: string | null) {
  const [order, setOrder] = useState<OrderInfo | null>(orderId ? { state: "checking" } : null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (!orderId) return;
    let active = true;
    let openedAt = Date.now();
    let providerChecks = 0;
    let timer: ReturnType<typeof setTimeout>;
    let settled = false;
    // Nomor giliran: pengecekan lama yang masih berjalan tidak menjadwalkan ulang.
    let turn = 0;
    const check = async () => {
      const mine = (turn += 1);
      if (Date.now() - openedAt >= (PROVIDER_CHECKS_MS[providerChecks] ?? Infinity)) {
        providerChecks += 1;
        await checkWithProvider(orderId);
      }
      if (!active || mine !== turn) return;
      const data = await readOrder(orderId);
      if (!active || mine !== turn) return;
      if (data?.status === "paid") {
        settled = true;
        setOrder({ state: "paid", orderId, credits: data.credits, productType: data.product_type ?? "credits", gift: data.is_gift === true, guest: data.guest === true });
        trackPurchase(orderId);
        invalidateAiAccess();
        setRefresh((value) => value + 1);
        return;
      }
      if (data?.status === "failed" || data?.status === "expired") {
        settled = true;
        setOrder({ state: "failed" });
        return;
      }
      setOrder({ state: "pending" });
      if (Date.now() - openedAt < STOP_AFTER_MS) timer = setTimeout(check, POLL_MS);
    };
    // Pembeli biasanya pindah ke aplikasi bank lalu kembali ke sini: tanyakan
    // lagi saat itu juga, juga kalau pengecekan berkalanya sudah berhenti.
    const onVisible = () => {
      if (document.visibilityState !== "visible" || settled) return;
      clearTimeout(timer);
      openedAt = Date.now();
      providerChecks = 0;
      checkWithProvider(orderId).then(() => { if (active && !settled) { clearTimeout(timer); check(); } });
    };
    check();
    document.addEventListener("visibilitychange", onVisible);
    return () => { active = false; clearTimeout(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [orderId]);

  return { order, refresh };
}

/** Pita status pesanan. `creditsLink`: tautan ke halaman Kredit untuk pesanan kredit. */
export function OrderNotice({ state, orderId, credits, productType, gift, guest, creditsLink, returnTo = "/store", resume, onDismiss, failedText }: OrderInfo & {
  creditsLink?: boolean;
  /** Halaman yang dibuka setelah tamu masuk. */
  returnTo?: string;
  /** Halaman bayar yang masih berlaku untuk pesanan yang belum selesai. */
  resume?: string | null;
  onDismiss?: () => void;
  failedText?: string;
}) {
  const { t } = useI18n();
  const s = t.store;
  if (state === "paid" && guest && orderId) return <GuestPaidNotice orderId={orderId} returnTo={returnTo} />;
  if (state === "pending" && resume) return <ResumeNotice url={resume} onDismiss={onDismiss} />;
  const isCredits = !productType || productType === "credits";
  const paidText = !isCredits
    ? gift ? t.premium.orderPaidGift : t.premium.orderPaidPremium
    : s.orderPaid(credits ?? 0);
  const config = {
    checking: { icon: Loader2, text: s.orderChecking, className: "bg-neutral-50 text-neutral-700", spin: true },
    pending: { icon: Clock, text: s.orderPending, className: "bg-amber-50 text-amber-800", spin: false },
    paid: { icon: CheckCircle2, text: paidText, className: "bg-emerald-50 text-emerald-800", spin: false },
    failed: { icon: XCircle, text: failedText ?? s.orderFailed, className: "bg-destructive/10 text-destructive", spin: false },
  }[state];
  const Icon = config.icon;
  return (
    <div role="status" className={cn("flex flex-wrap items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium", config.className)}>
      <Icon className={cn("size-4 shrink-0", config.spin && "animate-spin")} />
      <span>{config.text}</span>
      {creditsLink && state === "paid" && isCredits && (
        <Link to="/kredit" className="underline">{s.seeCredits}</Link>
      )}
    </div>
  );
}

/** Halaman bayar sudah dibuka tapi belum lunas: lanjutkan pesanan yang sama. */
function ResumeNotice({ url, onDismiss }: { url: string; onDismiss?: () => void }) {
  const { t } = useI18n();
  return (
    <div role="status" className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
      <p className="flex items-center gap-2 text-base font-semibold"><Clock className="size-5 shrink-0" />{t.checkout.resumeTitle}</p>
      <p className="leading-relaxed">{t.checkout.resumeBody}</p>
      <div className="flex gap-2">
        <a href={url} className={buttonVariants({ size: "lg", className: "h-11 flex-1 rounded-full" })}>{t.checkout.resume}</a>
        {onDismiss && (
          <Button type="button" size="lg" variant="ghost" className="h-11 rounded-full" onClick={onDismiss}>{t.path.close}</Button>
        )}
      </div>
    </div>
  );
}

/**
 * Pesanan tamu lunas: ajak masuk dengan Google memakai email pembeli (yang
 * diisi di perangkat ini). Link masuk juga dikirim otomatis sekali ke email
 * itu sebagai cadangan, dan bisa dikirim ulang. Begitu masuk,
 * `claim_guest_orders` membuka paketnya.
 */
function GuestPaidNotice({ orderId, returnTo }: { orderId: string; returnTo: string }) {
  const s = useI18n().t.store;
  const [email] = useState(readGuestEmail);
  const [googleError, setGoogleError] = useState("");
  const [inApp] = useState(() => isInAppBrowser());
  const [sending, setSending] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  async function send() {
    if (!email) return;
    setSending("sending");
    const ok = await sendSignInLink(email, returnTo);
    if (ok) markLinkSent(orderId);
    setSending(ok ? "sent" : "failed");
  }

  useEffect(() => {
    if (!email || linkSentFor(orderId)) return;
    let active = true;
    markLinkSent(orderId);
    sendSignInLink(email, returnTo).then((ok) => { if (active && !ok) setSending("failed"); });
    return () => { active = false; };
  }, [email, orderId, returnTo]);

  return (
    <div role="status" className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
      <p className="flex items-center gap-2 text-base font-semibold"><CheckCircle2 className="size-5 shrink-0" />{s.guestPaidTitle}</p>
      <p className="leading-relaxed">{!email ? s.guestPaidNoEmail : inApp ? s.guestPaidInApp(email) : s.guestPaidBody(email)}</p>
      {email && <EmailCodeForm email={email} />}
      {(!inApp || !email) && <GoogleSignInButton redirect={returnTo} loginHint={email ?? undefined} onError={setGoogleError} />}
      {googleError && <p role="alert" className="text-xs text-destructive">{googleError}</p>}
      {email && (
        <p className="flex gap-2 text-xs leading-relaxed">
          <Mail className="mt-0.5 size-4 shrink-0" />
          <span>
            {s.guestLinkBackup}{" "}
            <button type="button" className="font-medium underline disabled:opacity-50" disabled={sending === "sending"} onClick={send}>
              {s.guestResend}
            </button>
          </span>
        </p>
      )}
      {sending === "sent" && <p className="text-xs">{s.guestResent}</p>}
      {sending === "failed" && <p className="text-xs text-destructive">{s.guestResendFailed}</p>}
    </div>
  );
}
