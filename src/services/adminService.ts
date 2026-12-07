import { createClient } from "@supabase/supabase-js";
import { requireSupabase } from "./supabase";
import type { ClubType, UserRole } from "../types";

export interface AdminProfileRow {
  id: string;
  full_name: string;
  email: string;
  unique_code: string | null;
  role: UserRole;
  club_id: string | null;
  club: { name: string; club_type: ClubType } | null;
}

/**
 * Acciones de administración. La base de datos vuelve a comprobar cada permiso
 * (solo organizadores, o el director de ese club), así que la app no puede saltárselo.
 */
export const adminService = {
  /** Solo organizadores. Devuelve el id del club (nuevo o existente, ya verificado). */
  async createClub(input: {
    associationId: string;
    zoneId: string | null;
    name: string;
    clubType: ClubType;
    churchId: string | null;
  }): Promise<string> {
    const { data, error } = await requireSupabase().rpc("register_club", {
      p_association_id: input.associationId,
      p_zone_id: input.zoneId,
      p_name: input.name,
      p_club_type: input.clubType,
      p_church_id: input.churchId,
    });
    if (error) throw error;
    return data as string;
  },

  /**
   * Solo organizadores. Crea el club y nombra a su director en el mismo paso.
   * director: código único o correo de una persona que ya tiene cuenta.
   */
  async createClubWithDirector(input: {
    associationId: string;
    zoneId: string | null;
    name: string;
    clubType: ClubType;
    churchId: string | null;
    director: string;
    /** true si el director es una cuenta recién creada con contraseña temporal. */
    tempPassword?: boolean;
  }): Promise<{ clubId: string; directorName: string }> {
    const { data, error } = await requireSupabase().rpc("create_club_with_director", {
      p_association_id: input.associationId,
      p_zone_id: input.zoneId,
      p_name: input.name,
      p_club_type: input.clubType,
      p_church_id: input.churchId,
      p_director: input.director.trim(),
      p_temp_password: !!input.tempPassword,
    });
    if (error) throw error;
    const d = data as { club_id: string; director_name: string };
    return { clubId: d.club_id, directorName: d.director_name };
  },

  /**
   * Solo organizadores: crea la cuenta del director con una contraseña temporal.
   * Usa un cliente aparte, sin guardar sesión, para no cerrar la sesión del organizador.
   * Devuelve needsConfirmation si el proyecto de Supabase exige confirmar el correo.
   */
  async createDirectorAccount(input: {
    email: string;
    password: string;
    fullName: string;
    associationId: string;
    zoneId: string | null;
    churchId: string | null;
  }): Promise<{ needsConfirmation: boolean }> {
    const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
    const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";
    const temp = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "campodex-alta-director" },
    });
    const { data, error } = await temp.auth.signUp({
      email: input.email.trim().toLowerCase(),
      password: input.password,
      options: {
        data: {
          full_name: input.fullName.trim(),
          association_id: input.associationId,
          zone_id: input.zoneId,
          church_id: input.churchId,
          category: "Guía Mayor",
          position: "Director",
        },
      },
    });
    if (error) throw error;
    // Supabase no avisa si el correo ya existía: devuelve un usuario sin identidades.
    if (data.user && (data.user.identities?.length ?? 0) === 0) {
      throw new Error("Ese correo ya tiene cuenta: usa la opción «Ya tiene cuenta».");
    }
    if (data.session) await temp.auth.signOut().catch(() => undefined);
    return { needsConfirmation: !data.session };
  },

  /** Busca perfiles por nombre, correo o código (el organizador ve todos; el director, los de su club). */
  async searchProfiles(text: string): Promise<AdminProfileRow[]> {
    const q = text.trim().replace(/[%,()]/g, " ");
    let query = requireSupabase()
      .from("profiles")
      .select("id, full_name, email, unique_code, role, club_id, club:clubs(name, club_type)")
      .order("full_name")
      .limit(30);
    if (q) query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,unique_code.ilike.%${q}%`);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as unknown as AdminProfileRow[];
  },

  async profileByCode(code: string): Promise<AdminProfileRow | null> {
    const { data, error } = await requireSupabase()
      .from("profiles")
      .select("id, full_name, email, unique_code, role, club_id, club:clubs(name, club_type)")
      .eq("unique_code", code.trim().toUpperCase())
      .maybeSingle();
    if (error) throw error;
    return (data as unknown as AdminProfileRow) ?? null;
  },

  async setDirector(profileId: string, makeDirector: boolean): Promise<void> {
    const { error } = await requireSupabase().rpc("set_club_director", {
      p_profile: profileId,
      p_make_director: makeDirector,
    });
    if (error) throw error;
  },

  async setMemberClub(profileId: string, clubId: string): Promise<void> {
    const { error } = await requireSupabase().rpc("set_member_club", { p_profile: profileId, p_club: clubId });
    if (error) throw error;
  },

  async addContact(input: {
    associationId: string;
    name: string;
    roleLabel: string | null;
    phone: string | null;
    whatsapp: string | null;
    email: string | null;
  }): Promise<void> {
    const { error } = await requireSupabase().from("association_contacts").insert({
      association_id: input.associationId,
      name: input.name.trim(),
      role_label: input.roleLabel,
      phone: input.phone,
      whatsapp: input.whatsapp,
      email: input.email,
    });
    if (error) throw error;
  },

  async deleteContact(id: string): Promise<void> {
    const { error } = await requireSupabase().from("association_contacts").delete().eq("id", id);
    if (error) throw error;
  },
};

/** Mensajes claros para los errores que devuelve la base de datos. */
export function friendlyAdminError(err: unknown): string {
  const msg = (err as { message?: string })?.message ?? String(err);
  if (/ya tiene un director|profiles_one_director_per_club|duplicate key/i.test(msg)) return "Ese club ya tiene un director.";
  if (/Could not find the function|PGRST202/i.test(msg)) return "Falta actualizar la base de datos: vuelve a ejecutar supabase/setup.sql.";
  if (/No hay ninguna cuenta|ya es director de otro club|no puede ser director|Indica el director|ya tenía cuenta|ya tiene cuenta/i.test(msg)) return msg;
  if (/already registered|already been registered/i.test(msg)) return "Ese correo ya tiene cuenta: usa la opción «Ya tiene cuenta».";
  if (/Password should be|weak.?password/i.test(msg)) return "La contraseña temporal es muy débil: usa al menos 8 caracteres con letras y números.";
  if (/rate limit|too many/i.test(msg)) return "Supabase limitó la creación de cuentas por ahora. Espera unos minutos e inténtalo de nuevo.";
  if (/invalid.*email|email.*invalid/i.test(msg)) return "El correo del director no es válido.";
  if (/Solo un organizador/i.test(msg)) return "Solo un organizador puede hacer esto.";
  if (/row-level security|permission denied/i.test(msg)) return "No tienes permiso para esta acción.";
  if (/network|fetch/i.test(msg)) return "Sin conexión con el servidor.";
  return msg;
}
