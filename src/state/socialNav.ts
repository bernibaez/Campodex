import { useEffect, useMemo, useState } from "react";
import { useAppState } from "./AppState";
import { isSupabaseConfigured } from "../services/supabase";
import { onSocialChange, socialService, type SocialContext } from "../services/socialService";
import { onFeedChange } from "../services/socialFeedService";
import { useMemberHonors } from "../services/honorService";
import { computeXp, type XpInputs } from "../services/rankService";
import { missionService } from "../services/missionService";

/** Persona abierta en "person" y en "chat" (las pantallas no reciben parámetros). */
let current: { personId: string | null; name?: string } = { personId: null };
const subs = new Set<() => void>();

export const socialNav = {
  get personId() {
    return current.personId;
  },
  get name() {
    return current.name;
  },
  set(personId: string, name?: string) {
    current = { personId, name };
    subs.forEach((fn) => fn());
  },
};

export function useSocialNav() {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    subs.add(fn);
    return () => {
      subs.delete(fn);
    };
  }, []);
  return current;
}

/** Contexto de la red social para la cuenta actual. */
export function useSocialCtx(): SocialContext {
  const { user } = useAppState();
  return useMemo(
    () => ({ meId: user.id, live: isSupabaseConfigured && !user.isDemoAccount, clubName: user.clubName }),
    [user.id, user.isDemoAccount, user.clubName],
  );
}

/** Abre el perfil público de alguien. */
export function useOpenPerson() {
  const { navigate } = useAppState();
  return (personId: string, name?: string) => {
    socialNav.set(personId, name);
    navigate("person");
  };
}

/** Abre el chat con alguien. */
export function useOpenChat() {
  const { navigate } = useAppState();
  return (personId: string, name?: string) => {
    socialNav.set(personId, name);
    navigate("chat");
  };
}

/** Vuelve a ejecutar `load` cuando cambian amistades o mensajes. */
export function useSocialData<T>(load: () => Promise<T>, deps: unknown[], initial: T) {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  useEffect(() => {
    let alive = true;
    const run = () =>
      load()
        .then((d) => alive && (setData(d), setError(null)))
        .catch((e) => alive && setError(e))
        .finally(() => alive && setLoading(false));
    run();
    const off = onSocialChange(run);
    return () => {
      alive = false;
      off();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, loading, error };
}

/** Vuelve a ejecutar `load` cuando cambia el feed social o las historias. */
export function useFeedData<T>(load: () => Promise<T>, deps: unknown[], initial: T) {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    const run = () =>
      load()
        .then((d) => alive && setData(d))
        .catch(() => undefined)
        .finally(() => alive && setLoading(false));
    run();
    const off = onFeedChange(run);
    return () => {
      alive = false;
      off();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, loading };
}

/** Mensajes sin leer (para el ícono del encabezado). Escucha mensajes nuevos en tiempo real. */
export function useUnreadMessages() {
  const ctx = useSocialCtx();
  useEffect(() => socialService.listen(ctx), [ctx]);
  const { data } = useSocialData(
    () => socialService.conversations(ctx).then((c) => c.reduce((n, x) => n + x.unread, 0)).catch(() => 0),
    [ctx],
    0,
  );
  return data;
}

/**
 * Aviso de la pestaña Social: mensajes sin leer + solicitudes de amistad recibidas.
 * Se actualiza solo con mensajes nuevos y cambios de amistades.
 */
export function useSocialBadge() {
  const ctx = useSocialCtx();
  useEffect(() => socialService.listen(ctx), [ctx]);
  const { data } = useSocialData(
    async () => {
      const [unread, requests] = await Promise.all([
        socialService.conversations(ctx).then((c) => c.reduce((n, x) => n + x.unread, 0)).catch(() => 0),
        socialService
          .friends(ctx)
          .then((f) => f.filter((r) => r.status === "pending" && r.direction === "received").length)
          .catch(() => 0),
      ]);
      return { unread, requests, total: unread + requests };
    },
    [ctx],
    { unread: 0, requests: 0, total: 0 },
  );
  return data;
}

/** XP y rango de la cuenta actual. */
export function useMyXp() {
  const ctx = useSocialCtx();
  const { attendedCount } = useAppState();
  const { list } = useMemberHonors(ctx.meId, ctx.live);
  const honors = useMemo(() => list.map((m) => ({ honor_id: m.honor_id, approved_at: m.approved_at })), [list]);
  const [missionVersion, setMissionVersion] = useState(0);
  useEffect(() => missionService.onChange(() => setMissionVersion((v) => v + 1)), []);
  const { data } = useSocialData(
    () => socialService.myXp(ctx, { honors, events: attendedCount ?? 0 }),
    [ctx, honors, attendedCount, missionVersion],
    { honors, events: 0, meetings: 0, task_points: 0 } as XpInputs,
  );
  return useMemo(() => computeXp(data), [data]);
}

/** Misiones hechas hoy (se actualiza al cumplir una). */
export function useTodayMissions() {
  const ctx = useSocialCtx();
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    const load = () => missionService.today(ctx).then((d) => alive && setDone(d));
    load();
    const off = missionService.onChange(load);
    return () => {
      alive = false;
      off();
    };
  }, [ctx]);
  return done;
}

/** Marca una misión al abrir una pantalla (ej. la agenda o una especialidad). */
export function useClaimMission(id: Parameters<typeof missionService.claim>[1] | null) {
  const ctx = useSocialCtx();
  useEffect(() => {
    if (id) missionService.claim(ctx, id);
  }, [ctx, id]);
}
