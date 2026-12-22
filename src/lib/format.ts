const MESES = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

export interface MomentoCaptura {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

export function parseCaptura(iso: string): MomentoCaptura {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso);
  if (!m) throw new Error(`Timestamp inválido: ${iso}`);
  return {
    year: Number(m[1]),
    month: Number(m[2]),
    day: Number(m[3]),
    hour: Number(m[4]),
    minute: Number(m[5]),
  };
}

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

/** `17:30` — hora local de la captura (offset -06:00 del dato). */
export function formatHora(iso: string | null | undefined): string {
  if (!iso) return "—";
  const t = parseCaptura(iso);
  return `${pad(t.hour)}:${pad(t.minute)}`;
}

/** `18 dic 2026` */
export function formatFecha(iso: string | null | undefined): string {
  if (!iso) return "—";
  const t = parseCaptura(iso);
  return `${t.day} ${MESES[t.month - 1]} ${t.year}`;
}

/** `18 dic, 17:30` */
export function formatFechaHora(iso: string | null | undefined): string {
  if (!iso) return "—";
  const t = parseCaptura(iso);
  return `${t.day} ${MESES[t.month - 1]}, ${pad(t.hour)}:${pad(t.minute)}`;
}

/** `17 h 30 min` o `45 min` */
export function formatDuracion(minutos: number | null | undefined): string {
  if (minutos == null || Number.isNaN(minutos)) return "—";
  const total = Math.round(minutos);
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** `1050 min` */
export function formatMinutos(minutos: number | null | undefined): string {
  if (minutos == null || Number.isNaN(minutos)) return "—";
  return `${Math.round(minutos)} min`;
}

/** `68.4%` */
export function formatPct(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${value.toFixed(1)}%`;
}

/** `1,969` */
export function formatInt(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return value.toLocaleString("es-MX");
}

/** `2.5/h` */
export function formatVelocidad(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${value.toFixed(1)}/h`;
}

/**
 * `1300-1455 . . . . V . DEDT A012` → `V 13:00-14:55` (sesiones unidas con ` · `).
 * Si no se puede parsear, devuelve el valor original.
 */
export function formatHorario(horario: string | null | undefined): string {
  if (!horario) return "—";
  const sesiones = horario
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  const partes: string[] = [];
  for (const sesion of sesiones) {
    const m = /^(\d{2})(\d{2})-(\d{2})(\d{2})\s+(.{11})\s*(.*)$/.exec(sesion);
    if (!m) {
      partes.push(sesion);
      continue;
    }
    const hora = `${m[1]}:${m[2]}-${m[3]}:${m[4]}`;
    const dias = ["L", "M", "I", "J", "V", "S"]
      .filter((_, idx) => m[5][idx * 2] !== "." && m[5][idx * 2] !== " ")
      .join("");
    const aula = m[6].trim();
    partes.push(`${dias || "—"} ${hora}${aula ? ` · ${aula}` : ""}`);
  }
  return partes.join(" · ") || "—";
}
