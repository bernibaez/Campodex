import { supabase } from "./supabase";
import { storageService } from "./storageService";
import { membershipService } from "./membershipService";
import type { CredentialStatus } from "../types";

/**
 * Miembros inscritos para un camporee. El director elige quiénes de su club
 * van; en la puerta basta con escanear el QR del director para que entre todo
 * el grupo (set_camporee_presence en schema_inscritos.sql).
 */

export interface CampRosterRow {
  id: string;
  fullName: string;
  uniqueCode: string;
  category: string;
  position: string;
  credential: CredentialStatus;
  enrolled: boolean;
  present: "in" | "out" | null;
}

const demoKey = (camporeeId: string) => `demo_camp_roster_${camporeeId}`;
/** Código del director de la cuenta demo (ver mockData). */
export const DEMO_DIRECTOR_CODE = "DIR-2027-0115";

type Listener = () => void;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((fn) => fn());

export const camporeeRosterService = {
  onChange(fn: Listener) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  async list(live: boolean, camporeeId: string): Promise<CampRosterRow[]> {
    if (!live || !supabase) {
      const [members, ids, presence] = await Promise.all([
        membershipService.roster(false),
        storageService.get<string[]>(demoKey(camporeeId), []),
        storageService.get<Record<string, { camporeeId: string; status: "in" | "out" }>>("camporee_presence", {}),
      ]);
      return members
        .filter((m) => m.membership !== "rejected")
        .map((m) => {
          const p = presence[m.uniqueCode.toUpperCase()];
          const credential: CredentialStatus =
            m.membership === "active"
              ? m.classStatus && m.classStatus !== "aprobada"
                ? "pending"
                : "active"
              : m.membership === "inactive"
                ? "inactive"
                : "pending";
          return {
            id: m.id,
            fullName: m.fullName,
            uniqueCode: m.uniqueCode,
            category: m.category,
            position: m.position,
            credential,
            enrolled: ids.includes(m.id),
            present: p && p.camporeeId === camporeeId ? p.status : null,
          };
        });
    }
    const { data, error } = await supabase.rpc("camporee_roster", { p_camporee: camporeeId });
    if (error) throw error;
    return ((data as any[]) ?? []).map((r) => ({
      id: r.id,
      fullName: r.full_name,
      uniqueCode: r.unique_code ?? "",
      category: r.category ?? "",
      position: r.position ?? "Miembro",
      credential: r.credential as CredentialStatus,
      enrolled: !!r.enrolled,
      present: r.present ?? null,
    }));
  },

  async save(live: boolean, camporeeId: string, ids: string[]): Promise<void> {
    if (!live || !supabase) {
      await storageService.set(demoKey(camporeeId), ids);
      emit();
      return;
    }
    const { error } = await supabase.rpc("set_camporee_roster", { p_camporee: camporeeId, p_profiles: ids });
    if (error) throw error;
    emit();
  },

  /** Demo: códigos de los inscritos (para que la puerta haga entrar al grupo). */
  /**
   * Clubes que participan en el camporee: los que tienen la inscripción aprobada
   * por la organización. Solo cuentas reales (en la demo salen de las inscripciones locales).
   */
  async participatingClubs(camporeeId: string): Promise<{ id: string; name: string; association: string }[]> {
    if (!supabase) return [];
    const { data, error } = await supabase.rpc("camporee_participating_clubs", { p_camporee: camporeeId });
    if (error || !Array.isArray(data)) return [];
    return (data as { slug: string; name: string; association: string | null }[]).map((r) => ({
      id: r.slug,
      name: r.name,
      association: r.association ?? "",
    }));
  },

  async demoEnrolledCodes(camporeeId: string): Promise<{ code: string; name: string; active: boolean }[]> {
    const rows = await camporeeRosterService.list(false, camporeeId);
    return rows.filter((r) => r.enrolled).map((r) => ({ code: r.uniqueCode, name: r.fullName, active: r.credential === "active" }));
  },

  emit,
};
