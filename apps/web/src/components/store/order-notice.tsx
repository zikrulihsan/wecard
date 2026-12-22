import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { invalidateAiAccess } from "@/lib/ai/access-client";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type OrderState = "checking" | "pending" | "paid" | "failed";
export type OrderInfo = { state: OrderState; credits?: number; productType?: string; gift?: boolean };

/**
 * Status pesanan setelah kembali dari Midtrans (`?order=<id>`): tanyakan
 * sampai lunas/gagal. Webhook biasanya datang dalam hitungan detik; setelah
 * ±2 menit berhenti bertanya dan biarkan statusnya "menunggu". `refresh`
 * naik sekali saat lunas, supaya halaman memuat ulang saldo/katalog.
 */
export function useOrderStatus(orderId: string | null) {
  const [order, setOrder] = useState<OrderInfo | null>(orderId ? { state: "checking" } : null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (!orderId) return;
    let active = true;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout>;
    const check = async () => {
      // `*`: kolom produk (00011) boleh belum ada.
      const { data } = await createClient().from("credit_orders")
        .select("*").eq("id", orderId).maybeSingle();
      if (!active) return;
      if (data?.status === "paid") {
        setOrder({ state: "paid", credits: data.credits, productType: data.product_type ?? "credits", gift: data.is_gift === true });
        invalidateAiAccess();
        setRefresh((value) => value + 1);
        return;
      }
      if (data?.status === "failed" || data?.status === "expired") {
        setOrder({ state: "failed" });
        return;
      }
      setOrder({ state: "pending" });
      attempts += 1;
      if (attempts < 40) timer = setTimeout(check, 3000);
    };
    check();
    return () => { active = false; clearTimeout(timer); };
  }, [orderId]);

  return { order, refresh };
}

/** Pita status pesanan. `creditsLink`: tautan ke halaman Kredit untuk pesanan kredit. */
export function OrderNotice({ state, credits, productType, gift, creditsLink }: OrderInfo & { creditsLink?: boolean }) {
  const { t } = useI18n();
  const s = t.store;
  const isCredits = !productType || productType === "credits";
  const paidText = !isCredits
    ? gift ? t.premium.orderPaidGift : t.premium.orderPaidPremium
    : s.orderPaid(credits ?? 0);
  const config = {
    checking: { icon: Loader2, text: s.orderChecking, className: "bg-neutral-50 text-neutral-700", spin: true },
    pending: { icon: Clock, text: s.orderPending, className: "bg-amber-50 text-amber-800", spin: false },
    paid: { icon: CheckCircle2, text: paidText, className: "bg-emerald-50 text-emerald-800", spin: false },
    failed: { icon: XCircle, text: s.orderFailed, className: "bg-destructive/10 text-destructive", spin: false },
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
