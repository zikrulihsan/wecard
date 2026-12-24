import { Link } from "react-router-dom";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { buttonVariants } from "@/components/ui/button";
import { useSignedIn } from "@/lib/supabase/use-signed-in";
import { useT } from "@/lib/i18n";

/**
 * Kepala beranda — tidak menunggu data apa pun, jadi tampil langsung selagi
 * daftar deck dimuat.
 */
export function HomeHeader() {
  const t = useT();
  const signedIn = useSignedIn();
  return (
    <header className="mb-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-lg font-extrabold tracking-tight">Flip<span className="text-pink-600">Card</span></p>
        <LanguageSwitcher />
      </div>
      <div>
        <h1 className="text-3xl font-bold">{t.home.title}</h1>
        <p className="text-muted-foreground mt-1">{signedIn === false ? t.home.guestSubtitle : t.home.subtitle}</p>
      </div>
    </header>
  );
}

/** Ajakan masuk yang ringan untuk tamu: deck gratis tetap bisa dimainkan tanpa akun. */
export function GuestInvite() {
  const t = useT();
  if (useSignedIn() !== false) return null;
  return (
    <div className="mb-8 flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
      <p className="min-w-0 flex-1 text-sm text-muted-foreground">{t.home.guestBody}</p>
      <div className="flex gap-2">
        <Link to="/login?redirect=%2F" className={buttonVariants({ variant: "outline", className: "rounded-full" })}>{t.home.guestLogin}</Link>
        <Link to="/register?redirect=%2F" className={buttonVariants({ className: "rounded-full" })}>{t.home.guestRegister}</Link>
      </div>
    </div>
  );
}
