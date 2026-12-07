import { requireSupabase, supabase } from "./supabase";
import { getInitials } from "../utils/helpers";
import { camporeeIdsForAssociation } from "./camporeeService";
import type {
  AccountStatus,
  ClubPosition,
  ClubType,
  MemberCategory,
  UserProfile,
  UserRole,
  VerificationStatus,
} from "../types";

export const TERMS_VERSION = "1.0";

export interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
  birthDate: string; // AAAA-MM-DD
  associationId: string;
  zoneId: string | null;
  clubId: string | null; // null = se registra sin club (lo asigna un director u organizador)
  category: MemberCategory;
  position: ClubPosition;
  guardianConsent: boolean;
}

/** Traduce los errores de Supabase a mensajes entendibles. */
export function friendlyAuthError(err: unknown): string {
  const msg = (err as { message?: string })?.message ?? String(err);
  if (/invalid login credentials/i.test(msg)) return "Correo o contraseña incorrectos.";
  if (/email not confirmed/i.test(msg)) return "Debes confirmar tu correo antes de entrar. Revisa tu bandeja de entrada.";
  if (/already registered|already exists/i.test(msg)) return "Ya existe una cuenta con ese correo.";
  if (/password should be at least/i.test(msg)) return "La contraseña es demasiado corta.";
  if (/rate limit|too many/i.test(msg)) return "Demasiados intentos. Espera unos minutos y vuelve a intentarlo.";
  if (/network|fetch/i.test(msg)) return "No hay conexión con el servidor. Revisa tu internet.";
  if (/token has expired|otp.*(expired|invalid)|invalid.*(token|otp)/i.test(msg)) return "El código no es válido o ya venció. Pide uno nuevo.";
  if (/same.*password|different from the old/i.test(msg)) return "La nueva contraseña debe ser distinta de la anterior.";
  return msg;
}

interface ProfileRow {
  id: string;
  full_name: string;
  email: string;
  birth_date: string;
  association_id: string | null;
  zone_id: string | null;
  church_id: string | null;
  club_id: string | null;
  category: MemberCategory;
  position: ClubPosition;
  unique_code: string | null;
  role: string | null;
  photo_url: string | null;
  account_status: string | null;
  verification_status: string | null;
  can_view_medical_data: boolean | null;
  must_change_password?: boolean | null;
  association: { code: string; name: string } | null;
  zone: { name: string } | null;
  church: { name: string; district: { id: string; name: string } | null } | null;
  club: { name: string; club_type: ClubType } | null;
}

/** El rol lo decide la base de datos ("participant" era el nombre antiguo de "camper"). */
function toRole(role: string | null): UserRole {
  return role === "organizer" || role === "club_director" ? role : "camper";
}

function toUserProfile(row: ProfileRow): UserProfile {
  const fullName = row.full_name.trim();
  return {
    id: row.id,
    uniqueCode: row.unique_code ?? "",
    fullName,
    firstName: fullName.split(/\s+/)[0] ?? fullName,
    email: row.email,
    avatarInitials: getInitials(fullName),
    photoUrl: row.photo_url ?? undefined,
    role: toRole(row.role),
    category: row.category,
    clubCategory: row.category,
    // Sus camporees reales + el camporee de muestra de la app (agenda y mapa de ejemplo).
    camporeeIds: [...camporeeIdsForAssociation(row.association_id ?? ""), "cc-firmes-2027"],
    canViewMedicalData: Boolean(row.can_view_medical_data),
    accountStatus: (row.account_status as AccountStatus) ?? "active",
    verificationStatus: (row.verification_status as VerificationStatus) ?? "pending",
    position: row.position,
    unionId: "u-dom",
    unionName: "Unión Dominicana",
    associationId: row.association_id ?? "",
    associationName: row.association?.name ?? "",
    districtId: row.church?.district?.id ?? "",
    districtName: row.church?.district?.name ?? "",
    churchId: row.church_id ?? "",
    churchName: row.church?.name ?? "",
    clubId: row.club_id ?? "",
    clubName: row.club?.name ?? "Sin club",
    clubType: row.club?.club_type,
    zoneId: row.zone_id ?? undefined,
    zoneName: row.zone?.name ?? "",
    birthDate: row.birth_date,
    credentialStatus: "active",
    mustChangePassword: Boolean(row.must_change_password),
    completedSpecialtiesBase: 0,
    isDemoAccount: false,
  };
}

export const authService = {
  async fetchProfile(): Promise<UserProfile> {
    const sb = requireSupabase();
    const { data: auth } = await sb.auth.getUser();
    if (!auth.user) throw new Error("No hay sesión activa.");
    const relations = `association:associations(code, name),
         zone:zones(name),
         church:churches(name, district:districts(id, name)),
         club:clubs(name, club_type)`;
    const base = `id, full_name, email, birth_date, association_id, zone_id, church_id, club_id,
         category, position, unique_code, role`;
    const extra = `photo_url, account_status, verification_status, can_view_medical_data, must_change_password`;
    let { data, error } = await sb
      .from("profiles")
      .select(`${base}, ${extra}, ${relations}`)
      .eq("id", auth.user.id)
      .single();
    // Base de datos sin el módulo de operación todavía (columnas nuevas ausentes):
    // se lee el perfil básico para no bloquear el inicio de sesión.
    if (error && /does not exist|42703/i.test(`${error.message} ${error.code}`)) {
      ({ data, error } = await sb
        .from("profiles")
        .select(`${base}, ${relations}`)
        .eq("id", auth.user.id)
        .single());
    }
    if (error) throw error;
    const profile = toUserProfile(data as unknown as ProfileRow);
    // Estado del QR: lo decide la base de datos (club, membresía y clase aprobada).
    const { data: cred, error: credErr } = await sb.rpc("my_credential_status");
    if (!credErr && cred && typeof (cred as any).status === "string") {
      profile.credentialStatus = (cred as any).status;
    }
    return profile;
  },

  /**
   * Primer ingreso con contraseña temporal (cuenta creada por un organizador):
   * cambia la contraseña, corrige la fecha de nacimiento y acepta los términos.
   */
  async finishTempAccount(input: { password: string; birthDate: string }): Promise<UserProfile> {
    const sb = requireSupabase();
    const { error } = await sb.auth.updateUser({ password: input.password });
    if (error) throw error;
    const { data: auth } = await sb.auth.getUser();
    if (auth.user) {
      const { error: bdErr } = await sb.from("profiles").update({ birth_date: input.birthDate }).eq("id", auth.user.id);
      if (bdErr) throw bdErr;
    }
    const { error: finErr } = await sb.rpc("finish_temp_account", { p_terms_version: TERMS_VERSION });
    if (finErr) throw finErr;
    return authService.fetchProfile();
  },

  /** Devuelve el perfil si quedó la sesión abierta, o null si hay que confirmar el correo. */
  async signUp(input: SignUpInput): Promise<UserProfile | null> {
    const { data, error } = await requireSupabase().auth.signUp({
      email: input.email.trim().toLowerCase(),
      password: input.password,
      options: {
        data: {
          full_name: input.fullName.trim(),
          birth_date: input.birthDate,
          association_id: input.associationId,
          zone_id: input.zoneId,
          club_id: input.clubId,
          category: input.category,
          position: input.position,
          terms_version: TERMS_VERSION,
          guardian_consent: input.guardianConsent,
        },
      },
    });
    if (error) throw error;
    // Supabase devuelve un usuario sin identidades cuando el correo ya existe.
    if (data.user && data.user.identities?.length === 0) {
      throw new Error("User already registered");
    }
    if (!data.session) return null;
    return authService.fetchProfile();
  },

  async signIn(email: string, password: string): Promise<UserProfile> {
    const { error } = await requireSupabase().auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw error;
    return authService.fetchProfile();
  },

  async sendPasswordReset(email: string): Promise<void> {
    const { error } = await requireSupabase().auth.resetPasswordForEmail(email.trim().toLowerCase());
    if (error) throw error;
  },

  /** Recuperación sin salir de la app: código del correo + contraseña nueva. */
  async resetPasswordWithCode(email: string, code: string, newPassword: string): Promise<UserProfile> {
    const sb = requireSupabase();
    const { error } = await sb.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: code.trim(),
      type: "recovery",
    });
    if (error) throw error;
    const { error: updErr } = await sb.auth.updateUser({ password: newPassword });
    if (updErr) throw updErr;
    return authService.fetchProfile();
  },

  /** Cambiar la contraseña estando con la sesión iniciada. */
  async changePassword(newPassword: string): Promise<void> {
    const { error } = await requireSupabase().auth.updateUser({ password: newPassword });
    if (error) throw error;
  },

  async hasSession(): Promise<boolean> {
    if (!supabase) return false;
    const { data } = await supabase.auth.getSession();
    return Boolean(data.session);
  },

  async signOut(): Promise<void> {
    if (!supabase) return;
    await supabase.auth.signOut().catch(() => undefined);
  },

  /** Borra el usuario y su perfil de la base de datos. No se puede deshacer. */
  async deleteAccount(): Promise<void> {
    const sb = requireSupabase();
    const { error } = await sb.rpc("delete_my_account");
    if (error) throw error;
    await sb.auth.signOut({ scope: "local" }).catch(() => undefined);
  },
};

/** Edad cumplida a partir de AAAA-MM-DD. */
export function ageFrom(isoDate: string, now = new Date()): number {
  const [y, m, d] = isoDate.split("-").map(Number);
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age -= 1;
  return age;
}

/** Convierte "DD/MM/AAAA" en "AAAA-MM-DD" si la fecha es válida. */
export function parseBirthDate(text: string): string | null {
  const m = text.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  if (date > new Date() || y < 1920) return null;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Categoría sugerida según la edad (Aventureros 4–9, Conquistadores 10–15, Guías Mayores 16+). */
export function suggestedCategory(age: number): MemberCategory {
  if (age <= 9) return "Aventurero";
  if (age <= 15) return "Conquistador";
  return "Guía Mayor";
}
