# Diseño — brief de composición para Google Stitch

Este documento describe **qué** compone cada pantalla y con qué criterios, no el acabado
visual: el look lo define Stitch. Sirve como prompt/brief para generar el diseño y como
contrato para implementarlo después en Astro + Tailwind + ECharts.

Complementos: `docs/graficas.md` (qué gráficas van en cada bloque) y
`docs/comportamiento.md` (de dónde sale cada dato).

## Audiencia y objetivo

- **Audiencia**: estudiantes del CUCEI / Red Universitaria que eligen materias; foco
  móvil (consulta rápida desde el celular) y de escritorio (planificación de horario).
- **Tarea principal**: en segundos, saber **qué secciones se llenan primero**, qué
  profesores tienen más demanda y **cómo va avanzando el llenado** en el tiempo.
- **Tono**: informativo y confiable, densidad de datos alta pero escaneable. Nada de
  hero marketing largo: la primera pantalla ya debe mostrar datos.

## Principios

1. **Los datos mandan**: cada bloque se rellena desde `public/data/*.json`; el diseño
   debe funcionar con cualquier número de secciones y horas (46 capturas hoy).
2. **El tiempo es el eje de la historia**: slider/playback visible y persistente donde
   haya gráficas temporales.
3. **Estados inequívocos**: lleno ≠ sin habilitar ≠ cerrado. Ver "Estados visuales".
4. **Comparar primero, profundizar después**: de materia → sección → profesor.
5. **Mobile-first** con layout de escritorio de 2 paneles (filtros/lista + detalle).

## Arquitectura de información

| Ruta | Pantalla | Pregunta que resuelve |
|---|---|---|
| `/` | Dashboard | ¿Cómo va el registro en general? |
| `/materias` | Explorador de materias | ¿Cómo está la materia que me interesa? |
| `/materias/[clave]` | Detalle de materia | ¿Con qué profe/sección me conviene? |
| `/seccion/[nrc]` | Detalle de sección | ¿Cómo se comportó esta sección? |
| `/ranking` | Rankings | ¿Cuáles se llenan primero / más rápido? |
| `/acerca` | Acerca de los datos | ¿De dónde sale esto y cómo leerlo? |

Navegación global: header fijo con buscador (materia o clave) + enlaces; footer con
créditos, ciclo capturado y enlace a `/acerca`.

## Bloques por pantalla

### `/` — Dashboard

```
[ Header: logo/nombre del proyecto | buscador | nav ]
[ Fila de KPIs — 4 a 6 tarjetas ]
[ Gráfica principal: histograma de llenados por hora + toggle habilitaciones ]
[ Heatmap global "qué se llenó primero" (top N secciones) + slider de tiempo ]
[ Dos tablas lado a lado: "Se llenan primero" | "Más rápidas en llenarse" ]
[ Franja: secciones habilitadas tarde (badge + mini-lista) ]
[ Footer ]
```

- **KPIs** (tarjetas compactas, cifra grande + etiqueta + variación si aplica):
  secciones totales, % que se llenaron, llenas al cierre, con cupos al cierre,
  habilitación tardía, nunca habilitadas.
- La primera pantalla sin scroll debe incluir KPIs + inicio de la gráfica principal.

### `/materias` — Explorador

```
[ Header ]
[ Buscador grande + filtros: estado (llenas/con cupos/no habilitadas), créditos ]
[ Grid de tarjetas de materia ]
   clave · nombre · N secciones · sparkline de ocupación · chips de estado
[ Paginación o scroll infinito ]
```

- ~1,823 materias: el grid debe virtualizarse o paginar; buscador con debounce.

### `/materias/[clave]` — Detalle de materia

```
[ Header + breadcrumb: Materias / ALGEBRA LINEAL ]
[ Encabezado: clave, nombre, créditos, nº de secciones, KPIs de la materia ]
[ Selector de vista: [Líneas] [Heatmap] [Tabla] ]
[ Gráfica comparativa de secciones (todas las curvas de ocupación superpuestas) ]
[ Tabla de secciones: NRC · sección · profe · horario · cupos · estado · hora de llenado ]
[ Cards de profesores de esta materia (demanda, velocidad media) ]
```

- Orden por defecto de la tabla: hora de llenado (las que se llenaron primero arriba),
  luego las que siguen abiertas, al final `no_habilitada` / `cerrada`.

### `/seccion/[nrc]` — Detalle de sección

```
[ Header + breadcrumb: Materias / Materia / Sección D03 ]
[ Encabezado: NRC, profe, horario, periodo, créditos ]
[ Chips de estado: llena / con cupos / habilitación tardía / hubo bajas ]
[ Timeline: gráfica de área de cupos disponibles + marcador de habilitación y llenado ]
[ Taba de métricas: minutos hasta llenar, velocidad, ocupación final, capacidad ]
[ Secciones hermanas (misma materia) ]
```

### `/ranking` — Rankings

```
[ Header ]
[ Tabs: [Se llenan primero] [Más rápidas] [Habilitadas tarde] ]
[ Tabla densa ordenable: posición · materia · sección · profe · hora de llenado · minutos ]
[ Filtro por materia/profesor ]
```

### `/acerca` — Acerca de los datos

```
[ Header ]
[ Texto: qué monitorea, fuente, frecuencia (cada 30 min), ciclo ]
[ Explicación de estados y de cómo leer las gráficas ]
[ Cómo se regeneran los datos (referencia a tools/) ]
```

## Estados visuales (obligatorios)

| Estado | Semántica | Tratamiento sugerido |
|---|---|---|
| Con cupos | Hay lugares | Acento positivo (verde/teal) |
| Llena | `cupos>0` y `disponibles==0` | Acento de alerta (rojo/coral) |
| Sin habilitar | `cupos==0` | Gris neutro, trazo discontinuo o hueco; **nunca** color de "0% ocupado" |
| Cerrada | Se retiró la sección | Gris oscuro + icono, excluida de rankings |
| Llena desde inicio | Ya venía llena al capturar | Badge "antes del registro capturado", no compite en "más rápidas" |
| Habilitación tardía | Cupos asignados durante el día | Badge + color de énfasis (ámbar) |

El heatmap y las sparklines deben reservar un valor visual propio para "sin habilitar"
(diferente de ocupación 0%).

## Criterios para Stitch

- **Frames a generar**: (1) Dashboard escritorio, (2) Dashboard móvil, (3) Detalle de
  materia con gráfica de líneas + tabla, (4) Detalle de sección, (5) Ranking,
  (6) Explorador de materias, (7) Modo oscuro del dashboard.
- **Layout**: contenedor ~1200–1280 px en escritorio; 2 paneles en detalle
  (lista/filtros 320–360 px + área principal fluida). En móvil, una columna con
  tablas convertidas a cards.
- **Densidad**: tablas con 8–10 filas visibles por pantalla; tipografía de datos
  compacta (12–13 px en tablas, cifras tabulares).
- **Color**: acento único + semáforo de estados (ver apartado anterior); superficies
  neutras para que las curvas y el heatmap carguen el peso visual. Modo oscuro
  requerido (consulta nocturna típica).
- **Tipografía sugerida**: sans geométrica para títulos/UI (p. ej. Space Grotesk,
  Sora o Instrument Sans) + mono para cifras y horas (IBM Plex Mono, JetBrains Mono).
  Stitch puede proponer alternativa siempre que las cifras usen números tabulares.
- **Iconografía**: set lineal consistente (lucide) de 16–20 px; pocos iconos, sobre todo
  en chips de estado y en la navegación.
- **Componentes recurrentes**: tarjeta KPI, chip de estado, sparkline, tabla ordenable,
  slider de tiempo, buscador con sugerencias, tabs de vista, breadcrumb.
- **Slider de tiempo**: control ancho bajo las gráficas temporales con play/pausa y
  marcas de hora; en móvil, fijo al fondo del bloque gráfico.

## Entrega e implementación

1. Pasar este brief + los prompts de frames a Stitch.
2. Revisar que la entrega mantenga la composición (bloques y jerarquía de este doc):
   el look puede cambiar, la estructura de información no.
3. Implementar en Astro 7 con Tailwind 4 y las gráficas de `docs/graficas.md`
   (Apache ECharts). Los datos se leen por `fetch` de `public/data/*.json`.
4. Validar con el JSON real que ningún estado quede sin representación visual.
