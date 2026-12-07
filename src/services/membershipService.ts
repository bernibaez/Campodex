import { supabase } from "./supabase";
import { storageService } from "./storageService";
import type { ClassId } from "../data/clasesProgresivas";
import type { ClassEvidence, EnrollmentStatus } from "./classService";
import type { CredentialStatus } from "../types";

/**
 * Membresía del club y estado del QR.
 *
 *  · Quien se registra en un club queda "pendiente" hasta que el director
 *    lo aprueba (junto con la evidencia de su clase).
 *  · El QR solo queda activo con club + membresía activa + clase aprobada.
 *
 * La base de datos decide todo (schema_membresia.sql). En demo se simula en
 * el teléfono con algunas solicitudes de ejemplo.
 */

export type MembershipStatus = "none" | "pending" | "active" | "rejected" | "inactive";

export interface RosterMember {
  id: string;
  fullName: string;
  uniqueCode: string;
  category: string;
  position: string;
  birthDate: string | null;
  membership: MembershipStatus;
  note: string | null;
  createdAt: string;
  classId: ClassId | null;
  classStatus: EnrollmentStatus | null;
  evidence: ClassEvidence[];
}

export interface MyCredential {
  status: CredentialStatus;
  membership: MembershipStatus | null;
  note: string | null;
  classStatus: EnrollmentStatus | null;
}

/** ¿El director tiene algo que revisar de esta persona? */
export const needsReview = (m: RosterMember) => m.membership === "pending" || m.classStatus === "pendiente";

type Listener = () => void;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((fn) => fn());

// ---------- Demo ----------
const DEMO_KEY = "demo_club_roster";
const DEMO_ROSTER: RosterMember[] = [
  {
    id: "demo-req-laura",
    fullName: "Laura Peña Castillo",
    uniqueCode: "CQ-2026-LP4821",
    category: "Conquistador",
    position: "Miembro",
    birthDate: "2012-03-14",
    membership: "pending",
    note: null,
    createdAt: new Date(Date.now() - 36e5 * 5).toISOString(),
    classId: "orientador",
    classStatus: "pendiente",
    evidence: [],
  },
  {
    id: "demo-req-kevin",
    fullName: "Kevin Almonte",
    uniqueCode: "CQ-2026-KA1190",
    category: "Conquistador",
    position: "Miembro",
    birthDate: "2014-07-02",
    membership: "pending",
    note: null,
    createdAt: new Date(Date.now() - 36e5 * 26).toISOString(),
    classId: "companero",
    classStatus: "sin-evidencia",
    evidence: [],
  },
  {
    id: "demo-mem-sofia",
    fullName: "Sofía Rodríguez",
    uniqueCode: "CQ-2025-SR7710",
    category: "Conquistador",
    position: "Capitán de Unidad",
    birthDate: "2011-11-20",
    membership: "active",
    note: null,
    createdAt: "2025-02-01T12:00:00Z",
    classId: "viajero",
    classStatus: "aprobada",
    evidence: [],
  },
  {
    id: "demo-mem-andres",
    fullName: "Andrés Polanco",
    uniqueCode: "CQ-2025-AP3302",
    category: "Conquistador",
    position: "Miembro",
    birthDate: "2013-05-09",
    membership: "inactive",
    note: null,
    createdAt: "2025-03-11T12:00:00Z",
    classId: "explorador",
    classStatus: "aprobada",
    evidence: [],
  },
];

async function demoRoster(): Promise<RosterMember[]> {
  return storageService.get<RosterMember[]>(DEMO_KEY, DEMO_ROSTER);
}

export const membershipService = {
  onChange(fn: Listener) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  /** Estado del QR de la persona con sesión. null si la base de datos aún no tiene el módulo. */
  async myCredential(live: boolean): Promise<MyCredential | null> {
    if (!live || !supabase) return null;
    const { data, error } = await supabase.rpc("my_credential_status");
    if (error || !data) return null;
    const d = data as any;
    return {
      status: (d.status as CredentialStatus) ?? "active",
      membership: d.membership ?? null,
      note: d.note ?? null,
      classStatus: d.class_status ?? null,
    };
  },

  /** Miembros y solicitudes del club del director. */
  async roster(live: boolean): Promise<RosterMember[]> {
    if (!live || !supabase) return demoRoster();
    const { data, error } = await supabase.rpc("club_roster");
    if (error) throw error;
    return ((data as any[]) ?? []).map((r) => ({
      id: r.id,
      fullName: r.full_name,
      uniqueCode: r.unique_code ?? "",
      category: r.category ?? "",
      position: r.position ?? "Miembro",
      birthDate: r.birth_date ?? null,
      membership: r.membership_status,
      note: r.membership_note ?? null,
      createdAt: r.created_at,
      classId: r.class_id ?? null,
      classStatus: r.class_status ?? null,
      evidence: (r.class_evidence ?? []) as ClassEvidence[],
    }));
  },

  /** Aprobar o rechazar la solicitud y la evidencia de la clase. */
  async review(live: boolean, id: string, approve: boolean, note?: string): Promise<void> {
    if (!live || !supabase) {
      const list = await demoRoster();
      const next = list.map((m) =>
        m.id !== id
          ? m
          : {
              ...m,
              membership: (approve ? "active" : "rejected") as MembershipStatus,
              note: note?.trim() || null,
              classStatus:
                approve && m.classStatus !== "pendiente" ? m.classStatus : ((approve ? "aprobada" : "rechazada") as EnrollmentStatus),
            },
      );
      await storageService.set(DEMO_KEY, next);
      emit();
      return;
    }
    const { error } = await supabase.rpc("review_member", { p_profile: id, p_approve: approve, p_note: note ?? null });
    if (error) throw error;
    emit();
  },

  /** Marcar a un miembro aprobado como activo o inactivo. */
  async setActive(live: boolean, id: string, active: boolean): Promise<void> {
    if (!live || !supabase) {
      const list = await demoRoster();
      await storageService.set(
        DEMO_KEY,
        list.map((m) => (m.id === id ? { ...m, membership: (active ? "active" : "inactive") as MembershipStatus } : m)),
      );
      emit();
      return;
    }
    const { error } = await supabase.rpc("set_member_active", { p_profile: id, p_active: active });
    if (error) throw error;
    emit();
  },

  /** Reinicia las solicitudes de ejemplo del modo demo. */
  async resetDemo() {
    await storageService.set(DEMO_KEY, DEMO_ROSTER);
    emit();
  },
};

export function friendlyMembershipError(err: unknown): string {
  const msg = (err as { message?: string })?.message ?? String(err);
  if (/Solo el director|Solo un organizador/i.test(msg)) return "Solo el director del club o un organizador puede hacer esto.";
  if (/Could not find the function|does not exist|PGRST202/i.test(msg))
    return "Falta actualizar la base de datos: vuelve a ejecutar supabase/setup.sql.";
  if (/network|fetch/i.test(msg)) return "Sin conexión con el servidor.";
  return msg;
}
