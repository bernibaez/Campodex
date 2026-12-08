import { supabase } from "./supabase";
import { storageService } from "./storageService";
import type { Screen } from "../types";
import { camporeeRosterService, DEMO_DIRECTOR_CODE } from "./camporeeRosterService";

export interface GateResult {
  name?: string;
  /** true si se escaneó el QR de un director y entró/salió su grupo. */
  group: boolean;
  club?: string;
  /** Personas que entraron o salieron (incluye al escaneado). */
  count: number;
  /** Inscritos que no entraron porque su QR ya no está activo. */
  skipped: string[];
}

/**
 * Modo camporee: se activa cuando un organizador marca la entrada de la persona
 * en la puerta del camporee (escaneando su código). Mientras esté dentro, la app
 * muestra el mapa, el ranking de clubes y lo demás que solo sirve en el camporee.
 */

export interface CamporeeStatus {
  inCamp: boolean;
  camporeeId?: string;
  title?: string;
  since?: string;
}

/** Pantallas que solo funcionan dentro del camporee (el mapa interactivo está siempre disponible). */
export const CAMPOREE_ONLY_SCREENS: Screen[] = ["ranking", "food", "lost", "specialty-workshops"];

type DemoPresence = Record<string, { camporeeId: string; title: string; status: "in" | "out"; at: string }>;
const DEMO_KEY = "camporee_presence";

type Listener = () => void;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((fn) => fn());

export const camporeeModeService = {
  onChange(fn: Listener) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  /** Estado de la cuenta actual. En demo se busca por su código (GM-2027-0842…). */
  async myStatus(live: boolean, code: string): Promise<CamporeeStatus> {
    if (!live || !supabase) {
      const all = await storageService.get<DemoPresence>(DEMO_KEY, {});
      const p = all[code.toUpperCase()];
      return p?.status === "in" ? { inCamp: true, camporeeId: p.camporeeId, title: p.title, since: p.at } : { inCamp: false };
    }
    const { data, error } = await supabase.rpc("my_camporee_status");
    if (error || !data) return { inCamp: false };
    const r = data as { camporee_id: string; title: string; since: string };
    return { inCamp: true, camporeeId: r.camporee_id, title: r.title, since: r.since };
  },

  /**
   * Solo organizadores: marca entrada (true) o salida (false) por código.
   * Si el código es de un director, entra o sale también todo su grupo inscrito.
   */
  async setPresence(opts: { live: boolean; code: string; camporeeId: string; title: string; inCamp: boolean }): Promise<GateResult> {
    const code = opts.code.trim().toUpperCase();
    if (!opts.live || !supabase) {
      const all = await storageService.get<DemoPresence>(DEMO_KEY, {});
      const at = new Date().toISOString();
      const mark = (c: string) =>
        (all[c.toUpperCase()] = { camporeeId: opts.camporeeId, title: opts.title, status: opts.inCamp ? "in" : "out", at });
      mark(code);
      const result: GateResult = { group: false, count: 1, skipped: [] };
      if (code === DEMO_DIRECTOR_CODE) {
        const members = await camporeeRosterService.demoEnrolledCodes(opts.camporeeId);
        result.group = true;
        result.name = "Josué Rodríguez";
        result.club = "Leones de Judá";
        for (const m of members) {
          if (opts.inCamp && !m.active) {
            result.skipped.push(m.name);
            continue;
          }
          mark(m.code);
          result.count += 1;
        }
      }
      await storageService.set(DEMO_KEY, all);
      emit();
      camporeeRosterService.emit();
      return result;
    }
    const { data, error } = await supabase.rpc("set_camporee_presence", { p_code: code, p_camporee: opts.camporeeId, p_in: opts.inCamp });
    if (error) throw error;
    emit();
    camporeeRosterService.emit();
    const d = (data ?? {}) as { full_name?: string; group?: boolean; club?: string; count?: number; skipped?: string[] };
    return { name: d.full_name, group: !!d.group, club: d.club, count: d.count ?? 1, skipped: d.skipped ?? [] };
  },

  /** Escucha cambios del propio estado en tiempo real (cuando el organizador escanea). */
  listen(live: boolean, meId: string): () => void {
    if (!live || !supabase) return () => undefined;
    const client = supabase;
    const key = `presence-${meId}`;
    // Supabase reutiliza canales con el mismo nombre: si ya existe, no se le agregan callbacks.
    if (client.getChannels().some((c) => c.topic === `realtime:${key}`)) return () => undefined;
    const ch = client
      .channel(key)
      .on("postgres_changes", { event: "*", schema: "public", table: "camporee_presence", filter: `profile_id=eq.${meId}` }, () => emit())
      .subscribe();
    return () => {
      client.removeChannel(ch);
    };
  },
};
