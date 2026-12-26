/**
 * Google Analytics 4: satu-satunya pintu keluar data analitik.
 *
 * Mati total (skrip Google tidak dimuat) selama `VITE_GA_MEASUREMENT_ID`
 * kosong, jadi build lokal dan preview tidak mengotori laporan.
 *
 * Aturan: jangan pernah mengirim email, nama, isian formulir, nama deck buatan
 * pengguna, token link main, kode hadiah, atau ID akun. Alamat halaman selalu
 * lewat `analyticsPath()` yang menyamarkan bagian rahasianya. Kebijakan Privasi
 * (`lib/legal/content.ts`) menjanjikan hal yang sama.
 */

type Params = Record<string, string | number | boolean | undefined>;
type Item = { item_id: string; item_name: string; item_category: string; price: number; quantity: 1 };

declare global {
  interface Window { dataLayer?: unknown[] }
}

const configuredId = (import.meta.env.VITE_GA_MEASUREMENT_ID ?? "").trim();
const MEASUREMENT_ID = /^G-[A-Z0-9]+$/.test(configuredId) ? configuredId : null;
if (configuredId && !MEASUREMENT_ID) console.warn("[analitik] VITE_GA_MEASUREMENT_ID harus berbentuk G-XXXXXXXXXX; analitik mati");

/** gtag.js hanya mengenali objek `arguments`, bukan array biasa. */
function gtag(...args: unknown[]): void;
function gtag() {
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer?.push(arguments);
}

/**
 * Alamat yang aman dikirim. Slug seri dan deck gratis itu publik, jadi
 * dibiarkan; bagian kedua rute lain (ID deck, token, kode hadiah) disamarkan,
 * termasuk untuk rute baru yang belum dikenal di sini.
 */
export function analyticsPath(pathname: string): string {
  const [first = "", second, ...rest] = pathname.split("/").filter(Boolean);
  if (!first) return "/";
  if (!/^[a-z-]+$/.test(first)) return "/lainnya";
  if (!second) return `/${first}`;
  const isPublic = (first === "seri" || first === "coba") && /^[a-z0-9-]+$/.test(second);
  const tail = rest[0] && /^[a-z-]+$/.test(rest[0]) ? `/${rest[0]}` : "";
  return `/${first}/${isPublic ? second : ":id"}${tail}`;
}

/** Hanya parameter kampanye (utm_*) yang ikut; ?order, ?code, dan lainnya dibuang. */
function analyticsUrl(url: URL): string {
  const campaign = new URLSearchParams([...url.searchParams].filter(([key]) => key.startsWith("utm_"))).toString();
  return `${url.origin}${analyticsPath(url.pathname)}${campaign ? `?${campaign}` : ""}`;
}

function initialReferrer(): string {
  try {
    const url = new URL(document.referrer);
    return url.origin === window.location.origin ? analyticsUrl(url) : `${url.origin}/`;
  } catch {
    return "";
  }
}

let started = false;
let lastLocation: string | null = null;

function start() {
  started = true;
  window.dataLayer = window.dataLayer ?? [];
  // Tanpa iklan: hanya cookie statistik yang boleh dipakai.
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "granted",
  });
  gtag("js", new Date());
  const { pathname, searchParams } = new URL(window.location.href);
  gtag("config", MEASUREMENT_ID, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    // Kembali dari halaman bayar atau login bukan sumber kunjungan baru.
    ...(pathname === "/callback" || searchParams.has("order") || searchParams.has("code") ? { ignore_referrer: true } : {}),
  });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
  document.head.appendChild(script);
}

/** Dipanggil tiap alamat berubah. Kejadian sesudahnya ikut memakai alamat ini. */
export function setAnalyticsPage(): void {
  if (!MEASUREMENT_ID) return;
  const page = {
    page_location: analyticsUrl(new URL(window.location.href)),
    page_referrer: lastLocation ?? initialReferrer(),
  };
  // `set` harus mendahului `config`, supaya alamat asli tidak pernah terkirim.
  window.dataLayer = window.dataLayer ?? [];
  gtag("set", page);
  if (!started) start();
  lastLocation = page.page_location;
}

export function track(event: string, params: Params = {}): void {
  if (!MEASUREMENT_ID) return;
  // Kejadian dari komponen anak bisa mendahului efek pelacak halaman.
  if (!started) setAnalyticsPage();
  gtag("event", event, params);
}

/** Lama suatu proses dalam detik, dihitung sejak fungsi ini dipanggil. */
export function stopwatch(): () => number {
  const from = Date.now();
  return () => Math.round((Date.now() - from) / 1000);
}

// ---------------------------------------------------------------------------
// Main kartu
// ---------------------------------------------------------------------------

export type PlayInfo = {
  source: "deck" | "free_deck" | "shared_link" | "series_preview" | "series_practice" | "series_level" | "series_exam" | "series_mixed" | "samples";
  /** Slug atau nama deck resmi. Deck buatan pengguna selalu "custom". */
  deck: string;
};

const PLAY_KEY = "flipcard:analytics-play";

export function trackPlayStart(info: PlayInfo, cardCount: number): void {
  if (!MEASUREMENT_ID) return;
  const params = { play_source: info.source, deck: info.deck, card_count: cardCount };
  // Diingat supaya selesainya tercatat sekali, juga setelah halaman dimuat ulang.
  try { localStorage.setItem(PLAY_KEY, JSON.stringify(params)); } catch { /* penyimpanan diblokir */ }
  track("play_start", params);
}

export function trackPlayComplete(): void {
  const params = takeJson<Params>(PLAY_KEY);
  if (params) track("play_complete", params);
}

// ---------------------------------------------------------------------------
// Pembelian
// ---------------------------------------------------------------------------

export type SaleItem = { id: string; name: string; category: string; priceIdr: number };
const orderKey = (orderId: string) => `flipcard:analytics-order:${orderId}`;

function salePayload(sale: SaleItem) {
  const item: Item = { item_id: sale.id, item_name: sale.name, item_category: sale.category, price: sale.priceIdr, quantity: 1 };
  return { currency: "IDR", value: sale.priceIdr, items: [item] };
}

export function trackSale(event: "view_item" | "begin_checkout", sale: SaleItem): void {
  track(event, salePayload(sale) as unknown as Params);
}

export type OfferSource = "card" | "bar" | "locked" | "resume_login" | "trial_result" | "free_level";

/** Lembar bayar dibuka. `from`: tombol yang menekannya. */
export function trackOfferOpen(deck: string, from: OfferSource): void {
  track("offer_open", { deck, offer_source: from });
}

/** Putaran gratis (1 atau 2) selesai, hasil dan langkah berikutnya tampil. */
export function trackTrialResult(deck: string, round: 1 | 2, correct: number, weakest: string): void {
  track("trial_result", { deck, round, correct, weakest });
}

/** Materi yang dipilih untuk putaran gratis kedua. */
export function trackTrialPick(deck: string, pick: string): void {
  track("trial_pick", { deck, pick });
}

/** Simpan barangnya sampai pembeli kembali dari halaman bayar. */
export function rememberOrder(orderId: string, sale: SaleItem): void {
  if (!MEASUREMENT_ID) return;
  try { localStorage.setItem(orderKey(orderId), JSON.stringify(sale)); } catch { /* penyimpanan diblokir */ }
}

/** Pesanan lunas. Tercatat sekali per pesanan, di perangkat yang membelinya. */
export function trackPurchase(orderId: string): void {
  const sale = takeJson<SaleItem>(orderKey(orderId));
  if (sale) track("purchase", { transaction_id: orderId, ...(salePayload(sale) as unknown as Params) });
}

function takeJson<T>(key: string): T | null {
  if (!MEASUREMENT_ID) return null;
  try {
    const value = localStorage.getItem(key);
    localStorage.removeItem(key);
    return value ? (JSON.parse(value) as T) : null;
  } catch {
    return null;
  }
}
