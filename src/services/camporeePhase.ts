import type { Activity, CamporeeInfo } from "../types";

/**
 * Fase del camporee de la app según la fecha real de República Dominicana.
 *  · none: la asociación no ha anunciado ningún camporee.
 *  · upcoming: anunciado, pero todavía no ha llegado la fecha.
 *  · live: en curso (día 1…total). Solo aquí existe el «modo camporee».
 *  · finished: ya terminó.
 */
export type CamporeePhaseName = "none" | "upcoming" | "live" | "finished";

export interface CamporeePhase {
  phase: CamporeePhaseName;
  /** Día actual (1…total) mientras está en curso; 0 en otro caso. */
  day: number;
  total: number;
  /** Días que faltan para que empiece (solo en upcoming). */
  daysUntil: number;
  /** Minutos transcurridos del día en RD (para saber qué actividad está en curso). */
  minutesNow: number;
  /** true si la fecha es una simulación de la demo. */
  simulated: boolean;
}

const RD_OFFSET_MS = 4 * 3_600_000; // RD no usa horario de verano: UTC−4 todo el año.

export function rdNow(now = new Date()) {
  const d = new Date(now.getTime() - RD_OFFSET_MS);
  return { iso: d.toISOString().slice(0, 10), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

const dayDiff = (a: string, b: string) =>
  Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86_400_000);

/** `simDay`: solo la demo; finge que hoy es ese día del camporee. */
export function computeCamporeePhase(c: CamporeeInfo, now = new Date(), simDay: number | null = null): CamporeePhase {
  const total = Math.max(1, c.totalDays || 1);
  const { iso, minutes } = rdNow(now);
  const base = { total, minutesNow: minutes, simulated: false };
  if (c.announced === false) return { ...base, phase: "none", day: 0, daysUntil: 0 };
  if (simDay != null) {
    return { ...base, phase: "live", day: Math.max(1, Math.min(total, simDay)), daysUntil: 0, simulated: true };
  }
  const start = (c.startIso || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return { ...base, phase: "none", day: 0, daysUntil: 0 };
  const diff = dayDiff(iso, start);
  if (diff < 0) return { ...base, phase: "upcoming", day: 0, daysUntil: -diff };
  if (diff >= total) return { ...base, phase: "finished", day: 0, daysUntil: 0 };
  return { ...base, phase: "live", day: diff + 1, daysUntil: 0 };
}

const toMin = (hhmm: string) => {
  const [h, m] = (hhmm || "").split(":").map((n) => parseInt(n, 10));
  return Number.isFinite(h) ? h * 60 + (Number.isFinite(m) ? m : 0) : 0;
};

const activityDay = (a: Activity) => parseInt(a.dayId.replace(/\D/g, ""), 10) || 1;

/**
 * Estado real de cada actividad según la fase: antes del camporee todas son
 * próximas (y nadie tiene asistencia), después todas terminaron, y durante el
 * camporee se calcula con el día y la hora.
 */
export function phaseActivities(list: Activity[], p: CamporeePhase): Activity[] {
  return list.map((a) => {
    let status: Activity["status"];
    if (p.phase === "finished") status = "completed";
    else if (p.phase !== "live") status = "upcoming";
    else {
      const d = activityDay(a);
      if (d < p.day) status = "completed";
      else if (d > p.day) status = "upcoming";
      else if (p.minutesNow >= toMin(a.endTime)) status = "completed";
      else if (p.minutesNow >= toMin(a.time)) status = "now";
      else status = "upcoming";
    }
    const resetAttendance = status === "upcoming" && a.attendanceStatus !== "pending";
    if (status === a.status && !resetAttendance) return a;
    return resetAttendance
      ? { ...a, status, attendanceStatus: "pending", attendedAt: undefined }
      : { ...a, status };
  });
}

/** Texto corto para cabeceras: «Día 2 de 4», «Faltan 3 días», «Sin camporee anunciado»… */
export function phaseLabel(p: CamporeePhase, datesLabel?: string): string {
  switch (p.phase) {
    case "live":
      return `Día ${p.day} de ${p.total}${p.simulated ? " (simulado)" : ""}`;
    case "upcoming":
      return p.daysUntil === 1
        ? "Empieza mañana"
        : `Faltan ${p.daysUntil} días${datesLabel ? ` · ${datesLabel}` : ""}`;
    case "finished":
      return "Camporee finalizado";
    default:
      return "Sin camporee anunciado";
  }
}

/** Día de agenda que se muestra por defecto: hoy si el camporee está en curso; si no, el primero. */
export const currentDayId = (p: CamporeePhase) => (p.phase === "live" ? `day-${p.day}` : "day-1");
