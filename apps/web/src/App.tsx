import { Navigate, Outlet, Route, Routes, useLocation, useParams } from "react-router-dom";
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { AnalyticsTracker } from "@/components/analytics-tracker";
import { MotionProvider } from "@/components/motion-provider";
import { BottomNav } from "@/components/nav/bottom-nav";
import { CardLoader } from "@/components/ui/card-loader";
import { LoadError } from "@/components/ui/load-error";
import { ErrorBoundary } from "@/components/error-boundary";
import { createClient, hasStoredSession } from "@/lib/supabase/client";
import { LanguageOverride, useDocumentLanguage, useT } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { claimShareReferral } from "@/lib/share/api";
import { takeReferral } from "@/lib/share/local";
import { useSignedIn } from "@/lib/supabase/use-signed-in";
import { claimGuestOrders } from "@/lib/guest-checkout";
import { clearCaches } from "@/lib/cache";
import { prefetchSeriesCovers } from "@/lib/series-covers";
import HomePage from "@/pages/home";

const loadCreate = () => import("@/pages/create");
const loadPlay = () => import("@/pages/play");
const loadSession = () => import("@/pages/session");
const loadProfile = () => import("@/pages/profile");
const loadStore = () => import("@/pages/store");
const loadCredits = () => import("@/pages/credits");

const LoginPage = lazy(() => import("@/pages/login"));
const RegisterPage = lazy(() => import("@/pages/register"));
const LandingPage = lazy(() => import("@/pages/landing"));
const CreatePage = lazy(loadCreate);
const DeckReviewPage = lazy(() => import("@/pages/deck-review"));
const PlayPage = lazy(loadPlay);
const SessionPage = lazy(loadSession);
const TryDeckPage = lazy(() => import("./pages/try-deck"));
const ProfilePage = lazy(loadProfile);
const StorePage = lazy(loadStore);
const CreditsPage = lazy(loadCredits);
const NotFound = lazy(() => import("@/pages/not-found"));
const CallbackPage = lazy(() => import("@/pages/callback"));
const ConfirmLinkPage = lazy(() => import("@/pages/confirm-link"));
const SharedPlayPage = lazy(() => import("@/pages/shared-play"));
const SeriesPage = lazy(() => import("@/pages/series"));
const CpnsSamplesPage = lazy(() => import("@/pages/cpns-samples"));
const CpnsReviewPage = lazy(() => import("@/pages/cpns-review"));
const RedeemPage = lazy(() => import("@/pages/redeem"));
const LegalPage = lazy(() => import("@/pages/legal"));
const ThemeLandingPage = lazy(() => import("@/pages/theme-landing"));

/**
 * Halaman tab bawah dan alur main diunduh di belakang layar begitu aplikasi
 * menganggur, supaya pindah tab tidak menampilkan "Membuka halaman" dulu.
 */
function usePrefetchAppPages() {
  useEffect(() => {
    const prefetch = () => {
      for (const load of [loadPlay, loadSession, loadCreate, loadProfile, loadStore]) {
        load().catch(() => {});
      }
    };
    if ("requestIdleCallback" in window) {
      const handle = window.requestIdleCallback(prefetch, { timeout: 3000 });
      return () => window.cancelIdleCallback(handle);
    }
    const timer = setTimeout(prefetch, 1500);
    return () => clearTimeout(timer);
  }, []);
}

function HomeOrCallback() {
  const { search } = useLocation();
  return new URLSearchParams(search).has("code")
    ? <Navigate to={`/callback${search}`} replace />
    : <HomePage />;
}

/** Alamat beranda yang lama. Parameternya (mis. utm_*) ikut terbawa. */
function HomeRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/${search}`} replace />;
}

function RequireAuth() {
  const t = useT();
  const location = useLocation();
  // Sesi tersimpan di perangkat → halaman langsung dirender (datanya ikut
  // menunggu sesi di dalam klien Supabase), bukan menunggu "Memeriksa sesi"
  // dulu lalu baru mengunduh halaman. Kalau ternyata sesinya tidak berlaku,
  // pemain tetap diarahkan ke /login.
  const [authenticated, setAuthenticated] = useState<boolean | null>(() => (hasStoredSession() ? true : null));
  const [supabase] = useState(() => {
    try { return createClient(); } catch { return null; }
  });

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setAuthenticated(Boolean(data.session));
    }).catch(() => {
      if (active) setAuthenticated(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setAuthenticated(Boolean(session));
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, [supabase]);

  if (!supabase) {
    return <div className="mx-auto max-w-screen-sm px-4 py-8"><LoadError title={t.app.loginUnavailableTitle} description={t.app.loginUnavailableDescription} onRetry={() => window.location.reload()} /></div>;
  }
  if (authenticated === null) {
    return <div className="mx-auto max-w-screen-sm px-4 py-8"><CardLoader label={t.app.checkingSession} /></div>;
  }
  if (!authenticated) {
    const destination = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(destination)}`} replace />;
  }
  return <Outlet />;
}

/**
 * Pemain yang daftar dari ajakan di akhir link main membawa token link-nya.
 * Begitu masuk, catat sekali (metrik pemain → pembuat). Tidak memblokir apa
 * pun: gagal dicatat ya sudah.
 */
function useClaimReferral(signedIn: boolean | null) {
  useEffect(() => {
    // Tamu belum punya akun: token disimpan sampai ia masuk.
    if (!signedIn) return;
    const token = takeReferral();
    if (token) claimShareReferral(token).catch((error) => console.error("[share] gagal mencatat referral", error));
  }, [signedIn]);
}

/**
 * Pesanan yang dibayar sebagai tamu (00017) dipindahkan ke akun begitu
 * pemilik emailnya masuk, di halaman mana pun. Kalau ada yang diambil,
 * halaman dimuat ulang supaya deck yang baru terbuka langsung tampil.
 */
function GuestOrderClaimer() {
  const signedIn = useSignedIn();
  const { pathname } = useLocation();
  const claimed = useRef(false);
  useEffect(() => {
    // Jangan di /callback dan /konfirmasi: memuat ulang di sana memakai ulang
    // kode masuk.
    if (!signedIn || claimed.current || pathname === "/callback" || pathname === "/konfirmasi") return;
    claimed.current = true;
    claimGuestOrders().then((count) => {
      if (count > 0) {
        clearCaches();
        window.location.reload();
      }
    });
  }, [signedIn, pathname]);
  return null;
}

function AppLayout() {
  const signedIn = useSignedIn();
  useClaimReferral(signedIn);
  usePrefetchAppPages();
  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1 pb-bottom-nav"><Outlet /></main>
      <BottomNav />
    </div>
  );
}

/** Seri yang pemain dan soalnya Indonesia saja; teks aplikasinya dikunci ke bahasa Indonesia. */
const INDONESIAN_SERIES = new Set(["latihan-skd-cpns", "sirah-nabawiyah"]);

/** Daftar level kini ada di halaman detail seri; tautan lama tetap jalan (?topik&main ikut). */
function PathRedirect() {
  const { slug = "" } = useParams();
  const { search } = useLocation();
  return <Navigate to={`/seri/${slug}${search}`} replace />;
}

function IndonesianOnly() {
  return <LanguageOverride language="id"><Outlet /></LanguageOverride>;
}

function IndonesianSeries({ children }: { children: ReactNode }) {
  const { slug = "" } = useParams();
  return INDONESIAN_SERIES.has(slug) ? <LanguageOverride language="id">{children}</LanguageOverride> : <>{children}</>;
}

function AuthLayout() {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center bg-gradient-to-br from-pink-50 via-rose-50 to-orange-50 px-4 py-16 sm:px-6">
      <LanguageSwitcher className="absolute top-4 right-4" />
      <div className="w-full max-w-md"><Outlet /></div>
    </div>
  );
}

export default function App() {
  const t = useT();
  const { pathname } = useLocation();
  useDocumentLanguage();
  useEffect(prefetchSeriesCovers, []);
  return (
    <MotionProvider>
      <AnalyticsTracker />
      <GuestOrderClaimer />
      <ErrorBoundary resetKey={pathname} title={t.app.crashTitle} description={t.app.crashDescription}>
      <Suspense fallback={<div className="mx-auto max-w-screen-sm px-4 py-8"><CardLoader label={t.app.openingPage} /></div>}>
      <Routes>
        {/* Halaman promosi untuk tautan iklan dan media sosial. */}
        <Route path="/mulai" element={<LandingPage />} />
        <Route path="/home" element={<HomeRedirect />} />
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/konfirmasi" element={<ConfirmLinkPage />} />
        </Route>
        <Route path="/callback" element={<CallbackPage />} />
        {/* Coba gratis = langsung masuk aplikasi sebagai tamu. */}
        <Route path="/coba" element={<HomeRedirect />} />
        <Route path="/coba/:deckSlug" element={<TryDeckPage />} />
        <Route path="/main/:token" element={<SharedPlayPage />} />
        <Route path="/seri/:slug" element={<IndonesianSeries><SeriesPage /></IndonesianSeries>} />
        <Route element={<IndonesianOnly />}>
          {/* Jalur level dan halaman soal hanya ada untuk CPNS: selalu bahasa Indonesia. */}
          <Route path="/seri/:slug/jalur" element={<PathRedirect />} />
          <Route path="/seri/:slug/contoh-soal" element={<CpnsSamplesPage />} />
          <Route path="/seri/:slug/pratinjau-soal" element={<CpnsReviewPage />} />
        </Route>
        <Route path="/syarat" element={<LegalPage doc="syarat" />} />
        <Route path="/privasi" element={<LegalPage doc="privasi" />} />
        <Route path="/refund" element={<LegalPage doc="refund" />} />
        {/* Landing tema. Tambah tema baru di sini dan di lib/themes/meta.ts. */}
        <Route path="/cpns" element={<LanguageOverride language="id"><ThemeLandingPage slug="cpns" /></LanguageOverride>} />
        {/* Layar main memenuhi layar, tanpa bottom nav (seperti jalur level). */}
        <Route path="/play/:deckId/session" element={<SessionPage />} />
        <Route element={<AppLayout />}>
          {/* Mode tamu: beranda, deck gratis, dan toko bisa dibuka tanpa
              login. Login baru diminta saat membeli, bikin deck AI, atau
              membuka halaman akun. */}
          <Route path="/" element={<HomeOrCallback />} />
          <Route path="/store" element={<StorePage />} />
          <Route path="/play/:deckId" element={<PlayPage />} />
          <Route element={<RequireAuth />}>
            <Route path="/create" element={<CreatePage />} />
            <Route path="/create/:deckId" element={<DeckReviewPage />} />
            <Route path="/kredit" element={<CreditsPage />} />
            <Route path="/hadiah/:code" element={<RedeemPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
      </ErrorBoundary>
    </MotionProvider>
  );
}
