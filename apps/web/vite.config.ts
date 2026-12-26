import { readFileSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import { createServer, defineConfig, type Plugin, type Rollup } from "vite";
import react from "@vitejs/plugin-react";
import netlify from "@netlify/vite-plugin";
import { DEFAULT_SITE_URL, THEME_PAGES } from "./src/lib/themes/meta";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * index.html yang sudah jadi. Plugin pemakainya harus `enforce: "post"`: Vite
 * baru memasukkan index.html ke bundle di plugin build-nya sendiri. Kalau
 * tidak ada, build digagalkan supaya halamannya tidak hilang diam-diam.
 */
function builtIndexHtml(bundle: Rollup.OutputBundle) {
  const index = bundle["index.html"];
  if (!index || index.type !== "asset") throw new Error("index.html belum ada di bundle");
  return String(index.source);
}

const alias = {
  "@flipcard/types": fileURLToPath(new URL("../../packages/types/src/index.ts", import.meta.url)),
  "@": fileURLToPath(new URL("./src", import.meta.url)),
};

/** Isi halaman tema sebagai HTML (src/prerender.tsx), dijalankan di server Vite sementara. */
async function renderThemePages(slugs: string[]) {
  const server = await createServer({
    root: fileURLToPath(new URL(".", import.meta.url)),
    configFile: false,
    plugins: [react()],
    resolve: { alias },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    appType: "custom",
    logLevel: "error",
  });
  try {
    const { renderThemePage } = await server.ssrLoadModule("/src/prerender.tsx");
    return new Map<string, string>(slugs.map((slug) => [slug, renderThemePage(slug)]));
  } finally {
    await server.close();
  }
}

/**
 * Tag modulepreload untuk satu halaman dan semua yang diimpornya. Tanpa ini
 * browser baru tahu halaman mana yang dibutuhkan setelah bundle utama jalan.
 */
function preloadTags(bundle: Rollup.OutputBundle, source: string, html: string) {
  const entry = Object.values(bundle).find(
    (file) => file.type === "chunk" && file.facadeModuleId?.endsWith(source)
  );
  if (!entry) throw new Error(`Chunk untuk ${source} tidak ada di bundle`);
  const files = new Set<string>();
  const visit = (name: string) => {
    const file = bundle[name];
    if (files.has(name) || file?.type !== "chunk") return;
    files.add(name);
    file.imports.forEach(visit);
  };
  visit(entry.fileName);
  return [...files]
    .filter((name) => !html.includes(`/${name}"`))
    .map((name) => `<link rel="modulepreload" crossorigin href="/${name}">`);
}

/** Berkas untuk `/seri/:slug`. */
const SERIES_PAGE = "seri.html";
const EMPTY_ROOT = '<div id="root"></div>';

function fillPage(html: string, tags: string[], content: string) {
  if (!html.includes(EMPTY_ROOT)) throw new Error("#root kosong tidak ada di index.html");
  // Fungsi, bukan teks: isi halaman bisa memuat "$" yang dibaca sebagai pola.
  return html
    .replace("</head>", () => `  ${tags.join("\n    ")}\n  </head>`)
    .replace(EMPTY_ROOT, () => `<div id="root">${content}</div>`);
}

/** Kartu berbalik yang sama dengan CardLoader, tampil sejak HTML-nya sampai. */
const SERIES_LOADER =
  '<div class="mx-auto max-w-screen-sm px-4 py-8"><div class="flex flex-col items-center gap-3 py-16">' +
  '<div class="card-loader h-16 w-12"><div class="card-loader-card">' +
  '<span class="card-loader-face bg-gradient-to-br from-pink-500 to-rose-500 shadow-lg shadow-rose-500/25"></span>' +
  '<span class="card-loader-face card-loader-face-back border border-rose-200 bg-white shadow-lg shadow-rose-500/10"></span>' +
  '</div></div><div class="card-loader-shadow h-1.5 w-9 rounded-[100%] bg-neutral-500"></div></div></div>';

/**
 * Salinan index.html untuk halaman yang sering jadi halaman pertama:
 *
 * - tiap halaman tema (`/cpns`): isinya sudah tertulis di HTML, dengan judul,
 *   deskripsi, dan tag Open Graph sendiri supaya link yang dibagikan di
 *   WhatsApp tampil benar. Lihat src/lib/themes/meta.ts.
 * - `/seri/:slug`: penanda memuat langsung tampil, dan kode halamannya
 *   diunduh sejak awal.
 */
function entryPages(): Plugin {
  return {
    name: "flipcard-entry-pages",
    apply: "build",
    enforce: "post",
    async generateBundle(_, bundle) {
      const html = builtIndexHtml(bundle);
      const rendered = await renderThemePages(THEME_PAGES.map((page) => page.slug));
      const themePreload = preloadTags(bundle, "/src/pages/theme-landing.tsx", html);
      // Netlify mengisi URL dengan alamat utama situs saat build.
      const site = (process.env.URL || DEFAULT_SITE_URL).replace(/\/$/, "");

      for (const page of THEME_PAGES) {
        const url = `${site}/${page.slug}`;
        const title = escapeHtml(page.title);
        const description = escapeHtml(page.description);
        const tags = [
          ...themePreload,
          `<link rel="canonical" href="${url}" />`,
          `<meta property="og:type" content="website" />`,
          `<meta property="og:site_name" content="FlipCard" />`,
          `<meta property="og:locale" content="id_ID" />`,
          `<meta property="og:url" content="${url}" />`,
          `<meta property="og:title" content="${title}" />`,
          `<meta property="og:description" content="${description}" />`,
          `<meta property="og:image" content="${site}${page.image}" />`,
          `<meta property="og:image:width" content="1200" />`,
          `<meta property="og:image:height" content="630" />`,
          `<meta name="twitter:card" content="summary_large_image" />`,
        ];

        const pageHtml = fillPage(html, tags, rendered.get(page.slug)!)
          .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
          .replace(
            /<meta name="description" content="[^"]*" \/>/,
            `<meta name="description" content="${description}" />`
          );

        this.emitFile({ type: "asset", fileName: `${page.slug}.html`, source: pageHtml });
      }

      this.emitFile({
        type: "asset",
        fileName: SERIES_PAGE,
        source: fillPage(html, preloadTags(bundle, "/src/pages/series.tsx", html), SERIES_LOADER),
      });
    },
  };
}

/**
 * Aturan Netlify supaya URL yang tidak dikenal dijawab status 404, bukan 200.
 *
 * Tiap rute di App.tsx mendapat satu baris rewrite di `dist/_redirects`. URL
 * lain jatuh ke `404.html`, yang otomatis disajikan Netlify dengan status 404.
 * Isinya sama dengan index.html, jadi React tetap menampilkan halaman
 * NotFound. Rutenya dibaca langsung dari App.tsx supaya tidak ada daftar
 * kedua yang harus diingat; pola `:param` di sana sama dengan di Netlify.
 */
function netlifyRoutes(): Plugin {
  return {
    name: "flipcard-netlify-routes",
    apply: "build",
    enforce: "post",
    generateBundle(_, bundle) {
      const app = readFileSync(new URL("./src/App.tsx", import.meta.url), "utf8");
      const paths = [...app.matchAll(/\bpath=("([^"]*)"|\{)/g)].map((match) => match[2]);
      const routes = paths.filter((path) => path !== "*");
      if (!routes.length || routes.some((path) => !path?.startsWith("/"))) {
        throw new Error('Rute di App.tsx harus ditulis path="/..." supaya terbaca saat build');
      }

      const themeSlugs = new Set(THEME_PAGES.map((page) => page.slug));
      const rules = routes.map((path) => {
        const slug = path.slice(1);
        const file = themeSlugs.has(slug) ? `${slug}.html` : path === "/seri/:slug" ? SERIES_PAGE : "index.html";
        return `${path} /${file} 200`;
      });

      this.emitFile({ type: "asset", fileName: "_redirects", source: `${rules.join("\n")}\n` });
      this.emitFile({ type: "asset", fileName: "404.html", source: builtIndexHtml(bundle) });
    },
  };
}

export default defineConfig({
  plugins: [react(), netlify(), entryPages(), netlifyRoutes()],
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  resolve: {
    alias,
  },
});
