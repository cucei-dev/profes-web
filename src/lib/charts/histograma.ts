import { initChart, type ECOption, type ECharts } from "./echarts";
import type { ChartPalette } from "../client/palette";
import type { HistogramaHoras } from "../types";

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));

export interface HistogramaData {
  llenados: HistogramaHoras;
  habilitaciones: HistogramaHoras;
  tardias: HistogramaHoras;
}

export function buildHistogramaOption(
  data: HistogramaData,
  palette: ChartPalette,
  opts: { showHabilitaciones: boolean; showTardias: boolean },
): ECOption {
  type BarSeries = {
    name: string;
    type: "bar";
    data: number[];
    itemStyle: Record<string, unknown>;
    barGap?: string;
    yAxisIndex?: number;
  };
  const series: BarSeries[] = [];

  series.push({
    name: "Llenados",
    type: "bar",
    data: HOURS.map((h) => data.llenados[h] ?? 0),
    itemStyle: { color: palette.error, borderRadius: [2, 2, 0, 0] },
    barGap: "10%",
  });

  if (opts.showHabilitaciones) {
    series.push({
      name: "Habilitaciones",
      type: "bar",
      yAxisIndex: 1,
      data: HOURS.map((h) => data.habilitaciones[h] ?? 0),
      itemStyle: { color: palette.secondary, borderRadius: [2, 2, 0, 0] },
    });
  }
  if (opts.showTardias) {
    series.push({
      name: "Habilitaciones tardías",
      type: "bar",
      data: HOURS.map((h) => data.tardias[h] ?? 0),
      itemStyle: { color: palette.warning, borderRadius: [2, 2, 0, 0] },
    });
  }

  return {
    backgroundColor: "transparent",
    animationDuration: 120,
    grid: { left: 48, right: 48, top: 24, bottom: 32 },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      backgroundColor: palette.surfaceContainerLowest,
      borderColor: palette.outlineVariant,
      textStyle: { color: palette.onSurface, fontSize: 12 },
      formatter: (params: unknown) => {
        const items = params as Array<{ seriesName: string; value: number; axisValue: string }>;
        const rows = items
          .map(
            (p) =>
              `<div style="display:flex;justify-content:space-between;gap:12px"><span>${p.seriesName}</span><b>${p.value}</b></div>`,
          )
          .join("");
        return `<div style="font-family:monospace">${items[0]?.axisValue}:00</div>${rows}`;
      },
    },
    xAxis: {
      type: "category",
      data: HOURS,
      axisLine: { lineStyle: { color: palette.outlineVariant } },
      axisLabel: {
        color: palette.onSurfaceVariant,
        fontSize: 11,
        fontFamily: "Source Code Pro",
        formatter: (v: string) => v,
      },
      axisTick: { show: false },
    },
    yAxis: [
      {
        type: "value",
        splitLine: { lineStyle: { color: palette.outlineVariant, type: "dashed" } },
        axisLabel: {
          color: palette.onSurfaceVariant,
          fontSize: 11,
          fontFamily: "Source Code Pro",
        },
      },
      {
        type: "value",
        show: opts.showHabilitaciones,
        splitLine: { show: false },
        axisLabel: {
          color: palette.secondary,
          fontSize: 11,
          fontFamily: "Source Code Pro",
        },
      },
    ],
    series,
  } as ECOption;
}

export function renderHistograma(
  el: HTMLElement,
  data: HistogramaData,
  palette: ChartPalette,
  opts: { showHabilitaciones: boolean; showTardias: boolean; onHourClick?: (hour: number) => void },
): ECharts {
  const chart = initChart(el);
  chart.setOption(buildHistogramaOption(data, palette, opts));
  if (opts.onHourClick) {
    chart.on("click", (params: unknown) => {
      const p = params as { dataIndex?: number; componentType?: string };
      if (p.componentType === "series" && typeof p.dataIndex === "number") {
        opts.onHourClick?.(p.dataIndex);
      }
    });
  }
  return chart;
}
