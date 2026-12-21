export type EstadoSnapshot = "sin_habilitar" | "llena" | "con_cupos";

export type EstadoFinal = "no_habilitada" | "llena" | "con_cupos" | "cerrada";

export interface DatasetMeta {
  version: number;
  fuente: string;
  ciclos: string[];
  centros: string[];
  primera_captura: string;
  ultima_captura: string;
  timestamps_count: number;
  secciones_count: number;
}

export interface Seccion {
  nrc: string;
  clave: string;
  materia: string;
  seccion: string;
  creditos: number;
  profesor: string | null;
  horario: string | null;
  periodo: string | null;
  ciclo: string;
  centro: string;
  primera_aparicion_idx: number;
  habilitada_desde_idx: number | null;
  habilitada_desde: string | null;
  t_lleno_idx: number | null;
  t_lleno: string | null;
  llena_desde_inicio: boolean;
  minutos_hasta_llenar: number | null;
  estado_final: EstadoFinal;
  habilitacion_tardia: boolean;
  velocidad: number | null;
  hubo_bajas: boolean;
  cambio_capacidad: boolean;
  ocupados_inicial: number;
  ocupados_final: number;
  pct_ocupado_inicial: number | null;
  pct_ocupado_final: number | null;
  delta_ocupados: number;
  cupos_inicial: number;
  cupos_final: number;
  disponibles_final: number;
}

export interface SerieSeccion {
  cupos: (number | null)[];
  disponibles: (number | null)[];
}

export interface Dataset {
  meta: DatasetMeta;
  timestamps: string[];
  secciones: Seccion[];
  series: Record<string, SerieSeccion>;
}

export interface Globales {
  secciones: number;
  habilitadas: number;
  no_habilitadas: number;
  llenas: number;
  con_cupos: number;
  cerradas: number;
  llegaron_a_llenarse: number;
  llenas_desde_inicio: number;
  habilitacion_tardia: number;
  con_bajas: number;
  con_cambio_capacidad: number;
  pct_llegaron_a_llenarse: number;
}

export interface RankingEntry {
  nrc: string;
  clave: string;
  materia: string;
  seccion: string;
  profesor: string | null;
  t_lleno: string | null;
  habilitada_desde: string | null;
  minutos_hasta_llenar: number | null;
  velocidad: number | null;
  llena_desde_inicio: boolean;
  cupos_inicial: number;
}

export interface Rankings {
  primeras_llenas: RankingEntry[];
  mas_rapidas: RankingEntry[];
  llenas_desde_inicio: RankingEntry[];
}

export type HistogramaHoras = Record<string, number>;

export interface MateriaResumen {
  clave: string;
  materia: string;
  creditos: number;
  secciones_count: number;
  llenas: number;
  habilitadas: number;
  habilitacion_tardia: number;
  /** NRCs ordenados por hora de llenado. */
  secciones: string[];
}

export interface ProfesorResumen {
  profesor: string;
  secciones_count: number;
  secciones_llenas: number;
  cupos_totales: number;
  ocupados_finales: number;
  pct_ocupacion_final: number | null;
  velocidad_media: number | null;
  materias: string[];
}

export interface ResumenMeta {
  version: number;
  timestamps_count: number;
  secciones_count: number;
  materias_count: number;
  profesores_count: number;
  primera_captura: string;
  ultima_captura: string;
  top_n: number;
}

export interface Resumen {
  meta: ResumenMeta;
  globales: Globales;
  rankings: Rankings;
  histogramas: {
    llenados_por_hora: HistogramaHoras;
    habilitaciones_por_hora: HistogramaHoras;
    habilitaciones_tardias_por_hora: HistogramaHoras;
  };
  por_materia: Record<string, MateriaResumen>;
  por_profesor: Record<string, ProfesorResumen>;
  anomalias: Record<string, number>;
}
