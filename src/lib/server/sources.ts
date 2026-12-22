/**
 * Acceso a los datos de captura en **tiempo de build** (frontmatter / getStaticPaths).
 * Memoiza la lectura de los JSON para no re-parsear el dataset en cada ruta.
 * No importar este módulo desde scripts cliente.
 */
import fs from "node:fs";
import path from "node:path";
import type { Dataset, Resumen } from "../types";

function readJson<T>(file: string): T {
  const full = path.join(process.cwd(), "public", "data", file);
  return JSON.parse(fs.readFileSync(full, "utf8")) as T;
}

let resumenCache: Resumen | null = null;
let datasetCache: Dataset | null = null;

/** `resumen.json` (KPIs, rankings, agregados por materia/profesor). */
export function loadResumenSync(): Resumen {
  if (!resumenCache) resumenCache = readJson<Resumen>("resumen.json");
  return resumenCache;
}

/** `dataset.json` (5 419 secciones + series temporales). */
export function loadDatasetSync(): Dataset {
  if (!datasetCache) datasetCache = readJson<Dataset>("dataset.json");
  return datasetCache;
}
