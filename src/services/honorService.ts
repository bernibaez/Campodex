import { useEffect, useMemo, useState } from "react";
import { supabase, isSupabaseConfigured, requireSupabase } from "./supabase";
import { storageService } from "./storageService";
import { uploadMediaToSupabaseStorage } from "./campconexApi";
import bundledHonors from "../data/honors.json";
import bundledMasters from "../data/honorMasters.json";

export interface Honor {
  id: string;
  code: string | null;
  name: string;
  category: string;
  level: number | null;
  english: string | null;
  origin?: string | null; // quién creó la especialidad (Asociación General, DSA…)
  description?: string | null; // descripción corta (incluida en la app)
  sort: number;
}

/** Maestría: exige un mínimo de especialidades por grupo (y a veces algunas obligatorias). */
export interface HonorMaster {
  id: string;
  name: string;
  english: string | null;
  category: string | null;
  required_count: number;
  rule: string | null;
  mandatory: string[];
  groups: { label: string | null; min: number; honor_ids: string[] }[];
  sort: number;
}

/** Especialidad obtenida por una persona: siempre la registra otro (director u organizador). */
export interface MemberHonor {
  id: string;
  profile_id: string;
  honor_id: string;
  approved_by_name: string;
  approved_at: string;
  evidence_url: string | null;
  signature_svg: string | null;
  notes: string | null;
}

const HONORS = bundledHonors as Honor[];
const MASTERS = bundledMasters as HonorMaster[];
const LOCAL_KEY = "memberHonors"; // modo demo / sin base de datos: { [profileId]: MemberHonor[] }

/** Catálogo completo de especialidades JA, agrupado por categoría (en el orden oficial). */
export function honorsByCategory(list: Honor[] = HONORS): { category: string; honors: Honor[] }[] {
  const map = new Map<string, Honor[]>();
  for (const h of [...list].sort((a, b) => a.sort - b.sort)) {
    if (!map.has(h.category)) map.set(h.category, []);
    map.get(h.category)!.push(h);
  }
  return [...map.entries()].map(([category, honors]) => ({ category, honors }));
}

export const honorCatalog = { honors: HONORS, masters: MASTERS };
export const findHonor = (id: string) => HONORS.find((h) => h.id === id) ?? null;

/**
 * Progreso de una maestría: en cada grupo cuentan como máximo su mínimo exigido,
 * y la maestría se completa cuando todos los grupos llegan a su mínimo y no falta
 * ninguna especialidad obligatoria.
 */
export function masterProgress(master: HonorMaster, earned: Set<string>) {
  const groups = master.groups.map((g, i) => {
    const done = g.honor_ids.filter((id) => earned.has(id));
    return {
      label: g.label ?? (master.groups.length > 1 ? `Grupo ${i + 1}` : null),
      min: g.min,
      done,
      counted: Math.min(done.length, g.min),
      remaining: g.honor_ids.filter((id) => !earned.has(id)),
      complete: done.length >= g.min,
    };
  });
  const missingMandatory = master.mandatory.filter((id) => !earned.has(id));
  const count = Math.min(
    groups.reduce((n, g) => n + g.counted, 0),
    master.required_count,
  );
  const complete = groups.every((g) => g.complete) && missingMandatory.length === 0;
  return {
    count,
    required: master.required_count,
    pct: master.required_count ? count / master.required_count : 0,
    complete,
    groups,
    missingMandatory,
  };
}

async function readLocal(profileId: string): Promise<MemberHonor[]> {
  const all = await storageService.get<Record<string, MemberHonor[]>>(LOCAL_KEY, {});
  return all[profileId] ?? [];
}
async function writeLocal(profileId: string, list: MemberHonor[]) {
  const all = await storageService.get<Record<string, MemberHonor[]>>(LOCAL_KEY, {});
  all[profileId] = list;
  await storageService.set(LOCAL_KEY, all);
}

const reqCache = new Map<string, string[]>();

export const honorService = {
  /** Requisitos oficiales de una especialidad (se guardan en la base de datos). */
  async requirements(honorId: string): Promise<string[] | null> {
    if (reqCache.has(honorId)) return reqCache.get(honorId)!;
    if (!supabase) return null;
    const { data, error } = await supabase.from("honors").select("requirements").eq("id", honorId).maybeSingle();
    if (error || !data) return null;
    const list = Array.isArray(data.requirements) ? (data.requirements as string[]) : [];
    reqCache.set(honorId, list);
    return list;
  },

  /** Especialidades obtenidas por una persona (la propia, o la de un miembro al que se puede ver). */
  async memberHonors(profileId: string, live: boolean): Promise<MemberHonor[]> {
    if (!live || !supabase) return readLocal(profileId);
    const { data, error } = await supabase
      .from("member_honors")
      .select("id, profile_id, honor_id, approved_by_name, approved_at, evidence_url, signature_svg, notes")
      .eq("profile_id", profileId)
      .order("approved_at", { ascending: false });
    if (error) {
      // Tabla aún no instalada → se trabaja con la copia local.
      if (/does not exist|PGRST205|42P01/i.test(`${error.message} ${error.code}`)) return readLocal(profileId);
      throw error;
    }
    return (data ?? []) as MemberHonor[];
  },

  /**
   * Registrar especialidades aprobadas para OTRA persona. La base de datos vuelve a
   * comprobar que quien aprueba es organizador o director del club de esa persona.
   */
  async award(input: {
    live: boolean;
    profileId: string;
    clubId: string | null;
    honorIds: string[];
    approverId: string;
    approverName: string;
    signature: string | null;
    evidenceLocalUri: string | null;
    notes: string | null;
  }): Promise<void> {
    if (input.profileId === input.approverId) throw new Error("Nadie puede aprobarse sus propias especialidades.");
    if (!input.signature && !input.evidenceLocalUri) throw new Error("Añade la firma digital o la foto de la firma.");
    const now = new Date().toISOString();

    if (!input.live || !isSupabaseConfigured) {
      const list = await readLocal(input.profileId);
      const rest = list.filter((m) => !input.honorIds.includes(m.honor_id));
      const added = input.honorIds.map((honorId) => ({
        id: `local-${honorId}-${Date.now()}`,
        profile_id: input.profileId,
        honor_id: honorId,
        approved_by_name: input.approverName,
        approved_at: now,
        evidence_url: input.evidenceLocalUri,
        signature_svg: input.signature,
        notes: input.notes,
      }));
      await writeLocal(input.profileId, [...added, ...rest]);
      return;
    }

    const evidenceUrl = input.evidenceLocalUri
      ? (await uploadMediaToSupabaseStorage(input.evidenceLocalUri, "evidence", `firma-${input.profileId}`)) ?? null
      : null;
    const { error } = await requireSupabase()
      .from("member_honors")
      .upsert(
        input.honorIds.map((honorId) => ({
          profile_id: input.profileId,
          honor_id: honorId,
          club_id: input.clubId,
          approved_by: input.approverId,
          approved_by_name: input.approverName,
          approved_at: now,
          evidence_url: evidenceUrl,
          signature_svg: input.signature,
          notes: input.notes,
        })),
        { onConflict: "profile_id,honor_id" },
      );
    if (error) throw error;
  },
};

/** Hook: especialidades obtenidas de una persona + set de ids para filtrar y calcular maestrías. */
export function useMemberHonors(profileId: string | null, live: boolean) {
  const [list, setList] = useState<MemberHonor[]>([]);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    if (!profileId) {
      setList([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    honorService
      .memberHonors(profileId, live)
      .then((l) => active && setList(l))
      .catch(() => active && setList([]))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [profileId, live, version]);

  const earned = useMemo(() => new Set(list.map((m) => m.honor_id)), [list]);
  return { list, earned, loading, reload: () => setVersion((v) => v + 1) };
}
