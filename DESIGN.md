---
name: "Profesores CUCEI"
description: "Sistema de diseño técnico y de alta densidad para monitoreo de cupos, demanda docente y avance temporal de registro en CUCEI / Red Universitaria."
---

## Overview

**Profesores CUCEI** es una plataforma de telemetría académica diseñada para estudiantes del CUCEI y la Red Universitaria de Guadalajara. Su personalidad es **informativa, precisa y confiable**: prioriza la legibilidad inmediata de datos densos sobre cualquier adorno visual.

El estilo visual sigue una dirección **Arquitectónica Nítida (Crisp Architectural)**: superficies neutras limpias, bordes finos de 1px para estructurar tablas y tarjetas sin sombras pesadas, cifras tabulares monoespaciadas y un sistema estricto de estados semánticos donde el color comunica únicamente disponibilidad, saturación, habilitación tardía o inhabilitación.

## Colors

La paleta combina un azul cobalto institucional (`primary`) para navegación y controles activos, un acento teal (`secondary`) reservado para disponibilidad positiva ("con cupos"), rojo coral (`error`) para secciones llenas y ámbar (`warning`) para habilitaciones tardías. Los estados `sin habilitar` y `cerrada` usan neutros (`outline`, `surface-variant`) y nunca comparten el color de ocupación 0%.

- **Primary (Cobalto):** Acción principal, enlace activo y foco de teclado.
- **Secondary (Teal):** Estado "Con cupos" y métricas de disponibilidad positiva.
- **Error (Rojo/Coral):** Estado "Llena" (`cupos > 0` y `disponibles == 0`) y alertas de saturación.
- **Warning (Ámbar):** Estado "Habilitación tardía" (cupos asignados durante el día).
- **Neutrales:** Superficies escalonadas para separar encabezados, paneles de filtros y filas de tabla tanto en modo claro como en modo oscuro nocturno.

```yaml
colors:
  light:
    primary: "#0037B0"
    on-primary: "#FFFFFF"
    primary-container: "#1D4ED8"
    on-primary-container: "#CAD3FF"
    secondary: "#006A61"
    on-secondary: "#FFFFFF"
    secondary-container: "#86F2E4"
    on-secondary-container: "#005049"
    tertiary: "#7F2500"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#A73400"
    on-tertiary-container: "#FFC9B7"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    warning: "#92400E"
    on-warning: "#FFFFFF"
    warning-container: "#FEF3C7"
    on-warning-container: "#78350F"
    background: "#F8F9FF"
    on-background: "#0B1C30"
    surface: "#F8F9FF"
    surface-dim: "#CBDBF5"
    surface-bright: "#F8F9FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#EFF4FF"
    surface-container: "#E5EEFF"
    surface-container-high: "#DCE9FF"
    surface-container-highest: "#D3E4FE"
    on-surface: "#0B1C30"
    surface-variant: "#E0E1F4"
    on-surface-variant: "#434655"
    outline: "#747686"
    outline-variant: "#C4C5D7"
    inverse-surface: "#213145"
    inverse-on-surface: "#EAF1FF"
    inverse-primary: "#B7C4FF"
  dark:
    primary: "#B7C4FF"
    on-primary: "#002682"
    primary-container: "#1D4ED8"
    on-primary-container: "#CAD3FF"
    secondary: "#6BD8CB"
    on-secondary: "#003732"
    secondary-container: "#005049"
    on-secondary-container: "#89F5E7"
    tertiary: "#FFB59C"
    on-tertiary: "#5C1900"
    tertiary-container: "#A73400"
    on-tertiary-container: "#FFC9B7"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    warning: "#FBBF24"
    on-warning: "#451A03"
    warning-container: "#78350F"
    on-warning-container: "#FEF3C7"
    background: "#031427"
    on-background: "#D3E4FE"
    surface: "#031427"
    surface-dim: "#031427"
    surface-bright: "#2A3A4F"
    surface-container-lowest: "#000F21"
    surface-container-low: "#0B1C30"
    surface-container: "#102034"
    surface-container-high: "#1B2B3F"
    surface-container-highest: "#26364A"
    on-surface: "#D3E4FE"
    surface-variant: "#434655"
    on-surface-variant: "#C4C5D7"
    outline: "#8E90A0"
    outline-variant: "#434655"
    inverse-surface: "#D3E4FE"
    inverse-on-surface: "#213145"
    inverse-primary: "#2151DA"
```

## Typography

Sistema tipográfico de tres roles optimizado para escaneo rápido de claves, NRCs, horas y porcentajes:
- **Red Hat Display** para encabezados y cifras KPI de alto impacto.
- **Instrument Sans** para cuerpo de texto, etiquetas de navegación y controles.
- **Source Code Pro** con `tabular-nums` para claves de materia, NRCs, horarios, porcentajes y marcas de tiempo.

Icons: lucide

```yaml
typography:
  display-lg:
    fontFamily: "Red Hat Display"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Red Hat Display"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Red Hat Display"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-lg:
    fontFamily: "Source Code Pro"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.5px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

En escritorio el contenido se centra en un contenedor máximo de **1248 px** con márgenes laterales de 24 px y una retícula de 12 columnas. Las vistas de detalle (`/materias/[clave]`, `/ranking`) emplean un layout de **2 paneles** (barra lateral de filtros o resumen de 320–340 px + área principal fluida). En móvil (390 px), toda retícula colapsa a **1 columna** con márgenes de 16 px y las tablas densas se transforman en tarjetas escaneables con el slider de tiempo fijado al pie del bloque gráfico.

La densidad de tablas muestra de 8 a 10 filas visibles por pantalla con padding vertical compacto (`8px`) y separación entre módulos de `24px`.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Jerarquía plana basada en **tonos escalonados y bordes finos de 1px** (`outline-variant`), sin sombras difusas ni efectos de cristal (`backdrop-blur`). Los contenedores principales descansan sobre `surface-container-lowest` en modo claro y `surface-container-low` en modo oscuro; los encabezados fijos y controles interactivos se distinguen por contraste tonal y borde inferior de 1px.

## Shapes

Geometría **Crisp Architectural**: radios contenidos para maximizar el área útil de tablas y gráficas sin perder suavidad táctil en botones y chips.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Transiciones rápidas y funcionales. Los cambios de estado en chips, botones y filas de tabla responden de inmediato; los cambios de pestaña y la actualización del slider temporal son lineales y sin rebotes decorativos. Se respeta `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  chart-scrub:
    duration: 80ms
    delay: 0ms
    timingFunction: linear
```

## Voice & Content Strategy

- **Tono:** Directo, técnico y neutral. Sin lenguaje promocional ni exclamaciones innecesarias.
- **Capitalización:** Tipo oración (`sentence case`) en encabezados, botones, chips y pestañas. Claves de materia (`I7029`), NRCs (`148203`) y códigos de sección (`D03`) siempre en mayúsculas y fuente monoespaciada.
- **Terminología fija:** Usar `Con cupos`, `Llena`, `Sin habilitar`, `Cerrada`, `Llena desde inicio` y `Habilitación tardía` de forma idéntica en chips, leyendas y filtros.
- **Cifras y horas:** Formato 24 h (`07:30`, `14:00`), porcentajes con un decimal (`68.4%`), minutos enteros (`18 min`), siempre con `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
