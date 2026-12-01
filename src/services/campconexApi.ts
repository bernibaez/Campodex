import { demoProfilesByRole } from "../data";
import type {
  Activity,
  AppNotification,
  AuditLogEntry,
  CamporeeInfo,
  ClubAnnouncement,
  ClubBudgetEntry,
  ClubCampPhoto,
  ClubCampSite,
  ClubEquipmentItem,
  ClubEvaluation,
  ClubMealEntry,
  CommunityPost,
  EmergencyReport,
  LostItem,
  MapLocation,
  MasterGuideRequirement,
  OfflineOperation,
  RegistrationRequest,
  RosterParticipant,
  Specialty,
  UserProfile,
  UserRole,
} from "../types";
import { getInitials } from "../utils/helpers";
import { isSupabaseConfigured, supabase } from "./supabaseClient";

export interface RemoteMutationResult {
  ok: boolean;
  skippedDemo?: boolean;
  remoteId?: string;
  error?: string;
}

export interface LiveBootstrapData {
  connected: boolean;
  hasLiveSession: boolean;
  camporeePatch?: Partial<CamporeeInfo>;
  activities?: Activity[];
  mapLocations?: MapLocation[];
  clubCampSites?: ClubCampSite[];
  clubMenus?: ClubMealEntry[];
  specialties?: Specialty[];
  masterGuideRequirements?: MasterGuideRequirement[];
  posts?: CommunityPost[];
  lostItems?: LostItem[];
  clubAnnouncements?: ClubAnnouncement[];
  clubEquipment?: ClubEquipmentItem[];
  clubBudget?: ClubBudgetEntry[];
  registrations?: RegistrationRequest[];
  emergencyReports?: EmergencyReport[];
  notifications?: AppNotification[];
  roster?: RosterParticipant[];
  auditLogs?: AuditLogEntry[];
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const camporeeIdCache = new Map<string, string>();
const clubIdCache = new Map<string, string>();

function isUuid(v?: string | null): boolean {
  return Boolean(v && UUID_REGEX.test(v));
}

function formatTimeShort(iso?: string | null): string {
  if (!iso) return "Reciente";
  try {
    return new Date(iso).toLocaleTimeString("es-DO", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "Reciente";
  }
}

export async function getActiveSessionUserId(): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.user?.id || null;
  } catch {
    return null;
  }
}

async function resolveCamporeeUuid(slug = "cc-firmes-2027"): Promise<string | null> {
  if (!supabase) return null;
  if (isUuid(slug)) return slug;
  const cached = camporeeIdCache.get(slug);
  if (cached) return cached;
  const { data } = await supabase.from("camporees").select("id").eq("slug", slug).maybeSingle();
  if (data?.id) {
    camporeeIdCache.set(slug, data.id);
    return data.id;
  }
  return null;
}

async function resolveClubUuid(clubSlug?: string): Promise<string | null> {
  if (!supabase || !clubSlug) return null;
  if (isUuid(clubSlug)) return clubSlug;
  const cached = clubIdCache.get(clubSlug);
  if (cached) return cached;
  const { data } = await supabase.from("clubs").select("id").eq("slug", clubSlug).maybeSingle();
  if (data?.id) {
    clubIdCache.set(clubSlug, data.id);
    return data.id;
  }
  return null;
}

async function resolveCampSiteUuid(campSiteIdOrSlug: string, clubSlug?: string): Promise<string | null> {
  if (!supabase) return null;
  if (isUuid(campSiteIdOrSlug)) return campSiteIdOrSlug;
  const bySlug = await supabase
    .from("club_camp_sites")
    .select("id")
    .eq("slug", campSiteIdOrSlug)
    .maybeSingle();
  if (bySlug.data?.id) return bySlug.data.id;
  if (clubSlug) {
    const clubUuid = await resolveClubUuid(clubSlug);
    if (clubUuid) {
      const byClub = await supabase
        .from("club_camp_sites")
        .select("id")
        .eq("club_id", clubUuid)
        .maybeSingle();
      if (byClub.data?.id) return byClub.data.id;
    }
  }
  return null;
}

/**
 * Sube una imagen al bucket público `campconex-media` en Supabase Storage.
 * Si no hay sesión real o falla la red, devuelve el URI original para no bloquear la UX offline.
 */
export async function uploadMediaToSupabaseStorage(
  localUri: string | undefined,
  folder: "club-photos" | "evidence" | "avatars" | "announcements",
  baseName: string,
): Promise<string | undefined> {
  if (!localUri) return undefined;
  if (!isSupabaseConfigured || !supabase) return localUri;
  if (/^https?:\/\//i.test(localUri)) return localUri;

  const uid = await getActiveSessionUserId();
  if (!uid) return localUri;

  try {
    const response = await fetch(localUri);
    const buffer = await response.arrayBuffer();
    const contentType = response.headers.get("content-type") || "image/jpeg";
    const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
    const safeName = baseName.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 48);
    const objectPath = `${folder}/${uid}/${Date.now()}-${safeName}.${ext}`;

    const { error } = await supabase.storage
      .from("campconex-media")
      .upload(objectPath, buffer, { contentType, upsert: false });

    if (error) return localUri;
    const { data } = supabase.storage.from("campconex-media").getPublicUrl(objectPath);
    return data.publicUrl || localUri;
  } catch {
    return localUri;
  }
}

async function buildProfileFromAuthUser(
  userId: string,
  emailFallback: string,
): Promise<UserProfile> {
  if (!supabase) return demoProfilesByRole.camper;

  const { data: row } = await supabase
    .from("profiles")
    .select(
      "id,unique_code,full_name,photo_url,email,role,zone_name,club_category,position,can_view_medical_data,account_status,verification_status,clubs(slug,name),unions(slug,name),associations(slug,short_name),districts(slug,name),churches(slug,name)",
    )
    .eq("id", userId)
    .maybeSingle();

  const role: UserRole =
    row?.role === "organizer" || row?.role === "club_director" ? row.role : "camper";
  const base = demoProfilesByRole[role];
  const pickOne = <T,>(v: T | T[] | null | undefined): T | null =>
    Array.isArray(v) ? v[0] || null : v || null;

  const clubObj = pickOne(row?.clubs as { slug: string; name: string } | { slug: string; name: string }[] | null);
  const unionObj = pickOne(row?.unions as { slug: string; name: string } | { slug: string; name: string }[] | null);
  const assocObj = pickOne(row?.associations as { slug: string; short_name: string } | { slug: string; short_name: string }[] | null);
  const distObj = pickOne(row?.districts as { slug: string; name: string } | { slug: string; name: string }[] | null);
  const churchObj = pickOne(row?.churches as { slug: string; name: string } | { slug: string; name: string }[] | null);

  const fullName = row?.full_name || emailFallback.split("@")[0] || base.fullName;

  return {
    ...base,
    id: userId,
    uniqueCode: row?.unique_code || base.uniqueCode,
    fullName,
    firstName: fullName.split(/\s+/)[0],
    email: row?.email || emailFallback,
    photoUrl: row?.photo_url || undefined,
    avatarInitials: getInitials(fullName),
    role,
    position: (row?.position as UserProfile["position"]) || base.position,
    unionId: unionObj?.slug || base.unionId,
    unionName: unionObj?.name || base.unionName,
    associationId: assocObj?.slug || base.associationId,
    associationName: assocObj?.short_name || base.associationName,
    districtId: distObj?.slug || base.districtId,
    districtName: distObj?.name?.replace(/^Distrito\s+/i, "") || base.districtName,
    churchId: churchObj?.slug || base.churchId,
    churchName: churchObj?.name || base.churchName,
    clubId: clubObj?.slug || base.clubId,
    clubName: clubObj?.name || base.clubName,
    zoneName: row?.zone_name || base.zoneName,
    canViewMedicalData: Boolean(row?.can_view_medical_data),
    accountStatus: (row?.account_status as UserProfile["accountStatus"]) || "active",
    verificationStatus:
      (row?.verification_status as UserProfile["verificationStatus"]) || "pending",
    isDemoAccount: false,
  };
}

export async function restoreSupabaseSession(): Promise<UserProfile | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    return await buildProfileFromAuthUser(user.id, user.email || "");
  } catch {
    return null;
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

  const profile = await buildProfileFromAuthUser(data.user.id, data.user.email || email.trim());
  return { profile };
}

export async function signUpWithSupabase(
  email: string,
  password: string,
  fullName: string,
  orgSlugs?: {
    clubSlug?: string;
    category?: string;
    position?: string;
  },
): Promise<{ ok: boolean; userId?: string; error?: string }> {
  if (!supabase) return { ok: false, error: "Supabase no configurado" };

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { full_name: fullName.trim() },
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  // Si la sesión quedó activa de inmediato, vincula el club y datos no privilegiados (el rol sigue protegido por trigger)
  if (data.session?.user && orgSlugs) {
    const clubUuid = await resolveClubUuid(orgSlugs.clubSlug);
    await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim(),
        club_id: clubUuid || undefined,
        club_category: orgSlugs.category || undefined,
        position: orgSlugs.position || undefined,
      })
      .eq("id", data.session.user.id);
  }

  return { ok: true, userId: data.user?.id };
}

export async function signOutSupabase(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut().catch(() => {});
}

/**
 * Bootstrap completo desde Supabase: carga el catálogo público del camporee y,
 * cuando existe sesión JWT real, también las tablas privadas protegidas por RLS.
 */
export async function fetchLiveCamporeeBootstrap(
  camporeeSlug = "cc-firmes-2027",
): Promise<LiveBootstrapData> {
  if (!isSupabaseConfigured || !supabase) {
    return { connected: false, hasLiveSession: false };
  }

  try {
    const sessionUserId = await getActiveSessionUserId();

    const [
      campRes,
      eventsRes,
      mapRes,
      sitesRes,
      photosRes,
      menusRes,
      specsRes,
      mgRes,
      annRes,
      lostRes,
    ] = await Promise.all([
      supabase
        .from("camporees")
        .select(
          "id,slug,name,motto,location,dates_label,registrations_open,max_capacity,regulations_summary,status",
        )
        .eq("slug", camporeeSlug)
        .maybeSingle(),
      supabase
        .from("events")
        .select(
          "id,external_id,day_id,day_label,start_time,end_time,title,description,category,location_label,location_slug,leader_name,capacity,status,cancelled,schedule_changed,schedule_change_note,requirements,materials",
        )
        .eq("camporee_id", camporeeSlug)
        .order("day_id", { ascending: true })
        .order("start_time", { ascending: true }),
      supabase
        .from("map_locations")
        .select(
          "id,slug,name,short_label,category,location_type,coord_x,coord_y,distance_meters,walk_minutes,hours,description,amenities,is_restricted,is_emergency",
        )
        .eq("camporee_id", camporeeSlug),
      supabase
        .from("club_camp_sites")
        .select("id,slug,sector,parcel_code,coord_x,coord_y,reference_note,kitchen_area,clubs(slug,name,director_name)")
        .eq("camporee_id", camporeeSlug),
      supabase
        .from("club_camp_photos")
        .select("id,camp_site_id,image_url,caption,author_name,author_role,created_at")
        .order("created_at", { ascending: false }),
      supabase
        .from("club_menus")
        .select("id,day_id,day_label,meal_type,time_range,dishes,drink,kitchen_lead,notes,allergens,clubs(slug)")
        .eq("camporee_id", camporeeSlug),
      supabase
        .from("specialties")
        .select(
          "id,slug,name,category,difficulty,description,instructor_name,schedule_label,location_label,total_spots,spots_available,specialty_requirements(id,description,sort_order)",
        )
        .eq("camporee_id", camporeeSlug),
      supabase
        .from("master_guide_requirements")
        .select("id,slug,section,title,description"),
      supabase
        .from("announcements")
        .select("id,club_id,author_label,title,body,audience,post_type,featured,pinned,image_url,likes_count,created_at,clubs(slug)")
        .or(`camporee_id.eq.${camporeeSlug},camporee_id.is.null`)
        .order("created_at", { ascending: false }),
      supabase
        .from("lost_items")
        .select("id,status,title,category,description,location_label,location_slug,reporter_name,contact_point,created_at")
        .eq("camporee_id", camporeeSlug)
        .order("created_at", { ascending: false }),
    ]);

    if (campRes.error) {
      return { connected: false, hasLiveSession: Boolean(sessionUserId) };
    }

    if (campRes.data?.id) {
      camporeeIdCache.set(campRes.data.slug, campRes.data.id);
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

    const activities: Activity[] | undefined =
      !eventsRes.error && eventsRes.data && eventsRes.data.length > 0
        ? eventsRes.data.map((e, idx) => ({
            id: e.external_id || 900 + idx,
            dayId: e.day_id,
            dayLabel: e.day_label,
            time: e.start_time,
            endTime: e.end_time,
            title: e.title,
            description: e.description || "",
            category: e.category as Activity["category"],
            place: e.location_label,
            locationId: e.location_slug || "platform",
            leader: e.leader_name || "Staff Campodex",
            capacity: e.capacity || undefined,
            requirements: e.requirements || [],
            materials: e.materials || [],
            status: (e.status as Activity["status"]) || "upcoming",
            attendanceStatus: e.status === "completed" ? "attended" : "pending",
            cancelled: Boolean(e.cancelled),
            scheduleChanged: Boolean(e.schedule_changed),
            scheduleChangeNote: e.schedule_change_note || undefined,
          }))
        : undefined;

    const mapLocations: MapLocation[] | undefined =
      !mapRes.error && mapRes.data && mapRes.data.length > 0
        ? mapRes.data.map((m) => ({
            id: m.slug || m.id,
            name: m.name,
            shortLabel: m.short_label,
            category: m.category as MapLocation["category"],
            type: m.location_type as MapLocation["type"],
            x: Number(m.coord_x),
            y: Number(m.coord_y),
            distanceMeters: m.distance_meters || 200,
            walkMinutes: m.walk_minutes || 3,
            hours: m.hours || "Todo el día",
            description: m.description || "",
            amenities: m.amenities || [],
            emergency: Boolean(m.is_emergency),
            restricted: Boolean(m.is_restricted),
          }))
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
          uploadedAt: formatTimeShort(row.created_at),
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

    const specialties: Specialty[] | undefined =
      !specsRes.error && specsRes.data && specsRes.data.length > 0
        ? specsRes.data.map((sp) => {
            const reqs = Array.isArray(sp.specialty_requirements) ? sp.specialty_requirements : [];
            return {
              id: sp.slug || sp.id,
              name: sp.name,
              category: sp.category as Specialty["category"],
              difficulty: sp.difficulty as Specialty["difficulty"],
              coverImage: "",
              accentColor: "#173D32",
              description: sp.description || "",
              instructor: sp.instructor_name || "Instructor oficial",
              schedule: sp.schedule_label || "Horario por confirmar",
              location: sp.location_label || "Estaciones de especialidades",
              locationId: "specialties",
              spotsAvailable: sp.spots_available ?? 10,
              totalSpots: sp.total_spots ?? 30,
              enrolled: false,
              validationStatus: "not_submitted",
              materials: ["Cuaderno", "Pañoleta"],
              requirements: reqs.map((r: { id: string; description: string }) => ({
                id: r.id,
                text: r.description,
                completed: false,
              })),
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

    const officialPosts: CommunityPost[] = [];
    const clubAnnouncements: ClubAnnouncement[] = [];
    if (!annRes.error && annRes.data) {
      for (const a of annRes.data) {
        const clubObj = Array.isArray(a.clubs) ? a.clubs[0] : a.clubs;
        if (a.club_id && clubObj?.slug) {
          clubAnnouncements.push({
            id: a.id,
            clubId: clubObj.slug,
            title: a.title,
            body: a.body,
            authorName: a.author_label,
            createdAt: `Hoy · ${formatTimeShort(a.created_at)}`,
            pinned: Boolean(a.pinned),
          });
        } else {
          officialPosts.push({
            id: a.id,
            type: (a.post_type as CommunityPost["type"]) || "Comunicado",
            official: true,
            featured: Boolean(a.featured),
            association: "Unión Dominicana",
            camporee: campRes.data?.name || "Firmes en la Fe 2027",
            audience: (a.audience as CommunityPost["audience"]) || "all",
            author: a.author_label,
            authorRole: "Organización oficial",
            timeAgo: formatTimeShort(a.created_at),
            title: a.title,
            body: a.body,
            image: a.image_url || undefined,
            likes: a.likes_count || 0,
            likedByMe: false,
            savedByMe: false,
            comments: [],
          });
        }
      }
    }

    const lostItems: LostItem[] | undefined =
      !lostRes.error && lostRes.data && lostRes.data.length > 0
        ? lostRes.data.map((l) => ({
            id: l.id,
            status: l.status as LostItem["status"],
            title: l.title,
            category: l.category as LostItem["category"],
            description: l.description,
            location: l.location_label,
            locationId: l.location_slug || "reception",
            reportedAt: formatTimeShort(l.created_at),
            reporter: l.reporter_name,
            contactPoint: l.contact_point,
          }))
        : undefined;

    // Tablas privadas protegidas por RLS (solo si hay sesión autenticada en Supabase)
    let clubEquipment: ClubEquipmentItem[] | undefined;
    let clubBudget: ClubBudgetEntry[] | undefined;
    let registrations: RegistrationRequest[] | undefined;
    let emergencyReports: EmergencyReport[] | undefined;
    let notifications: AppNotification[] | undefined;
    let roster: RosterParticipant[] | undefined;
    let auditLogs: AuditLogEntry[] | undefined;

    if (sessionUserId) {
      const [eqRes, budRes, regRes, emRes, notifRes, rosterRes, audRes, mgProgRes] =
        await Promise.all([
          supabase.from("club_equipment").select("id,name,quantity,condition,responsible,clubs(slug)"),
          supabase.from("club_budget").select("id,concept,entry_type,amount,date_label,clubs(slug)"),
          supabase
            .from("camporee_registrations")
            .select("id,status,payment_status,notes,member_names,member_count,documents_ready,submitted_by_name,reviewed_by_name,created_at,clubs(slug,name)")
            .order("created_at", { ascending: false }),
          supabase
            .from("emergency_reports")
            .select("id,report_type,severity,summary,location_label,location_consent,medical_notes,status,reporter_name,reporter_role,assigned_to_name,created_at,clubs(slug,name)")
            .order("created_at", { ascending: false }),
          supabase
            .from("notifications")
            .select("id,category,title,body,target_screen,read,important,target_roles,created_at,clubs(slug)")
            .order("created_at", { ascending: false }),
          supabase
            .from("club_members")
            .select("id,member_code,full_name,unit_name,category,position,is_minor,registration_status,checked_in,checked_in_at,club_meeting_present,credential_status,clubs(slug,name)"),
          supabase
            .from("audit_logs")
            .select("id,actor_name,actor_role,action,resource,created_at")
            .order("created_at", { ascending: false })
            .limit(40),
          supabase
            .from("master_guide_progress")
            .select("status,evidence_text,evidence_url,reviewer_feedback,updated_at,master_guide_requirements(slug)")
            .eq("profile_id", sessionUserId),
        ]);

      if (!eqRes.error && eqRes.data && eqRes.data.length > 0) {
        clubEquipment = eqRes.data.map((e) => {
          const clubObj = Array.isArray(e.clubs) ? e.clubs[0] : e.clubs;
          return {
            id: e.id,
            clubId: clubObj?.slug || "cl-leones",
            name: e.name,
            quantity: e.quantity,
            condition: e.condition as ClubEquipmentItem["condition"],
            responsible: e.responsible,
          };
        });
      }

      if (!budRes.error && budRes.data && budRes.data.length > 0) {
        clubBudget = budRes.data.map((b) => {
          const clubObj = Array.isArray(b.clubs) ? b.clubs[0] : b.clubs;
          return {
            id: b.id,
            clubId: clubObj?.slug || "cl-leones",
            concept: b.concept,
            type: b.entry_type as ClubBudgetEntry["type"],
            amount: Number(b.amount),
            dateLabel: b.date_label,
          };
        });
      }

      if (!regRes.error && regRes.data && regRes.data.length > 0) {
        registrations = regRes.data.map((r) => {
          const clubObj = Array.isArray(r.clubs) ? r.clubs[0] : r.clubs;
          return {
            id: r.id,
            camporeeId: camporeeSlug,
            clubId: clubObj?.slug || "cl-leones",
            clubName: clubObj?.name || "Club",
            associationName: "Central Dominicana",
            submittedBy: r.submitted_by_name || "Director del club",
            memberCount: r.member_count || (r.member_names?.length || 1),
            memberNames: r.member_names || [],
            documentsReady: Boolean(r.documents_ready),
            paymentStatus:
              r.payment_status === "verified"
                ? "Verificado"
                : r.payment_status === "waived"
                  ? "Exonerado"
                  : "Pendiente",
            status: r.status as RegistrationRequest["status"],
            submittedAt: formatTimeShort(r.created_at),
            reviewedBy: r.reviewed_by_name || undefined,
            notes: r.notes || undefined,
          };
        });
      }

      if (!emRes.error && emRes.data && emRes.data.length > 0) {
        emergencyReports = emRes.data.map((em) => {
          const clubObj = Array.isArray(em.clubs) ? em.clubs[0] : em.clubs;
          return {
            id: em.id,
            reporterName: em.reporter_name || "Participante",
            reporterRole: (em.reporter_role as UserRole) || "camper",
            clubId: clubObj?.slug || "cl-leones",
            clubName: clubObj?.name || "Club",
            type: em.report_type as EmergencyReport["type"],
            severity: em.severity as EmergencyReport["severity"],
            summary: em.summary,
            locationLabel: em.location_label,
            locationSharedWithConsent: Boolean(em.location_consent),
            medicalNotes: em.medical_notes || undefined,
            status: em.status as EmergencyReport["status"],
            assignedTo: em.assigned_to_name || undefined,
            createdAt: formatTimeShort(em.created_at),
          };
        });
      }

      if (!notifRes.error && notifRes.data && notifRes.data.length > 0) {
        notifications = notifRes.data.map((n) => {
          const clubObj = Array.isArray(n.clubs) ? n.clubs[0] : n.clubs;
          return {
            id: n.id,
            category: n.category as AppNotification["category"],
            title: n.title,
            body: n.body,
            timeAgo: formatTimeShort(n.created_at),
            read: Boolean(n.read),
            targetScreen: (n.target_screen as AppNotification["targetScreen"]) || undefined,
            important: Boolean(n.important),
            targetRoles: (n.target_roles as UserRole[])?.length
              ? (n.target_roles as UserRole[])
              : undefined,
            clubId: clubObj?.slug || undefined,
          };
        });
      }

      if (!rosterRes.error && rosterRes.data && rosterRes.data.length > 0) {
        roster = rosterRes.data
          .filter((r) => Boolean(r.full_name))
          .map((r) => {
            const clubObj = Array.isArray(r.clubs) ? r.clubs[0] : r.clubs;
            return {
              id: r.id,
              code: r.member_code || `CQ-2027-${r.id.slice(0, 4).toUpperCase()}`,
              name: r.full_name || "Miembro",
              clubId: clubObj?.slug || "cl-leones",
              club: clubObj?.name || "Club",
              unitName: r.unit_name || "Unidad General",
              category: (r.category as RosterParticipant["category"]) || "Conquistador",
              role: (r.position as RosterParticipant["role"]) || "Miembro",
              isMinor: Boolean(r.is_minor),
              registrationStatus:
                (r.registration_status as RosterParticipant["registrationStatus"]) || "approved",
              checkedIn: Boolean(r.checked_in),
              checkedInAt: r.checked_in_at || undefined,
              clubMeetingPresent: Boolean(r.club_meeting_present),
              credentialStatus:
                (r.credential_status as RosterParticipant["credentialStatus"]) || "active",
            };
          });
      }

      if (!audRes.error && audRes.data && audRes.data.length > 0) {
        auditLogs = audRes.data.map((a) => ({
          id: a.id,
          actorName: a.actor_name || "Usuario autenticado",
          actorRole: (a.actor_role as UserRole) || "organizer",
          action: a.action,
          resource: a.resource,
          timestamp: formatTimeShort(a.created_at),
        }));
      }

      if (!mgProgRes.error && mgProgRes.data && masterGuideRequirements) {
        const progBySlug = new Map<string, (typeof mgProgRes.data)[number]>();
        for (const p of mgProgRes.data) {
          const reqObj = Array.isArray(p.master_guide_requirements)
            ? p.master_guide_requirements[0]
            : p.master_guide_requirements;
          if (reqObj?.slug) progBySlug.set(reqObj.slug, p);
        }
        for (const req of masterGuideRequirements) {
          const p = progBySlug.get(req.id);
          if (p) {
            req.status = p.status as MasterGuideRequirement["status"];
            req.evidenceText = p.evidence_text || undefined;
            req.evidencePhotoLabel = p.evidence_url || undefined;
            req.reviewerFeedback = p.reviewer_feedback || undefined;
          }
        }
      }
    }

    return {
      connected: true,
      hasLiveSession: Boolean(sessionUserId),
      camporeePatch,
      activities,
      mapLocations,
      clubCampSites,
      clubMenus,
      specialties,
      masterGuideRequirements,
      posts: officialPosts.length > 0 ? officialPosts : undefined,
      lostItems,
      clubAnnouncements: clubAnnouncements.length > 0 ? clubAnnouncements : undefined,
      clubEquipment,
      clubBudget,
      registrations,
      emergencyReports,
      notifications,
      roster,
      auditLogs,
    };
  } catch {
    return { connected: false, hasLiveSession: false };
  }
}

/* ============================================================================
 * ESCRITURAS CRUD COMPLETAS (RESPETAN RLS + SESIÓN REAL DE SUPABASE)
 * ============================================================================ */

async function ensureWriteSession(): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  return await getActiveSessionUserId();
}

export async function updateCamporeeRemote(
  camporeeSlug: string,
  patch: Partial<CamporeeInfo>,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const campUuid = await resolveCamporeeUuid(camporeeSlug);
  if (!campUuid) return { ok: false, skippedDemo: true };

  const dbPatch: Record<string, unknown> = {};
  if (patch.name !== undefined) dbPatch.name = patch.name;
  if (patch.motto !== undefined) dbPatch.motto = patch.motto;
  if (patch.location !== undefined) dbPatch.location = patch.location;
  if (patch.datesLabel !== undefined) dbPatch.dates_label = patch.datesLabel;
  if (patch.registrationsOpen !== undefined) dbPatch.registrations_open = patch.registrationsOpen;
  if (patch.maxCapacity !== undefined) dbPatch.max_capacity = patch.maxCapacity;
  if (patch.regulationsSummary !== undefined) dbPatch.regulations_summary = patch.regulationsSummary;
  if (patch.status !== undefined) dbPatch.status = patch.status;

  const { error } = await supabase.from("camporees").update(dbPatch).eq("id", campUuid);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function createEventRemote(
  camporeeSlug: string,
  activity: Activity,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const campUuid = await resolveCamporeeUuid(camporeeSlug);
  if (!campUuid) return { ok: false, skippedDemo: true };

  const { data, error } = await supabase
    .from("events")
    .insert({
      camporee_id: campUuid,
      external_id: activity.id,
      day_id: activity.dayId,
      day_label: activity.dayLabel,
      start_time: activity.time,
      end_time: activity.endTime,
      title: activity.title,
      description: activity.description,
      category: activity.category,
      location_label: activity.place,
      location_slug: activity.locationId,
      leader_name: activity.leader,
      capacity: activity.capacity || 300,
      status: activity.status,
      requirements: activity.requirements,
      materials: activity.materials,
    })
    .select("id")
    .single();
  return error ? { ok: false, error: error.message } : { ok: true, remoteId: data?.id };
}

export async function updateEventScheduleRemote(
  camporeeSlug: string,
  activityId: number,
  newTime: string,
  note: string,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const campUuid = await resolveCamporeeUuid(camporeeSlug);
  if (!campUuid) return { ok: false, skippedDemo: true };

  const { error } = await supabase
    .from("events")
    .update({ start_time: newTime, schedule_changed: true, schedule_change_note: note })
    .eq("camporee_id", campUuid)
    .eq("external_id", activityId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function cancelEventRemote(
  camporeeSlug: string,
  activityId: number,
  reason: string,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const campUuid = await resolveCamporeeUuid(camporeeSlug);
  if (!campUuid) return { ok: false, skippedDemo: true };

  const { error } = await supabase
    .from("events")
    .update({ cancelled: true, schedule_changed: true, schedule_change_note: `Cancelada: ${reason}` })
    .eq("camporee_id", campUuid)
    .eq("external_id", activityId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function recordAttendanceRemote(params: {
  camporeeSlug: string;
  clubSlug?: string;
  activityExternalId?: number;
  mode: "entry" | "exit";
  recordScope: "camporee_event" | "club_meeting";
}): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const [campUuid, clubUuid] = await Promise.all([
    resolveCamporeeUuid(params.camporeeSlug),
    resolveClubUuid(params.clubSlug),
  ]);
  let eventUuid: string | null = null;
  if (campUuid && params.activityExternalId) {
    const ev = await supabase
      .from("events")
      .select("id")
      .eq("camporee_id", campUuid)
      .eq("external_id", params.activityExternalId)
      .maybeSingle();
    eventUuid = ev.data?.id || null;
  }

  const { data, error } = await supabase
    .from("attendance_records")
    .insert({
      camporee_id: campUuid,
      event_id: eventUuid,
      profile_id: uid,
      club_id: clubUuid,
      scanned_by: uid,
      record_scope: params.recordScope,
      direction: params.mode,
    })
    .select("id")
    .single();
  return error ? { ok: false, error: error.message } : { ok: true, remoteId: data?.id };
}

export async function createSpecialtyRemote(
  camporeeSlug: string,
  sp: Specialty,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const campUuid = await resolveCamporeeUuid(camporeeSlug);
  if (!campUuid) return { ok: false, skippedDemo: true };

  const { data, error } = await supabase
    .from("specialties")
    .insert({
      slug: sp.id,
      camporee_id: campUuid,
      name: sp.name,
      category: sp.category,
      difficulty: sp.difficulty,
      description: sp.description,
      instructor_name: sp.instructor,
      schedule_label: sp.schedule,
      location_label: sp.location,
      total_spots: sp.totalSpots,
      spots_available: sp.spotsAvailable,
    })
    .select("id")
    .single();
  if (error || !data?.id) return { ok: false, error: error?.message };

  if (sp.requirements.length > 0) {
    await supabase.from("specialty_requirements").insert(
      sp.requirements.map((r, idx) => ({
        specialty_id: data.id,
        description: r.text,
        sort_order: idx + 1,
      })),
    );
  }
  return { ok: true, remoteId: data.id };
}

export async function enrollSpecialtyRemote(
  specialtySlug: string,
  enroll: boolean,
  enrollment?: {
    fullName: string;
    club: string;
    zone: string;
    qrCode: string;
    qrPayload: string;
  },
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };

  const sp = await supabase
    .from("specialties")
    .select("id")
    .eq("slug", specialtySlug)
    .maybeSingle();
  if (!sp.data?.id) return { ok: false };

  if (enroll) {
    const { error } = await supabase.from("specialty_enrollments").upsert(
      {
        specialty_id: sp.data.id,
        profile_id: uid,
        validation_status: "pending",
        qr_code: enrollment?.qrCode || null,
        qr_payload: enrollment?.qrPayload || null,
        participant_name: enrollment?.fullName || null,
        club_name: enrollment?.club || null,
        zone_name: enrollment?.zone || null,
      },
      { onConflict: "specialty_id,profile_id" },
    );
    return error ? { ok: false, error: error.message } : { ok: true };
  }
  const { error } = await supabase
    .from("specialty_enrollments")
    .delete()
    .eq("specialty_id", sp.data.id)
    .eq("profile_id", uid);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function validateSpecialtyAttendanceRemote(
  qrCode: string,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };

  const { error } = await supabase
    .from("specialty_enrollments")
    .update({
      attendance_validated: true,
      attendance_validated_at: new Date().toISOString(),
      attendance_validated_by: uid,
    })
    .eq("qr_code", qrCode);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function submitMasterGuideProgressRemote(
  reqSlug: string,
  evidenceText: string,
  evidencePhotoUri?: string,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };

  const req = await supabase
    .from("master_guide_requirements")
    .select("id")
    .eq("slug", reqSlug)
    .maybeSingle();
  if (!req.data?.id) return { ok: false };

  const uploadedUrl = await uploadMediaToSupabaseStorage(evidencePhotoUri, "evidence", reqSlug);
  const { error } = await supabase.from("master_guide_progress").upsert(
    {
      profile_id: uid,
      requirement_id: req.data.id,
      status: "submitted",
      evidence_text: evidenceText,
      evidence_url: uploadedUrl || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "profile_id,requirement_id" },
  );
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function reviewMasterGuideProgressRemote(
  reqSlug: string,
  decision: "approved" | "changes_requested",
  feedback: string,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const req = await supabase
    .from("master_guide_requirements")
    .select("id")
    .eq("slug", reqSlug)
    .maybeSingle();
  if (!req.data?.id) return { ok: false };

  const { error } = await supabase
    .from("master_guide_progress")
    .update({
      status: decision,
      reviewer_id: uid,
      reviewer_feedback: feedback,
      updated_at: new Date().toISOString(),
    })
    .eq("requirement_id", req.data.id)
    .neq("profile_id", uid);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function publishAnnouncementRemote(
  camporeeSlug: string,
  post: CommunityPost,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const [campUuid, clubUuid] = await Promise.all([
    resolveCamporeeUuid(camporeeSlug),
    resolveClubUuid(post.clubId),
  ]);
  if (!campUuid) return { ok: false, skippedDemo: true };

  const imageUrl = await uploadMediaToSupabaseStorage(post.image, "announcements", post.title);
  const { data, error } = await supabase
    .from("announcements")
    .insert({
      camporee_id: campUuid,
      club_id: clubUuid,
      author_id: uid,
      author_label: post.author,
      title: post.title,
      body: post.body,
      audience: post.audience || "all",
      post_type: post.type,
      featured: Boolean(post.featured),
      pinned: Boolean(post.featured),
      image_url: imageUrl || null,
    })
    .select("id")
    .single();
  return error ? { ok: false, error: error.message } : { ok: true, remoteId: data?.id };
}

export async function sendNotificationRemote(params: {
  title: string;
  body: string;
  important: boolean;
  targetRoles?: UserRole[];
  clubSlug?: string;
}): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const clubUuid = await resolveClubUuid(params.clubSlug);

  const { data, error } = await supabase
    .from("notifications")
    .insert({
      profile_id: null,
      club_id: clubUuid,
      category: params.important ? "Alerta" : "Comunicado",
      title: params.title,
      body: params.body,
      important: params.important,
      target_roles: params.targetRoles || [],
      read: false,
    })
    .select("id")
    .single();
  return error ? { ok: false, error: error.message } : { ok: true, remoteId: data?.id };
}

export async function markNotificationReadRemote(notificationId: string): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase || !isUuid(notificationId)) return { ok: false, skippedDemo: true };
  const { error } = await supabase
    .from("notifications")
    .update({ read: true })
    .eq("id", notificationId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function recordClubEvaluationRemote(
  camporeeSlug: string,
  clubSlug: string,
  evaluation: Omit<ClubEvaluation, "id" | "dateLabel">,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const [campUuid, clubUuid] = await Promise.all([
    resolveCamporeeUuid(camporeeSlug),
    resolveClubUuid(clubSlug),
  ]);
  if (!campUuid || !clubUuid) return { ok: false };

  const existingComp = await supabase
    .from("competitions")
    .select("id")
    .eq("camporee_id", campUuid)
    .eq("name", evaluation.competition)
    .maybeSingle();

  let competitionId: string | null = existingComp.data?.id || null;
  if (!competitionId) {
    const created = await supabase
      .from("competitions")
      .insert({
        camporee_id: campUuid,
        name: evaluation.competition,
        category: "General",
        max_score: evaluation.maxScore || 100,
      })
      .select("id")
      .single();
    if (created.error || !created.data?.id) return { ok: false, error: created.error?.message };
    competitionId = created.data.id;
  }

  const { data, error } = await supabase
    .from("competition_scores")
    .insert({
      competition_id: competitionId,
      club_id: clubUuid,
      evaluator_id: uid,
      evaluator_name: evaluation.evaluator,
      total_score: evaluation.totalScore,
      penalty: evaluation.penalty || 0,
      penalty_reason: evaluation.penaltyReason || null,
      observations: evaluation.observations || null,
      medal: evaluation.medal || null,
      published: evaluation.published ?? true,
    })
    .select("id")
    .single();
  return error ? { ok: false, error: error.message } : { ok: true, remoteId: data?.id };
}

export async function addMapLocationRemote(
  camporeeSlug: string,
  loc: MapLocation,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const campUuid = await resolveCamporeeUuid(camporeeSlug);
  if (!campUuid) return { ok: false, skippedDemo: true };

  const { data, error } = await supabase
    .from("map_locations")
    .insert({
      slug: loc.id,
      camporee_id: campUuid,
      name: loc.name,
      short_label: loc.shortLabel,
      category: loc.category,
      location_type: loc.type,
      coord_x: loc.x,
      coord_y: loc.y,
      distance_meters: loc.distanceMeters,
      walk_minutes: loc.walkMinutes,
      hours: loc.hours,
      description: loc.description,
      amenities: loc.amenities,
      is_restricted: Boolean(loc.restricted),
      is_emergency: Boolean(loc.emergency),
    })
    .select("id")
    .single();
  return error ? { ok: false, error: error.message } : { ok: true, remoteId: data?.id };
}

export async function addClubCampPhotoRemote(params: {
  campSiteId: string;
  clubSlug: string;
  imageUri?: string;
  caption: string;
  authorName: string;
  authorRole: string;
  updatedReferenceNote?: string;
}): Promise<RemoteMutationResult & { uploadedUrl?: string }> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const [siteUuid, clubUuid] = await Promise.all([
    resolveCampSiteUuid(params.campSiteId, params.clubSlug),
    resolveClubUuid(params.clubSlug),
  ]);
  if (!siteUuid || !clubUuid) return { ok: false };

  const uploadedUrl =
    (await uploadMediaToSupabaseStorage(params.imageUri, "club-photos", params.clubSlug)) ||
    params.imageUri ||
    "asset:setup";

  const { data, error } = await supabase
    .from("club_camp_photos")
    .insert({
      camp_site_id: siteUuid,
      club_id: clubUuid,
      image_url: uploadedUrl,
      caption: params.caption,
      author_id: uid,
      author_name: params.authorName,
      author_role: params.authorRole,
    })
    .select("id")
    .single();

  if (params.updatedReferenceNote?.trim()) {
    await supabase
      .from("club_camp_sites")
      .update({ reference_note: params.updatedReferenceNote.trim() })
      .eq("id", siteUuid);
  }

  return error
    ? { ok: false, error: error.message }
    : { ok: true, remoteId: data?.id, uploadedUrl };
}

export async function updateClubCampReferenceRemote(
  campSiteId: string,
  clubSlug: string,
  referenceNote: string,
  parcelCode?: string,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const siteUuid = await resolveCampSiteUuid(campSiteId, clubSlug);
  if (!siteUuid) return { ok: false, skippedDemo: true };

  const patch: Record<string, unknown> = { reference_note: referenceNote };
  if (parcelCode?.trim()) patch.parcel_code = parcelCode.trim();
  const { error } = await supabase.from("club_camp_sites").update(patch).eq("id", siteUuid);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function addClubMealEntryRemote(
  camporeeSlug: string,
  entry: Omit<ClubMealEntry, "id">,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const [campUuid, clubUuid] = await Promise.all([
    resolveCamporeeUuid(camporeeSlug),
    resolveClubUuid(entry.clubId),
  ]);
  if (!campUuid || !clubUuid) return { ok: false };

  const { data, error } = await supabase
    .from("club_menus")
    .insert({
      camporee_id: campUuid,
      club_id: clubUuid,
      day_id: entry.dayId,
      day_label: entry.dayLabel,
      meal_type: entry.type,
      time_range: entry.time,
      dishes: entry.dishes,
      drink: entry.drink,
      kitchen_lead: entry.kitchenLead,
      notes: entry.notes || null,
      allergens: entry.allergens,
    })
    .select("id")
    .single();
  return error ? { ok: false, error: error.message } : { ok: true, remoteId: data?.id };
}

export async function submitRegistrationRemote(params: {
  camporeeSlug: string;
  clubSlug: string;
  memberNames: string[];
  submittedByName: string;
  notes?: string;
}): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const [campUuid, clubUuid] = await Promise.all([
    resolveCamporeeUuid(params.camporeeSlug),
    resolveClubUuid(params.clubSlug),
  ]);
  if (!campUuid || !clubUuid) return { ok: false };

  const { data, error } = await supabase
    .from("camporee_registrations")
    .insert({
      camporee_id: campUuid,
      club_id: clubUuid,
      submitted_by: uid,
      submitted_by_name: params.submittedByName,
      status: "pending",
      payment_status: "pending",
      member_names: params.memberNames,
      member_count: params.memberNames.length,
      documents_ready: true,
      notes: params.notes || null,
    })
    .select("id")
    .single();
  return error ? { ok: false, error: error.message } : { ok: true, remoteId: data?.id };
}

export async function reviewRegistrationRemote(
  registrationId: string,
  decision: "approved" | "rejected",
  reviewedByName: string,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase || !isUuid(registrationId)) return { ok: false, skippedDemo: true };

  const { error } = await supabase
    .from("camporee_registrations")
    .update({
      status: decision,
      reviewed_by: uid,
      reviewed_by_name: reviewedByName,
    })
    .eq("id", registrationId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function reportEmergencyRemote(
  camporeeSlug: string,
  clubSlug: string,
  report: EmergencyReport,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const [campUuid, clubUuid] = await Promise.all([
    resolveCamporeeUuid(camporeeSlug),
    resolveClubUuid(clubSlug),
  ]);
  if (!campUuid) return { ok: false, skippedDemo: true };

  const { data, error } = await supabase
    .from("emergency_reports")
    .insert({
      camporee_id: campUuid,
      reporter_id: uid,
      reporter_name: report.reporterName,
      reporter_role: report.reporterRole,
      club_id: clubUuid,
      report_type: report.type,
      severity: report.severity,
      summary: report.summary,
      location_label: report.locationLabel,
      location_consent: report.locationSharedWithConsent,
      medical_notes: report.medicalNotes || null,
      status: "open",
    })
    .select("id")
    .single();
  return error ? { ok: false, error: error.message } : { ok: true, remoteId: data?.id };
}

export async function updateEmergencyStatusRemote(
  reportId: string,
  status: EmergencyReport["status"],
  assignedToName?: string,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase || !isUuid(reportId)) return { ok: false, skippedDemo: true };

  const { error } = await supabase
    .from("emergency_reports")
    .update({
      status,
      assigned_to: uid,
      assigned_to_name: assignedToName || null,
    })
    .eq("id", reportId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function publishClubAnnouncementRemote(
  camporeeSlug: string,
  clubSlug: string,
  title: string,
  body: string,
  authorLabel: string,
  pinned = false,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const [campUuid, clubUuid] = await Promise.all([
    resolveCamporeeUuid(camporeeSlug),
    resolveClubUuid(clubSlug),
  ]);
  if (!campUuid || !clubUuid) return { ok: false };

  const { data, error } = await supabase
    .from("announcements")
    .insert({
      camporee_id: campUuid,
      club_id: clubUuid,
      author_id: uid,
      author_label: authorLabel,
      title,
      body,
      audience: "club",
      post_type: "Comunicado",
      pinned,
    })
    .select("id")
    .single();
  return error ? { ok: false, error: error.message } : { ok: true, remoteId: data?.id };
}

export async function addClubEquipmentRemote(
  clubSlug: string,
  item: Omit<ClubEquipmentItem, "id" | "clubId">,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const clubUuid = await resolveClubUuid(clubSlug);
  if (!clubUuid) return { ok: false };

  const { data, error } = await supabase
    .from("club_equipment")
    .insert({
      club_id: clubUuid,
      name: item.name,
      quantity: item.quantity,
      condition: item.condition,
      responsible: item.responsible,
    })
    .select("id")
    .single();
  return error ? { ok: false, error: error.message } : { ok: true, remoteId: data?.id };
}

export async function addClubBudgetEntryRemote(
  clubSlug: string,
  entry: Omit<ClubBudgetEntry, "id" | "clubId">,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const clubUuid = await resolveClubUuid(clubSlug);
  if (!clubUuid) return { ok: false };

  const { data, error } = await supabase
    .from("club_budget")
    .insert({
      club_id: clubUuid,
      concept: entry.concept,
      entry_type: entry.type,
      amount: entry.amount,
      date_label: entry.dateLabel,
      created_by: uid,
    })
    .select("id")
    .single();
  return error ? { ok: false, error: error.message } : { ok: true, remoteId: data?.id };
}

export async function addClubMemberRemote(
  clubSlug: string,
  member: RosterParticipant,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const clubUuid = await resolveClubUuid(clubSlug);
  if (!clubUuid) return { ok: false };

  const { data, error } = await supabase
    .from("club_members")
    .insert({
      club_id: clubUuid,
      member_code: member.code,
      full_name: member.name,
      unit_name: member.unitName,
      category: member.category,
      position: member.role,
      is_minor: Boolean(member.isMinor),
      registration_status: member.registrationStatus,
      checked_in: member.checkedIn,
      club_meeting_present: Boolean(member.clubMeetingPresent),
      credential_status: member.credentialStatus || "active",
    })
    .select("id")
    .single();
  return error ? { ok: false, error: error.message } : { ok: true, remoteId: data?.id };
}

export async function toggleClubMemberMeetingRemote(
  memberCode: string,
  present: boolean,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };

  const { error } = await supabase
    .from("club_members")
    .update({ club_meeting_present: present })
    .eq("member_code", memberCode);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function addLostItemRemote(
  camporeeSlug: string,
  item: Omit<LostItem, "id" | "reportedAt">,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };
  const campUuid = await resolveCamporeeUuid(camporeeSlug);
  if (!campUuid) return { ok: false, skippedDemo: true };

  const { data, error } = await supabase
    .from("lost_items")
    .insert({
      camporee_id: campUuid,
      status: item.status,
      title: item.title,
      category: item.category,
      description: item.description,
      location_label: item.location,
      location_slug: item.locationId || "reception",
      reporter_id: uid,
      reporter_name: item.reporter,
      contact_point: item.contactPoint,
    })
    .select("id")
    .single();
  return error ? { ok: false, error: error.message } : { ok: true, remoteId: data?.id };
}

export async function writeAuditLogRemote(
  actorName: string,
  actorRole: UserRole,
  action: string,
  resource: string,
): Promise<RemoteMutationResult> {
  const uid = await ensureWriteSession();
  if (!uid || !supabase) return { ok: false, skippedDemo: true };

  const { error } = await supabase.from("audit_logs").insert({
    actor_id: uid,
    actor_name: actorName,
    actor_role: actorRole,
    action,
    resource,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function replayOfflineOperationRemote(
  op: OfflineOperation,
  actorName: string,
  actorRole: UserRole,
): Promise<RemoteMutationResult> {
  return await writeAuditLogRemote(
    actorName,
    actorRole,
    `offline_replay.${op.action}`,
    op.payloadSummary,
  );
}
