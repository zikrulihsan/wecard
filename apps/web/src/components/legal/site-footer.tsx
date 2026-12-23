import { Link } from "react-router-dom";
import { BUSINESS, supportMailto, supportWhatsappLabel, supportWhatsappUrl } from "@/lib/business";
import { useT } from "@/lib/i18n";

/**
 * Footer publik: tautan kebijakan dan kontak bantuan. Dipakai di landing dan
 * halaman kebijakan — penyedia pembayaran memeriksa keduanya ada di situs.
 */
export function SiteFooter() {
  const t = useT();
  return (
    <footer className="space-y-3 px-6 py-8 text-center text-sm text-neutral-500">
      <LegalLinks />
      <SupportContact className="justify-center" />
      <p>{t.landing.footer(new Date().getFullYear())}</p>
      <p className="text-xs">{t.legal.operatedBy(BUSINESS.legalName)}</p>
    </footer>
  );
}

/** Tautan ke halaman Syarat, Privasi, dan Refund. */
export function LegalLinks() {
  const t = useT();
  return (
    <nav aria-label={t.legal.footerNav} className="flex flex-wrap justify-center gap-x-4 gap-y-1">
      <Link to="/syarat" className="hover:text-neutral-800 hover:underline">{t.legal.terms}</Link>
      <Link to="/privasi" className="hover:text-neutral-800 hover:underline">{t.legal.privacy}</Link>
      <Link to="/refund" className="hover:text-neutral-800 hover:underline">{t.legal.refund}</Link>
    </nav>
  );
}

/** Baris kontak bantuan (email dan WhatsApp), juga dipakai di halaman Toko. */
export function SupportContact({ className = "" }: { className?: string }) {
  const t = useT();
  const mail = supportMailto();
  const whatsapp = supportWhatsappUrl();
  return (
    <p className={`flex flex-wrap items-center gap-x-3 gap-y-1 ${className}`}>
      <span>{t.legal.contact}</span>
      {mail
        ? <a href={mail} className="font-medium text-neutral-700 hover:underline">{BUSINESS.supportEmail}</a>
        : <span>{BUSINESS.supportEmail}</span>}
      {BUSINESS.supportWhatsapp && (whatsapp
        ? <a href={whatsapp} target="_blank" rel="noreferrer" className="font-medium text-neutral-700 hover:underline">WhatsApp {supportWhatsappLabel()}</a>
        : <span>WhatsApp {supportWhatsappLabel()}</span>)}
    </p>
  );
}
