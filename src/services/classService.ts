import { supabase, isSupabaseConfigured } from "./supabase";
import { storageService } from "./storageService";
import { classById, type ClassId } from "../data/clasesProgresivas";

/**
 * Clase progresiva que hace el conquistador, sus evidencias y su tarjeta.
 *
 *  · Al registrarse elige la clase. Si no es Amigo, sube foto de la tarjeta
 *    firmada o del certificado de graduación de la clase anterior.
 *  · El director del club (u organizador) revisa la evidencia y la aprueba.
 *  · En la tarjeta se van tachando los puntos completados durante el año.
 *
 * Con base de datos: tablas class_enrollments / class_progress y el bucket
 * privado class-evidence. En demo todo se guarda en el teléfono.
 */

export type EvidenceKind = "tarjeta" | "certificado";
export type EnrollmentStatus = "sin-evidencia" | "pendiente" | "aprobada" | "rechazada";

export interface ClassEvidence {
  kind: EvidenceKind;
  /** En base de datos: ruta dentro del bucket privado. En demo: URI local. */
  path: string;
}

export interface ClassEnrollment {
  classId: ClassId;
  status: EnrollmentStatus;
  evidence: ClassEvidence[];
  updatedAt: string;
}

export interface ClassCtx {
  meId: string;
  live: boolean;
}

export interface ClassState {
  enrollment: ClassEnrollment | null;
  /** Punto de la tarjeta → fecha en que se tachó. */
  progress: Record<string, string>;
}

interface PendingSignup {
  classId: ClassId;
  evidence: { kind: EvidenceKind; uri: string }[];
}

const demoKey = (me: string) => `class_${me}`;
const pendingKey = (email: string) => `pendingClass_${email.trim().toLowerCase()}`;
const BUCKET = "class-evidence";

type Listener = () => void;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((fn) => fn());

async function uploadEvidence(uri: string): Promise<string | null> {
  if (!supabase) return null;
  // Sin esquema (file:, content:, blob:…) ya es una ruta del bucket.
  if (!/^[a-z][a-z0-9+.-]*:/i.test(uri)) return uri;
  const { data: s } = await supabase.auth.getSession();
  const uid = s.session?.user.id;
  if (!uid) return null;
  const res = await fetch(uri);
  const buffer = await res.arrayBuffer();
  const type = res.headers.get("content-type") || "image/jpeg";
  const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
  const path = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, buffer, { contentType: type, upsert: false });
  if (error) throw error;
  return path;
}

function statusFor(classId: ClassId, evidenceCount: number): EnrollmentStatus {
  if (classId === "amigo") return "aprobada"; // primera clase: no hay nada que demostrar
  return evidenceCount > 0 ? "pendiente" : "sin-evidencia";
}

export const classService = {
  onChange(fn: Listener) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  async load(ctx: ClassCtx): Promise<ClassState> {
    if (!ctx.live || !supabase) {
      return storageService.get<ClassState>(demoKey(ctx.meId), { enrollment: null, progress: {} });
    }
    const [{ data: e }, { data: p }] = await Promise.all([
      supabase.from("class_enrollments").select("class_id, status, evidence, updated_at").eq("profile_id", ctx.meId).maybeSingle(),
      supabase.from("class_progress").select("class_id, item_id, done_at").eq("profile_id", ctx.meId),
    ]);
    const enrollment: ClassEnrollment | null = e
      ? {
          classId: (e as any).class_id,
          status: (e as any).status,
          evidence: ((e as any).evidence ?? []) as ClassEvidence[],
          updatedAt: (e as any).updated_at,
        }
      : null;
    const progress: Record<string, string> = {};
    for (const r of (p as any[]) ?? []) {
      if (!enrollment || r.class_id === enrollment.classId) progress[r.item_id] = r.done_at;
    }
    return { enrollment, progress };
  },

  /**
   * Elige (o cambia) la clase. Las evidencias son URIs locales de fotos;
   * con base de datos se suben al bucket privado.
   */
  async setClass(ctx: ClassCtx, classId: ClassId, evidence: { kind: EvidenceKind; uri: string }[]): Promise<void> {
    if (!classById(classId)) throw new Error("Clase no válida");
    if (!ctx.live || !supabase) {
      const st = await classService.load(ctx);
      const changed = st.enrollment?.classId !== classId;
      const ev = evidence.map((x) => ({ kind: x.kind, path: x.uri }));
      const next: ClassState = {
        enrollment: {
          classId,
          status: statusFor(classId, ev.length),
          evidence: ev,
          updatedAt: new Date().toISOString(),
        },
        progress: changed ? {} : st.progress,
      };
      await storageService.set(demoKey(ctx.meId), next);
      emit();
      return;
    }
    const paths: ClassEvidence[] = [];
    for (const x of evidence) {
      const path = await uploadEvidence(x.uri);
      if (path) paths.push({ kind: x.kind, path });
    }
    const { error } = await supabase.rpc("set_my_class", { p_class: classId, p_evidence: paths });
    if (error) throw error;
    emit();
  },

  /** Agrega evidencia a la clase actual (por ejemplo, si la dejó para después). */
  async addEvidence(ctx: ClassCtx, kind: EvidenceKind, uri: string): Promise<void> {
    const st = await classService.load(ctx);
    if (!st.enrollment) throw new Error("Primero elige tu clase");
    const keep = st.enrollment.evidence.map((e) => ({ kind: e.kind, uri: e.path }));
    await classService.setClass(ctx, st.enrollment.classId, [...keep, { kind, uri }]);
  },

  /** Tacha o destacha un punto de la tarjeta. */
  async toggleItem(ctx: ClassCtx, classId: ClassId, itemId: string, done: boolean): Promise<void> {
    if (!ctx.live || !supabase) {
      const st = await classService.load(ctx);
      if (done) st.progress[itemId] = new Date().toISOString();
      else delete st.progress[itemId];
      await storageService.set(demoKey(ctx.meId), st);
      emit();
      return;
    }
    const q = done
      ? supabase.from("class_progress").upsert({ profile_id: ctx.meId, class_id: classId, item_id: itemId })
      : supabase.from("class_progress").delete().eq("profile_id", ctx.meId).eq("class_id", classId).eq("item_id", itemId);
    const { error } = await q;
    if (error) throw error;
    emit();
  },

  /** URL para ver una evidencia (firmada y temporal si está en la base de datos). */
  async evidenceUrl(ctx: ClassCtx, ev: ClassEvidence): Promise<string | null> {
    if (!ctx.live || !supabase) return ev.path;
    const { data } = await supabase.storage.from(BUCKET).createSignedUrl(ev.path, 60 * 10);
    return data?.signedUrl ?? null;
  },

  // ---- Registro: la cuenta aún no existe cuando se eligen las fotos ----

  /** Guarda la elección del registro hasta que haya sesión. */
  async savePendingSignup(email: string, classId: ClassId, evidence: { kind: EvidenceKind; uri: string }[]) {
    await storageService.set<PendingSignup>(pendingKey(email), { classId, evidence });
  },

  /** Si quedó una elección del registro, la sube ahora que hay sesión. Nunca lanza error. */
  async flushPending(ctx: ClassCtx, email: string | undefined): Promise<void> {
    if (!email) return;
    try {
      const pending = await storageService.get<PendingSignup | null>(pendingKey(email), null);
      if (!pending) return;
      const live = ctx.live && isSupabaseConfigured;
      await classService.setClass({ ...ctx, live }, pending.classId, pending.evidence);
      await storageService.remove(pendingKey(email));
    } catch {
      // Se reintenta en el próximo inicio.
    }
  },
};
