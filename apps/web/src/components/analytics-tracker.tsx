import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { setAnalyticsPage, track } from "@/lib/analytics";
import { createClient } from "@/lib/supabase/client";

/** Rute yang hanya mengalihkan; tujuannya yang dihitung sebagai kunjungan. */
const isRedirect = (pathname: string, search: string) =>
  pathname === "/callback" || pathname === "/coba" || pathname === "/home" || /^\/seri\/[^/]+\/jalur$/.test(pathname)
  || (pathname === "/" && new URLSearchParams(search).has("code"));

const NEW_ACCOUNT_MS = 2 * 60 * 1000;

/** Mencatat kunjungan tiap halaman, dan login yang mendarat lewat /callback atau /konfirmasi. */
export function AnalyticsTracker() {
  const { pathname, search } = useLocation();
  const signingIn = useRef(false);
  const lastPath = useRef<string | null>(null);

  // Layout effect: alamat sudah terpasang sebelum halaman mencatat kejadiannya.
  useLayoutEffect(() => {
    if (pathname === lastPath.current || isRedirect(pathname, search)) return;
    lastPath.current = pathname;
    setAnalyticsPage();
    track("page_view");
  }, [pathname, search]);

  useEffect(() => {
    if (pathname === "/callback" || pathname === "/konfirmasi") {
      signingIn.current = true;
      return;
    }
    if (!signingIn.current) return;
    signingIn.current = false;
    if (pathname === "/login") {
      track("login_error");
      return;
    }
    createClient().auth.getSession().then(({ data: { session } }) => {
      if (!session) return;
      const isNew = Date.now() - Date.parse(session.user.created_at) < NEW_ACCOUNT_MS;
      track(isNew ? "sign_up" : "login", { method: session.user.app_metadata.provider ?? "unknown" });
    }).catch(() => {});
  }, [pathname]);

  return null;
}
