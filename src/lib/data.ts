import type { Dataset, Resumen } from "./types";

let resumenPromise: Promise<Resumen> | null = null;
let datasetPromise: Promise<Dataset> | null = null;

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`No se pudo cargar ${url}: ${res.status}`);
  return (await res.json()) as T;
}

/** `resumen.json` — agregados (KPIs, rankings, por materia/profesor). */
export function loadResumen(): Promise<Resumen> {
  if (!resumenPromise) {
    resumenPromise = fetchJson<Resumen>("/data/resumen.json");
  }
  return resumenPromise;
}

/** `dataset.json` — series temporales (pesado; cargar solo donde se necesite). */
export function loadDataset(): Promise<Dataset> {
  if (!datasetPromise) {
    datasetPromise = fetchJson<Dataset>("/data/dataset.json");
  }
  return datasetPromise;
}
