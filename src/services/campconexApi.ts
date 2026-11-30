import { demoProfilesByRole } from "../data";
import type {
  CamporeeInfo,
  ClubCampPhoto,
  ClubCampSite,
  ClubMealEntry,
  MasterGuideRequirement,
  UserProfile,
  UserRole,
} from "../types";
import { getInitials } from "../utils/helpers";
import { isSupabaseConfigured, supabase } from "./supabaseClient";

export interface LiveBootstrapData {
  connected: boolean;
  camporeePatch?: Partial<CamporeeInfo>;
  clubCampSites?: ClubCampSite[];
  clubMenus?: ClubMealEntry[];
  masterGuideRequirements?: MasterGuideRequirement[];
}

export async function fetchLiveCamporeeBootstrap(): Promise<LiveBootstrapData> {
  if (!isSupabaseConfigured || !supabase) {
    return { connected: false };
  }

  try {
    const [campRes, sitesRes, photosRes, menusRes, mgRes] = await Promise.all([
      supabase
        .from("camporees")
        .select("slug,name,motto,location,dates_label,registrations_open,max_capacity,regulations_summary,status")
        .eq("slug", "cc-firmes-2027")
        .maybeSingle(),
      supabase
        .from("club_camp_sites")
        .select("id,slug,sector,parcel_code,coord_x,coord_y,reference_note,kitchen_area,clubs(slug,name,director_name)"),
      supabase
        .from("club_camp_photos")
        .select("id,camp_site_id,image_url,caption,author_name,author_role,created_at")
        .order("created_at", { ascending: false }),
      supabase
        .from("club_menus")
        .select("id,day_id,day_label,meal_type,time_range,dishes,drink,kitchen_lead,notes,allergens,clubs(slug)"),
      supabase
        .from("master_guide_requirements")
        .select("slug,section,title,description"),
    ]);

    if (campRes.error) {
      return { connected: false };
    }

    const camporeePatch: Partial<CamporeeInfo> | undefined = campRes.data
      ? {
          name: campRes.data.name,
          motto: campRes.data.motto || undefined,
          location: campRes.data.location,
          datesLabel: campRes.data.dates_label || undefined,
          registrationsOpen: campRes.data.registrations_open,
          maxCapacity: campRes.data.max_capacity || undefined,
          regulationsSummary: campRes.data.regulations_summary || undefined,
          status: campRes.data.status as CamporeeInfo["status"],
        }
      : undefined;

    const photosBySite = new Map<string, ClubCampPhoto[]>();
    if (!photosRes.error && photosRes.data) {
      for (const row of photosRes.data) {
        const list = photosBySite.get(row.camp_site_id) || [];
        list.push({
          id: row.id,
          imageUri: row.image_url,
          useLocalHero: false,
          caption: row.caption,
          authorName: row.author_name,
          authorRole: row.author_role,
          uploadedAt: new Date(row.created_at).toLocaleTimeString("es-DO", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        });
        photosBySite.set(row.camp_site_id, list);
      }
    }

    const clubCampSites: ClubCampSite[] | undefined =
      !sitesRes.error && sitesRes.data && sitesRes.data.length > 0
        ? sitesRes.data.map((s) => {
            const clubObj = Array.isArray(s.clubs) ? s.clubs[0] : s.clubs;
            return {
              id: s.slug || s.id,
              clubId: clubObj?.slug || "cl-leones",
              clubName: clubObj?.name || "Club",
              sector: s.sector,
              parcelCode: s.parcel_code,
              x: Number(s.coord_x),
              y: Number(s.coord_y),
              distanceMeters: 120,
              walkMinutes: 2,
              director: clubObj?.director_name || "Director",
              referenceNote: s.reference_note || "",
              kitchenArea: s.kitchen_area || "",
              photos: photosBySite.get(s.id) || [],
            };
          })
        : undefined;

    const clubMenus: ClubMealEntry[] | undefined =
      !menusRes.error && menusRes.data && menusRes.data.length > 0
        ? menusRes.data.map((m) => {
            const clubObj = Array.isArray(m.clubs) ? m.clubs[0] : m.clubs;
            return {
              id: m.id,
              clubId: clubObj?.slug || "cl-leones",
              dayId: m.day_id,
              dayLabel: m.day_label,
              type: m.meal_type as ClubMealEntry["type"],
              time: m.time_range,
              dishes: m.dishes || [],
              drink: m.drink,
              kitchenLead: m.kitchen_lead || "Cocina del club",
              notes: m.notes || undefined,
              allergens: m.allergens || [],
            };
          })
        : undefined;

    const masterGuideRequirements: MasterGuideRequirement[] | undefined =
      !mgRes.error && mgRes.data && mgRes.data.length > 0
        ? mgRes.data.map((r) => ({
            id: r.slug,
            section: r.section as MasterGuideRequirement["section"],
            title: r.title,
            description: r.description,
            status: "pending",
          }))
        : undefined;

    return {
      connected: true,
      camporeePatch,
      clubCampSites,
      clubMenus,
      masterGuideRequirements,
    };
  } catch {
    return { connected: false };
  }
}

export async function signInWithSupabase(
  email: string,
  password: string,
): Promise<{ profile: UserProfile | null; error?: string }> {
  if (!supabase) return { profile: null, error: "Supabase no configurado" };

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error || !data.user) {
    return { profile: null, error: error?.message || "Credenciales inválidas" };
  }

  const { data: row } = await supabase
    .from("profiles")
    .select("id,unique_code,full_name,email,role,zone_name,club_category,position,can_view_medical_data,account_status,verification_status,clubs(slug,name)")
    .eq("id", data.user.id)
    .maybeSingle();

  const role: UserRole =
    row?.role === "organizer" || row?.role === "club_director" ? row.role : "camper";
  const base = demoProfilesByRole[role];
  const clubObj = row?.clubs ? (Array.isArray(row.clubs) ? row.clubs[0] : row.clubs) : null;
  const fullName = row?.full_name || data.user.email?.split("@")[0] || base.fullName;

  return {
    profile: {
      ...base,
      id: data.user.id,
      uniqueCode: row?.unique_code || base.uniqueCode,
      fullName,
      firstName: fullName.split(/\s+/)[0],
      email: data.user.email || email.trim(),
      avatarInitials: getInitials(fullName),
      role,
      clubId: clubObj?.slug || base.clubId,
      clubName: clubObj?.name || base.clubName,
      zoneName: row?.zone_name || base.zoneName,
      canViewMedicalData: Boolean(row?.can_view_medical_data),
      accountStatus: (row?.account_status as UserProfile["accountStatus"]) || "active",
      verificationStatus:
        (row?.verification_status as UserProfile["verificationStatus"]) || "pending",
      isDemoAccount: false,
    },
  };
}

export async function signUpWithSupabase(
  email: string,
  password: string,
  fullName: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: "Supabase no configurado" };

  const { error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { full_name: fullName.trim() },
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function signOutSupabase(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut().catch(() => {});
}
