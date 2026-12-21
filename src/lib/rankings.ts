import type { RankingEntry, Seccion } from "./types";

export type CategoriaRanking = "primera" | "rapida" | "tardia" | "llena_inicio";

export interface RankingRow {
  nrc: string;
  clave: string;
  materia: string;
  seccion: string;
  profesor: string | null;
  categoria: CategoriaRanking;
  /** ISO de la primera vez que se vio llena, o null. */
  t_lleno: string | null;
  /** ISO de habilitación, o null. */
  habilitada_desde: string | null;
  minutos_hasta_llenar: number | null;
  /** true si ya venía llena en la primera captura. */
  llena_desde_inicio: boolean;
  /** Estado en el cierre de la ventana. */
  estado_abierta: boolean;
}

export function rowFromRankingEntry(e: RankingEntry, categoria: CategoriaRanking): RankingRow {
  return {
    nrc: e.nrc,
    clave: e.clave,
    materia: e.materia,
    seccion: e.seccion,
    profesor: e.profesor,
    categoria,
    t_lleno: e.t_lleno,
    habilitada_desde: e.habilitada_desde,
    minutos_hasta_llenar: e.minutos_hasta_llenar,
    llena_desde_inicio: e.llena_desde_inicio,
    estado_abierta: false,
  };
}

export function rowFromSeccion(s: Seccion, categoria: CategoriaRanking): RankingRow {
  return {
    nrc: s.nrc,
    clave: s.clave,
    materia: s.materia,
    seccion: s.seccion,
    profesor: s.profesor,
    categoria,
    t_lleno: s.t_lleno,
    habilitada_desde: s.habilitada_desde,
    minutos_hasta_llenar: s.minutos_hasta_llenar,
    llena_desde_inicio: s.llena_desde_inicio,
    estado_abierta: s.estado_final === "con_cupos",
  };
}

/** Las 78 de habilitación tardía (excluye cerradas, que no participan en rankings). */
export function tardiasRows(secciones: Seccion[]): RankingRow[] {
  return secciones
    .filter((s) => s.habilitacion_tardia && s.estado_final !== "cerrada")
    .map((s) => rowFromSeccion(s, "tardia"))
    .sort((a, b) => (a.habilitada_desde ?? "").localeCompare(b.habilitada_desde ?? ""));
}
