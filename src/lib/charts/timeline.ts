import { initChart, type ECOption, type ECharts } from "./echarts";
import type { ChartPalette } from "../client/palette";
import type { Seccion, SerieSeccion } from "../types";
import { formatHora, formatFechaHora } from "../format";

export interface EventoBaja {
  idx: number;
  cantidad: number;
}

/** Momentos en que los disponibles suben (alumnos dados de baja). */
export function eventosBaja(serie: SerieSeccion): EventoBaja[] {
  const out: EventoBaja[] = [];
  for (let i = 1; i < serie.disponibles.length; i++) {
    const prev = serie.disponibles[i - 1];
    const cur = serie.disponibles[i];
    const cupos = serie.cupos[i];
    if (prev != null && cur != null && cupos != null && cupos > 0 && cur > prev) {
      out.push({ idx: i, cantidad: cur - prev });
    }
  }
  return out;
}

/** Valores de disponibles por captura; null = sin habilitar (nunca 0 inventado). */
export function disponibilidad(serie: SerieSeccion): (number | null)[] {
  return serie.cupos.map((cupos, i) => {
    const disp = serie.disponibles[i];
    if (cupos == null || cupos <= 0 || disp == null) return null;
    return disp;
  });
}

export function buildTimelineOption(
  seccion: Seccion,
  serie: SerieSeccion,
  timestamps: string[],
  palette: ChartPalette,
): ECOption {
  const values = disponibilidad(serie);
  const bajas = eventosBaja(serie);
  const maxCupos = Math.max(1, ...serie.cupos.filter((c): c is number => c != null));

  const marks: Array<Record<string, unknown>> = [];
  const pushMark = (m: Record<string, unknown>) => {
    // Alterna arriba/abajo: evita que eventos cercanos (habilitación y llenado
    // en la misma hora) apilen sus etiquetas.
    marks.push({
      ...m,
      label: { position: marks.length % 2 === 0 ? ("top" as const) : ("bottom" as const) },
    });
  };
  if (seccion.habilitada_desde_idx != null) {
    pushMark({
      name: "habilitación",
      coord: [seccion.habilitada_desde_idx, values[seccion.habilitada_desde_idx] ?? 0],
      value: `habilitada ${formatHora(seccion.habilitada_desde)}`,
      itemStyle: { color: palette.secondary },
    });
  }
  if (seccion.t_lleno_idx != null && !seccion.llena_desde_inicio) {
    pushMark({
      name: "llenado",
      coord: [seccion.t_lleno_idx, 0],
      value: `se llenó ${formatHora(seccion.t_lleno)}`,
      itemStyle: { color: palette.error },
    });
  }
  for (const b of bajas) {
    pushMark({
      name: "bajas",
      coord: [b.idx, values[b.idx] ?? 0],
      value: `${b.cantidad} ${b.cantidad === 1 ? "baja" : "bajas"}`,
      itemStyle: { color: palette.warning },
    });
  }

  return {
    backgroundColor: "transparent",
    animationDuration: 120,
    // left amplio: las etiquetas de eventos al inicio no se recortan.
    grid: { left: 64, right: 24, top: 28, bottom: 40 },
    tooltip: {
      trigger: "axis" as const,
      backgroundColor: palette.surfaceContainerLowest,
      borderColor: palette.outlineVariant,
      textStyle: { color: palette.onSurface, fontSize: 12 },
      formatter: (params: unknown) => {
        const items = params as Array<{ dataIndex: number; value: number | null }>;
        const idx = items[0]?.dataIndex ?? 0;
        const ts = timestamps[idx];
        const cupos = serie.cupos[idx];
        const disp = serie.disponibles[idx];
        const v = values[idx];
        const estado =
          v == null ? "Sin habilitar" : v === 0 ? "Llena" : "Con cupos";
        const detalle =
          v == null || cupos == null || disp == null
            ? "— sin habilitar —"
            : `${disp} disponibles de ${cupos} · ${cupos - disp} ocupados`;
        return `<div style="font-family:monospace;font-size:12px">
          ${formatFechaHora(ts)}<br/>
          ${detalle}
          <br/><b>${estado}</b>
        </div>`;
      },
    },
    xAxis: {
      type: "category" as const,
      data: timestamps.map((t) => t.slice(11, 16)),
      boundaryGap: false,
      axisLine: { lineStyle: { color: palette.outlineVariant } },
      axisLabel: {
        color: palette.onSurfaceVariant,
        fontSize: 10,
        fontFamily: "Source Code Pro",
        interval: Math.max(0, Math.floor(timestamps.length / 8)),
      },
      axisTick: { show: false },
    },
    yAxis: {
      type: "value" as const,
      min: 0,
      max: maxCupos,
      splitLine: { lineStyle: { color: palette.outlineVariant, type: "dashed" as const } },
      axisLabel: {
        color: palette.onSurfaceVariant,
        fontSize: 10,
        fontFamily: "Source Code Pro",
      },
    },
    series: [
      {
        name: "Disponibles",
        type: "line" as const,
        data: values,
        showSymbol: false,
        connectNulls: false,
        lineStyle: { width: 2.5, color: palette.secondary },
        itemStyle: { color: palette.secondary },
        areaStyle: { color: palette.secondaryContainer, opacity: 0.45 },
        markPoint: marks.length
          ? {
              symbol: "circle",
              symbolSize: 9,
              data: marks,
              label: {
                show: true,
                distance: 10,
                formatter: (p: { data?: { value?: string } }) => p.data?.value ?? "",
                fontSize: 10,
                color: palette.onSurfaceVariant,
                fontFamily: "Source Code Pro",
              },
            }
          : undefined,
      },
    ],
  } as ECOption;
}

export function renderTimeline(
  el: HTMLElement,
  seccion: Seccion,
  serie: SerieSeccion,
  timestamps: string[],
  palette: ChartPalette,
): ECharts {
  const chart = initChart(el);
  chart.setOption(buildTimelineOption(seccion, serie, timestamps, palette));
  return chart;
}

/** Marca vertical de la captura actual. */
export function setTimelineTime(chart: ECharts, idx: number, palette: ChartPalette) {
  chart.setOption({
    series: [
      {
        markLine: {
          silent: true,
          symbol: "none",
          lineStyle: { color: palette.primary, width: 1.5, type: "solid" },
          label: { show: false },
          data: [{ xAxis: idx }],
        },
      },
    ],
  });
}
