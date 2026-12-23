import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { startCheckout, type CheckoutProduct } from "@/lib/checkout";
import { isValidEmail, readGuestEmail, saveGuestEmail } from "@/lib/guest-checkout";
import { formatIdr } from "@/lib/pricing";
import { useT } from "@/lib/i18n";

/**
 * Beli tanpa akun: isi email, lalu ke halaman bayar, lalu masuk dengan email
 * itu. Yang mau memastikan emailnya benar bisa masuk dengan Google dulu.
 */
export function GuestCheckout({ product, name, priceIdr }: { product: CheckoutProduct; name: string; priceIdr: number }) {
  const t = useT();
  const s = t.store;
  const { pathname } = useLocation();
  const [email, setEmail] = useState(() => readGuestEmail() ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay() {
    if (!isValidEmail(email)) {
      setError(s.guestInvalidEmail);
      return;
    }
    setBusy(true);
    setError(null);
    saveGuestEmail(email);
    const result = await startCheckout(product, { name, priceIdr }, email.trim().toLowerCase());
    if (result.error) {
      setBusy(false);
      setError(result.error === "payments_unavailable" ? t.premium.paymentsSoon : t.premium.buyError);
    }
  }

  return (
    <form
      className="space-y-3 rounded-2xl bg-neutral-50 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        pay();
      }}
    >
      <label htmlFor="guest-email" className="block text-sm font-medium">{s.guestEmailLabel}</label>
      <Input
        id="guest-email"
        type="email"
        inputMode="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder={s.guestEmailPlaceholder}
        className="h-11 bg-white"
        maxLength={254}
      />
      <p className="text-xs leading-relaxed text-muted-foreground">{s.guestNote}</p>
      <Button type="submit" size="lg" className="w-full rounded-full" disabled={busy}>
        {busy ? <><Loader2 className="size-4 animate-spin" />{s.buying}</> : s.guestPay(formatIdr(priceIdr))}
      </Button>
      {error && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
      <p className="text-xs text-muted-foreground">
        {s.guestTerms}{" "}
        <Link to="/syarat" className="underline hover:text-foreground">{t.legal.terms}</Link>
        {" · "}
        <Link to="/refund" className="underline hover:text-foreground">{t.legal.refund}</Link>
      </p>
      <div className="space-y-2 border-t border-border pt-4">
        <p className="text-xs text-muted-foreground">{s.guestGoogleFirst}</p>
        <GoogleSignInButton redirect={pathname} disabled={busy} onError={setError} />
      </div>
    </form>
  );
}
