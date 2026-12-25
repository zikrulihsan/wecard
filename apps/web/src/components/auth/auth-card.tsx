import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { MailCheck } from "lucide-react";
import { EmailCodeForm } from "@/components/auth/email-code-form";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sendSignInLink } from "@/lib/guest-checkout";
import { useT } from "@/lib/i18n";
import { takeSignupRedirect } from "@/lib/oauth";
import { safePath } from "@/lib/safe-path";

/**
 * Halaman masuk dan daftar: lewat Google saja. Formulir link email tersembunyi
 * di balik satu tautan, untuk pembeli tamu yang membayar dengan email yang
 * bukan akun Google; tanpa itu paket yang sudah dibayar tidak bisa dibuka lagi
 * dari perangkat lain.
 */
export function AuthCard({ mode }: { mode: "login" | "register" }) {
  const t = useT();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Batasi tujuan setelah masuk ke path aplikasi ini.
  const redirect = safePath(searchParams.get("redirect"));
  const callbackFailed = searchParams.has("error");
  const isLogin = mode === "login";

  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Diturunkan saat render (bukan disimpan di state) supaya ikut bahasa aktif.
  const [callbackErrorDismissed, setCallbackErrorDismissed] = useState(false);
  const shownError = error || (callbackFailed && !callbackErrorDismissed ? t.auth.oauthFailed : null);
  const [emailOpen, setEmailOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  function showError(message: string | null) {
    setCallbackErrorDismissed(true);
    setError(message);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    showError(null);
    setSending(true);
    try {
      if (await sendSignInLink(email, redirect)) setSent(true);
      else setError(t.auth.linkFailed);
    } catch {
      setError(t.auth.loginUnreachable);
    } finally {
      setSending(false);
    }
  }

  function onSignedIn() {
    takeSignupRedirect();
    navigate(redirect, { replace: true });
  }

  if (sent) {
    return (
      <Card className="gap-6 rounded-3xl py-8 shadow-xl">
        <CardHeader className="px-6 text-center sm:px-8" role="status">
          <MailCheck aria-hidden="true" className="mx-auto mb-2 size-10 text-primary" />
          <CardTitle className="text-2xl font-bold tracking-tight">{t.auth.checkEmailTitle}</CardTitle>
          <CardDescription>
            {t.auth.checkEmailLead} <strong className="wrap-break-word">{email}</strong>
            {t.auth.checkEmailRest}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 px-6 sm:px-8">
          <EmailCodeForm email={email} onDone={onSignedIn} />
          <Button type="button" variant="outline" size="lg" className="h-12 w-full rounded-full text-base font-semibold" onClick={() => setSent(false)}>
            {t.auth.changeEmail}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="gap-6 rounded-3xl py-8 shadow-xl">
      <CardHeader className="px-6 text-center sm:px-8">
        <Link to="/" className="mx-auto mb-3 rounded-2xl">
          <img src="/icon.svg" alt="FlipCard" width={64} height={64} className="size-16" />
        </Link>
        <CardTitle className="text-2xl font-bold tracking-tight">{isLogin ? t.auth.loginTitle : t.auth.registerTitle}</CardTitle>
        <CardDescription className="text-balance">{isLogin ? t.auth.loginSubtitle : t.auth.registerSubtitle}</CardDescription>
      </CardHeader>
      <CardContent className="px-6 sm:px-8">
        {shownError && (
          <div role="alert" className="mb-4 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {shownError}
          </div>
        )}
        <GoogleSignInButton redirect={redirect} disabled={sending} onError={showError} />
        <p className="mt-4 text-balance text-center text-xs leading-relaxed text-muted-foreground">
          {t.legal.registerConsentBefore}
          <Link to="/syarat" className="underline hover:text-foreground">{t.legal.terms}</Link>
          {t.legal.registerConsentAnd}
          <Link to="/privasi" className="underline hover:text-foreground">{t.legal.privacy}</Link>
          {t.legal.registerConsentAfter}
        </p>
        {emailOpen ? (
          <form onSubmit={onSubmit} className="mt-6 space-y-3 border-t border-border pt-5">
            <Label htmlFor="email">{t.auth.paidEmail}</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
              autoComplete="email"
              className="h-12 rounded-xl px-4"
            />
            <Button type="submit" variant="outline" size="lg" className="h-12 w-full rounded-full text-base font-semibold" disabled={sending}>
              {sending ? t.auth.sendingLink : t.auth.sendLink}
            </Button>
          </form>
        ) : (
          <button
            type="button"
            className="mt-3 block w-full py-2 text-center text-xs text-muted-foreground underline hover:text-foreground"
            onClick={() => setEmailOpen(true)}
          >
            {t.auth.paidWithOtherEmail}
          </button>
        )}
      </CardContent>
    </Card>
  );
}
