# Catálogo de gráficas

Qué se visualiza, para qué pregunta, con qué datos del JSON y cómo se comporta. La
implementación sugerida es Apache ECharts (ver `docs/diseno.md`); aquí se fija el
contenido, no el estilo.

Regla global: **ninguna gráfica puede mostrar "ocupación 0%" para una sección sin
habilitar**. Antes de `habilitada_desde_idx` el dato es "sin habilitar" (hueco, gris o
trazo discontinuo). Ver estados en `docs/comportamiento.md`.

## Transversal: control de tiempo

- **Slider + playback** sincronizado con el eje `dataset.timestamps` (46 puntos hoy).
- Arrastrar el slider reubica las marcas verticales de todas las gráficas de la pantalla
  y recalcula los KPIs "al momento T".
- Play reproduce los snapshots cada ~300–500 ms; se detiene en el último.
- Tooltip del slider: `captured_at` legible (ej. `18 dic, 17:30`).
- En pantallas comparativas (detalle de materia), el slider afecta a todas las curvas a
  la vez para ver **cuáles se llenan primero** en conjunto.

---

## 1. Curvas de ocupación por sección

**Pregunta**: ¿qué secciones de esta materia se llenan primero y cuál sigue abierta?

- **Tipo**: líneas (una por sección), eje X = tiempo, eje Y = `% ocupado` (0–100).
- **Datos**: `dataset.timestamps`, `dataset.series[nrc].cupos/disponibles` de las
  secciones de `resumen.por_materia[clave].secciones`.
- **Series**: `%ocupado[i] = (cupos[i]-disponibles[i])/cupos[i]`; tramo anterior a
  `habilitada_desde_idx` sin datos (hueco).
- **Marca de evento**: punto/marcador en `t_lleno_idx` ("se llenó 12:30") y en
  `habilitada_desde_idx` si `habilitacion_tardia` ("habilitada 07:30").
- **Interacción**: hover resalta la sección y atenúa las demás; click abre
  `/seccion/[nrc]`; leyenda con nombre de profe + sección.
- **Orden de leyenda**: por `t_lleno_idx` (primero las que se llenaron antes).
- **Notas**: si hay > ~20 secciones, mostrar por defecto las 12 primeras en llenarse +
  las abiertas; el resto detrás de un toggle "mostrar todas". Color por sección con
  paleta categórica daltónica; etiqueta directa al final de cada curva cuando haya
  espacio.

## 2. Heatmap secciones × tiempo

**Pregunta**: de un vistazo, ¿cuáles se llenan primero y en qué momento se satura el registro?

- **Tipo**: heatmap; filas = secciones, columnas = timestamps, color = `% ocupado`.
- **Datos**: mismas series que la gráfica 1; filas ordenadas por `t_lleno_idx`
  (`null` al final), luego por `habilitada_desde_idx`.
- **Color**: escala secuencial de `% ocupado` (0 → 100). Celda "sin habilitar" con
  color neutro propio (no el mínimo de la escala).
- **Interacción**: hover con sección, hora, cupos/disponibles; click → detalle de
  sección; zoom por `dataZoom` (eje Y) en materias con muchas secciones; en dashboard,
  restringido al top N (p. ej. 30) con enlace "ver materia completa".
- **Marca de evento**: celda de `t_lleno` con borde o símbolo; columna vertical de
  "habilitación tardía" donde aplique.
- **Notas**: este heatmap **es** la vista de "qué se llena primero" a simple vista;
  debe existir en dashboard (top N) y en detalle de materia (completo).

## 3. Ranking horizontal (tiempo hasta llenarse / velocidad)

**Pregunta**: ¿qué secciones/profesores se llenan más rápido desde que se habilitaron?

- **Tipo**: barras horizontales ordenadas.
- **Datos**: `resumen.rankings.mas_rapidas` (eje = `minutos_hasta_llenar`) y, en toggle,
  `velocidad` (ocupados/hora). Excluye `llena_desde_inicio` (van en su propio listado).
- **Interacción**: click en barra → `/seccion/[nrc]`; tooltip con profe, hora de
  habilitación, hora de llenado, cupos iniciales; filtro por materia/profesor.
- **Variantes**: pestaña "Se llenan primero" (orden por `t_lleno` absoluto, datos de
  `rankings.primeras_llenas`) y "Habilitadas tarde" (`rankings.llenas_desde_inicio` +
  `globales.habilitacion_tardia` con hora de `habilitada_desde`).
- **Notas**: mostrar etiqueta de valor al final de la barra; en materiales comparativos
  por profesor, agregar `velocidad_media` de `resumen.por_profesor`.

## 4. Histograma de eventos por hora

**Pregunta**: ¿a qué horas se llena la gente y cuándo habilitan cupos?

- **Tipo**: columnas, eje X = hora del día (00–23), eje Y = conteo de eventos.
- **Datos**: `resumen.histogramas.llenados_por_hora` (serie principal),
  `habilitaciones_por_hora` y `habilitaciones_tardias_por_hora` (series superpuestas o
  en toggle; las tardías suelen concentrarse 07–08 y 12).
- **Interacción**: click en columna aplica filtro temporal a las gráficas 1–2
  ("mostrar solo llenados de las 12"); tooltip con el conteo y ejemplos de secciones.
- **Notas**: horas vacías se muestran en cero (eje completo 00–23) para leer el perfil
  del día. Nota al pie: las 121 secciones `llena_desde_inicio` **no** se grafican aquí
  (se llenaron antes de la primera captura).

## 5. Sparklines en tarjetas de materia

**Pregunta**: ¿qué materias se están agotando en comparación con otras?

- **Tipo**: mini-línea (80–140 px de ancho, sin ejes) dentro de la tarjeta de
  `/materias`.
- **Datos**: ocupación agregada de la materia: promedio de `%ocupado[i]` de sus
  secciones habilitadas (o curva de "secciones llenas / total" en el tiempo).
- **Marca**: punto final con el valor actual; badge con `llenas/total` (ej. `26/53`).
- **Interacción**: la tarjeta completa navega a `/materias/[clave]`.
- **Notas**: en "sin habilitar" total, la sparkline se muestra vacía con etiqueta
  "sin habilitar", nunca en cero.

## 6. Comparativa por profesor (dentro de una materia)

**Pregunta**: ¿qué profesor tiene más demanda para esta misma asignatura?

- **Tipo**: barras agrupadas (un grupo por profesor) con 3 métricas:
  `cupos_totales`, `ocupados_finales` y `velocidad_media` (o barras apiladas de
  llenas vs con cupos).
- **Datos**: `resumen.por_profesor[nombre]` (filtrado a los profes de la materia vía
  `por_materia[clave].secciones` → `dataset.secciones`).
- **Interacción**: click → ficha del profesor (todas sus materias); orden por
  `velocidad_media` o por `% ocupación final`.
- **Notas**: el objetivo del proyecto es leer **preferencia hacia el profesor**: marcar
  con énfasis al profe con más secciones llenas y mayor velocidad. Cuidado con la
  conclusión causal (horario/modalidad también influyen): leyenda de aclaración.

## 7. Tarjetas KPI

**Pregunta**: ¿cómo va el registro en general?

- **Tipo**: 4 a 6 tarjetas de cifra grande + etiqueta + microtexto.
- **Datos** (`resumen.globales`):
  1. Secciones totales (`secciones`)
  2. % que se llenaron (`pct_llegaron_a_llenarse`)
  3. Llenas al cierre (`llenas`) — con nota "1,969 al final de la ventana"
  4. Con cupos al cierre (`con_cupos`)
  5. Habilitación tardía (`habilitacion_tardia`)
  6. Nunca habilitadas (`no_habilitada`)
- **Interacción**: click en cada tarjeta filtra el heatmap/tabla correspondiente
  (p. ej. "habilitación tardía" → lista de esas 78 secciones).
- **Modo slider**: al mover el tiempo, las tarjetas recalculan "al momento T" y
  muestran el valor final entre paréntesis.

---

## Requisitos transversales de visualización

- **Tooltip** en todas las gráficas: `captured_at` formateado, sección, profe, cupos,
  disponibles, % ocupado, estado del snapshot.
- **Accesibilidad**: paleta daltónica (p. ej. viridis para heatmap; Set2/tol para
  categorías), contraste AA, etiquetas de valor alternativas, y **tabla de datos
  equivalente** accesible por botón "ver tabla" en las gráficas 1, 3 y 4.
- **Vacío/estados**: si una sección no tiene datos en un tramo, se omite el punto (no
  interpolación). Si una materia no tiene secciones habilitadas, mensaje de estado
  vacío explícito.
- **Performance**: dataset actual (~250 mil celdas) se dibuja sin problema; para
  heatmap global restringir a top N y agregar `dataZoom`. Si el JSON crece a varios
  ciclos, muestrear el eje temporal en la UI (no en la tool).
- **Formatos**: horas como `HH:MM` (zona `-06:00`), porcentajes con 1 decimal, minutos
  como `17 h 30 min` o `1050 min` según contexto.
