import { findHonor, honorCatalog, masterProgress } from "./honorService";

/**
 * Rangos de CampoDex: se suben con XP (puntos de experiencia).
 * No son las clases oficiales (Amigo, Compañero…): es una dinámica propia de la app.
 */

/** Cuánto XP da cada cosa. */
export const XP_RULES = {
  honorByLevel: { 1: 40, 2: 60, 3: 90 } as Record<number, number>,
  honorDefault: 40,
  masterComplete: 250,
  camporeeActivity: 10,
  clubMeeting: 15,
} as const;

export interface Rank {
  id: string;
  name: string;
  minXp: number;
  color: string;
  /** Nombre del ícono de lucide que lo representa. */
  icon: "Sprout" | "Footprints" | "Compass" | "Mountain" | "Shield" | "Flame" | "Star" | "Crown" | "Gem";
  motto: string;
}

export const RANKS: Rank[] = [
  { id: "recluta", name: "Recluta", minXp: 0, color: "#8A9A97", icon: "Sprout", motto: "Toda aventura empieza con un paso." },
  { id: "rastreador", name: "Rastreador", minXp: 150, color: "#2F855A", icon: "Footprints", motto: "Sigue las huellas y aprende del camino." },
  { id: "senderista", name: "Senderista", minXp: 400, color: "#0F766E", icon: "Compass", motto: "Ya sabes orientarte solo." },
  { id: "montanero", name: "Montañero", minXp: 800, color: "#1D4E89", icon: "Mountain", motto: "Subes más alto cada camporee." },
  { id: "guardian", name: "Guardián", minXp: 1400, color: "#6B3FA0", icon: "Shield", motto: "Cuidas a tu unidad y a tu club." },
  { id: "centinela", name: "Centinela", minXp: 2200, color: "#9C4221", icon: "Flame", motto: "Siempre listo, siempre fiel." },
  { id: "capitan", name: "Capitán", minXp: 3200, color: "#B7791F", icon: "Star", motto: "Otros siguen tu ejemplo." },
  { id: "comandante", name: "Comandante", minXp: 4500, color: "#B83280", icon: "Crown", motto: "Guías con servicio y carácter." },
  { id: "leyenda", name: "Leyenda JA", minXp: 6500, color: "#C9A227", icon: "Gem", motto: "Tu historia inspira a todo el campamento." },
];

/** Datos de una persona para calcular su XP (los da la base de datos o el modo demo). */
export interface XpInputs {
  honors: { honor_id: string; approved_at?: string }[];
  events: number;
  meetings: number;
  task_points: number;
  /** XP de misiones diarias (opcional: las versiones viejas de la base no lo traen). */
  mission_points?: number;
}

export interface XpBreakdown {
  total: number;
  honors: number;
  honorCount: number;
  masters: number;
  masterCount: number;
  events: number;
  meetings: number;
  tasks: number;
  missions: number;
}

export function computeXp(input: XpInputs): XpBreakdown {
  const earned = new Set(input.honors.map((h) => h.honor_id));
  let honors = 0;
  for (const id of earned) {
    const lvl = findHonor(id)?.level ?? 0;
    honors += XP_RULES.honorByLevel[lvl] ?? XP_RULES.honorDefault;
  }
  const masterCount = honorCatalog.masters.filter((m) => masterProgress(m, earned).complete).length;
  const masters = masterCount * XP_RULES.masterComplete;
  const events = (input.events || 0) * XP_RULES.camporeeActivity;
  const meetings = (input.meetings || 0) * XP_RULES.clubMeeting;
  const tasks = Math.max(0, input.task_points || 0);
  const missions = Math.max(0, input.mission_points || 0);
  return {
    total: honors + masters + events + meetings + tasks + missions,
    honors,
    honorCount: earned.size,
    masters,
    masterCount,
    events,
    meetings,
    tasks,
    missions,
  };
}

export interface RankStatus {
  rank: Rank;
  next: Rank | null;
  index: number;
  /** 0..1 dentro del rango actual. */
  progress: number;
  toNext: number;
}

export function rankFor(xp: number): RankStatus {
  let index = 0;
  for (let i = 0; i < RANKS.length; i++) if (xp >= RANKS[i].minXp) index = i;
  const rank = RANKS[index];
  const next = RANKS[index + 1] ?? null;
  const span = next ? next.minXp - rank.minXp : 1;
  return {
    rank,
    next,
    index,
    progress: next ? Math.min(1, (xp - rank.minXp) / span) : 1,
    toNext: next ? Math.max(0, next.minXp - xp) : 0,
  };
}

/** Misiones diarias: poco XP cada una (máximo 30 al día). Igual que mission_points() en la base. */
export type MissionId = "reflexion-leer" | "reflexion-compartir" | "mensaje-amigo" | "especialidad" | "agenda";

export interface Mission {
  id: MissionId;
  title: string;
  hint: string;
  xp: number;
}

export const MISSIONS: Mission[] = [
  { id: "reflexion-leer", title: "Lee la reflexión del día", hint: "Abre el versículo de hoy", xp: 5 },
  { id: "reflexion-compartir", title: "Comparte la reflexión", hint: "Envíala a alguien por WhatsApp o donde quieras", xp: 10 },
  { id: "mensaje-amigo", title: "Escríbele a un amigo", hint: "Manda un mensaje en CampoDex", xp: 5 },
  { id: "especialidad", title: "Repasa una especialidad", hint: "Abre los requisitos de cualquier especialidad", xp: 5 },
  { id: "agenda", title: "Revisa tu agenda", hint: "Mira lo que viene hoy", xp: 5 },
];
