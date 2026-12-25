import { useState } from "react";
import { preconnect } from "react-dom";
import { Link } from "react-router-dom";
import { Dialog } from "@base-ui/react/dialog";
import { Check, Loader2, ShieldCheck, X } from "lucide-react";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { PaymentMethodPicker } from "@/components/store/payment-method-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { startCheckout, type CheckoutProduct } from "@/lib/checkout";
import { suggestEmail } from "@/lib/email-suggestion";
import { isValidEmail, readGuestEmail, saveGuestEmail } from "@/lib/guest-checkout";
import { readPaymentMethod, savePaymentMethod } from "@/lib/payment-methods";
import { useBackFromPayment } from "@/lib/pending-order";
import { formatIdr } from "@/lib/pricing";
import { shortVolumeName, type PremiumSeries } from "@/lib/premium";
import { useT } from "@/lib/i18n";
import { isInAppBrowser } from "@/lib/in-app-browser";
import { cn } from "@/lib/utils";

/**
 * Lembar bayar: satu-satunya tempat membeli seri. Muncul di atas halaman yang
 * sedang dibuka (soal terkunci, layar selesai, kartu harga), jadi pembeli
 * tidak dipindahkan atau digulir ke mana-mana. Tamu cukup mengisi email;
 * yang sudah masuk tinggal menekan bayar.
 */
export function CheckoutSheet({ series, volumeId, open, signedIn, onClose }: {
  series: PremiumSeries;
  /** Volume yang terpilih saat dibuka; tanpa ini paket lengkap. */
  volumeId: string | null;
  open: boolean;
  signedIn: boolean;
  onClose: () => void;
}) {
  const t = useT();
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/50 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup
          initialFocus={false}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[94dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl bg-white px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-neutral-900 shadow-2xl outline-none transition-transform duration-250 ease-out data-[ending-style]:translate-y-full data-[starting-style]:translate-y-full motion-reduce:transition-none sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:transition-opacity sm:data-[ending-style]:-translate-y-1/2 sm:data-[ending-style]:opacity-0 sm:data-[starting-style]:-translate-y-1/2 sm:data-[starting-style]:opacity-0"
        >
          <Dialog.Close
            aria-label={t.path.close}
            className="absolute right-3 top-3 flex size-10 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100"
          >
            <X className="size-5" />
          </Dialog.Close>
          <CheckoutForm series={series} initialVolumeId={volumeId} signedIn={signedIn} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function CheckoutForm({ series, initialVolumeId, signedIn }: { series: PremiumSeries; initialVolumeId: string | null; signedIn: boolean }) {
  const t = useT();
  const s = t.checkout;
  // Sambungan ke halaman bayar disiapkan selagi pembeli mengisi, supaya terbuka lebih cepat.
  preconnect("https://checkout.doku.com");
  const [volumeId, setVolumeId] = useState(initialVolumeId);
  const [choosing, setChoosing] = useState(initialVolumeId !== null);
  const [email, setEmail] = useState(() => readGuestEmail() ?? "");
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [method, setMethod] = useState(readPaymentMethod);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Tombol Kembali dari halaman bayar memulihkan halaman ini apa adanya,
  // termasuk tombol yang masih "membuka pembayaran".
  useBackFromPayment(() => setBusy(false));

  const forSale = series.volumes.filter((item) => !item.isFree && !item.owned && item.priceIdr > 0);
  const volume = forSale.find((item) => item.id === volumeId) ?? null;
  const total = series.volumes.reduce((sum, item) => sum + item.cardTotal, 0);
  const separately = forSale.reduce((sum, item) => sum + item.priceIdr, 0);
  const saving = forSale.length === series.volumes.length ? separately - series.priceIdr : 0;
  const price = volume?.priceIdr ?? series.priceIdr;
  const volumeLabel = (item: (typeof forSale)[number]) => shortVolumeName(series, item).replace(/^Vol\.\s*\d+\s*:\s*/, "");

  async function pay() {
    if (busy) return;
    if (!signedIn && !isValidEmail(email)) {
      setError(t.store.guestInvalidEmail);
      document.getElementById("guest-email")?.focus();
      return;
    }
    if (!method) {
      setError(s.chooseMethod);
      document.querySelector<HTMLInputElement>("#cara-bayar input")?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    if (!signedIn) saveGuestEmail(email);
    const product: CheckoutProduct = volume ? { product: "volume", categoryId: volume.id } : { product: "series", seriesId: series.id };
    const result = await startCheckout(product, { name: volume?.name ?? series.name, priceIdr: price }, {
      guestEmail: signedIn ? undefined : email.trim().toLowerCase(),
      seriesSlug: series.slug,
      method,
    });
    if (result.error) {
      setBusy(false);
      setError(result.error === "already_owned" ? t.premium.alreadyOwned
        : result.error === "payments_unavailable" ? t.premium.paymentsSoon
        : t.premium.buyError);
    }
  }

  const option = (id: string | null, label: string, optionPrice: number, note?: string) => (
    <label
      key={id ?? "series"}
      className={cn("flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm", volumeId === id ? "border-primary bg-primary/5" : "border-neutral-200")}
    >
      <input type="radio" name="paket" className="size-4 shrink-0 accent-primary" checked={volumeId === id} onChange={() => setVolumeId(id)} />
      <span className="min-w-0 flex-1 font-medium leading-snug">
        {label}
        {note && <span className="block text-xs font-normal text-emerald-700">{note}</span>}
      </span>
      <span className="shrink-0 font-semibold tabular-nums">Rp {formatIdr(optionPrice)}</span>
    </label>
  );

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        pay();
      }}
    >
      <div className="space-y-1 pr-10">
        <Dialog.Title className="text-xl font-bold leading-tight">
          {volume ? volumeLabel(volume) : s.title(total, series.hasPath)}
        </Dialog.Title>
        <Dialog.Description className="text-sm text-muted-foreground">{series.name}</Dialog.Description>
      </div>

      <div className="flex flex-wrap items-baseline gap-x-2">
        <p className="text-3xl font-extrabold tabular-nums">Rp {formatIdr(price)}</p>
        <p className="text-sm text-muted-foreground">{s.once}</p>
      </div>

      {choosing ? (
        <fieldset className="space-y-2">
          <legend className="sr-only">{s.choose}</legend>
          {option(null, s.full, series.priceIdr, saving > 0 ? s.saving(formatIdr(saving)) : undefined)}
          {forSale.map((item) => option(item.id, volumeLabel(item), item.priceIdr))}
        </fieldset>
      ) : (
        <ul className="space-y-1.5 text-sm text-neutral-700">
          {(series.hasPath ? s.pathPoints : s.points).map((line) => (
            <li key={line} className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />{line}</li>
          ))}
        </ul>
      )}

      {!signedIn && (
        <div className="space-y-1.5">
          <label htmlFor="guest-email" className="block text-sm font-medium">{s.email}</label>
          <Input
            id="guest-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            enterKeyHint="go"
            value={email}
            onChange={(event) => { setEmail(event.target.value); setSuggestion(null); setError(null); }}
            onBlur={() => setSuggestion(suggestEmail(email))}
            placeholder={t.store.guestEmailPlaceholder}
            aria-invalid={error === t.store.guestInvalidEmail || undefined}
            className="h-12 rounded-xl px-3.5 text-base md:text-base"
            maxLength={254}
          />
          {suggestion ? (
            <button type="button" className="text-left text-sm text-amber-800" onClick={() => { setEmail(suggestion); setSuggestion(null); }}>
              {s.suggest} <span className="font-semibold underline">{suggestion}</span>?
            </button>
          ) : (
            <p className="text-xs text-muted-foreground">{s.emailNote}</p>
          )}
        </div>
      )}

      <PaymentMethodPicker
        value={method}
        invalid={error === s.chooseMethod}
        disabled={busy}
        onChange={(id) => { setMethod(id); savePaymentMethod(id); setError(null); }}
      />

      {error && <p id="checkout-error" role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

      <div className="space-y-2">
        <Button type="submit" size="lg" className="h-13 w-full rounded-full text-base font-semibold" disabled={busy}>
          {busy ? <><Loader2 className="size-5 animate-spin" />{t.store.buying}</> : s.pay(formatIdr(price))}
        </Button>
        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
          <ShieldCheck className="size-4 shrink-0 text-emerald-600" />{s.secure}
        </p>
      </div>

      {!signedIn && !isInAppBrowser() && (
        <div className="space-y-3">
          <p className="flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">{s.or}</p>
          <GoogleSignInButton redirect={`/seri/${series.slug}?beli=${volume?.id ?? "1"}`} disabled={busy} onError={setError} />
        </div>
      )}

      <div className="space-y-2 text-center text-xs text-muted-foreground">
        {!choosing && forSale.length > 1 && (
          <button type="button" className="py-1 text-sm underline hover:text-foreground" onClick={() => setChoosing(true)}>
            {s.single(formatIdr(Math.min(...forSale.map((item) => item.priceIdr))))}
          </button>
        )}
        <p>
          {t.store.guestTerms}{" "}
          <Link to="/syarat" className="underline hover:text-foreground">{t.legal.terms}</Link>
          {" · "}
          <Link to="/refund" className="underline hover:text-foreground">{t.legal.refund}</Link>
        </p>
      </div>
    </form>
  );
}
