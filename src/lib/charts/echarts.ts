import * as echarts from "echarts/core";
import { BarChart, HeatmapChart, LineChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  VisualMapComponent,
  MarkLineComponent,
  MarkPointComponent,
  LegendComponent,
  DataZoomComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { EChartsCoreOption, EChartsType } from "echarts/core";

echarts.use([
  BarChart,
  HeatmapChart,
  LineChart,
  GridComponent,
  TooltipComponent,
  VisualMapComponent,
  MarkLineComponent,
  MarkPointComponent,
  LegendComponent,
  DataZoomComponent,
  CanvasRenderer,
]);

export { echarts };
export type ECOption = EChartsCoreOption;
export type ECharts = EChartsType;

const observers = new WeakMap<ECharts, ResizeObserver>();

export function initChart(el: HTMLElement): ECharts {
  const chart = echarts.init(el, undefined, { renderer: "canvas" });
  const ro = new ResizeObserver(() => {
    if (!chart.isDisposed()) chart.resize();
  });
  ro.observe(el);
  observers.set(chart, ro);
  return chart;
}

/** Disposea la gráfica y su ResizeObserver. */
export function disposeChart(chart: ECharts | null) {
  if (!chart) return;
  observers.get(chart)?.disconnect();
  observers.delete(chart);
  chart.dispose();
}
