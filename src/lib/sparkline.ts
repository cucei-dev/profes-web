/**
 * Sparkline SVG (80×28) para tarjetas de materia.
 * - `values`: % ocupado por captura (null = sin dato; se omite el punto, sin interpolar).
 * - Todo null → línea punteada de "sin habilitar" (nunca en cero).
 */
export function sparklineSvg(
  values: (number | null)[],
  opts?: { width?: number; height?: number },
): string {
  const w = opts?.width ?? 80;
  const h = opts?.height ?? 28;
  const pad = 3;

  const points = values
    .map((v, i) => ({ v, i }))
    .filter((p) => p.v != null) as Array<{ v: number; i: number }>;

  if (points.length === 0) {
    const y = h - pad - 1;
    return `<svg class="w-20 h-7 shrink-0" viewBox="0 0 ${w} ${h}" fill="none" aria-hidden="true">
      <line x1="${pad}" y1="${y}" x2="${w - pad}" y2="${y}" stroke="currentColor" stroke-width="2" stroke-dasharray="4 4"></line>
    </svg>`;
  }

  const n = Math.max(1, values.length - 1);
  const x = (i: number) => pad + (i / n) * (w - pad * 2);
  const y = (v: number) => h - pad - (Math.max(0, Math.min(100, v)) / 100) * (h - pad * 2);

  // Segmentos separados por gaps (sin interpolación sobre datos faltantes).
  const segments: Array<Array<{ x: number; y: number }>> = [];
  let current: Array<{ x: number; y: number }> = [];
  let prevIndex: number | null = null;
  for (const p of points) {
    if (prevIndex != null && p.i > prevIndex + 1) {
      if (current.length > 0) segments.push(current);
      current = [];
    }
    current.push({ x: x(p.i), y: y(p.v) });
    prevIndex = p.i;
  }
  if (current.length > 0) segments.push(current);

  const polys = segments
    .map((seg) => {
      if (seg.length === 1) {
        const p = seg[0];
        return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="1.5" fill="currentColor"></circle>`;
      }
      return `<polyline points="${seg.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"></polyline>`;
    })
    .join("");

  // Punto final con el valor actual.
  const last = points[points.length - 1];
  const dot = `<circle cx="${x(last.i).toFixed(1)}" cy="${y(last.v).toFixed(1)}" r="2" fill="currentColor"></circle>`;

  return `<svg class="w-20 h-7 shrink-0" viewBox="0 0 ${w} ${h}" fill="none" aria-hidden="true">${polys}${dot}</svg>`;
}
