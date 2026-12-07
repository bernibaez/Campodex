import { supabase } from "./supabase";
import { storageService } from "./storageService";
import { uploadMediaToSupabaseStorage } from "./campconexApi";
import type { XpInputs } from "./rankService";
import { missionService } from "./missionService";

/**
 * Red social de CampoDex: perfiles públicos, amistades y mensajes directos.
 * Con base de datos usa las funciones de supabase/schema_social.sql; en modo demo
 * guarda todo en el teléfono y simula a otras personas.
 */

export type FriendshipState = "self" | "none" | "sent" | "received" | "friends";

export interface PersonSummary {
  id: string;
  fullName: string;
  photoUrl?: string | null;
  category?: string | null;
  clubName?: string | null;
  associationCode?: string | null;
}

export interface PublicProfile extends PersonSummary {
  bio?: string | null;
  position?: string | null;
  role?: string | null;
  associationName?: string | null;
  memberSince?: string | null;
  friendCount: number;
  friendship: FriendshipState;
  friendshipId?: string | null;
  blocked: boolean;
  canConnect: boolean;
  xp: XpInputs;
}

export interface FriendRow {
  friendshipId: string;
  person: PersonSummary;
  status: "pending" | "accepted";
  direction: "sent" | "received";
  createdAt: string;
}

export interface Conversation {
  person: PersonSummary;
  lastBody: string;
  lastAt: string;
  lastFromMe: boolean;
  unread: number;
}

export interface ChatMessage {
  id: string;
  sender: string;
  recipient: string;
  body: string;
  createdAt: string;
  readAt?: string | null;
}

export interface SocialContext {
  meId: string;
  live: boolean;
  /** Para el modo demo: club de la cuenta demo. */
  clubName?: string;
}

/** Canales de tiempo real compartidos (uno por cuenta). */
const liveChannels = new Map<string, { channel: ReturnType<NonNullable<typeof supabase>["channel"]>; users: number }>();

// ---------- Avisos de cambios (para refrescar pantallas) -----------------
type Listener = () => void;
const listeners = new Set<Listener>();
export function onSocialChange(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function emit() {
  listeners.forEach((fn) => fn());
}

export function friendlySocialError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e ?? "");
  if (/row-level security|violates/i.test(msg))
    return "No se puede: puede que no sean amigos, que haya un bloqueo o que sea un menor de otro club.";
  if (/duplicate|unique/i.test(msg)) return "Ya existe una solicitud entre ustedes.";
  if (/does not exist|42883|42P01|PGRST202/i.test(msg))
    return "Falta instalar la red social en la base de datos (vuelve a ejecutar setup.sql).";
  if (/fetch|network/i.test(msg)) return "Sin conexión. Inténtalo de nuevo.";
  return msg || "Algo salió mal.";
}

const emptyXp = (): XpInputs => ({ honors: [], events: 0, meetings: 0, task_points: 0, mission_points: 0 });

// =====================================================================
// MODO DEMO
// =====================================================================
const DEMO_PEOPLE: (PublicProfile & { replies: string[] })[] = [
  {
    id: "demo-p-sofia", fullName: "Sofía Peña", category: "Conquistador", clubName: "Leones de Judá",
    associationCode: "ACD", associationName: "Asociación Central Dominicana", position: "Capitana de unidad",
    bio: "Amo acampar y los nudos 🏕️", friendCount: 14, friendship: "none", blocked: false, canConnect: true,
    xp: { honors: ["recreacion-nudos-i", "naturaleza-aves-i", "recreacion-habilidades-de-campamento-i-arte-de-acampar-i", "artes-manual-ceramica"].map((honor_id) => ({ honor_id })), events: 18, meetings: 22, task_points: 120 },
    replies: ["¡Hola! ¿Cómo vas con las especialidades?", "Nos vemos en la reunión del sábado 🙌", "Jaja sí, el camporee estuvo increíble"],
  },
  {
    id: "demo-p-mateo", fullName: "Mateo Guzmán", category: "Conquistador", clubName: "Leones de Judá",
    associationCode: "ACD", associationName: "Asociación Central Dominicana", position: "Miembro",
    bio: "Futuro Guía Mayor", friendCount: 9, friendship: "none", blocked: false, canConnect: true,
    xp: { honors: ["recreacion-nudos-i"].map((honor_id) => ({ honor_id })), events: 6, meetings: 10, task_points: 30 },
    replies: ["¡Qué tal!", "Dale, me apunto", "¿Tienes los requisitos de Primeros auxilios?"],
  },
  {
    id: "demo-p-valeria", fullName: "Valeria Santos", category: "Guía Mayor", clubName: "Águilas del Este",
    associationCode: "ADOSE", associationName: "Asociación Dominicana del Sureste", position: "Instructora",
    bio: "Instructora de Naturaleza 🌿", friendCount: 41, friendship: "none", blocked: false, canConnect: true,
    xp: { honors: ["naturaleza-aves-i", "naturaleza-aves-ii", "naturaleza-arboles-i", "naturaleza-insectos-i", "naturaleza-mamiferos-i", "recreacion-nudos-i", "recreacion-habilidades-de-campamento-i-arte-de-acampar-i", "recreacion-habilidades-de-campamento-ii-arte-de-acampar-ii"].map((honor_id) => ({ honor_id })), events: 40, meetings: 55, task_points: 640 },
    replies: ["¡Bendiciones! 🙏", "Claro, te paso la guía de Aves", "¿Vas al próximo camporee?"],
  },
  {
    id: "demo-p-andres", fullName: "Andrés Félix", category: "Guía Mayor", clubName: "Estrellas del Norte",
    associationCode: "ADN", associationName: "Asociación Dominicana del Norte", position: "Director",
    bio: "Director de club · Santiago", friendCount: 63, friendship: "none", blocked: false, canConnect: true,
    xp: { honors: ["recreacion-nudos-i", "recreacion-habilidades-de-campamento-i-arte-de-acampar-i", "vocacionales-computadoras-i"].map((honor_id) => ({ honor_id })), events: 70, meetings: 120, task_points: 1500 },
    replies: ["Saludos desde Santiago", "Con gusto", "Te escribo luego 👍"],
  },
];
const DEMO_INCOMING = "demo-p-mateo"; // llega una solicitud de ejemplo

interface DemoState {
  friendships: { id: string; requester: string; addressee: string; status: "pending" | "accepted"; createdAt: string }[];
  messages: ChatMessage[];
  blocks: string[];
  reports: { reported: string; reason: string; at: string }[];
  seeded?: boolean;
}
const demoKey = (me: string) => `social_${me}`;
async function demoLoad(me: string): Promise<DemoState> {
  const s = await storageService.get<DemoState>(demoKey(me), { friendships: [], messages: [], blocks: [], reports: [] });
  if (!s.seeded) {
    const now = Date.now();
    s.friendships.push({ id: `f-${now}`, requester: DEMO_INCOMING, addressee: me, status: "pending", createdAt: new Date(now).toISOString() });
    s.friendships.push({ id: `f-${now + 1}`, requester: me, addressee: "demo-p-sofia", status: "accepted", createdAt: new Date(now - 86400000).toISOString() });
    s.messages.push({ id: `m-${now}`, sender: "demo-p-sofia", recipient: me, body: "¡Hola! ¿Vas a la reunión del sábado?", createdAt: new Date(now - 3600000).toISOString(), readAt: null });
    s.seeded = true;
    await storageService.set(demoKey(me), s);
  }
  return s;
}
async function demoSave(me: string, s: DemoState) {
  await storageService.set(demoKey(me), s);
  emit();
}
const demoPerson = (id: string) => DEMO_PEOPLE.find((p) => p.id === id);
const summary = (p: PublicProfile): PersonSummary => ({
  id: p.id, fullName: p.fullName, photoUrl: p.photoUrl, category: p.category, clubName: p.clubName, associationCode: p.associationCode,
});

// =====================================================================
// API
// =====================================================================
export const socialService = {
  async searchPeople(ctx: SocialContext, q: string): Promise<PersonSummary[]> {
    const term = q.trim();
    if (term.length < 2) return [];
    if (!ctx.live || !supabase) {
      const s = await demoLoad(ctx.meId);
      const t = term.toLowerCase();
      return DEMO_PEOPLE.filter((p) => !s.blocks.includes(p.id) && p.fullName.toLowerCase().includes(t)).map(summary);
    }
    const { data, error } = await supabase.rpc("search_people", { q: term });
    if (error) throw error;
    return (data ?? []).map((r: any) => ({
      id: r.id, fullName: r.full_name, photoUrl: r.photo_url, category: r.category, clubName: r.club_name, associationCode: r.association_code,
    }));
  },

  /** Personas sugeridas para conectar (que aún no son amigos ni tienen solicitud). */
  async suggestedPeople(ctx: SocialContext): Promise<PersonSummary[]> {
    if (!ctx.live || !supabase) {
      const s = await demoLoad(ctx.meId);
      const connected = new Set<string>();
      for (const f of s.friendships) {
        connected.add(f.requester);
        connected.add(f.addressee);
      }
      return DEMO_PEOPLE.filter(
        (p) => p.id !== ctx.meId && !s.blocks.includes(p.id) && !connected.has(p.id),
      ).map(summary);
    }
    try {
      const { data, error } = await supabase.rpc("search_people", { q: "a" });
      if (error || !data) return [];
      const friends = await this.friends(ctx).catch(() => []);
      const connected = new Set(friends.map((f) => f.person.id));
      return (data as any[])
        .filter((r) => r.id !== ctx.meId && !connected.has(r.id))
        .slice(0, 8)
        .map((r) => ({
          id: r.id,
          fullName: r.full_name,
          photoUrl: r.photo_url,
          category: r.category,
          clubName: r.club_name,
          associationCode: r.association_code,
        }));
    } catch {
      return [];
    }
  },

  async profile(ctx: SocialContext, id: string): Promise<PublicProfile | null> {
    if (!ctx.live || !supabase) {
      const p = demoPerson(id);
      if (!p) return null;
      const s = await demoLoad(ctx.meId);
      const f = s.friendships.find((x) => (x.requester === id && x.addressee === ctx.meId) || (x.requester === ctx.meId && x.addressee === id));
      const { replies: _r, ...rest } = p;
      return {
        ...rest,
        friendship: !f ? "none" : f.status === "accepted" ? "friends" : f.requester === ctx.meId ? "sent" : "received",
        friendshipId: f?.id ?? null,
        blocked: s.blocks.includes(id),
      };
    }
    const { data, error } = await supabase.rpc("public_profile", { p: id });
    if (error) throw error;
    if (!data) return null;
    const r = data as any;
    return {
      id: r.id, fullName: r.full_name, photoUrl: r.photo_url, bio: r.bio, category: r.category, position: r.position, role: r.role,
      clubName: r.club_name, associationName: r.association_name, memberSince: r.member_since,
      friendCount: Number(r.friend_count ?? 0),
      friendship: r.id === ctx.meId ? "self" : r.friendship,
      friendshipId: r.friendship_id, blocked: !!r.blocked, canConnect: !!r.can_connect,
      xp: { ...emptyXp(), ...(r.xp ?? {}) },
    };
  },

  /** Mi propio perfil público (en demo se arma con los datos de la cuenta). */
  async selfProfile(ctx: SocialContext, base: PersonSummary & { position?: string | null; associationName?: string | null }, demoXp?: Partial<XpInputs>): Promise<PublicProfile | null> {
    if (ctx.live && supabase) return this.profile(ctx, ctx.meId);
    const [extras, xp, st] = await Promise.all([this.myExtras(ctx), this.myXp(ctx, demoXp), demoLoad(ctx.meId)]);
    return {
      ...base,
      photoUrl: extras.photoUrl ?? base.photoUrl ?? null,
      bio: extras.bio ?? null,
      friendCount: st.friendships.filter((f) => f.status === "accepted").length,
      friendship: "self",
      friendshipId: null,
      blocked: false,
      canConnect: false,
      xp,
    };
  },

  async myXp(ctx: SocialContext, demoFallback?: Partial<XpInputs>): Promise<XpInputs> {
    if (!ctx.live || !supabase) return { ...emptyXp(), ...demoFallback, mission_points: await missionService.demoTotal(ctx.meId) };
    const { data, error } = await supabase.rpc("xp_inputs", { p: ctx.meId });
    if (error) return { ...emptyXp(), ...demoFallback };
    return { ...emptyXp(), ...(data as any) };
  },

  async friends(ctx: SocialContext): Promise<FriendRow[]> {
    if (!ctx.live || !supabase) {
      const s = await demoLoad(ctx.meId);
      return s.friendships
        .map((f) => {
          const other = f.requester === ctx.meId ? f.addressee : f.requester;
          const p = demoPerson(other);
          if (!p || s.blocks.includes(other)) return null;
          return { friendshipId: f.id, person: summary(p), status: f.status, direction: f.requester === ctx.meId ? "sent" : "received", createdAt: f.createdAt } as FriendRow;
        })
        .filter(Boolean) as FriendRow[];
    }
    const { data, error } = await supabase.rpc("my_friends");
    if (error) throw error;
    return (data ?? []).map((r: any) => ({
      friendshipId: r.friendship_id, status: r.status, direction: r.direction, createdAt: r.created_at,
      person: { id: r.other_id, fullName: r.full_name, photoUrl: r.photo_url, clubName: r.club_name },
    }));
  },

  async sendRequest(ctx: SocialContext, otherId: string) {
    if (!ctx.live || !supabase) {
      const s = await demoLoad(ctx.meId);
      if (s.friendships.some((f) => [f.requester, f.addressee].includes(otherId))) return;
      const id = `f-${Date.now()}`;
      s.friendships.push({ id, requester: ctx.meId, addressee: otherId, status: "pending", createdAt: new Date().toISOString() });
      await demoSave(ctx.meId, s);
      // En el demo, la otra persona acepta a los pocos segundos.
      setTimeout(async () => {
        const s2 = await demoLoad(ctx.meId);
        const f = s2.friendships.find((x) => x.id === id);
        if (f && f.status === "pending") {
          f.status = "accepted";
          await demoSave(ctx.meId, s2);
        }
      }, 4000);
      return;
    }
    const { error } = await supabase.from("friendships").insert({ requester: ctx.meId, addressee: otherId });
    if (error) throw error;
    emit();
  },

  async respond(ctx: SocialContext, friendshipId: string, accept: boolean) {
    if (!ctx.live || !supabase) {
      const s = await demoLoad(ctx.meId);
      const f = s.friendships.find((x) => x.id === friendshipId);
      if (!f) return;
      if (accept) f.status = "accepted";
      else s.friendships = s.friendships.filter((x) => x.id !== friendshipId);
      await demoSave(ctx.meId, s);
      return;
    }
    const q = accept
      ? supabase.from("friendships").update({ status: "accepted", responded_at: new Date().toISOString() }).eq("id", friendshipId)
      : supabase.from("friendships").delete().eq("id", friendshipId);
    const { error } = await q;
    if (error) throw error;
    emit();
  },

  /** Cancela una solicitud enviada o elimina una amistad. */
  async removeFriendship(ctx: SocialContext, friendshipId: string) {
    if (!ctx.live || !supabase) {
      const s = await demoLoad(ctx.meId);
      s.friendships = s.friendships.filter((x) => x.id !== friendshipId);
      await demoSave(ctx.meId, s);
      return;
    }
    const { error } = await supabase.from("friendships").delete().eq("id", friendshipId);
    if (error) throw error;
    emit();
  },

  async conversations(ctx: SocialContext): Promise<Conversation[]> {
    if (!ctx.live || !supabase) {
      const s = await demoLoad(ctx.meId);
      const byOther = new Map<string, ChatMessage[]>();
      for (const m of s.messages) {
        const other = m.sender === ctx.meId ? m.recipient : m.sender;
        if (s.blocks.includes(other)) continue;
        byOther.set(other, [...(byOther.get(other) ?? []), m]);
      }
      return [...byOther.entries()]
        .map(([other, list]) => {
          const last = list[list.length - 1];
          const p = demoPerson(other);
          return {
            person: p ? summary(p) : { id: other, fullName: "Persona" },
            lastBody: last.body,
            lastAt: last.createdAt,
            lastFromMe: last.sender === ctx.meId,
            unread: list.filter((m) => m.recipient === ctx.meId && !m.readAt).length,
          };
        })
        .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
    }
    const { data, error } = await supabase.rpc("my_conversations");
    if (error) throw error;
    return (data ?? []).map((r: any) => ({
      person: { id: r.other_id, fullName: r.full_name, photoUrl: r.photo_url },
      lastBody: r.last_body, lastAt: r.last_at, lastFromMe: r.last_from_me, unread: r.unread ?? 0,
    }));
  },

  async messages(ctx: SocialContext, otherId: string): Promise<ChatMessage[]> {
    if (!ctx.live || !supabase) {
      const s = await demoLoad(ctx.meId);
      return s.messages.filter((m) => (m.sender === otherId && m.recipient === ctx.meId) || (m.sender === ctx.meId && m.recipient === otherId));
    }
    const { data, error } = await supabase
      .from("messages")
      .select("id, sender, recipient, body, created_at, read_at")
      .or(`and(sender.eq.${ctx.meId},recipient.eq.${otherId}),and(sender.eq.${otherId},recipient.eq.${ctx.meId})`)
      .order("created_at", { ascending: true })
      .limit(300);
    if (error) throw error;
    return (data ?? []).map((r: any) => ({ id: r.id, sender: r.sender, recipient: r.recipient, body: r.body, createdAt: r.created_at, readAt: r.read_at }));
  },

  async send(ctx: SocialContext, otherId: string, body: string) {
    const text = body.trim().slice(0, 2000);
    if (!text) return;
    if (!ctx.live || !supabase) {
      const s = await demoLoad(ctx.meId);
      s.messages.push({ id: `m-${Date.now()}`, sender: ctx.meId, recipient: otherId, body: text, createdAt: new Date().toISOString(), readAt: null });
      await demoSave(ctx.meId, s);
      const p = demoPerson(otherId);
      if (p) {
        setTimeout(async () => {
          const s2 = await demoLoad(ctx.meId);
          const n = s2.messages.filter((m) => m.sender === otherId).length;
          s2.messages.push({ id: `m-${Date.now()}`, sender: otherId, recipient: ctx.meId, body: p.replies[n % p.replies.length], createdAt: new Date().toISOString(), readAt: null });
          await demoSave(ctx.meId, s2);
        }, 1800);
      }
      missionService.claim(ctx, "mensaje-amigo");
      return;
    }
    const { error } = await supabase.from("messages").insert({ sender: ctx.meId, recipient: otherId, body: text });
    if (error) throw error;
    emit();
    missionService.claim(ctx, "mensaje-amigo");
  },

  async markRead(ctx: SocialContext, otherId: string) {
    if (!ctx.live || !supabase) {
      const s = await demoLoad(ctx.meId);
      let changed = false;
      for (const m of s.messages) if (m.sender === otherId && m.recipient === ctx.meId && !m.readAt) { m.readAt = new Date().toISOString(); changed = true; }
      if (changed) await demoSave(ctx.meId, s);
      return;
    }
    await supabase.from("messages").update({ read_at: new Date().toISOString() }).eq("sender", otherId).eq("recipient", ctx.meId).is("read_at", null);
    emit();
  },

  /** Escucha mensajes nuevos en tiempo real (base de datos). Devuelve la función para dejar de escuchar. */
  listen(ctx: SocialContext): () => void {
    if (!ctx.live || !supabase) return () => {};
    // Un solo canal por cuenta aunque varias pantallas escuchen a la vez: Supabase
    // reutiliza el canal con el mismo nombre y lanza un error si se le agregan
    // callbacks después de subscribe() (eso cerraba la app al abrir Perfil).
    const sb = supabase;
    const key = `dm-${ctx.meId}`;
    let entry = liveChannels.get(key);
    if (!entry) {
      const channel = sb
        .channel(key)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `recipient=eq.${ctx.meId}` }, () => emit())
        .subscribe();
      entry = { channel, users: 0 };
      liveChannels.set(key, entry);
    }
    entry.users += 1;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      const e = liveChannels.get(key);
      if (!e) return;
      e.users -= 1;
      if (e.users <= 0) {
        liveChannels.delete(key);
        sb.removeChannel(e.channel);
      }
    };
  },

  async block(ctx: SocialContext, otherId: string, blocked: boolean) {
    if (!ctx.live || !supabase) {
      const s = await demoLoad(ctx.meId);
      s.blocks = blocked ? [...new Set([...s.blocks, otherId])] : s.blocks.filter((b) => b !== otherId);
      await demoSave(ctx.meId, s);
      return;
    }
    const { error } = blocked
      ? await supabase.from("user_blocks").insert({ blocker: ctx.meId, blocked: otherId })
      : await supabase.from("user_blocks").delete().eq("blocker", ctx.meId).eq("blocked", otherId);
    if (error) throw error;
    emit();
  },

  async report(ctx: SocialContext, otherId: string, reason: string) {
    if (!ctx.live || !supabase) {
      const s = await demoLoad(ctx.meId);
      s.reports.push({ reported: otherId, reason, at: new Date().toISOString() });
      await demoSave(ctx.meId, s);
      return;
    }
    const { error } = await supabase.from("user_reports").insert({ reporter: ctx.meId, reported: otherId, reason: reason.trim() });
    if (error) throw error;
  },

  /** Foto y frase de la propia cuenta. */
  async updateMyProfile(ctx: SocialContext, patch: { photoUri?: string | null; bio?: string | null }): Promise<{ photoUrl?: string | null; bio?: string | null }> {
    const out: { photoUrl?: string | null; bio?: string | null } = {};
    if (patch.photoUri !== undefined) {
      // En demo la foto se queda en el teléfono; con base de datos se sube al almacenamiento.
      out.photoUrl = !patch.photoUri ? null : ctx.live ? await uploadMediaToSupabaseStorage(patch.photoUri, "avatars", "perfil") : patch.photoUri;
    }
    if (patch.bio !== undefined) out.bio = patch.bio?.trim().slice(0, 160) || null;
    if (!ctx.live || !supabase) {
      const extras = await storageService.get<Record<string, { photoUrl?: string | null; bio?: string | null }>>("profileExtras", {});
      extras[ctx.meId] = { ...extras[ctx.meId], ...out };
      await storageService.set("profileExtras", extras);
      emit();
      return out;
    }
    const row: Record<string, string | null | undefined> = {};
    if (out.photoUrl !== undefined) row.photo_url = out.photoUrl;
    if (out.bio !== undefined) row.bio = out.bio;
    const { error } = await supabase.from("profiles").update(row).eq("id", ctx.meId);
    if (error) throw error;
    emit();
    return out;
  },

  /** Foto y frase guardadas de la propia cuenta (la bio no viene en el perfil base). */
  async myExtras(ctx: SocialContext): Promise<{ photoUrl?: string | null; bio?: string | null }> {
    if (!ctx.live || !supabase) {
      const extras = await storageService.get<Record<string, { photoUrl?: string | null; bio?: string | null }>>("profileExtras", {});
      return extras[ctx.meId] ?? {};
    }
    const { data } = await supabase.from("profiles").select("photo_url, bio").eq("id", ctx.meId).maybeSingle();
    return { photoUrl: (data as any)?.photo_url ?? null, bio: (data as any)?.bio ?? null };
  },
};
