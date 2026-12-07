import { useEffect, useState } from "react";
import { useAppState } from "./AppState";
import { isSupabaseConfigured } from "../services/supabase";
import { camporeeModeService, CAMPOREE_ONLY_SCREENS, type CamporeeStatus } from "../services/camporeeModeService";
import type { Screen } from "../types";

/**
 * Estado «en camporee» de la cuenta actual. Se carga una vez y se comparte entre
 * pantallas; se actualiza solo cuando el organizador escanea la entrada o la salida.
 */
let current: CamporeeStatus & { loaded: boolean; key: string } = { inCamp: false, loaded: false, key: "" };
const subs = new Set<() => void>();
const publish = () => subs.forEach((fn) => fn());

async function refresh(live: boolean, code: string, key: string) {
  const s = await camporeeModeService.myStatus(live, code);
  current = { ...s, loaded: true, key };
  publish();
}

/** Se monta una vez (en AppShell): carga el estado y escucha los cambios. */
export function useCamporeeModeSync() {
  const { user } = useAppState();
  const live = isSupabaseConfigured && !user.isDemoAccount;
  const key = `${user.id}:${live}`;
  useEffect(() => {
    if (current.key !== key) current = { inCamp: false, loaded: false, key };
    const run = () => refresh(live, user.uniqueCode ?? "", key).catch(() => undefined);
    run();
    const off = camporeeModeService.onChange(run);
    const stop = camporeeModeService.listen(live, user.id);
    return () => {
      off();
      stop();
    };
  }, [key, live, user.id, user.uniqueCode]);
}

export function useCamporeeMode() {
  const { role, camporeePhase } = useAppState();
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    subs.add(fn);
    return () => {
      subs.delete(fn);
    };
  }, []);
  // Sin camporee anunciado o fuera de sus fechas nadie está en modo camporee,
  // aunque quede guardada una entrada antigua en la puerta.
  const live = camporeePhase.phase === "live";
  const inCamp = live && current.inCamp;
  /** El organizador no necesita que lo escaneen, pero solo mientras el camporee está en curso. */
  const unlocked = live && (inCamp || role === "organizer");
  return {
    ...current,
    inCamp,
    live,
    phase: camporeePhase,
    unlocked,
    /** ¿Esta pantalla está disponible ahora? */
    allows: (screen: Screen) => unlocked || !CAMPOREE_ONLY_SCREENS.includes(screen),
  };
}
