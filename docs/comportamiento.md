# Comportamiento del sistema

Cómo se transforma el CSV de capturas en contenido web dirigido por datos. Si el JSON
cambia, la página cambia sin tocar código.

## Pipeline

```
cupos.csv ──> tools/normalizar_cupos.py ──> public/data/dataset.json
                                          └> public/data/resumen.json
                                                    │
                                                    ▼
                                             Web (Astro) — lee los JSON por fetch
```

- **Fuente**: `cupos.csv`, capturas del sistema de registro (una fila por sección por captura).
- **Tool**: `tools/normalizar_cupos.py`, solo librería estándar de Python 3.
- **Salida**: dos JSON en `public/data/`, versionados y servidos como estáticos.
- **Consumo**: la web hace `fetch('/data/dataset.json')` y `fetch('/data/resumen.json')`
  en el navegador. Reemplazar los JSON (y redesplegar) actualiza todo el contenido:
  KPIs, rankings, curvas, heatmap y textos derivados.

## Ejecutar la tool

```bash
python3 tools/normalizar_cupos.py                      # cupos.csv -> public/data/
python3 tools/normalizar_cupos.py --input otro.csv --out public/data --pretty
```

| Flag | Default | Descripción |
|---|---|---|
| `--input` | `cupos.csv` | CSV de origen |
| `--out` | `public/data` | Directorio de salida |
| `--pretty` | — | JSON indentado (legible; sin el flag es compacto) |

La salida es **determinista**: dos corridas sobre el mismo CSV producen bytes idénticos
(no hay timestamp de corrida en los JSON). `meta.primera_captura` / `meta.ultima_captura`
describen el rango de los datos, no el momento de ejecución.

Sale con código ≠ 0 si faltan columnas, hay `(captured_at, nrc)` duplicado, un entero no
parsea, o un NRC se contradice con `(clave, seccion)`.

## Contrato de `cupos.csv`

Columnas (en cualquier orden):

`captured_at, ciclo, centro, nrc, clave, materia, seccion, creditos, cupos, disponibles, estatus, profesor, horario, periodo`

| Columna | Tipo | Notas |
|---|---|---|
| `captured_at` | ISO-8601 con offset (`-06:00`) | Momento de la captura |
| `ciclo`, `centro` | string | Ej. `202710`, `D` (CUCEI) |
| `nrc` | string numérico | **Identidad de la sección** |
| `clave`, `materia`, `seccion` | string | `clave` = materia (ej. `I7607`) |
| `creditos`, `cupos`, `disponibles` | int | `cupos` = capacidad, `disponibles` = lugares libres |
| `estatus` | string | Hoy siempre vacío; se ignora |
| `profesor`, `horario`, `periodo` | string | Pueden ir vacíos → `null` |

Características del archivo real (248,768 filas, 46 capturas cada 30 min el 2026-12-18):

- Trae **BOM UTF-8**: leer con `utf-8-sig` (la tool ya lo hace).
- `estatus` siempre vacío; `profesor` vacío en 644 filas; `horario` vacío en ~12% de filas.
- Un NRC puede **no aparecer en todas las capturas** (secciones que se abren o cierran
  durante la ventana): 5,385 NRC tienen 46 capturas, el resto 20–33.
- `cupos` **cambia en el tiempo** (936 NRC): secciones que se habilitan tarde, que crecen
  de capacidad o que se cierran.
- `disponibles` **puede subir** (1,279 NRC): alumnos se dan de baja.
- El `horario` de un NRC puede cambiar entre capturas (101 conflictos): se conserva el
  **último valor no vacío**. Idem para `profesor` (2 conflictos).

## Contrato de `dataset.json`

Formato **híbrido columnar**: un eje temporal compartido, una tabla de secciones y las
series de cada sección alineadas al eje.

```json
{
  "meta": {
    "version": 1,
    "fuente": "cupos.csv",
    "ciclos": ["202710"],
    "centros": ["D"],
    "primera_captura": "2026-12-18T00:00:08-06:00",
    "ultima_captura": "2026-12-18T22:30:06-06:00",
    "timestamps_count": 46,
    "secciones_count": 5419
  },
  "timestamps": ["2026-12-18T00:00:08-06:00", "..."],
  "secciones": [
    {
      "nrc": "76967", "clave": "I7358", "materia": "DISEÑO DE SISTEMAS DE PRODUCCION",
      "seccion": "D03", "creditos": 8, "profesor": "ARMENDARIZ HERRERA, SAUL",
      "horario": "1300-1455 . . . . V . DEDT A012", "periodo": "18/01/27 - 28/05/27",
      "ciclo": "202710", "centro": "D",
      "primera_aparicion_idx": 0, "habilitada_desde_idx": 0,
      "habilitada_desde": "2026-12-18T00:00:08-06:00",
      "t_lleno_idx": 35, "t_lleno": "2026-12-18T17:30:06-06:00",
      "llena_desde_inicio": false, "minutos_hasta_llenar": 1050.0,
      "estado_final": "llena", "habilitacion_tardia": false,
      "velocidad": 2.46, "hubo_bajas": true, "cambio_capacidad": false,
      "ocupados_inicial": 0, "ocupados_final": 43,
      "pct_ocupado_inicial": 0.0, "pct_ocupado_final": 100.0,
      "delta_ocupados": 43, "cupos_inicial": 43, "cupos_final": 43,
      "disponibles_final": 0
    }
  ],
  "series": {
    "76967": { "cupos": [43, 43], "disponibles": [43, 42] }
  }
}
```

**Reglas de alineación**

- `timestamps[i]` es la captura *i*; `series[nrc].cupos[i]` y `series[nrc].disponibles[i]`
  son los valores de esa sección en esa captura.
- Si la sección no fue capturada en *i*, ambos arreglos llevan `null` en esa posición.
- Los arreglos de toda sección tienen longitud `timestamps_count`.
- Orden de `secciones` y de `series`: `clave`, `seccion`, `nrc` (estable entre corridas).
- `ocupados[i] = cupos[i] - disponibles[i]`; `%ocupado[i] = ocupados[i] / cupos[i]`
  (solo cuando `cupos[i] > 0`).

**Campos derivados por sección**

| Campo | Definición |
|---|---|
| `primera_aparicion_idx` | Primera captura en que el NRC existe |
| `habilitada_desde_idx` / `habilitada_desde` | Primera captura con `cupos > 0` (`null` si nunca) |
| `t_lleno_idx` / `t_lleno` | Primera captura con `cupos > 0` y `disponibles == 0` (`null` si nunca) |
| `llena_desde_inicio` | `t_lleno_idx == primera_aparicion_idx` — ya estaba llena al verla |
| `minutos_hasta_llenar` | Minutos entre `habilitada_desde` y `t_lleno` |
| `estado_final` | Estado en la última captura (ver modelo de estados) |
| `habilitacion_tardia` | Se vio con `cupos == 0` y después se habilitó (`cupos > 0`) |
| `velocidad` | (ocupados en llenado o cierre de ventana − ocupados al habilitar) / horas transcurridas; `null` si no hay ventana temporal |
| `hubo_bajas` | Los ocupados bajaron entre dos capturas consecutivas |
| `cambio_capacidad` | `cupos` tuvo más de un valor distinto |
| `ocupados_inicial/final`, `pct_ocupado_inicial/final`, `delta_ocupados` | Al primer/último snapshot presente |
| `cupos_inicial/final`, `disponibles_final` | Valores en primer/último snapshot |

## Modelo de estados

`disponibles == 0` **no** significa "llena": también ocurre cuando la sección aún no se
habilita. El estado se deriva siempre de `cupos` y `disponibles`:

**Por captura (instantáneo)**

| Estado | Condición |
|---|---|
| `sin_habilitar` | `cupos == 0` |
| `llena` | `cupos > 0` y `disponibles == 0` |
| `con_cupos` | `cupos > 0` y `disponibles > 0` |

**`estado_final` (por sección, en la última captura presente)**

| Estado | Condición | Conteo actual |
|---|---|---|
| `no_habilitada` | nunca hubo `cupos > 0` | 438 |
| `llena` | termina con `cupos > 0` y `disponibles == 0` | 1,969 |
| `con_cupos` | termina con cupos disponibles | 2,977 |
| `cerrada` | fue habilitada y termina con `cupos == 0` | 35 |

Otros conteos de referencia (ciclo 202710, centro D):

- 5,419 secciones · 46 capturas · 2,205 llegaron a llenarse (121 ya venían llenas; 2,084
  se llenaron durante la ventana) · 78 con habilitación tardía · 1,279 con bajas ·
  936 con cambio de capacidad.

## Contrato de `resumen.json`

Agregados precomputados para no recalcularlos en el navegador:

| Bloque | Contenido |
|---|---|
| `meta` | Conteos y rango de capturas |
| `globales` | KPIs: `secciones`, `habilitadas`, `no_habilitadas`, `llenas`, `con_cupos`, `cerradas`, `llegaron_a_llenarse`, `llenas_desde_inicio`, `habilitacion_tardia`, `con_bajas`, `con_cambio_capacidad`, `pct_llegaron_a_llenarse` |
| `rankings.primeras_llenas` | Top 30 por `t_lleno_idx` ascendente (solo llenadas **durante** la ventana) |
| `rankings.mas_rapidas` | Top 30 por `minutos_hasta_llenar` ascendente (solo durante la ventana) |
| `rankings.llenas_desde_inicio` | Top 30 que ya venían llenas (categoría aparte) |
| `histogramas` | `llenados_por_hora`, `habilitaciones_por_hora`, `habilitaciones_tardias_por_hora` (claves `"00"`…`"23"`, incluyen horas en cero) |
| `por_materia` | Por `clave`: conteos y lista de `secciones` ordenada por hora de llenado |
| `por_profesor` | Por nombre: secciones, cupos totales, ocupación final, `velocidad_media`, materias |
| `anomalias` | Conteos de conflictos de meta y valores atípicos detectados |

Cada entrada de ranking lleva `nrc, clave, materia, seccion, profesor, t_lleno,
habilitada_desde, minutos_hasta_llenar, velocidad, llena_desde_inicio, cupos_inicial`
(autocontenida: no exige consultar `dataset.json` para renderizar la tabla).

## Mapeo JSON → UI

Cuando cambia el JSON, cambian estos bloques:

| Bloque de UI | Fuente |
|---|---|
| Tarjetas KPI del dashboard | `resumen.globales` |
| Tabla "se llenan primero" / "más rápidas" | `resumen.rankings.*` |
| Histograma de picos de demanda | `resumen.histogramas.*` |
| Buscador y catálogo de materias | `resumen.por_materia` (+ `dataset.secciones` para nombres) |
| Vista de materia: comparación de secciones/profesores | `resumen.por_materia[clave]` → `dataset.series[nrc]` |
| Vista de sección: curva de ocupación | `dataset.series[nrc]` + `dataset.timestamps` |
| Heatmap secciones × tiempo | `dataset.series` de un subconjunto + orden por `t_lleno_idx` |
| Slider / playback de tiempo | `dataset.timestamps` (eje de 46 puntos) |
| Detalle de profesor | `resumen.por_profesor[nombre]` |
| Textos "N secciones llenas / X%": cualquier cifra derivada | `resumen` (no recalcular en cliente) |

Reglas de visualización de estados (obligatorias en la UI):

- Antes de `habilitada_desde_idx`: pintar como **sin habilitar** (hueco, gris o trazo
  discontinuo). **Nunca** como "0% ocupado".
- `llena_desde_inicio` se etiqueta como "llena antes del inicio de la captura", no como
  "se llenó en 0 minutos".
- `no_habilitada` y `cerrada` no participan en rankings de demanda; sí aparecen en
  listados de materia con su etiqueta.

## Actualización de contenido

1. Llega un CSV nuevo (nueva jornada de registro, nuevo ciclo, o más capturas).
2. `python3 tools/normalizar_cupos.py` regenera los dos JSON.
3. Se redespliega el sitio (o se sustituyen los archivos en el hosting). La web no cambia.

El JSON no incluye fecha de corrida para que su diff sea legible y reproducible. La
versión de esquema está en `meta.version` (hoy `1`): ante un cambio incompatible,
incrementarla y actualizar este documento.

## Extensiones previstas

- **Varios ciclos/centros**: el CSV puede traer varios; `meta.ciclos` / `meta.centros` ya
  son listas. La identidad visual de sección a futuro es `ciclo+centro+nrc` (hoy un NRC
  basta porque hay un solo ciclo). Si un NRC se repitiera entre ciclos, la tool falla y
  hay que partir el CSV por ciclo.
- **Más días de registro**: solo agregan timestamps; las métricas se recalculan solas.
- **Histórico multi-semestre**: archivo de resumen por ciclo + comparativa entre ciclos
  en la UI (fuera del alcance actual).
