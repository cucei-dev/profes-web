import type { APIRoute } from "astro";
import { DEFAULT_SITE_URL, absUrl } from "../lib/seo";

/**
 * robots.txt generado en el build (aparece como `/robots.txt` en `dist/`).
 * Se usa un endpoint en vez de `public/robots.txt` para que el puntero al
 * sitemap siga la variable de entorno `SITE_URL` (dominio aún por confirmar).
 */
export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL(DEFAULT_SITE_URL);
  const sitemap = absUrl("/sitemap-index.xml", base);
  const body = [
    "User-agent: *",
    "Allow: /",
    "",
    `Sitemap: ${sitemap}`,
    "",
  ].join("\n");
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
