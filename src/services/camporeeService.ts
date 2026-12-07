import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import type { Camporee, CamporeeSong } from "../types";
import bundled from "../data/camporees.json";
import bundledSongs from "../data/camporeeSongs.json";

const FALLBACK = bundled as Camporee[];
const FALLBACK_SONGS = bundledSongs as CamporeeSong[];

/** Instagram oficial del ministerio juvenil de cada asociación (verificados en noviembre de 2026). */
export const ASSOCIATION_INSTAGRAM: Record<string, string> = {
  acd: "https://www.instagram.com/jovenesacd/",
  adose: "https://www.instagram.com/jovenessureste/",
  adne: "https://www.instagram.com/jovenesadoneoficial/",
  ade: "https://www.instagram.com/jovenesade/",
};

export const ASSOCIATION_CODES: Record<string, string> = {
  acd: "ACD",
  adose: "ADOSE",
  adn: "ADN",
  adne: "Nordeste",
  ade: "ADE",
  mds: "Sur",
};

/** La cuenta demo usa ids antiguos ("a-acd"); los traducimos a los de la base de datos. */
const LEGACY_IDS: Record<string, string> = {
  "a-acd": "acd",
  "a-and": "adn",
  "a-asd": "adose",
  "a-mnd": "adne",
};
export const normalizeAssociationId = (id: string) => LEGACY_IDS[id] ?? id;

let cache: Camporee[] | null = null;
/** Pantallas que muestran el catálogo: se avisan cuando se recarga (p. ej. tras anunciar un camporee). */
const catalogSubs = new Set<(list: Camporee[]) => void>();

/** Vuelve a leer el catálogo de la base de datos y avisa a las pantallas abiertas. */
export async function reloadCamporees(): Promise<Camporee[]> {
  cache = null;
  const list = await loadAll();
  catalogSubs.forEach((fn) => fn(list));
  return list;
}

/**
 * Solo organizadores: anuncia (id nulo) o reprograma el camporee de su asociación.
 * Devuelve el id del camporee o un mensaje de error legible.
 */
export async function saveOrganizerCamporee(input: {
  id: string | null;
  title: string;
  theme?: string;
  startDate: string; // AAAA-MM-DD
  days: number;
  venue?: string;
  city?: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  if (!supabase) return { ok: false, error: "Sin conexión con la base de datos" };
  const { data, error } = await supabase.rpc("organizer_save_camporee", {
    p_id: input.id,
    p_title: input.title,
    p_theme: input.theme ?? null,
    p_start: input.startDate,
    p_days: input.days,
    p_venue: input.venue ?? null,
    p_city: input.city ?? null,
  });
  if (error) {
    const msg = /function .* does not exist|Could not find the function/i.test(error.message)
      ? "Falta actualizar la base de datos (vuelve a ejecutar setup.sql en Supabase)"
      : error.message;
    return { ok: false, error: msg };
  }
  await reloadCamporees();
  return { ok: true, id: String(data) };
}

async function loadAll(): Promise<Camporee[]> {
  if (cache) return cache;
  if (supabase) {
    const { data, error } = await supabase.from("camporees").select("*").order("start_date", { ascending: false });
    if (!error && data && data.length > 0) {
      cache = data as Camporee[];
      return cache;
    }
  }
  // Sin base de datos o sin conexión: copia incluida en la app.
  return FALLBACK;
}

const toDate = (iso: string) => new Date(`${iso}T00:00:00`);

/** Último día del camporee según la precisión con la que se conoce la fecha. */
export function camporeeEnd(c: Camporee): Date {
  if (c.end_date) return new Date(`${c.end_date}T23:59:59`);
  const start = toDate(c.start_date);
  if (c.date_precision === "year") return new Date(start.getFullYear(), 11, 31, 23, 59, 59);
  if (c.date_precision === "month") return new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59);
  return new Date(`${c.start_date}T23:59:59`);
}

/** "tbd": solo se conoce el mes o el año y todavía no ha terminado ese periodo. */
export type CamporeeStatus = "upcoming" | "live" | "past" | "tbd";

export function camporeeStatus(c: Camporee, now = new Date()): CamporeeStatus {
  if (now < toDate(c.start_date)) return "upcoming";
  if (now > camporeeEnd(c)) return "past";
  return c.date_precision === "day" ? "live" : "tbd";
}

/** Día actual del camporee en curso (1, 2, 3…) y total de días. */
export function camporeeDay(c: Camporee, now = new Date()) {
  const start = toDate(c.start_date);
  const day = Math.floor((now.getTime() - start.getTime()) / 86_400_000) + 1;
  const total = c.end_date ? Math.round((toDate(c.end_date).getTime() - start.getTime()) / 86_400_000) + 1 : null;
  return { day, total };
}

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** "15 – 20 de abril de 2025", "agosto de 2023" o "2018". */
export function formatCamporeeDates(c: Camporee): string {
  const s = toDate(c.start_date);
  if (c.date_precision === "year") return String(s.getFullYear());
  if (c.date_precision === "month") return `${MONTHS[s.getMonth()]} de ${s.getFullYear()}`;
  if (!c.end_date) return `${s.getDate()} de ${MONTHS[s.getMonth()]} de ${s.getFullYear()}`;
  const e = toDate(c.end_date);
  if (s.getMonth() === e.getMonth()) {
    return `${s.getDate()} – ${e.getDate()} de ${MONTHS[s.getMonth()]} de ${s.getFullYear()}`;
  }
  return `${s.getDate()} de ${MONTHS[s.getMonth()]} – ${e.getDate()} de ${MONTHS[e.getMonth()]} de ${e.getFullYear()}`;
}

export function formatCampers(c: Camporee): string | null {
  if (c.campers == null) return null;
  return `${c.campers >= 1000 ? "+" : ""}${c.campers.toLocaleString("es-DO")}`;
}

/**
 * Camporees que ve el usuario: los de su asociación más los nacionales e
 * interamericanos. Devuelve también el destacado para la pantalla principal:
 * el que está en curso, si no el próximo, y si no el más reciente.
 */
export function useCamporees(associationId: string) {
  const [all, setAll] = useState<Camporee[]>(cache ?? FALLBACK);
  const [loading, setLoading] = useState(!cache);
  const assoc = normalizeAssociationId(associationId);

  useEffect(() => {
    let active = true;
    loadAll()
      .then((list) => active && setAll(list))
      .finally(() => active && setLoading(false));
    const onReload = (list: Camporee[]) => active && setAll(list);
    catalogSubs.add(onReload);
    return () => {
      active = false;
      catalogSubs.delete(onReload);
    };
  }, []);

  return useMemo(() => {
    const now = new Date();
    const mine = all
      .filter((c) => c.association_id === null || c.association_id === assoc)
      .sort((a, b) => b.start_date.localeCompare(a.start_date));
    const live = mine.find((c) => camporeeStatus(c, now) === "live");
    const upcoming = mine
      .filter((c) => camporeeStatus(c, now) === "upcoming")
      .sort((a, b) => a.start_date.localeCompare(b.start_date))[0];
    const pending = mine.filter((c) => camporeeStatus(c, now) === "tbd");
    const past = mine.filter((c) => camporeeStatus(c, now) === "past");
    const featured = live ?? upcoming ?? past[0] ?? pending[0] ?? null;
    return { all: mine, featured, live, upcoming, pending, past, loading, associationId: assoc };
  }, [all, assoc, loading]);
}

export function findCamporee(id: string | null): Camporee | null {
  if (!id) return null;
  return (cache ?? FALLBACK).find((c) => c.id === id) ?? null;
}

let songsCache: CamporeeSong[] | null = null;

/** Canciones de un camporee: de la base de datos o, sin conexión, la copia de la app. */
export function useCamporeeSongs(camporeeId: string | null) {
  const [songs, setSongs] = useState<CamporeeSong[]>(songsCache ?? FALLBACK_SONGS);

  useEffect(() => {
    if (songsCache || !supabase) return;
    let active = true;
    supabase
      .from("camporee_songs")
      .select("*")
      .order("sort")
      .then(({ data, error }) => {
        if (!active || error || !data || data.length === 0) return;
        songsCache = data as CamporeeSong[];
        setSongs(songsCache);
      });
    return () => {
      active = false;
    };
  }, []);

  return useMemo(() => songs.filter((s) => s.camporee_id === camporeeId), [songs, camporeeId]);
}

export const youtubeThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const youtubeUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;

/** Ids de los camporees que corresponden a una asociación (los suyos y los nacionales). */
export function camporeeIdsForAssociation(associationId: string): string[] {
  const assoc = normalizeAssociationId(associationId);
  return (cache ?? FALLBACK)
    .filter((c) => c.association_id === null || c.association_id === assoc)
    .map((c) => c.id);
}

/**
 * Camporee "operativo" de la asociación: el que está en curso o, si no, el próximo
 * con fecha exacta. Sobre él trabajan la agenda, la asistencia y el resto de la operación.
 */
export function pickOperationalCamporee(associationId: string, now = new Date()): Camporee | null {
  const assoc = normalizeAssociationId(associationId);
  const mine = (cache ?? FALLBACK).filter(
    (c) => (c.association_id === null || c.association_id === assoc) && c.date_precision === "day",
  );
  const live = mine.find((c) => camporeeStatus(c, now) === "live");
  if (live) return live;
  return (
    mine
      .filter((c) => camporeeStatus(c, now) === "upcoming")
      .sort((a, b) => a.start_date.localeCompare(b.start_date))[0] ?? null
  );
}
