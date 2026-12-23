import { readFileSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import { defineConfig, type Plugin, type Rollup } from "vite";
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

/**
 * Salinan index.html per halaman tema, dengan judul, deskripsi, dan tag Open
 * Graph sendiri — supaya link `/cpns` yang dibagikan di WhatsApp tampil
 * dengan judul dan gambarnya. Lihat src/lib/themes/meta.ts.
 */
function themePages(): Plugin {
  return {
    name: "flipcard-theme-pages",
    apply: "build",
    enforce: "post",
    generateBundle(_, bundle) {
      const html = builtIndexHtml(bundle);
      // Netlify mengisi URL dengan alamat utama situs saat build.
      const site = (process.env.URL || DEFAULT_SITE_URL).replace(/\/$/, "");

      for (const page of THEME_PAGES) {
        const url = `${site}/${page.slug}`;
        const title = escapeHtml(page.title);
        const description = escapeHtml(page.description);
        const tags = [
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
        ].join("\n    ");

        const pageHtml = html
          .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
          .replace(
            /<meta name="description" content="[^"]*" \/>/,
            `<meta name="description" content="${description}" />`
          )
          .replace("</head>", `  ${tags}\n  </head>`);

        this.emitFile({ type: "asset", fileName: `${page.slug}.html`, source: pageHtml });
      }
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
        return `${path} ${themeSlugs.has(slug) ? `/${slug}.html` : "/index.html"} 200`;
      });

      this.emitFile({ type: "asset", fileName: "_redirects", source: `${rules.join("\n")}\n` });
      this.emitFile({ type: "asset", fileName: "404.html", source: builtIndexHtml(bundle) });
    },
  };
}

export default defineConfig({
  plugins: [react(), netlify(), themePages(), netlifyRoutes()],
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  resolve: {
    alias: {
      "@flipcard/types": fileURLToPath(new URL("../../packages/types/src/index.ts", import.meta.url)),
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
