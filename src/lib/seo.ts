/**
 * Constantes y utilidades de SEO compartidas por Layout, páginas y sitemap.
 * Funciones puras: seguras para frontmatter de build y para scripts cliente.
 */

/** Nombre de marca visible y en titles/OG/JSON-LD. */
export const SITE_NAME = "Profesores CUCEI";

/**
 * TODO(dominio): dominio de producción por confirmar.
 * Sobrescribir con la variable de entorno `SITE_URL` en el build (ver astro.config.mjs).
 * Este default solo es el fallback para canonicals/JSON-LD cuando `Astro.site` falta.
 */
export const DEFAULT_SITE_URL = "https://profesores-cucei.pages.dev";

/** Ruta de entrada de un crumb de migas de pan. */
export interface Crumb {
  name: string;
  /** Ruta interna absoluta (`/materias`); omitir en el ítem actual (página en curso). */
  url?: string;
}

/**
 * URL absoluta y canónica: sin slash final salvo en la raíz.
 * Las rutas internas del sitio usan la misma forma (`/materias/CLAVE`).
 */
export function absUrl(pathname: string, site: URL | string): string {
  const base = typeof site === "string" ? site : site.href;
  const u = new URL(pathname, base);
  if (u.pathname.length > 1 && u.pathname.endsWith("/")) {
    u.pathname = u.pathname.replace(/\/+$/, "");
  }
  return u.href;
}

/** Sufijo de title: `{página} — Profesores CUCEI` (idempotente). */
export function pageTitle(page: string): string {
  return page.includes(SITE_NAME) ? page : `${page} — ${SITE_NAME}`;
}

/**
 * Serializa un bloque JSON-LD seguro para `set:html`:
 * escapa `<` para que ningún valor corte el <script> del documento.
 */
export function jsonLdHtml(nodes: unknown[]): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": nodes,
  }).replace(/</g, "\\u003c");
}

/** Nodo `BreadcrumbList` (schema.org) a partir de las migas visibles. */
export function breadcrumbList(crumbs: Crumb[], site: URL | string): Record<string, unknown> {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      ...(c.url ? { item: absUrl(c.url, site) } : {}),
    })),
  };
}

/**
 * `"18/01/27 - 28/05/27"` → `{ start: "2027-01-18", end: "2027-05-28" }`
 * (formato dd/mm/yy del sistema de registro, ciclo escolar).
 */
export function parsePeriodo(periodo: string | null | undefined): { start?: string; end?: string } {
  if (!periodo) return {};
  const m = /(\d{2})\/(\d{2})\/(\d{2})\s*-\s*(\d{2})\/(\d{2})\/(\d{2})/.exec(periodo);
  if (!m) return {};
  return {
    start: `20${m[3]}-${m[2]}-${m[1]}`,
    end: `20${m[6]}-${m[5]}-${m[4]}`,
  };
}

/** Organización proveedora del curso (CUCEI / UdeG) para JSON-LD `Course.provider`. */
export function cuceiProvider(): Record<string, unknown> {
  return {
    "@type": "EducationalOrganization",
    name: "Centro Universitario de Ciencias Exactas e Ingenierías (CUCEI) — Universidad de Guadalajara",
    url: "https://cucei.udg.mx",
    parentOrganization: {
      "@type": "EducationalOrganization",
      name: "Universidad de Guadalajara",
      url: "https://www.udg.mx",
    },
  };
}

/**
 * `ItemList` para índices: links a un subset representativo de claves/NRC.
 * Empuja el descubrimiento de las páginas de long-tail desde la home/índices.
 */
export function itemList(
  name: string,
  items: Array<{ url: string; name: string }>,
  site: URL | string,
): Record<string, unknown> {
  return {
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absUrl(it.url, site),
      name: it.name,
    })),
  };
}
