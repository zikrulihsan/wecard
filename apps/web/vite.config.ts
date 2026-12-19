import { fileURLToPath, URL } from "node:url";
import { defineConfig, type Plugin } from "vite";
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
 * Salinan index.html per halaman tema, dengan judul, deskripsi, dan tag Open
 * Graph sendiri — supaya link `/cpns` yang dibagikan di WhatsApp tampil
 * dengan judul dan gambarnya. Lihat src/lib/themes/meta.ts.
 */
function themePages(): Plugin {
  return {
    name: "flipcard-theme-pages",
    apply: "build",
    generateBundle(_, bundle) {
      const index = bundle["index.html"];
      if (!index || index.type !== "asset") return;
      const html = String(index.source);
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

        this.emitFile({ type: "asset", fileName: `${page.slug}/index.html`, source: pageHtml });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), netlify(), themePages()],
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  resolve: {
    alias: {
      "@flipcard/types": fileURLToPath(new URL("../../packages/types/src/index.ts", import.meta.url)),
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
