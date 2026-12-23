import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { MailCheck } from "lucide-react";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sendSignInLink } from "@/lib/guest-checkout";
import { useT } from "@/lib/i18n";
import { DEFAULT_REDIRECT, safePath } from "@/lib/safe-path";

/**
 * Halaman masuk dan daftar: Google sebagai pilihan utama, link sekali pakai
 * lewat email sebagai cadangan. Tidak ada password; akun lama yang dibuat
 * dengan password terbuka lewat email yang sama.
 */
export function AuthCard({ mode }: { mode: "login" | "register" }) {
  const t = useT();
  const [searchParams] = useSearchParams();
  // Batasi tujuan setelah masuk ke path aplikasi ini.
  const redirect = safePath(searchParams.get("redirect"));
  const callbackFailed = searchParams.has("error");
  const isLogin = mode === "login";
  const otherPage = isLogin ? "/register" : "/login";
  const otherHref = redirect === DEFAULT_REDIRECT ? otherPage : `${otherPage}?redirect=${encodeURIComponent(redirect)}`;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Diturunkan saat render (bukan disimpan di state) supaya ikut bahasa aktif.
  const [callbackErrorDismissed, setCallbackErrorDismissed] = useState(false);
  const shownError = error || (callbackFailed && !callbackErrorDismissed ? t.auth.oauthFailed : null);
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
      if (await sendSignInLink(email, { redirect, name: isLogin ? undefined : name })) setSent(true);
      else setError(t.auth.linkFailed);
    } catch {
      setError(t.auth.loginUnreachable);
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <Card className="border-none shadow-xl">
        <CardHeader className="text-center" role="status">
          <MailCheck aria-hidden="true" className="mx-auto mb-2 size-10 text-primary" />
          <CardTitle className="text-2xl">{t.auth.checkEmailTitle}</CardTitle>
          <CardDescription>
            {t.auth.checkEmailLead} <strong className="wrap-break-word">{email}</strong>
            {t.auth.checkEmailRest}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="outline" size="lg" className="h-11 w-full" onClick={() => setSent(false)}>
            {t.auth.changeEmail}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-none shadow-xl">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">{isLogin ? t.auth.loginTitle : t.auth.registerTitle}</CardTitle>
        <CardDescription>{isLogin ? t.auth.loginSubtitle : t.auth.registerSubtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        {shownError && (
          <div role="alert" className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {shownError}
          </div>
        )}
        <GoogleSignInButton redirect={redirect} disabled={sending} onError={showError} />
        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          {t.auth.orEmail}
          <span className="h-px flex-1 bg-border" />
        </div>
        <form onSubmit={onSubmit} className="space-y-4">
          {!isLogin && (
            <div className="space-y-2">
              <Label htmlFor="name">{t.auth.name}</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoComplete="name"
                placeholder={t.auth.namePlaceholder}
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="email">{t.auth.email}</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
          <Button type="submit" variant="outline" size="lg" className="h-11 w-full" disabled={sending}>
            {sending ? t.auth.sendingLink : t.auth.sendLink}
          </Button>
          <p className="text-center text-xs text-muted-foreground">{t.auth.linkHint}</p>
        </form>
        {/* Di halaman masuk juga: email atau akun Google baru langsung dibuatkan akun. */}
        <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
          {t.legal.registerConsentBefore}
          <Link to="/syarat" className="underline hover:text-foreground">{t.legal.terms}</Link>
          {t.legal.registerConsentAnd}
          <Link to="/privasi" className="underline hover:text-foreground">{t.legal.privacy}</Link>
          {t.legal.registerConsentAfter}
        </p>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {isLogin ? t.auth.noAccount : t.auth.haveAccount}{" "}
          <Link to={otherHref} className="font-medium text-primary hover:underline">
            {isLogin ? t.auth.registerHere : t.auth.loginHere}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
