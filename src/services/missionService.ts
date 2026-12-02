import { supabase } from "./supabase";
import { storageService } from "./storageService";
import { MISSIONS, type MissionId } from "./rankService";

/**
 * Misiones diarias. Con base de datos se reclaman con claim_mission() (los puntos
 * los fija el servidor y solo cuentan una vez al día). En demo se guardan en el teléfono.
 */

export interface MissionCtx {
  meId: string;
  live: boolean;
}

type DemoMissions = Record<string, MissionId[]>; // día → misiones hechas
const demoKey = (me: string) => `missions_${me}`;

/** Día de hoy en el teléfono (AAAA-MM-DD). */
export function todayKey(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

type Listener = (claimed?: { id: MissionId; xp: number }) => void;
const listeners = new Set<Listener>();
const emit = (claimed?: { id: MissionId; xp: number }) => listeners.forEach((fn) => fn(claimed));

export const missionService = {
  /** Avisa cuando cambian las misiones (y cuál se acaba de cumplir, para el aviso de +XP). */
  onChange(fn: Listener) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  async today(ctx: MissionCtx): Promise<MissionId[]> {
    if (!ctx.live || !supabase) {
      const all = await storageService.get<DemoMissions>(demoKey(ctx.meId), {});
      return all[todayKey()] ?? [];
    }
    const { data, error } = await supabase.rpc("my_missions_today");
    if (error) return [];
    return (data as MissionId[]) ?? [];
  },

  /** Marca una misión como hecha. Devuelve true si es nueva hoy. Nunca lanza error. */
  async claim(ctx: MissionCtx, id: MissionId): Promise<boolean> {
    const mission = MISSIONS.find((m) => m.id === id);
    if (!mission || !ctx.meId) return false;
    try {
      if (!ctx.live || !supabase) {
        const all = await storageService.get<DemoMissions>(demoKey(ctx.meId), {});
        const day = todayKey();
        const done = all[day] ?? [];
        if (done.includes(id)) return false;
        all[day] = [...done, id];
        await storageService.set(demoKey(ctx.meId), all);
        emit({ id, xp: mission.xp });
        return true;
      }
      const { data, error } = await supabase.rpc("claim_mission", { m: id });
      if (error) return false;
      const isNew = !!(data as { new?: boolean } | null)?.new;
      if (isNew) emit({ id, xp: mission.xp });
      return isNew;
    } catch {
      return false;
    }
  },

  /** XP total de misiones en demo (con base de datos viene en xp_inputs). */
  async demoTotal(me: string): Promise<number> {
    const all = await storageService.get<DemoMissions>(demoKey(me), {});
    return Object.values(all)
      .flat()
      .reduce((n, id) => n + (MISSIONS.find((m) => m.id === id)?.xp ?? 0), 0);
  },
};
