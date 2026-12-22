import { initChart, type ECOption, type ECharts } from "./echarts";
import type { ChartPalette } from "../client/palette";
import type { Dataset, Seccion } from "../types";
import { pctOcupado } from "../series";
import { colorSerie } from "../states";
import { formatHora } from "../format";

export interface CurvaRow {
  seccion: Seccion;
  /** Nombre en leyenda: `D03 · MENDOZA LÓPEZ C.` */
  label: string;
  color: string;
  values: (number | null)[];
}

/** Filas ordenadas por `t_lleno_idx` (primero las que se llenaron antes). */
export function buildCurvaRows(
  dataset: Dataset,
  secciones: Seccion[],
  opts?: { order?: "t_lleno" | "seccion" },
): CurvaRow[] {
  const sorted = [...secciones].sort((a, b) => {
    if (opts?.order === "seccion") return a.seccion.localeCompare(b.seccion);
    const ta = a.t_lleno_idx ?? Number.POSITIVE_INFINITY;
    const tb = b.t_lleno_idx ?? Number.POSITIVE_INFINITY;
    if (ta !== tb) return ta - tb;
    return a.seccion.localeCompare(b.seccion);
  });
  return sorted.map((s, idx) => {
    const serie = dataset.series[s.nrc];
    const values = dataset.timestamps.map((_, i) => pctOcupado(serie, i));
    const profe = (s.profesor ?? "—")
      .split(",")[0]
      .trim();
    return {
      seccion: s,
      label: `${s.seccion} · ${profe}`,
      color: colorSerie(idx),
      values,
    };
  });
}

export function buildCurvasOption(
  rows: CurvaRow[],
  dataset: Dataset,
  palette: ChartPalette,
  opts?: { endLabels?: boolean },
): ECOption {
  const series = rows.map((row, rowIdx) => {
    const marks: Array<Record<string, unknown>> = [];
    // Llenas desde inicio: sin marca de llenado (no se llenó "a las 00:00",
    // venía llena antes de la primera captura — véase /acerca).
    if (row.seccion.t_lleno_idx != null && !row.seccion.llena_desde_inicio) {
      const v = row.values[row.seccion.t_lleno_idx];
      marks.push({
        name: "se llenó",
        coord: [row.seccion.t_lleno_idx, v ?? 100],
        value: `se llenó ${formatHora(row.seccion.t_lleno)}`,
        itemStyle: { color: row.color },
      });
    }
    if (row.seccion.habilitacion_tardia && row.seccion.habilitada_desde_idx != null) {
      const v = row.values[row.seccion.habilitada_desde_idx];
      marks.push({
        name: "habilitada",
        coord: [row.seccion.habilitada_desde_idx, v ?? 0],
        value: `habilitada ${formatHora(row.seccion.habilitada_desde)}`,
        itemStyle: { color: palette.warning },
      });
    }
    // Alterna arriba/abajo por serie para que etiquetas cercanas no se pisen
    // entre curvas distintas.
    const marksConPos = marks.map((mk, i) => ({
      ...mk,
      label: { position: (rowIdx + i) % 2 === 0 ? ("top" as const) : ("bottom" as const) },
    }));
    return {
      name: row.label,
      type: "line" as const,
      data: row.values,
      showSymbol: false,
      connectNulls: false,
      lineStyle: {
        width: 2,
        color: row.color,
        type: row.seccion.habilitacion_tardia ? ("dashed" as const) : ("solid" as const),
      },
      itemStyle: { color: row.color },
      emphasis: { focus: "series" as const, lineStyle: { width: 3 } },
      endLabel:
        opts?.endLabels && rows.length <= 12
          ? {
              show: true,
              formatter: () => row.seccion.seccion,
              color: row.color,
              fontSize: 10,
              fontFamily: "Source Code Pro",
              distance: 6,
            }
          : undefined,
      labelLayout:
        opts?.endLabels && rows.length <= 12
          ? { moveOverlap: "shiftY" as const }
          : undefined,
      markPoint: marksConPos.length
        ? {
            symbol: "circle",
            symbolSize: 7,
            data: marksConPos,
            label: {
              show: rows.length <= 12,
              distance: 8,
              fontSize: 10,
              color: palette.onSurfaceVariant,
              fontFamily: "Source Code Pro",
              formatter: (p: { data?: { value?: string } }) => p.data?.value ?? "",
            },
          }
        : undefined,
    };
  });

  return {
    backgroundColor: "transparent",
    animationDuration: 120,
    grid: {
      left: 44,
      right: opts?.endLabels && rows.length <= 12 ? 72 : 16,
      // Deja sitio bajo la leyenda con scroll para que no tape el plot.
      top: 56,
      bottom: 40,
    },
    tooltip: {
      trigger: "axis" as const,
      backgroundColor: palette.surfaceContainerLowest,
      borderColor: palette.outlineVariant,
      textStyle: { color: palette.onSurface, fontSize: 12 },
      formatter: (params: unknown) => {
        const items = params as Array<{ seriesName: string; value: number | null; dataIndex: number; color: string }>;
        if (!items.length) return "";
        const idx = items[0].dataIndex;
        const ts = dataset.timestamps[idx];
        const head = `<div style="font-family:monospace;font-size:11px;margin-bottom:4px">${ts ? ts.slice(0, 16).replace("T", " ") : ""}</div>`;
        const rows2 = items
          .filter((p) => p.value != null)
          .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
          .slice(0, 14)
          .map(
            (p) =>
              `<div style="display:flex;justify-content:space-between;gap:12px"><span>${p.seriesName}</span><b>${(p.value as number).toFixed(1)}%</b></div>`,
          )
          .join("");
        return head + (rows2 || "<i>sin datos en esta captura</i>");
      },
    },
    legend: {
      type: "scroll" as const,
      top: 0,
      textStyle: { color: palette.onSurfaceVariant, fontSize: 11 },
      data: rows.map((r) => r.label),
    },
    xAxis: {
      type: "category" as const,
      data: dataset.timestamps.map((t) => t.slice(11, 16)),
      boundaryGap: false,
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
      type: "value" as const,
      min: 0,
      max: 100,
      splitLine: { lineStyle: { color: palette.outlineVariant, type: "dashed" as const } },
      axisLabel: {
        color: palette.onSurfaceVariant,
        fontSize: 10,
        fontFamily: "Source Code Pro",
        formatter: "{value}%",
      },
    },
    series,
  } as ECOption;
}

export function renderCurvas(
  el: HTMLElement,
  rows: CurvaRow[],
  dataset: Dataset,
  palette: ChartPalette,
  opts?: { endLabels?: boolean; onSerieClick?: (nrc: string) => void },
): ECharts {
  const chart = initChart(el);
  chart.setOption(buildCurvasOption(rows, dataset, palette, opts));
  if (opts?.onSerieClick) {
    chart.on("click", (params: unknown) => {
      const p = params as { seriesName?: string };
      const row = rows.find((r) => r.label === p.seriesName);
      if (row) opts.onSerieClick?.(row.seccion.nrc);
    });
  }
  return chart;
}

/** Marca vertical de la captura actual (sobre la primera serie). */
export function setCurvasTime(chart: ECharts, idx: number, palette: ChartPalette) {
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
