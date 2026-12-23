import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { takeSignupRedirect } from "@/lib/oauth";
import { safePath } from "@/lib/safe-path";
import { createClient } from "@/lib/supabase/client";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Tujuan link masuk di email: `/konfirmasi#token_hash={{ .TokenHash }}`.
 *
 * Link di email memakai domain sendiri, bukan supabase.co. Token baru dipakai
 * saat tombol ditekan, karena pemindai email membuka setiap link lebih dulu dan
 * token hanya berlaku sekali. Token ada di fragment supaya tidak terkirim ke
 * server atau analitik. Tidak seperti `/callback`, link ini bisa dibuka di
 * browser lain.
 */
export default function ConfirmLinkPage() {
  const t = useT();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const tokenHash = new URLSearchParams(hash.slice(1)).get("token_hash");
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<"invalid" | "unreachable" | null>(null);
  const invalid = !tokenHash || failure === "invalid";

  async function signIn() {
    if (!tokenHash || pending) return;
    setPending(true);
    setFailure(null);
    try {
      // "email" berlaku untuk link masuk akun lama maupun akun baru.
      const { error } = await createClient().auth.verifyOtp({ token_hash: tokenHash, type: "email" });
      if (!error) {
        navigate(safePath(takeSignupRedirect()), { replace: true });
        return;
      }
      setFailure(isAuthRetryableFetchError(error) ? "unreachable" : "invalid");
    } catch {
      setFailure("unreachable");
    }
    setPending(false);
  }

  return (
    <Card className="gap-6 rounded-3xl py-8 shadow-xl">
      <CardHeader className="px-6 text-center sm:px-8">
        <img src="/icon.svg" alt="FlipCard" width={64} height={64} className="mx-auto mb-3 size-16" />
        <CardTitle className="text-2xl font-bold tracking-tight">{invalid ? t.auth.linkInvalidTitle : t.auth.loginTitle}</CardTitle>
        <CardDescription className="text-balance" role={invalid ? "alert" : undefined}>
          {invalid ? t.auth.linkInvalidBody : t.auth.confirmLinkBody}
        </CardDescription>
      </CardHeader>
      <CardContent className="px-6 sm:px-8">
        {failure === "unreachable" && (
          <div role="alert" className="mb-4 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {t.auth.loginUnreachable}
          </div>
        )}
        {invalid ? (
          <Link to="/login" className={cn(buttonVariants({ size: "lg" }), "h-12 w-full rounded-full text-base font-semibold")}>
            {t.auth.backToLogin}
          </Link>
        ) : (
          <Button type="button" size="lg" className="h-12 w-full rounded-full text-base font-semibold" disabled={pending} onClick={signIn}>
            {pending ? t.auth.finishing : t.auth.confirmLinkButton}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
