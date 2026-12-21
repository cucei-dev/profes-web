export interface ChartPalette {
  background: string;
  surface: string;
  surfaceContainerLowest: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  primary: string;
  secondary: string;
  error: string;
  warning: string;
  errorContainer: string;
  secondaryContainer: string;
  warningContainer: string;
  onSurfaceHex: string;
  isDark: boolean;
}

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function readPalette(): ChartPalette {
  const dark = document.documentElement.classList.contains("dark");
  const p = (light: string, darkName: string) =>
    cssVar(dark ? darkName : light) || "#888888";
  return {
    isDark: dark,
    background: p("--color-light-background", "--color-dark-background"),
    surface: p("--color-light-surface", "--color-dark-surface"),
    surfaceContainerLowest: p(
      "--color-light-surface-container-lowest",
      "--color-dark-surface-container-low",
    ),
    onSurface: p("--color-light-on-surface", "--color-dark-on-surface"),
    onSurfaceVariant: p(
      "--color-light-on-surface-variant",
      "--color-dark-on-surface-variant",
    ),
    outline: p("--color-light-outline", "--color-dark-outline"),
    outlineVariant: p("--color-light-outline-variant", "--color-dark-outline-variant"),
    primary: p("--color-light-primary", "--color-dark-primary"),
    secondary: p("--color-light-secondary", "--color-dark-secondary"),
    error: p("--color-light-error", "--color-dark-error"),
    warning: p("--color-light-warning", "--color-dark-warning"),
    errorContainer: p("--color-light-error-container", "--color-dark-error-container"),
    secondaryContainer: p(
      "--color-light-secondary-container",
      "--color-dark-secondary-container",
    ),
    warningContainer: p("--color-light-warning-container", "--color-dark-warning-container"),
    onSurfaceHex: p("--color-light-on-surface", "--color-dark-on-surface"),
  };
}

type PaletteListener = (palette: ChartPalette) => void;
const listeners = new Set<PaletteListener>();

/** Se suscribe a cambios de tema (light/dark); dispara inmediatamente. */
export function onPaletteChange(fn: PaletteListener): () => void {
  listeners.add(fn);
  fn(readPalette());
  return () => listeners.delete(fn);
}

function notify() {
  const palette = readPalette();
  for (const fn of listeners) fn(palette);
}

if (typeof window !== "undefined" && !window.__paletteHooked) {
  window.__paletteHooked = true;
  const observer = new MutationObserver(() => notify());
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  window.addEventListener("cuireg:theme", notify);
}

declare global {
  interface Window {
    __paletteHooked?: boolean;
  }
}
