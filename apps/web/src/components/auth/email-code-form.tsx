import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n";
import { verifySignInCode } from "@/lib/guest-checkout";

/** Kode angka dari email masuk. Setelah benar, `onDone` dipanggil dengan sesi sudah aktif. */
export function EmailCodeForm({ email, onDone }: { email: string; onDone?: () => void }) {
  const t = useT();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (code.length < 6) {
      setError(t.auth.codeInvalid);
      return;
    }
    setBusy(true);
    setError(null);
    const result = await verifySignInCode(email, code);
    setBusy(false);
    if (result === "ok") onDone?.();
    else setError(result === "invalid" ? t.auth.codeInvalid : t.auth.loginUnreachable);
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-2 text-left">
      <label htmlFor="email-code" className="block text-sm font-medium">{t.auth.codeLabel}</label>
      <div className="flex gap-2">
        <Input
          id="email-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          enterKeyHint="go"
          value={code}
          onChange={(event) => { setCode(event.target.value.replace(/\D/g, "").slice(0, 10)); setError(null); }}
          aria-invalid={error ? true : undefined}
          className="h-12 min-w-0 flex-1 rounded-xl bg-white px-4 text-lg tracking-widest tabular-nums md:text-lg"
        />
        <Button type="submit" size="lg" className="h-12 shrink-0 rounded-full px-6 text-base font-semibold" disabled={busy}>
          {busy ? t.auth.codeChecking : t.auth.codeSubmit}
        </Button>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
