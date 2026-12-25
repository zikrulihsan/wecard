import { PAYMENT_METHODS, type PaymentMethod, type PaymentMethodId } from "@/lib/payment-methods";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Pilihan cara bayar di lembar bayar. Radio asli, jadi bisa dipakai dengan papan ketik dan pembaca layar. */
export function PaymentMethodPicker({ value, invalid, disabled, onChange }: {
  value: PaymentMethodId | null;
  invalid: boolean;
  disabled: boolean;
  onChange: (id: PaymentMethodId) => void;
}) {
  const s = useT().checkout;
  const inGroup = (group: PaymentMethod["group"]) => PAYMENT_METHODS.filter((method) => method.group === group);

  const tile = (method: PaymentMethod, label: string, note?: string) => (
    <label
      key={method.id}
      className={cn(
        "relative flex min-h-11 cursor-pointer flex-col items-center justify-center rounded-xl border px-2 py-2 text-center text-sm font-medium leading-tight has-focus-visible:ring-2 has-focus-visible:ring-ring",
        value === method.id ? "border-primary bg-primary/5 ring-1 ring-primary" : invalid ? "border-destructive/50" : "border-neutral-200",
      )}
    >
      <input
        type="radio"
        name="cara-bayar"
        value={method.id}
        className="sr-only"
        checked={value === method.id}
        disabled={disabled}
        onChange={() => onChange(method.id)}
      />
      {label}
      {note && <span className="mt-0.5 text-xs font-normal text-muted-foreground">{note}</span>}
    </label>
  );

  return (
    <fieldset id="cara-bayar" className="relative space-y-3" aria-describedby={invalid ? "checkout-error" : undefined}>
      <legend className="mb-2 text-sm font-medium">{s.payWith}</legend>
      {inGroup("qris").map((method) => tile(method, method.name ?? method.id, s.qrisNote))}
      <div className="space-y-1.5">
        <p className="text-xs text-muted-foreground">{s.bankTransfer}</p>
        <div className="grid grid-cols-3 gap-2">{inGroup("bank").map((method) => tile(method, method.name ?? method.id))}</div>
        {inGroup("otherBank").map((method) => tile(method, s.otherBank, s.otherBankNote))}
      </div>
      <div className="space-y-1.5">
        <p className="text-xs text-muted-foreground">{s.minimarket}</p>
        <div className="grid grid-cols-2 gap-2">{inGroup("store").map((method) => tile(method, method.name ?? method.id))}</div>
      </div>
    </fieldset>
  );
}
