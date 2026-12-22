// @ts-check
import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "astro/config";
import sitemap, { ChangeFreqEnum } from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

// TODO(dominio): el dominio de producción todavía no está confirmado.
// Definir `SITE_URL` en el entorno del build cuando exista, p. ej.:
//   SITE_URL=https://profesores-cucei.udg.mx pnpm build
// El default es el hostname típico de Cloudflare Pages; canonicals, Open Graph,
// JSON-LD, robots.txt y sitemap toman de aquí la URL base.
const SITE_URL = process.env.SITE_URL ?? "https://profesores-cucei.pages.dev";

// lastmod del sitemap: la última captura del dataset (public/data/resumen.json).
const resumen = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "public", "data", "resumen.json"), "utf8"),
);
const lastmod = new Date(resumen.meta.ultima_captura);

/**
 * Misma forma canónica que canonicals y enlaces internos: sin slash final (salvo raíz).
 * @param {string} href
 * @returns {string}
 */
function canonical(href) {
  const u = new URL(href);
  if (u.pathname.length > 1 && u.pathname.endsWith("/")) {
    u.pathname = u.pathname.replace(/\/+$/, "");
  }
  return u.href;
}

// https://astro.build/config
export default defineConfig({
  site: SITE_URL,
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    sitemap({
      // Home 1.0, /materias y sus claves 0.8, /seccion/* 0.7, resto 0.5.
      // Todas las rutas estáticas entran al sitemap: home, índices, 1 823 claves
      // y 5 419 NRC (~7 246 URLs). Por debajo de entryLimit (45 000) se emite un
      // solo chunk: `sitemap-index.xml` + `sitemap-0.xml`.
      lastmod,
      serialize: (item) => {
        item.url = canonical(item.url);
        const p = new URL(item.url).pathname;
        if (p === "/") {
          item.priority = 1.0;
          item.changefreq = ChangeFreqEnum.DAILY;
        } else if (p === "/materias" || p.startsWith("/materias/")) {
          item.priority = 0.8;
          item.changefreq = ChangeFreqEnum.WEEKLY;
        } else if (p.startsWith("/seccion/")) {
          item.priority = 0.7;
          item.changefreq = ChangeFreqEnum.WEEKLY;
        } else {
          item.priority = 0.5;
          item.changefreq = ChangeFreqEnum.MONTHLY;
        }
        return item;
      },
    }),
  ],
});
