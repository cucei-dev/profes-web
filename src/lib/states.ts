import type { EstadoFinal, EstadoSnapshot } from "./types";

export interface EstadoVisual {
  key: EstadoSnapshot | EstadoFinal | "llena_desde_inicio" | "habilitacion_tardia";
  label: string;
  /** Glosa corta para tooltips: explica la jerga del sistema de registro. */
  title: string;
  /** Clases Tailwind del chip: fondo + texto + borde (light/dark). */
  chip: string;
  /** Color de la serie en gráficas (hex). */
  chart: string;
  /** Trazo discontinuo para estados sin datos de ocupación. */
  dashed?: boolean;
}

export const ESTADOS: Record<EstadoVisual["key"], EstadoVisual> = {
  con_cupos: {
    key: "con_cupos",
    label: "Con cupos",
    title: "La sección tiene lugares disponibles para inscribirse.",
    chip: "bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container",
    chart: "#006A61",
  },
  llena: {
    key: "llena",
    label: "Llena",
    title: "La sección tiene capacidad asignada y 0 lugares disponibles.",
    chip: "bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container",
    chart: "#BA1A1A",
  },
  sin_habilitar: {
    key: "sin_habilitar",
    label: "Sin habilitar",
    title: "La sección no tiene cupos asignados todavía (es distinto de 0% ocupado).",
    chip: "border border-dashed border-light-outline text-light-on-surface-variant dark:border-dark-outline dark:text-dark-on-surface-variant",
    chart: "#747686",
    dashed: true,
  },
  no_habilitada: {
    key: "no_habilitada",
    label: "Sin habilitar",
    title: "La sección no tiene cupos asignados todavía (es distinto de 0% ocupado).",
    chip: "border border-dashed border-light-outline text-light-on-surface-variant dark:border-dark-outline dark:text-dark-on-surface-variant",
    chart: "#747686",
    dashed: true,
  },
  cerrada: {
    key: "cerrada",
    label: "Cerrada",
    title: "La sección fue habilitada y después se le retiraron los cupos.",
    chip: "bg-light-surface-variant text-light-on-surface-variant dark:bg-dark-surface-variant dark:text-dark-on-surface-variant",
    chart: "#434655",
  },
  llena_desde_inicio: {
    key: "llena_desde_inicio",
    label: "Llena desde inicio",
    title: "Ya venía llena en la primera captura: se llenó antes de iniciar el monitoreo.",
    chip: "border border-light-outline text-light-on-surface-variant dark:border-dark-outline dark:text-dark-on-surface-variant",
    chart: "#BA1A1A",
    dashed: true,
  },
  habilitacion_tardia: {
    key: "habilitacion_tardia",
    label: "Habilitación tardía",
    title: "Los cupos se asignaron durante la ventana capturada: la sección se vio sin habilitar y después se abrió.",
    chip: "bg-light-warning-container text-light-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container",
    chart: "#92400E",
  },
};

export function estadoSnapshot(cupos: number | null, disponibles: number | null): EstadoSnapshot {
  if (cupos == null || cupos === 0) return "sin_habilitar";
  if (disponibles === 0) return "llena";
  return "con_cupos";
}

export function estadoFinalVisual(estado: EstadoFinal): EstadoVisual {
  return ESTADOS[estado];
}

/**
 * Etiqueta de estado para listados: prioriza "Llena desde inicio" sobre "Llena".
 */
export function etiquetaSeccion(seccion: {
  estado_final: EstadoFinal;
  llena_desde_inicio: boolean;
}): EstadoVisual {
  if (seccion.llena_desde_inicio) return ESTADOS.llena_desde_inicio;
  return ESTADOS[seccion.estado_final];
}

/** Paleta categórica para curvas por sección (tol-bright-like, daltónica). */
export const PALETA_CATEGORICA = [
  "#4477AA",
  "#EE6677",
  "#228833",
  "#CCBB44",
  "#66CCEE",
  "#AA3377",
  "#BBBBBB",
  "#994455",
  "#DDCC77",
];

export function colorSerie(idx: number): string {
  return PALETA_CATEGORICA[idx % PALETA_CATEGORICA.length];
}
