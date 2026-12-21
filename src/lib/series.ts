import type { Dataset, Seccion } from "./types";

/** % ocupado en la captura i (0–100), o null si no hay dato o no está habilitada. */
export function pctOcupado(
  serie: { cupos: (number | null)[]; disponibles: (number | null)[] } | undefined,
  i: number,
): number | null {
  const cupos = serie?.cupos[i];
  const disp = serie?.disponibles[i];
  if (cupos == null || cupos <= 0 || disp == null) return null;
  return ((cupos - disp) / cupos) * 100;
}

/**
 * Ocupación promedio por captura de las secciones de una materia
 * (promedio del % ocupado de las secciones habilitadas en cada captura).
 */
export function ocupacionPromedio(dataset: Dataset, nrcs: string[]): (number | null)[] {
  const n = dataset.timestamps.length;
  const sums = new Array<number>(n).fill(0);
  const counts = new Array<number>(n).fill(0);
  for (const nrc of nrcs) {
    const serie = dataset.series[nrc];
    if (!serie) continue;
    for (let i = 0; i < n; i++) {
      const pct = pctOcupado(serie, i);
      if (pct != null) {
        sums[i] += pct;
        counts[i] += 1;
      }
    }
  }
  return sums.map((sum, i) => (counts[i] > 0 ? sum / counts[i] : null));
}

export interface ConteosEstado {
  con_cupos: number;
  llenas: number;
  sin_habilitar: number;
  cerradas: number;
}

export function conteosEstado(secciones: Seccion[]): ConteosEstado {
  const out: ConteosEstado = {
    con_cupos: 0,
    llenas: 0,
    sin_habilitar: 0,
    cerradas: 0,
  };
  for (const s of secciones) {
    if (s.estado_final === "con_cupos") out.con_cupos += 1;
    else if (s.estado_final === "llena") out.llenas += 1;
    else if (s.estado_final === "no_habilitada") out.sin_habilitar += 1;
    else if (s.estado_final === "cerrada") out.cerradas += 1;
  }
  return out;
}
