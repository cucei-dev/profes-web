import { initChart, type ECOption, type ECharts } from "./echarts";
import type { ChartPalette } from "../client/palette";
import type { Dataset, Seccion } from "../types";

/** Valor centinela para "sin habilitar" (distinto de 0% ocupado). */
export const SIN_HABILITAR = -1;

export interface HeatmapRow {
  seccion: Seccion;
  label: string;
}

/**
 * Filas ordenadas por `t_lleno_idx` (null y `llena_desde_inicio` al final — esos ya
 * venían llenos y no cuentan la historia de llenado), luego `habilitada_desde_idx`.
 */
export function buildHeatmapRows(secciones: Seccion[], limit?: number): HeatmapRow[] {
  const fillRank = (s: Seccion) => {
    if (s.llena_desde_inicio) return Number.POSITIVE_INFINITY;
    return s.t_lleno_idx ?? Number.POSITIVE_INFINITY;
  };
  const sorted = [...secciones].sort((a, b) => {
    const ta = fillRank(a);
    const tb = fillRank(b);
    if (ta !== tb) return ta - tb;
    const ha = a.habilitada_desde_idx ?? Number.POSITIVE_INFINITY;
    const hb = b.habilitada_desde_idx ?? Number.POSITIVE_INFINITY;
    return ha - hb;
  });
  const rows = sorted.map((s) => ({
    seccion: s,
    label: `${s.clave} · ${s.seccion}`,
  }));
  return limit ? rows.slice(0, limit) : rows;
}

export function buildHeatmapOption(
  rows: HeatmapRow[],
  dataset: Dataset,
  palette: ChartPalette,
): ECOption {
  const yLabels = rows.map((r) => r.label);
  const data: Array<[number, number, number]> = [];

  rows.forEach((row, y) => {
    const serie = dataset.series[row.seccion.nrc];
    if (!serie) return;
    dataset.timestamps.forEach((_, x) => {
      const cupos = serie.cupos[x];
      const disp = serie.disponibles[x];
      let value = SIN_HABILITAR;
      if (cupos != null && cupos > 0 && disp != null) {
        value = Math.round(((cupos - disp) / cupos) * 1000) / 10;
      }
      data.push([x, y, value]);
    });
  });

  return {
    backgroundColor: "transparent",
    animationDuration: 120,
    grid: { left: 120, right: 24, top: 12, bottom: 48 },
    tooltip: {
      backgroundColor: palette.surfaceContainerLowest,
      borderColor: palette.outlineVariant,
      textStyle: { color: palette.onSurface, fontSize: 12 },
      formatter: (params: unknown) => {
        const p = params as {
          data: [number, number, number];
          name?: string;
        };
        const [x, y, value] = p.data;
        const row = rows[y];
        const ts = dataset.timestamps[x];
        const serie = dataset.series[row.seccion.nrc];
        const cupos = serie?.cupos[x];
        const disp = serie?.disponibles[x];
        const estado =
          value === SIN_HABILITAR
            ? "Sin habilitar"
            : value >= 100
              ? row.seccion.llena_desde_inicio
                ? "Llena desde inicio"
                : "Llena"
              : "Con cupos";
        return `<div style="font-family:monospace;font-size:12px">
          <b>${row.seccion.clave} · ${row.seccion.seccion}</b> (NRC ${row.seccion.nrc})<br/>
          ${row.seccion.profesor ?? "Sin profesor"}<br/>
          ${ts ? ts.slice(0, 16).replace("T", " ") : "—"}<br/>
          ${
            value === SIN_HABILITAR
              ? "— sin habilitar —"
              : `${cupos ?? "—"} cupos · ${disp ?? "—"} disponibles · ${value.toFixed(1)}%`
          }<br/>
          <b>${estado}</b>
        </div>`;
      },
    },
    xAxis: {
      type: "category",
      data: dataset.timestamps.map((t) => t.slice(11, 16)),
      splitArea: { show: false },
      axisLine: { lineStyle: { color: palette.outlineVariant } },
      axisLabel: {
        color: palette.onSurfaceVariant,
        fontSize: 10,
        fontFamily: "Source Code Pro",
        interval: Math.max(0, Math.floor(dataset.timestamps.length / 8)),
      },
      axisTick: { show: false },
    },
    yAxis: {
      type: "category",
      data: yLabels,
      inverse: true,
      axisLine: { lineStyle: { color: palette.outlineVariant } },
      axisLabel: {
        color: palette.onSurface,
        fontSize: 11,
        fontFamily: "Source Code Pro",
        width: 110,
        overflow: "truncate",
      },
      axisTick: { show: false },
    },
    visualMap: {
      type: "piecewise",
      orient: "horizontal",
      left: "center",
      bottom: 0,
      itemWidth: 14,
      itemHeight: 10,
      textStyle: { color: palette.onSurfaceVariant, fontSize: 11 },
      pieces: [
        {
          value: SIN_HABILITAR,
          label: "Sin habilitar",
          color: palette.isDark ? "#26364A" : "#E0E1F4",
        },
        { gte: 0, lte: 50, label: "0–50%", color: palette.secondaryContainer },
        { gt: 50, lt: 100, label: "51–99%", color: palette.warningContainer },
        { gte: 100, label: "100% Llena", color: palette.error },
      ],
    },
    series: [
      {
        name: "% ocupado",
        type: "heatmap",
        data,
        progressive: 0,
        itemStyle: {
          borderColor: palette.isDark ? "#0B1C30" : "#FFFFFF",
          borderWidth: 1,
          borderRadius: 2,
        },
        emphasis: {
          itemStyle: { borderColor: palette.primary, borderWidth: 2 },
        },
        markLine: {
          silent: true,
          symbol: "none",
          lineStyle: { color: palette.primary, width: 2, type: "solid" },
          label: { show: false },
          data: [],
        },
      },
    ],
  } as ECOption;
}

export function renderHeatmap(
  el: HTMLElement,
  rows: HeatmapRow[],
  dataset: Dataset,
  palette: ChartPalette,
  opts?: { onCellClick?: (nrc: string) => void },
): ECharts {
  const chart = initChart(el);
  chart.setOption(buildHeatmapOption(rows, dataset, palette));
  if (opts?.onCellClick) {
    chart.on("click", (params: unknown) => {
      const p = params as { data?: [number, number, number] };
      if (p.data) {
        const row = rows[p.data[1]];
        if (row) opts.onCellClick?.(row.seccion.nrc);
      }
    });
  }
  return chart;
}

/** Marca la columna de la captura actual en el heatmap. */
export function setHeatmapTime(chart: ECharts, idx: number) {
  chart.setOption({
    series: [
      {
        markLine: {
          silent: true,
          symbol: "none",
          lineStyle: { width: 2, type: "solid" },
          label: { show: false },
          data: [{ xAxis: idx }],
        },
      },
    ],
  });
}
