import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  camporeeInfo as defaultCamporeeInfo,
  demoProfilesByRole,
  demoUserProfile,
  initialAbsentActivity,
  initialActivities,
  initialAuditLogs,
  initialBadges,
  initialCertificates,
  initialChallenges,
  initialClubAnnouncements,
  initialClubBudget,
  initialClubCampSites,
  initialClubEquipment,
  initialClubMenus,
  initialEmergencyReports,
  initialLostItems,
  initialMasterGuideRequirements,
  initialMeals,
  initialNotifications,
  initialOfflineQueue,
  initialPosts,
  initialPrayers,
  initialRankedClubs,
  initialRegistrations,
  initialRoster,
  initialSpecialties,
  mapLocations as initialMapLocations,
} from "../data";
import { storageService } from "../services/storageService";
import { computeCamporeePhase, phaseActivities, type CamporeePhase } from "../services/camporeePhase";
import { camporeeRosterService } from "../services/camporeeRosterService";
import { authService } from "../services/authService";
import {
  camporeeDay,
  camporeeStatus,
  formatCamporeeDates,
  pickOperationalCamporee,
  saveOrganizerCamporee,
} from "../services/camporeeService";

export interface CamporeeScheduleInput {
  name: string;
  motto?: string;
  venue?: string;
  city?: string;
  startDate: string; // AAAA-MM-DD
  totalDays: number;
}
import {
  addClubBudgetEntryRemote,
  addClubCampPhotoRemote,
  addClubEquipmentRemote,
  addClubMealEntryRemote,
  addClubMemberRemote,
  addLostItemRemote,
  addMapLocationRemote,
  cancelEventRemote,
  createEventRemote,
  createSpecialtyRemote,
  enrollSpecialtyRemote,
  fetchLiveCamporeeBootstrap,
  markNotificationReadRemote,
  publishAnnouncementRemote,
  publishClubAnnouncementRemote,
  recordAttendanceRemote,
  recordClubEvaluationRemote,
  replayOfflineOperationRemote,
  reportEmergencyRemote,
  reviewMasterGuideProgressRemote,
  reviewRegistrationRemote,
  sendNotificationRemote,
  submitMasterGuideProgressRemote,
  submitRegistrationRemote,
  toggleClubMemberMeetingRemote,
  updateCamporeeRemote,
  updateClubCampReferenceRemote,
  updateEmergencyStatusRemote,
  updateEventScheduleRemote,
  validateSpecialtyAttendanceRemote,
  writeAuditLogRemote,
  type RemoteMutationResult,
} from "../services/campconexApi";
import { isSupabaseConfigured, supabase } from "../services/supabaseClient";
import { darkPalette, lightPalette, type ThemePalette } from "../theme/tokens";
import {
  createAuthContext,
  getDefaultHomeForRole,
  hasPermission,
  ROLE_LABELS,
} from "../permissions/permissions";
import type {
  Activity,
  AppNotification,
  AuditLogEntry,
  Camporee,
  CamporeeInfo,
  CertificateItem,
  ClubAnnouncement,
  ClubBudgetEntry,
  ClubCampPhoto,
  ClubCampSite,
  ClubEquipmentItem,
  ClubEvaluation,
  ClubMealEntry,
  CommunityPost,
  CredentialStatus,
  DailyChallenge,
  EmergencyReport,
  LostItem,
  MapLocation,
  MasterGuideRequirement,
  MealItem,
  OfflineOperation,
  PassportBadge,
  PrayerRequest,
  RankedClub,
  RegistrationRequest,
  RosterParticipant,
  Screen,
  Specialty,
  Tab,
  UserProfile,
  UserRole,
} from "../types";

export interface AppStateValue {
  hydrated: boolean;
  theme: ThemePalette;
  isAuthenticated: boolean;
  user: UserProfile;
  camporee: CamporeeInfo;
  updateCamporeeInfo: (patch: Partial<CamporeeInfo>) => boolean;
  /** Organizador: anuncia o reprograma el camporee (fecha de inicio AAAA-MM-DD y duración). */
  saveCamporeeSchedule: (input: CamporeeScheduleInput) => Promise<{ ok: boolean; error?: string }>;
  /** Fase real del camporee (anunciado, en curso, terminado) según la fecha de hoy. */
  camporeePhase: CamporeePhase;
  /** Solo demo: finge que hoy es ese día del camporee (null = fecha real). */
  simulateCamporeeDay: (day: number | null) => void;
  /** Clubes con la inscripción aprobada en el camporee: los únicos que compiten y suman puntos. */
  participatingClubIds: string[];

  loginDemo: (initialRole?: UserRole) => void;
  completeAuth: (profile: UserProfile) => void;
  logout: () => void;
  /** Borra la cuenta real de la base de datos. Lanza un error si falla. */
  deleteAccount: () => Promise<void>;
  supabaseConnected: boolean;
  refreshFromSupabase: () => Promise<boolean>;

  screen: Screen;
  tab: Tab;
  selectedMapLocationId: string;
  navigate: (next: Screen) => void;
  goBack: () => void;
  openOnMap: (locationId: string) => void;
  selectedCamporeeId: string | null;
  openCamporee: (camporeeId: string) => void;
  setSelectedMapLocationId: (locationId: string) => void;

  role: UserRole;
  /** Exclusivo para el selector demostrativo del prototipo */
  setRole: (role: UserRole) => void;
  dark: boolean;
  toggleDark: () => void;
  offlineMode: boolean;
  toggleOfflineMode: () => void;
  offlineQueue: OfflineOperation[];
  syncOfflineQueue: () => void;

  toast: string;
  notify: (message: string) => void;
  unlockedBadgeToast: PassportBadge | null;
  dismissUnlockedBadge: () => void;

  countdownPreviewMode: boolean;
  toggleCountdownPreview: () => void;
  setCredentialStatus: (status: CredentialStatus) => void;

  activities: Activity[];
  attendanceActivities: Activity[];
  favorites: number[];
  reminders: number[];
  toggleFavorite: (activityId: number) => void;
  toggleReminder: (activityId: number) => void;
  attendedCount: number;
  totalTrackedAttendance: number;
  createActivity: (
    activity: Omit<Activity, "id" | "status" | "attendanceStatus">,
  ) => boolean;
  updateActivitySchedule: (activityId: number, newTime: string, note: string) => boolean;
  cancelActivity: (activityId: number, reason: string) => boolean;

  validateAttendanceForParticipant: (
    participantCode: string,
    activityId?: number,
    mode?: "entry" | "exit",
  ) => {
    status: "success" | "duplicate" | "invalid" | "expired" | "denied" | "queued_offline";
    participantName?: string;
  };

  specialties: Specialty[];
  createSpecialty: (
    sp: Omit<Specialty, "id" | "enrolled" | "validationStatus" | "requirements" | "coverImage" | "accentColor"> & {
      requirementTexts: string[];
    },
  ) => boolean;
  toggleSpecialtyRequirement: (specialtyId: string, reqId: string) => void;
  toggleSpecialtyEnrollment: (
    specialtyId: string,
    enrollmentInfo?: { fullName: string; club: string; zone: string },
  ) => void;
  validateSpecialtyByOrganizer: (specialtyId: string, feedback?: string) => boolean;
  validateSpecialtyAttendanceByQr: (codeOrPayload: string) => {
    status: "success" | "duplicate" | "invalid" | "denied" | "queued_offline";
    specialtyName?: string;
    participantName?: string;
    qrCode?: string;
  };
  completedSpecialtiesCount: number;

  masterGuideRequirements: MasterGuideRequirement[];
  submitMasterGuideEvidence: (
    reqId: string,
    evidenceText: string,
    evidencePhotoLabel?: string,
  ) => boolean;
  reviewMasterGuideRequirement: (
    reqId: string,
    decision: "approved" | "changes_requested",
    feedback: string,
  ) => boolean;

  posts: CommunityPost[];
  toggleLikePost: (postId: string) => void;
  toggleSavePost: (postId: string) => void;
  addCommentToPost: (postId: string, text: string) => void;
  publishOfficialPost: (
    post: Omit<CommunityPost, "id" | "likes" | "likedByMe" | "savedByMe" | "comments" | "timeAgo">,
  ) => boolean;

  rankedClubs: RankedClub[];
  recordClubEvaluation: (
    clubId: string,
    evaluation: Omit<ClubEvaluation, "id" | "dateLabel">,
  ) => boolean;
  requestScoreReview: (clubId: string, evaluationId: string, note: string) => boolean;

  badges: PassportBadge[];
  challenges: DailyChallenge[];
  advanceChallenge: (challengeId: string) => void;

  notifications: AppNotification[];
  roleNotifications: AppNotification[];
  unreadNotificationsCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  sendOrganizerAlert: (
    title: string,
    body: string,
    important: boolean,
    targetRoles?: UserRole[],
    clubId?: string,
  ) => boolean;

  lostItems: LostItem[];
  addLostItem: (item: Omit<LostItem, "id" | "reportedAt">) => void;

  meals: MealItem[];
  redeemMeal: (mealId: string) => void;

  mapLocationsList: MapLocation[];
  addMapLocation: (loc: Omit<MapLocation, "id">) => boolean;

  clubCampSites: ClubCampSite[];
  isClubLeader: boolean;
  addClubCampPhoto: (
    campSiteId: string,
    photo: Omit<ClubCampPhoto, "id" | "authorName" | "authorRole" | "uploadedAt">,
    updatedReferenceNote?: string,
  ) => boolean;
  updateClubCampReference: (campSiteId: string, referenceNote: string, parcelCode?: string) => boolean;

  clubMenus: ClubMealEntry[];
  addClubMealEntry: (entry: Omit<ClubMealEntry, "id">) => boolean;

  registrations: RegistrationRequest[];
  submitRegistrationRequest: (memberNames: string[], notes?: string) => boolean;
  reviewRegistrationRequest: (
    requestId: string,
    decision: "approved" | "rejected",
  ) => boolean;

  emergencyReports: EmergencyReport[];
  reportEmergencyIncident: (
    report: Omit<EmergencyReport, "id" | "reporterName" | "reporterRole" | "clubId" | "clubName" | "status" | "createdAt">,
  ) => boolean;
  updateEmergencyIncidentStatus: (
    reportId: string,
    status: EmergencyReport["status"],
    assignedTo?: string,
  ) => boolean;

  clubAnnouncements: ClubAnnouncement[];
  publishClubAnnouncement: (title: string, body: string, pinned?: boolean) => boolean;

  clubEquipment: ClubEquipmentItem[];
  addClubEquipment: (item: Omit<ClubEquipmentItem, "id" | "clubId">) => boolean;

  clubBudget: ClubBudgetEntry[];
  addClubBudgetEntry: (entry: Omit<ClubBudgetEntry, "id" | "clubId">) => boolean;

  addClubMember: (
    member: Omit<RosterParticipant, "id" | "clubId" | "club" | "checkedIn" | "registrationStatus">,
  ) => boolean;
  toggleClubMeetingAttendance: (participantId: string) => boolean;

  devotionalCompleted: boolean;
  toggleDevotionalCompleted: () => void;
  prayers: PrayerRequest[];
  addPrayer: (text: string) => void;
  togglePrayerAnswered: (id: string) => void;

  certificates: CertificateItem[];
  roster: RosterParticipant[];
  auditLogs: AuditLogEntry[];
  resetDemoData: () => void;
}

const AppStateContext = createContext<AppStateValue | null>(null);

const ALL_TABS: Tab[] = [
  "home",
  "agenda",
  "map",
  "explore",
  "social",
  "profile",
  "org-events",
  "scanner",
  "org-manage",
  "director-club",
  "director-manage",
];

function normalizeStoredRole(raw: unknown): UserRole {
  if (raw === "organizer" || raw === "club_director" || raw === "camper") {
    return raw;
  }
  return "camper";
}

function nowHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<UserProfile>(demoUserProfile);
  const [camporee, setCamporee] = useState<CamporeeInfo>(defaultCamporeeInfo);

  const [screen, setScreen] = useState<Screen>("home");
  const [tab, setTab] = useState<Tab>("home");
  const [history, setHistory] = useState<Screen[]>([]);
  const [selectedMapLocationId, setSelectedMapLocationId] = useState<string>(
    initialMapLocations[0].id,
  );
  const [selectedCamporeeId, setSelectedCamporeeId] = useState<string | null>(null);

  const [role, setRoleState] = useState<UserRole>("camper");
  const [dark, setDark] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [supabaseConnected, setSupabaseConnected] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState<OfflineOperation[]>(initialOfflineQueue);
  const [countdownPreviewMode, setCountdownPreviewMode] = useState(false);

  const [activities, setActivities] = useState<Activity[]>(initialActivities);
  const [favorites, setFavorites] = useState<number[]>([204, 205, 207]);
  const [reminders, setReminders] = useState<number[]>([205, 207]);
  const [specialties, setSpecialties] = useState<Specialty[]>(initialSpecialties);
  const [masterGuideRequirements, setMasterGuideRequirements] = useState<MasterGuideRequirement[]>(
    initialMasterGuideRequirements,
  );
  const [posts, setPosts] = useState<CommunityPost[]>(initialPosts);
  const [rankedClubs, setRankedClubs] = useState<RankedClub[]>(initialRankedClubs);
  const [badges, setBadges] = useState<PassportBadge[]>(initialBadges);
  const [challenges, setChallenges] = useState<DailyChallenge[]>(initialChallenges);
  const [notifications, setNotifications] = useState<AppNotification[]>(initialNotifications);
  const [lostItems, setLostItems] = useState<LostItem[]>(initialLostItems);
  const [meals, setMeals] = useState<MealItem[]>(initialMeals);
  const [mapLocationsList, setMapLocationsList] = useState<MapLocation[]>(initialMapLocations);
  const [clubCampSites, setClubCampSites] = useState<ClubCampSite[]>(initialClubCampSites);
  const [clubMenus, setClubMenus] = useState<ClubMealEntry[]>(initialClubMenus);
  const [registrations, setRegistrations] = useState<RegistrationRequest[]>(initialRegistrations);
  const [emergencyReports, setEmergencyReports] =
    useState<EmergencyReport[]>(initialEmergencyReports);
  const [clubAnnouncements, setClubAnnouncements] =
    useState<ClubAnnouncement[]>(initialClubAnnouncements);
  const [clubEquipment, setClubEquipment] = useState<ClubEquipmentItem[]>(initialClubEquipment);
  const [clubBudget, setClubBudget] = useState<ClubBudgetEntry[]>(initialClubBudget);
  const [devotionalCompleted, setDevotionalCompleted] = useState(false);
  const [prayers, setPrayers] = useState<PrayerRequest[]>(initialPrayers);
  const [certificates, setCertificates] = useState<CertificateItem[]>(initialCertificates);
  const [roster, setRoster] = useState<RosterParticipant[]>(initialRoster);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(initialAuditLogs);

  const [toast, setToast] = useState("");
  const [unlockedBadgeToast, setUnlockedBadgeToast] = useState<PassportBadge | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const [
        sAuth,
        sUser,
        sRole,
        sCamporee,
        sDark,
        sOffline,
        sOfflineQueue,
        sActivities,
        sFavs,
        sRems,
        sSpecs,
        sMg,
        sPosts,
        sClubs,
        sBadges,
        sChals,
        sNotifs,
        sLost,
        sMeals,
        sMapLocs,
        sClubSites,
        sClubMenus,
        sRegs,
        sEmerg,
        sClubAnn,
        sClubEq,
        sClubBudget,
        sDev,
        sPrayers,
        sCerts,
        sRoster,
        sAudit,
      ] = await Promise.all([
        storageService.get("authenticated", false),
        storageService.get<UserProfile>("user", demoUserProfile),
        storageService.get<unknown>("role", "camper"),
        storageService.get("camporee", defaultCamporeeInfo),
        storageService.get("dark", false),
        storageService.get("offline", false),
        storageService.get("offlineQueue", initialOfflineQueue),
        storageService.get("activities", initialActivities),
        storageService.get("favorites", [204, 205, 207]),
        storageService.get("reminders", [205, 207]),
        storageService.get("specialties", initialSpecialties),
        storageService.get("masterGuide", initialMasterGuideRequirements),
        storageService.get("posts", initialPosts),
        storageService.get("rankedClubs", initialRankedClubs),
        storageService.get("badges", initialBadges),
        storageService.get("challenges", initialChallenges),
        storageService.get("notifications", initialNotifications),
        storageService.get("lostItems", initialLostItems),
        storageService.get("meals", initialMeals),
        storageService.get("mapLocations", initialMapLocations),
        storageService.get("clubCampSites", initialClubCampSites),
        storageService.get("clubMenus", initialClubMenus),
        storageService.get("registrations", initialRegistrations),
        storageService.get("emergencyReports", initialEmergencyReports),
        storageService.get("clubAnnouncements", initialClubAnnouncements),
        storageService.get("clubEquipment", initialClubEquipment),
        storageService.get("clubBudget", initialClubBudget),
        storageService.get("devotionalCompleted", false),
        storageService.get("prayers", initialPrayers),
        storageService.get("certificates", initialCertificates),
        storageService.get("roster", initialRoster),
        storageService.get("auditLogs", initialAuditLogs),
      ]);
      if (!active) return;

      const safeRole = normalizeStoredRole(sRole);
      const mergedUser: UserProfile = {
        ...demoProfilesByRole[safeRole],
        ...sUser,
        role: safeRole,
        camporeeIds: sUser?.camporeeIds?.length ? sUser.camporeeIds : ["cc-firmes-2027"],
        accountStatus: sUser?.accountStatus || "active",
        verificationStatus: sUser?.verificationStatus || "verified",
      };

      setIsAuthenticated(sAuth);
      setRoleState(safeRole);
      setUser(mergedUser);
      setScreen(getDefaultHomeForRole(safeRole));
      setCamporee(sCamporee);
      setDark(sDark);
      setOfflineMode(sOffline);
      setOfflineQueue(sOfflineQueue);
      setActivities(sActivities);
      setFavorites(sFavs);
      setReminders(sRems);
      setSpecialties(sSpecs);
      setMasterGuideRequirements(sMg);
      setPosts(sPosts);
      setRankedClubs(sClubs);
      setBadges(sBadges);
      setChallenges(sChals);
      setNotifications(sNotifs);
      setLostItems(sLost);
      setMeals(sMeals);
      setMapLocationsList(sMapLocs);
      setClubCampSites(sClubSites);
      setClubMenus(sClubMenus);
      // Inscripciones base de la demo que falten en datos guardados de versiones anteriores.
      setRegistrations([
        ...initialRegistrations.filter((r) => !sRegs.some((x) => x.id === r.id)),
        ...sRegs,
      ]);
      setEmergencyReports(sEmerg);
      setClubAnnouncements(sClubAnn);
      setClubEquipment(sClubEq);
      setClubBudget(sClubBudget);
      setDevotionalCompleted(sDev);
      setPrayers(sPrayers);
      setCertificates(sCerts);
      setRoster(sRoster);
      setAuditLogs(sAudit);
      setHydrated(true);

      // Cuentas reales: comprobar que la sesión de Supabase sigue viva y
      // refrescar el perfil desde la base de datos.
      if (sAuth && !sUser.isDemoAccount) {
        try {
          if (!(await authService.hasSession())) {
            if (active) setIsAuthenticated(false);
            return;
          }
          const fresh = await authService.fetchProfile();
          if (active) {
            setUser(fresh);
            setRoleState(fresh.role);
          }
        } catch {
          // Sin conexión: se mantiene el perfil guardado en el dispositivo.
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    storageService.set("authenticated", isAuthenticated);
    storageService.set("user", user);
    storageService.set("role", role);
    storageService.set("camporee", camporee);
    storageService.set("dark", dark);
    storageService.set("offline", offlineMode);
    storageService.set("offlineQueue", offlineQueue);
    storageService.set("activities", activities);
    storageService.set("favorites", favorites);
    storageService.set("reminders", reminders);
    storageService.set("specialties", specialties);
    storageService.set("masterGuide", masterGuideRequirements);
    storageService.set("posts", posts);
    storageService.set("rankedClubs", rankedClubs);
    storageService.set("badges", badges);
    storageService.set("challenges", challenges);
    storageService.set("notifications", notifications);
    storageService.set("lostItems", lostItems);
    storageService.set("meals", meals);
    storageService.set("mapLocations", mapLocationsList);
    storageService.set("clubCampSites", clubCampSites);
    storageService.set("clubMenus", clubMenus);
    storageService.set("registrations", registrations);
    storageService.set("emergencyReports", emergencyReports);
    storageService.set("clubAnnouncements", clubAnnouncements);
    storageService.set("clubEquipment", clubEquipment);
    storageService.set("clubBudget", clubBudget);
    storageService.set("devotionalCompleted", devotionalCompleted);
    storageService.set("prayers", prayers);
    storageService.set("certificates", certificates);
    storageService.set("roster", roster);
    storageService.set("auditLogs", auditLogs);
  }, [
    hydrated,
    isAuthenticated,
    user,
    role,
    camporee,
    dark,
    offlineMode,
    offlineQueue,
    activities,
    favorites,
    reminders,
    specialties,
    masterGuideRequirements,
    posts,
    rankedClubs,
    badges,
    challenges,
    notifications,
    lostItems,
    meals,
    mapLocationsList,
    clubCampSites,
    clubMenus,
    registrations,
    emergencyReports,
    clubAnnouncements,
    clubEquipment,
    clubBudget,
    devotionalCompleted,
    prayers,
    certificates,
    roster,
    auditLogs,
  ]);

  const refreshFromSupabase = async (): Promise<boolean> => {
    if (offlineMode || !isSupabaseConfigured) {
      setSupabaseConnected(false);
      return false;
    }
    const res = await fetchLiveCamporeeBootstrap(camporee.id);
    setSupabaseConnected(res.connected);
    if (!res.connected) return false;

    if (res.camporeePatch) {
      setCamporee((prev) => ({ ...prev, ...res.camporeePatch }));
    }
    if (res.activities && res.activities.length > 0) {
      setActivities((prev) => {
        const byId = new Map(prev.map((a) => [a.id, a]));
        for (const liveAct of res.activities!) {
          const existing = byId.get(liveAct.id);
          byId.set(liveAct.id, {
            ...(existing || liveAct),
            ...liveAct,
            attendanceStatus: existing?.attendanceStatus || liveAct.attendanceStatus,
            attendedAt: existing?.attendedAt || liveAct.attendedAt,
          });
        }
        return Array.from(byId.values());
      });
    }
    if (res.mapLocations && res.mapLocations.length > 0) {
      setMapLocationsList((prev) => {
        const byId = new Map(prev.map((m) => [m.id, m]));
        for (const liveLoc of res.mapLocations!) {
          byId.set(liveLoc.id, liveLoc);
        }
        return Array.from(byId.values());
      });
    }
    if (res.clubCampSites && res.clubCampSites.length > 0) {
      setClubCampSites((prev) => {
        const byClub = new Map(prev.map((s) => [s.clubId, s]));
        for (const liveSite of res.clubCampSites!) {
          const existing = byClub.get(liveSite.clubId);
          byClub.set(liveSite.clubId, {
            ...(existing || liveSite),
            ...liveSite,
            photos: liveSite.photos.length > 0 ? liveSite.photos : existing?.photos || [],
          });
        }
        return Array.from(byClub.values());
      });
    }
    if (res.clubMenus && res.clubMenus.length > 0) {
      setClubMenus((prev) => {
        const keyOf = (m: ClubMealEntry) => `${m.clubId}::${m.dayId}::${m.type}`;
        const byKey = new Map(prev.map((m) => [keyOf(m), m]));
        for (const liveMenu of res.clubMenus!) {
          byKey.set(keyOf(liveMenu), liveMenu);
        }
        return Array.from(byKey.values());
      });
    }
    if (res.specialties && res.specialties.length > 0) {
      setSpecialties((prev) => {
        const byId = new Map(prev.map((s) => [s.id, s]));
        for (const liveSp of res.specialties!) {
          const existing = byId.get(liveSp.id);
          byId.set(liveSp.id, {
            ...(existing || liveSp),
            ...liveSp,
            requirements:
              liveSp.requirements.length > 0
                ? liveSp.requirements
                : existing?.requirements || [],
            enrolled: existing?.enrolled ?? liveSp.enrolled,
          });
        }
        return Array.from(byId.values());
      });
    }
    if (res.masterGuideRequirements && res.masterGuideRequirements.length > 0) {
      setMasterGuideRequirements((prev) => {
        const byId = new Map(prev.map((r) => [r.id, r]));
        for (const liveReq of res.masterGuideRequirements!) {
          const existing = byId.get(liveReq.id);
          byId.set(liveReq.id, {
            ...(existing || liveReq),
            ...liveReq,
            status: res.hasLiveSession ? liveReq.status : existing?.status || liveReq.status,
          });
        }
        return Array.from(byId.values());
      });
    }
    if (res.posts && res.posts.length > 0) {
      setPosts((prev) => {
        const byTitle = new Map(prev.map((p) => [p.title, p]));
        for (const livePost of res.posts!) {
          if (!byTitle.has(livePost.title)) {
            byTitle.set(livePost.title, livePost);
          }
        }
        return Array.from(byTitle.values());
      });
    }
    if (res.lostItems && res.lostItems.length > 0) {
      setLostItems((prev) => {
        const byTitle = new Map(prev.map((l) => [l.title, l]));
        for (const liveItem of res.lostItems!) {
          byTitle.set(liveItem.title, liveItem);
        }
        return Array.from(byTitle.values());
      });
    }
    if (res.hasLiveSession) {
      if (res.clubAnnouncements) setClubAnnouncements(res.clubAnnouncements);
      if (res.clubEquipment) setClubEquipment(res.clubEquipment);
      if (res.clubBudget) setClubBudget(res.clubBudget);
      if (res.registrations) setRegistrations(res.registrations);
      if (res.emergencyReports) setEmergencyReports(res.emergencyReports);
      if (res.notifications) setNotifications(res.notifications);
      if (res.roster && res.roster.length > 0) setRoster(res.roster);
      if (res.auditLogs) setAuditLogs(res.auditLogs);
    }
    return true;
  };

  useEffect(() => {
    if (!hydrated) return;
    if (offlineMode || !isSupabaseConfigured) {
      setSupabaseConnected(false);
      return;
    }
    let mounted = true;
    (async () => {
      // La sesión y el perfil real los restaura authService durante la hidratación.
      if (mounted) await refreshFromSupabase();
    })();

    const sub = supabase?.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") {
        void refreshFromSupabase();
      } else if (event === "SIGNED_OUT") {
        setSupabaseConnected(false);
      }
    });

    return () => {
      mounted = false;
      sub?.data?.subscription?.unsubscribe();
    };
  }, [hydrated, offlineMode]);

  const persistRemote = (
    action: string,
    summary: string,
    fn: () => Promise<RemoteMutationResult>,
  ) => {
    if (!isSupabaseConfigured) return;
    if (offlineMode) {
      enqueueOfflineOp(action, summary);
      return;
    }
    // Si la base de datos todavía no tiene las tablas de operación del camporee
    // (refreshFromSupabase no pudo leerlas), se trabaja en local sin acumular errores.
    if (!supabaseConnected) return;
    void fn()
      .then((res) => {
        if (!res.ok && !res.skippedDemo) {
          enqueueOfflineOp(action, `${summary} (pendiente de reintento)`);
        }
      })
      .catch(() => {
        enqueueOfflineOp(action, summary);
      });
  };

  // Cuentas reales: la operación (agenda, asistencia, especialidades…) trabaja sobre el
  // camporee en curso o próximo de su asociación, si existe en la base de datos.
  useEffect(() => {
    if (!hydrated || !isAuthenticated || user.isDemoAccount) return;
    const op = pickOperationalCamporee(user.associationId);
    if (!op) {
      // La asociación no ha anunciado ningún camporee: nadie puede estar en modo camporee.
      setCamporee((prev) => (prev.announced === false ? prev : { ...prev, announced: false }));
      return;
    }
    if (op.id === camporee.id && camporee.announced !== false) return;
    const days = op.end_date
      ? Math.round((new Date(op.end_date).getTime() - new Date(op.start_date).getTime()) / 86_400_000) + 1
      : 1;
    setCamporee((prev) => ({
      ...prev,
      id: op.id,
      name: op.theme ?? op.title,
      motto: op.theme ?? prev.motto,
      location: [op.venue, op.city].filter(Boolean).join(", ") || prev.location,
      association: user.associationName || prev.association,
      datesLabel: formatCamporeeDates(op),
      startIso: `${op.start_date}T08:00:00-04:00`,
      totalDays: days,
      currentDay: Math.max(1, Math.min(days, camporeeDay(op).day)),
      status: camporeeStatus(op) === "live" ? "active" : "upcoming",
      announced: true,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, isAuthenticated, user.id, user.associationId]);

  const authCtx = useMemo(() => createAuthContext(user, role), [user, role]);

  const notify = (message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(""), 2800);
  };

  const logAudit = (action: string, resource: string) => {
    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        actorName: user.fullName,
        actorRole: role,
        action,
        resource,
        timestamp: `Hoy · ${nowHHMM()}`,
      },
      ...prev.slice(0, 39),
    ]);
    if (!offlineMode && isSupabaseConfigured) {
      void writeAuditLogRemote(user.fullName, role, action, resource);
    }
  };

  const enqueueOfflineOp = (action: string, payloadSummary: string) => {
    setOfflineQueue((prev) => [
      {
        id: `op-${Date.now()}`,
        action,
        payloadSummary,
        createdAt: `Hoy · ${nowHHMM()}`,
        status: "pending",
        retries: 0,
      },
      ...prev,
    ]);
  };

  const syncOfflineQueue = () => {
    if (offlineMode) {
      notify("Sin conexión · Desactiva el modo offline para sincronizar");
      return;
    }
    const pendingOps = offlineQueue.filter((op) => op.status === "pending");
    if (pendingOps.length === 0) {
      notify("Todas las operaciones ya están sincronizadas");
      return;
    }
    if (isSupabaseConfigured) {
      void Promise.all(
        pendingOps.map((op) => replayOfflineOperationRemote(op, user.fullName, role)),
      ).then(() => void refreshFromSupabase());
    }
    setOfflineQueue((prev) =>
      prev.map((op) => (op.status === "pending" ? { ...op, status: "synced" } : op)),
    );
    logAudit("offline.sync", `${pendingOps.length} operaciones sincronizadas`);
    notify(`${pendingOps.length} operaciones sincronizadas con Supabase`);
  };

  const navigate = (next: Screen) => {
    if (next === screen) return;
    setHistory((prev) => [...prev.slice(-12), screen]);
    setScreen(next);
    if (ALL_TABS.includes(next as Tab)) setTab(next as Tab);
  };

  const goBack = () => {
    const fallback = getDefaultHomeForRole(role);
    const previous = history.at(-1) || fallback;
    setHistory((prev) => prev.slice(0, -1));
    setScreen(previous);
    if (ALL_TABS.includes(previous as Tab)) setTab(previous as Tab);
  };

  const openCamporee = (camporeeId: string) => {
    setSelectedCamporeeId(camporeeId);
    navigate("camporee");
  };

  const openOnMap = (locationId: string) => {
    setSelectedMapLocationId(locationId);
    navigate("map");
  };

  /** Selector demostrativo (solo prototipo): cambia al perfil de demostración coherente con el rol */
  const setRole = (next: UserRole) => {
    // Cambiar de rol es SOLO para la cuenta demostrativa. En cuentas reales el rol lo
    // decide la base de datos (un organizador nombra directores; los organizadores, el administrador).
    if (!user.isDemoAccount) {
      notify("Tu tipo de cuenta lo asigna un organizador, no se puede cambiar aquí");
      return;
    }
    const nextProfile = demoProfilesByRole[next];
    setRoleState(next);
    setUser(nextProfile);
    setHistory([]);
    const defaultHome = getDefaultHomeForRole(next);
    setScreen(defaultHome);
    setTab("home");
    notify(`Demo · ${ROLE_LABELS[next]}: ${nextProfile.fullName}`);
  };

  const updateCamporeeInfo = (patch: Partial<CamporeeInfo>): boolean => {
    if (!hasPermission(authCtx, "camporees.update", { camporeeId: camporee.id })) {
      notify("No tienes permiso para modificar este camporee");
      return false;
    }
    setCamporee((prev) => ({ ...prev, ...patch }));
    persistRemote("camporees.update", patch.name || camporee.name, () =>
      updateCamporeeRemote(camporee.id, patch),
    );
    logAudit("camporees.update", `Actualización de ${patch.name || camporee.name}`);
    notify("Configuración del camporee actualizada");
    return true;
  };

  const saveCamporeeSchedule = async (input: CamporeeScheduleInput): Promise<{ ok: boolean; error?: string }> => {
    if (role !== "organizer" || !hasPermission(authCtx, "camporees.update")) {
      return { ok: false, error: "Solo la organización puede anunciar o cambiar el camporee" };
    }
    const name = input.name.trim();
    if (!name) return { ok: false, error: "Escribe el nombre del camporee" };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.startDate)) return { ok: false, error: "La fecha de inicio no es válida" };
    const days = Math.max(1, Math.min(10, Math.round(input.totalDays)));
    const end = new Date(Date.parse(`${input.startDate}T00:00:00Z`) + (days - 1) * 86_400_000).toISOString().slice(0, 10);
    const datesLabel = formatCamporeeDates({ start_date: input.startDate, end_date: end, date_precision: "day" } as Camporee);
    const location = [input.venue, input.city].map((x) => x?.trim()).filter(Boolean).join(", ");
    const live = isSupabaseConfigured && !user.isDemoAccount;
    let id = camporee.id;
    if (live) {
      // Solo se reprograma si el camporee activo es uno anunciado de la base de datos.
      const res = await saveOrganizerCamporee({
        id: camporee.announced === false || camporee.id === defaultCamporeeInfo.id ? null : camporee.id,
        title: name,
        theme: input.motto?.trim() || undefined,
        startDate: input.startDate,
        days,
        venue: input.venue?.trim() || undefined,
        city: input.city?.trim() || undefined,
      });
      if (!res.ok) return { ok: false, error: res.error };
      id = res.id;
    }
    const announcedNow = camporee.announced === false;
    setCamporee((prev) => ({
      ...prev,
      id,
      name,
      motto: input.motto?.trim() || prev.motto,
      location: location || prev.location,
      datesLabel,
      startIso: `${input.startDate}T08:00:00-04:00`,
      totalDays: days,
      currentDay: 1,
      announced: true,
    }));
    logAudit("camporees.update", `${announcedNow ? "Anuncio" : "Fechas"} de ${name}: ${datesLabel}`);
    notify(announcedNow ? "Camporee anunciado" : "Fechas del camporee guardadas");
    return { ok: true };
  };

  // ---------- Fase del camporee (fecha real) ----------
  const [demoSimDay, setDemoSimDay] = useState<number | null>(null);
  const [clockTick, setClockTick] = useState(0);
  useEffect(() => {
    storageService.get<number | null>("demoSimDay", null).then((d) => setDemoSimDay(d ?? null));
    const t = setInterval(() => setClockTick((n) => n + 1), 60_000);
    return () => clearInterval(t);
  }, []);
  const camporeePhase = useMemo(
    () => computeCamporeePhase(camporee, new Date(), user.isDemoAccount ? demoSimDay : null),
    // clockTick: recalcula cada minuto (cambio de día y de actividad en curso).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [camporee, demoSimDay, user.isDemoAccount, clockTick],
  );
  const simulateCamporeeDay = (day: number | null) => {
    if (!user.isDemoAccount) return;
    setDemoSimDay(day);
    void storageService.set("demoSimDay", day);
    notify(day == null ? "Demo: fecha real" : `Demo: simulando el día ${day} del camporee`);
  };
  /** Las actividades nunca están «en curso» si el camporee no ha empezado. */
  const phasedActivities = useMemo(() => phaseActivities(activities, camporeePhase), [activities, camporeePhase]);

  // ---------- Clubes participantes ----------
  const [liveParticipants, setLiveParticipants] = useState<{ id: string; name: string; association: string }[]>([]);
  useEffect(() => {
    if (!isAuthenticated || user.isDemoAccount || !isSupabaseConfigured) {
      setLiveParticipants([]);
      return;
    }
    let active = true;
    camporeeRosterService.participatingClubs(camporee.id).then((list) => active && setLiveParticipants(list));
    return () => {
      active = false;
    };
  }, [isAuthenticated, user.isDemoAccount, camporee.id, registrations]);
  const participatingClubIds = useMemo(() => {
    const ids = new Set(
      registrations.filter((r) => r.camporeeId === camporee.id && r.status === "approved").map((r) => r.clubId),
    );
    liveParticipants.forEach((c) => ids.add(c.id));
    return [...ids];
  }, [registrations, camporee.id, liveParticipants]);
  /** El ranking solo muestra a los clubes que participan (los demás no tienen puntos en este camporee). */
  const visibleRankedClubs = useMemo(() => {
    const ids = new Set(participatingClubIds);
    const list = rankedClubs.filter((c) => ids.has(c.id));
    for (const p of liveParticipants) {
      if (!list.some((c) => c.id === p.id)) list.push(emptyRankedClub(p, list.length + 1));
    }
    // Antes de que empiece el camporee nadie tiene puntos.
    if (camporeePhase.phase === "upcoming" || camporeePhase.phase === "none") {
      return list.map((c, i) => ({ ...emptyRankedClub(c, i + 1), district: c.district, category: c.category }));
    }
    return list.sort((a, b) => b.score - a.score);
  }, [rankedClubs, participatingClubIds, liveParticipants, camporeePhase.phase]);

  const attendanceActivities = useMemo(() => {
    const trackedIds = [101, 102, 103, 104, 105, 200, 201, 202, 203, 204];
    const base = phaseActivities([...activities, initialAbsentActivity], camporeePhase);
    return trackedIds
      .map((id) => base.find((a) => a.id === id))
      .filter((a): a is Activity => Boolean(a));
  }, [activities, camporeePhase]);

  const attendedCount = useMemo(
    () => attendanceActivities.filter((a) => a.attendanceStatus === "attended").length,
    [attendanceActivities],
  );
  const totalTrackedAttendance = attendanceActivities.length;

  const unlockBadge = (badgeId: string) => {
    setBadges((prev) => {
      const target = prev.find((b) => b.id === badgeId);
      if (!target || target.unlocked) return prev;
      const updated = prev.map((b) =>
        b.id === badgeId ? { ...b, unlocked: true, unlockedDate: "Hoy · Recién obtenido" } : b,
      );
      const found = updated.find((b) => b.id === badgeId);
      if (found) setUnlockedBadgeToast(found);
      return updated;
    });
  };

  const validateAttendanceForParticipant = (
    participantCode: string,
    activityId = 204,
    mode: "entry" | "exit" = "entry",
  ): {
    status: "success" | "duplicate" | "invalid" | "expired" | "denied" | "queued_offline";
    participantName?: string;
  } => {
    const canEventScan = hasPermission(authCtx, "attendance.scan", { camporeeId: camporee.id });
    const canClubScan = hasPermission(authCtx, "attendance.scan_club", { clubId: user.clubId });
    if (!canEventScan && !canClubScan) {
      notify("Acceso denegado para validar asistencia");
      return { status: "denied" };
    }

    const cleanCode = participantCode.trim().toUpperCase();
    const targetPerson = roster.find(
      (p) =>
        p.code.toUpperCase() === cleanCode ||
        p.name.toLowerCase().includes(participantCode.trim().toLowerCase()),
    );
    if (!targetPerson) return { status: "invalid" };

    // Director solo puede escanear miembros de su propio club
    if (!canEventScan && targetPerson.clubId !== user.clubId) {
      notify("Solo puedes validar asistencia de miembros de tu propio club");
      return { status: "denied", participantName: targetPerson.name };
    }

    if (targetPerson.credentialStatus === "expired") {
      return { status: "expired", participantName: targetPerson.name };
    }

    if (targetPerson.checkedIn && mode === "entry") {
      return { status: "duplicate", participantName: targetPerson.name };
    }

    const timeNow = nowHHMM();

    if (offlineMode) {
      enqueueOfflineOp(
        "attendance.scan",
        `${mode === "entry" ? "Entrada" : "Salida"} · ${targetPerson.code} (${targetPerson.name})`,
      );
      return { status: "queued_offline", participantName: targetPerson.name };
    }

    setRoster((prev) =>
      prev.map((p) =>
        p.id === targetPerson.id
          ? canEventScan
            ? {
                ...p,
                checkedIn: mode === "entry",
                checkedInAt: mode === "entry" ? timeNow : `Salida ${timeNow}`,
              }
            : { ...p, clubMeetingPresent: mode === "entry" }
          : p,
      ),
    );

    if (canEventScan && targetPerson.code.toUpperCase() === "GM-2027-0842") {
      setActivities((prev) =>
        prev.map((a) =>
          a.id === activityId
            ? { ...a, attendanceStatus: "attended", attendedAt: `Sáb 17 · ${timeNow}` }
            : a,
        ),
      );
      setNotifications((prev) => [
        {
          id: `n-att-${Date.now()}`,
          category: "Recordatorio",
          title: "Asistencia validada · Marchas y orden cerrado",
          body: `Tu asistencia fue confirmada a las ${timeNow} sin duplicados.`,
          timeAgo: "Ahora mismo",
          read: false,
          targetScreen: "attendance",
          targetRoles: ["camper", "club_director"],
          clubId: targetPerson.clubId,
        },
        ...prev,
      ]);
      unlockBadge("b-asistencia");
    }

    persistRemote(
      canEventScan ? "attendance.scan" : "attendance.scan_club",
      `${targetPerson.name} (${targetPerson.code})`,
      () =>
        recordAttendanceRemote({
          camporeeSlug: camporee.id,
          clubSlug: targetPerson.clubId,
          activityExternalId: activityId,
          mode,
          recordScope: canEventScan ? "camporee_event" : "club_meeting",
        }),
    );

    logAudit(
      canEventScan ? "attendance.scan" : "attendance.scan_club",
      `${targetPerson.name} (${targetPerson.code}) · ${mode === "entry" ? "Entrada" : "Salida"}`,
    );

    return { status: "success", participantName: targetPerson.name };
  };

  const createActivity = (
    activity: Omit<Activity, "id" | "status" | "attendanceStatus">,
  ): boolean => {
    if (!hasPermission(authCtx, "events.create", { camporeeId: camporee.id })) {
      notify("Solo los organizadores pueden crear actividades");
      return false;
    }
    const created: Activity = {
      ...activity,
      id: Date.now(),
      status: "upcoming",
      attendanceStatus: "pending",
    };
    setActivities((prev) => [...prev, created]);
    persistRemote("events.create", created.title, () => createEventRemote(camporee.id, created));
    setNotifications((prev) => [
      {
        id: `n-newact-${Date.now()}`,
        category: "Horario",
        title: `Nueva actividad · ${created.title}`,
        body: `${created.dayLabel} · ${created.time} en ${created.place}.`,
        timeAgo: "Ahora mismo",
        read: false,
        targetScreen: "agenda",
        targetRoles: ["camper", "club_director", "organizer"],
      },
      ...prev,
    ]);
    logAudit("events.create", `${created.title} (${created.dayLabel} ${created.time})`);
    notify("Actividad creada y publicada en la agenda");
    return true;
  };

  const updateActivitySchedule = (activityId: number, newTime: string, note: string): boolean => {
    if (!hasPermission(authCtx, "events.update", { camporeeId: camporee.id })) {
      notify("No tienes permisos para reprogramar actividades");
      return false;
    }
    const target = activities.find((a) => a.id === activityId);
    setActivities((prev) =>
      prev.map((a) =>
        a.id === activityId
          ? { ...a, time: newTime, scheduleChanged: true, scheduleChangeNote: note }
          : a,
      ),
    );
    persistRemote("events.update", `${target?.title || activityId} → ${newTime}`, () =>
      updateEventScheduleRemote(camporee.id, activityId, newTime, note),
    );
    if (target) {
      setNotifications((prev) => [
        {
          id: `n-sched-${Date.now()}`,
          category: "Horario",
          title: `Cambio de horario · ${target.title}`,
          body: `Nuevo horario: ${newTime}. ${note}`,
          timeAgo: "Ahora mismo",
          read: false,
          targetScreen: "agenda",
          important: true,
          targetRoles: ["camper", "club_director", "organizer"],
        },
        ...prev,
      ]);
      logAudit("events.update", `${target.title} → ${newTime}`);
    }
    notify("Horario actualizado y notificación enviada");
    return true;
  };

  const cancelActivity = (activityId: number, reason: string): boolean => {
    if (!hasPermission(authCtx, "events.delete", { camporeeId: camporee.id })) {
      notify("No tienes permisos para cancelar actividades");
      return false;
    }
    const target = activities.find((a) => a.id === activityId);
    setActivities((prev) =>
      prev.map((a) =>
        a.id === activityId
          ? {
              ...a,
              cancelled: true,
              scheduleChanged: true,
              scheduleChangeNote: `Actividad cancelada: ${reason}`,
            }
          : a,
      ),
    );
    persistRemote("events.delete", `Cancelada: ${target?.title || activityId}`, () =>
      cancelEventRemote(camporee.id, activityId, reason),
    );
    if (target) {
      setNotifications((prev) => [
        {
          id: `n-cancel-${Date.now()}`,
          category: "Alerta",
          title: `Actividad cancelada · ${target.title}`,
          body: reason,
          timeAgo: "Ahora mismo",
          read: false,
          targetScreen: "agenda",
          important: true,
          targetRoles: ["camper", "club_director", "organizer"],
        },
        ...prev,
      ]);
      logAudit("events.delete", `Cancelada: ${target.title}`);
    }
    notify("Actividad cancelada y participantes notificados");
    return true;
  };

  const createSpecialty = (
    sp: Omit<
      Specialty,
      "id" | "enrolled" | "validationStatus" | "requirements" | "coverImage" | "accentColor"
    > & { requirementTexts: string[] },
  ): boolean => {
    if (!hasPermission(authCtx, "specialties.create", { camporeeId: camporee.id })) {
      notify("Solo organizadores autorizados pueden crear especialidades");
      return false;
    }
    const created: Specialty = {
      id: `sp-${Date.now()}`,
      name: sp.name,
      category: sp.category,
      difficulty: sp.difficulty,
      description: sp.description,
      instructor: sp.instructor,
      schedule: sp.schedule,
      location: sp.location,
      locationId: sp.locationId,
      spotsAvailable: sp.spotsAvailable,
      totalSpots: sp.totalSpots,
      materials: sp.materials,
      coverImage: "",
      accentColor: "#173D32",
      enrolled: false,
      validationStatus: "not_submitted",
      requirements: sp.requirementTexts.map((text, idx) => ({
        id: `req-${Date.now()}-${idx}`,
        text,
        completed: false,
      })),
    };
    setSpecialties((prev) => [created, ...prev]);
    setNotifications((prev) => [
      {
        id: `n-newsp-${Date.now()}`,
        category: "Comunicado",
        title: `Nueva especialidad · ${created.name}`,
        body: `${created.schedule} · ${created.spotsAvailable} cupos disponibles (${created.instructor}).`,
        timeAgo: "Ahora mismo",
        read: false,
        targetScreen: "specialties",
        targetRoles: ["camper", "club_director"],
      },
      ...prev,
    ]);
    persistRemote("specialties.create", created.name, () =>
      createSpecialtyRemote(camporee.id, created),
    );
    logAudit("specialties.create", created.name);
    notify(`Especialidad "${created.name}" publicada`);
    return true;
  };

  const toggleSpecialtyRequirement = (specialtyId: string, reqId: string) => {
    // El acampante no marca su propio avance: solo director u organizador.
    if (!hasPermission(authCtx, "specialties.award")) return;
    setSpecialties((prev) =>
      prev.map((sp) => {
        if (sp.id !== specialtyId) return sp;
        const nextReqs = sp.requirements.map((r) =>
          r.id === reqId ? { ...r, completed: !r.completed } : r,
        );
        const allDone = nextReqs.every((r) => r.completed);
        return {
          ...sp,
          enrolled: true,
          requirements: nextReqs,
          validationStatus:
            sp.validationStatus === "validated"
              ? "validated"
              : allDone
                ? "pending"
                : sp.validationStatus,
        };
      }),
    );
    setChallenges((prev) =>
      prev.map((ch) =>
        ch.id === "ch-3" && !ch.completed ? { ...ch, current: ch.target, completed: true } : ch,
      ),
    );
    notify("Progreso enviado · Pendiente de validación por instructor");
  };

  const toggleSpecialtyEnrollment = (
    specialtyId: string,
    enrollmentInfo?: { fullName: string; club: string; zone: string },
  ) => {
    if (!hasPermission(authCtx, "specialties.enroll")) {
      notify("Solo acampantes y directores pueden inscribirse a especialidades");
      return;
    }
    let enrolledNow = false;
    let enrolledName = "";
    let generatedEnrollment: Specialty["enrollment"] | undefined;
    setSpecialties((prev) =>
      prev.map((sp) => {
        if (sp.id !== specialtyId) return sp;
        const wasEnrolled = sp.enrolled;
        // Si se pasa formulario (inscripción o modificación), mantiene/activa inscripción; sin formulario, cancela
        enrolledNow = enrollmentInfo ? true : !wasEnrolled;
        const nowStr = nowHHMM();
        const prefix =
          sp.id
            .replace(/^sp-/i, "")
            .replace(/[^a-zA-Z0-9]/g, "")
            .slice(0, 4)
            .toUpperCase() || "SPEC";
        const qrCode =
          sp.enrollment?.qrCode || `SP-${prefix}-${Math.floor(1000 + Math.random() * 8999)}`;
        const qrPayload =
          sp.enrollment?.qrPayload || `CAMPODEX:SP|${sp.id}|${qrCode}|${user.uniqueCode}`;

        const enrollment = enrolledNow
          ? {
              fullName: enrollmentInfo?.fullName || sp.enrollment?.fullName || user.fullName,
              club: enrollmentInfo?.club || sp.enrollment?.club || user.clubName,
              zone: enrollmentInfo?.zone || sp.enrollment?.zone || user.districtName || "Zona Central",
              role,
              enrolledAt: sp.enrollment?.enrolledAt || nowStr,
              qrCode,
              qrPayload,
              attendanceValidated: sp.enrollment?.attendanceValidated ?? false,
              attendanceValidatedAt: sp.enrollment?.attendanceValidatedAt,
              attendanceValidatedBy: sp.enrollment?.attendanceValidatedBy,
            }
          : undefined;
        generatedEnrollment = enrollment;
        enrolledName = enrollment?.fullName || "";
        const spotsDelta = enrolledNow === wasEnrolled ? 0 : enrolledNow ? -1 : 1;
        return {
          ...sp,
          enrolled: enrolledNow,
          enrollment,
          spotsAvailable: Math.min(sp.totalSpots, Math.max(0, sp.spotsAvailable + spotsDelta)),
        };
      }),
    );
    persistRemote("specialties.enroll", specialtyId, () =>
      enrollSpecialtyRemote(
        specialtyId,
        enrolledNow,
        generatedEnrollment
          ? {
              fullName: generatedEnrollment.fullName,
              club: generatedEnrollment.club,
              zone: generatedEnrollment.zone,
              qrCode: generatedEnrollment.qrCode,
              qrPayload: generatedEnrollment.qrPayload,
            }
          : undefined,
      ),
    );
    notify(
      enrolledNow
        ? `Inscripción confirmada · QR ${generatedEnrollment?.qrCode || ""} listo para ${enrolledName || user.firstName}`
        : "Inscripción cancelada",
    );
  };

  const validateSpecialtyAttendanceByQr = (
    codeOrPayload: string,
  ): {
    status: "success" | "duplicate" | "invalid" | "denied" | "queued_offline";
    specialtyName?: string;
    participantName?: string;
    qrCode?: string;
  } => {
    const canValidate =
      hasPermission(authCtx, "specialties.validate", { camporeeId: camporee.id }) ||
      hasPermission(authCtx, "attendance.scan", { camporeeId: camporee.id });
    if (!canValidate) {
      notify("Solo evaluadores u organizadores pueden validar asistencia de especialidades");
      return { status: "denied" };
    }

    const raw = codeOrPayload.trim().toUpperCase();
    if (!raw) return { status: "invalid" };

    // Soporta QR payload completo "CAMPODEX:SP|<id>|<qrCode>|<userCode>" o código corto "SP-XXXX-XXXX"
    const parts = raw.startsWith("CAMPODEX:SP|") ? raw.split("|") : null;
    const extractedId = parts?.[1]?.toLowerCase();
    const extractedCode = parts?.[2] || raw;

    const target = specialties.find((sp) => {
      if (!sp.enrolled) return false;
      const qr = sp.enrollment?.qrCode?.toUpperCase();
      const payload = sp.enrollment?.qrPayload?.toUpperCase();
      return (
        (qr && (qr === extractedCode || qr === raw)) ||
        (payload && payload === raw) ||
        (extractedId && sp.id.toLowerCase() === extractedId) ||
        sp.id.toLowerCase() === raw.toLowerCase()
      );
    });

    if (!target) {
      return { status: "invalid" };
    }

    const participantName = target.enrollment?.fullName || "Participante inscrito";
    const qrCode =
      target.enrollment?.qrCode ||
      `SP-${target.id.slice(0, 4).toUpperCase()}-2027`;

    if (target.enrollment?.attendanceValidated) {
      return {
        status: "duplicate",
        specialtyName: target.name,
        participantName,
        qrCode,
      };
    }

    if (offlineMode) {
      enqueueOfflineOp("specialties.attendance_qr", `${target.name} · ${qrCode} (${participantName})`);
      return {
        status: "queued_offline",
        specialtyName: target.name,
        participantName,
        qrCode,
      };
    }

    const nowLabel = `Hoy · ${nowHHMM()}`;
    setSpecialties((prev) =>
      prev.map((sp) => {
        if (sp.id !== target.id) return sp;
        return {
          ...sp,
          validationStatus: sp.validationStatus === "not_submitted" ? "pending" : sp.validationStatus,
          enrollment: {
            fullName: participantName,
            club: sp.enrollment?.club || "Leones de Judá",
            zone: sp.enrollment?.zone || "Zona 2 (Central)",
            role: sp.enrollment?.role || "camper",
            enrolledAt: sp.enrollment?.enrolledAt || nowHHMM(),
            qrCode,
            qrPayload: sp.enrollment?.qrPayload || `CAMPODEX:SP|${sp.id}|${qrCode}|${user.uniqueCode}`,
            attendanceValidated: true,
            attendanceValidatedAt: nowLabel,
            attendanceValidatedBy: user.fullName,
          },
        };
      }),
    );

    setNotifications((prev) => [
      {
        id: `n-spatt-${Date.now()}`,
        category: "Recordatorio",
        title: `Asistencia validada · ${target.name}`,
        body: `El evaluador ${user.fullName} escaneó tu QR (${qrCode}) a las ${nowHHMM()}.`,
        timeAgo: "Ahora mismo",
        read: false,
        targetScreen: "specialties",
        targetRoles: ["camper", "club_director"],
      },
      ...prev,
    ]);

    persistRemote("specialties.attendance_qr", `${target.name} · ${qrCode}`, () =>
      validateSpecialtyAttendanceRemote(qrCode),
    );
    logAudit("specialties.attendance_qr", `${target.name} · ${participantName} (${qrCode})`);
    notify(`Asistencia validada en ${target.name} (${participantName})`);

    return {
      status: "success",
      specialtyName: target.name,
      participantName,
      qrCode,
    };
  };

  const validateSpecialtyByOrganizer = (specialtyId: string, feedback?: string): boolean => {
    if (!hasPermission(authCtx, "specialties.validate", { camporeeId: camporee.id })) {
      notify("No tienes autorización para aprobar especialidades");
      return false;
    }
    const target = specialties.find((sp) => sp.id === specialtyId);
    setSpecialties((prev) =>
      prev.map((sp) =>
        sp.id === specialtyId
          ? {
              ...sp,
              enrolled: true,
              validationStatus: "validated",
              instructorFeedback: feedback?.trim() || "Requisitos aprobados y certificados.",
              requirements: sp.requirements.map((r) => ({ ...r, completed: true })),
            }
          : sp,
      ),
    );
    if (target) {
      setCertificates((prev) => {
        const exists = prev.some((c) => c.title.toLowerCase().includes(target.name.toLowerCase()));
        if (exists) {
          return prev.map((c) =>
            c.title.toLowerCase().includes(target.name.toLowerCase())
              ? { ...c, status: "Disponible", issuedDate: "17 de julio, 2027" }
              : c,
          );
        }
        return [
          {
            id: `cert-${Date.now()}`,
            title: `Especialidad: ${target.name}`,
            type: "Especialidad",
            camporee: camporee.name,
            issuedDate: "17 de julio, 2027",
            verificationId: `VER-CC27-${Math.floor(1000 + Math.random() * 8999)}`,
            status: "Disponible",
            issuer: "Ministerio Juvenil · Unión Dominicana",
            recipient: "Daniel Martínez",
          },
          ...prev,
        ];
      });
      setNotifications((prev) => [
        {
          id: `n-sp-${Date.now()}`,
          category: "Resultado",
          title: `Especialidad validada · ${target.name}`,
          body: "Certificado emitido y agregado a tus logros.",
          timeAgo: "Ahora mismo",
          read: false,
          targetScreen: "certificates",
          targetRoles: ["camper", "club_director"],
          clubId: "cl-leones",
        },
        ...prev,
      ]);
      logAudit("specialties.validate", `${target.name} · Certificado emitido`);
    }
    notify("Especialidad aprobada y certificado emitido");
    return true;
  };

  const completedSpecialtiesCount = useMemo(() => {
    const extraValidated = specialties.filter(
      (s) => s.id !== "sp-ecology" && s.validationStatus === "validated",
    ).length;
    return user.completedSpecialtiesBase + extraValidated;
  }, [specialties, user.completedSpecialtiesBase]);

  // Carpeta digital de Guía Mayor (Acampante envía evidencia -> Director/Organizador aprueba)
  const submitMasterGuideEvidence = (
    reqId: string,
    evidenceText: string,
    evidencePhotoLabel?: string,
  ): boolean => {
    if (!hasPermission(authCtx, "master_guide.submit_evidence", { ownerUserId: user.id })) {
      notify("Solo el acampante puede enviar sus evidencias");
      return false;
    }
    const clean = evidenceText.trim();
    if (!clean) return false;
    setMasterGuideRequirements((prev) =>
      prev.map((r) =>
        r.id === reqId
          ? {
              ...r,
              status: "submitted",
              evidenceText: clean,
              evidencePhotoLabel: evidencePhotoLabel?.trim() || r.evidencePhotoLabel,
              submittedAt: `Hoy · ${nowHHMM()}`,
            }
          : r,
      ),
    );
    setNotifications((prev) => [
      {
        id: `n-mg-sub-${Date.now()}`,
        category: "Comunicado",
        title: "Nueva evidencia · Carpeta Guía Mayor",
        body: `${user.fullName} envió evidencia para revisión del club.`,
        timeAgo: "Ahora mismo",
        read: false,
        targetScreen: "director-manage",
        targetRoles: ["club_director"],
        clubId: user.clubId,
      },
      ...prev,
    ]);
    persistRemote("master_guide.submit_evidence", reqId, () =>
      submitMasterGuideProgressRemote(reqId, clean, evidencePhotoLabel),
    );
    notify("Evidencia enviada para revisión (requiere aprobación de tu director)");
    return true;
  };

  const reviewMasterGuideRequirement = (
    reqId: string,
    decision: "approved" | "changes_requested",
    feedback: string,
  ): boolean => {
    if (
      !hasPermission(authCtx, "master_guide.approve", {
        clubId: "cl-leones",
        ownerUserId: "usr-daniel-0842",
      })
    ) {
      notify("No tienes autorización para aprobar requisitos de Carpeta Guía Mayor");
      return false;
    }
    const reqItem = masterGuideRequirements.find((r) => r.id === reqId);
    setMasterGuideRequirements((prev) =>
      prev.map((r) =>
        r.id === reqId
          ? {
              ...r,
              status: decision,
              reviewerName: user.fullName,
              reviewerFeedback:
                feedback.trim() ||
                (decision === "approved"
                  ? "Requisito verificado y aprobado."
                  : "Por favor completa la evidencia solicitada."),
              reviewedAt: `Hoy · ${nowHHMM()}`,
            }
          : r,
      ),
    );
    setNotifications((prev) => [
      {
        id: `n-mg-rev-${Date.now()}`,
        category: "Resultado",
        title:
          decision === "approved"
            ? `Requisito aprobado · ${reqItem?.title || "Guía Mayor"}`
            : `Observación en Carpeta Guía Mayor`,
        body: `${user.fullName}: ${feedback.trim() || "Revisa el estado en tu carpeta digital."}`,
        timeAgo: "Ahora mismo",
        read: false,
        targetScreen: "master-guide",
        targetRoles: ["camper"],
        clubId: "cl-leones",
      },
      ...prev,
    ]);
    persistRemote("master_guide.approve", `${reqId} → ${decision}`, () =>
      reviewMasterGuideProgressRemote(reqId, decision, feedback.trim()),
    );
    logAudit("master_guide.approve", `${reqItem?.title || reqId} → ${decision}`);
    notify(decision === "approved" ? "Requisito aprobado" : "Retroalimentación enviada");
    return true;
  };

  const toggleLikePost = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, likedByMe: !p.likedByMe, likes: p.likedByMe ? p.likes - 1 : p.likes + 1 }
          : p,
      ),
    );
  };

  const toggleSavePost = (postId: string) => {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, savedByMe: !p.savedByMe } : p)));
    notify("Guardados actualizado");
  };

  const addCommentToPost = (postId: string, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: `c-${Date.now()}`,
                  author: user.fullName,
                  club: user.clubName,
                  text: clean,
                  timeAgo: "Ahora",
                  moderated: true,
                },
              ],
            }
          : p,
      ),
    );
    notify("Comentario publicado bajo moderación");
  };

  const publishOfficialPost = (
    post: Omit<CommunityPost, "id" | "likes" | "likedByMe" | "savedByMe" | "comments" | "timeAgo">,
  ): boolean => {
    if (!hasPermission(authCtx, "announcements.publish_event", { camporeeId: camporee.id })) {
      notify("Solo organizadores pueden publicar comunicados oficiales");
      return false;
    }
    const created: CommunityPost = {
      ...post,
      id: `post-${Date.now()}`,
      timeAgo: "Ahora mismo",
      likes: 1,
      likedByMe: false,
      savedByMe: false,
      comments: [],
    };
    setPosts((prev) => [created, ...prev]);
    persistRemote("announcements.publish_event", created.title, () =>
      publishAnnouncementRemote(camporee.id, created),
    );
    setNotifications((prev) => [
      {
        id: `n-post-${Date.now()}`,
        category: "Comunicado",
        title: created.title,
        body: created.body.slice(0, 100),
        timeAgo: "Ahora mismo",
        read: false,
        targetScreen: "community",
        targetRoles: ["camper", "club_director", "organizer"],
      },
      ...prev,
    ]);
    logAudit("announcements.publish_event", created.title);
    notify("Publicación oficial difundida");
    return true;
  };

  const recordClubEvaluation = (
    clubId: string,
    evaluation: Omit<ClubEvaluation, "id" | "dateLabel">,
  ): boolean => {
    if (!hasPermission(authCtx, "scores.evaluate", { camporeeId: camporee.id })) {
      notify("No tienes autorización para registrar puntuaciones");
      return false;
    }
    if (camporeePhase.phase !== "live") {
      notify("Solo se pueden dar puntos mientras el camporee está en curso");
      return false;
    }
    const participant = visibleRankedClubs.find((c) => c.id === clubId);
    if (!participant) {
      notify("Ese club no está inscrito en este camporee");
      return false;
    }
    const nowLabel = `Día ${camporeePhase.day} · ${nowHHMM()}`;
    const newEval: ClubEvaluation = {
      ...evaluation,
      id: `ev-${Date.now()}`,
      dateLabel: nowLabel,
      published: true,
    };
    setRankedClubs((prevRaw) => {
      const prev = prevRaw.some((c) => c.id === clubId) ? prevRaw : [...prevRaw, participant];
      const sortedBefore = [...prev].sort((a, b) => b.score - a.score);
      const rankBeforeMap = new Map(sortedBefore.map((c, idx) => [c.id, idx + 1]));
      const updated = prev.map((club) => {
        if (club.id !== clubId) {
          return { ...club, previousRank: rankBeforeMap.get(club.id) ?? club.previousRank };
        }
        const netDelta = Math.max(0, evaluation.totalScore - evaluation.penalty);
        const medals = { ...club.medals };
        if (evaluation.medal === "Oro") medals.gold += 1;
        if (evaluation.medal === "Plata") medals.silver += 1;
        if (evaluation.medal === "Bronce") medals.bronze += 1;
        return {
          ...club,
          previousRank: rankBeforeMap.get(club.id) ?? club.previousRank,
          score: club.score + Math.round(netDelta / 4),
          medals,
          evaluations: [newEval, ...club.evaluations],
        };
      });
      return updated.sort((a, b) => b.score - a.score);
    });
    const clubName = rankedClubs.find((c) => c.id === clubId)?.name || "Club";
    persistRemote("scores.publish", `${clubName} · ${evaluation.competition}`, () =>
      recordClubEvaluationRemote(camporee.id, clubId, evaluation),
    );
    setNotifications((prev) => [
      {
        id: `n-rank-${Date.now()}`,
        category: "Resultado",
        title: `Resultado publicado · ${clubName}`,
        body: `${evaluation.competition}: ${evaluation.totalScore}/${evaluation.maxScore} pts.`,
        timeAgo: "Ahora mismo",
        read: false,
        targetScreen: "ranking",
        targetRoles: ["camper", "club_director", "organizer"],
        clubId,
      },
      ...prev,
    ]);
    logAudit("scores.publish", `${clubName} · ${evaluation.competition} (${evaluation.totalScore}/${evaluation.maxScore})`);
    notify(`Ranking actualizado para ${clubName}`);
    return true;
  };

  const requestScoreReview = (clubId: string, evaluationId: string, note: string): boolean => {
    if (!hasPermission(authCtx, "scores.request_review", { clubId })) {
      notify("Solo el director del club puede solicitar revisión de sus puntuaciones");
      return false;
    }
    setRankedClubs((prev) =>
      prev.map((club) =>
        club.id !== clubId
          ? club
          : {
              ...club,
              evaluations: club.evaluations.map((ev) =>
                ev.id === evaluationId
                  ? { ...ev, reviewRequested: true, reviewNote: note.trim() }
                  : ev,
              ),
            },
      ),
    );
    setNotifications((prev) => [
      {
        id: `n-rev-${Date.now()}`,
        category: "Alerta",
        title: `Solicitud de revisión · ${user.clubName}`,
        body: `${user.fullName}: ${note.trim()}`,
        timeAgo: "Ahora mismo",
        read: false,
        targetScreen: "organizer-eval",
        targetRoles: ["organizer"],
      },
      ...prev,
    ]);
    logAudit("scores.request_review", `${user.clubName} · ${evaluationId}`);
    notify("Solicitud de revisión enviada al comité organizador");
    return true;
  };

  const advanceChallenge = (challengeId: string) => {
    setChallenges((prev) =>
      prev.map((ch) => {
        if (ch.id !== challengeId || ch.completed) return ch;
        const nextCurrent = Math.min(ch.target, ch.current + 1);
        const completed = nextCurrent >= ch.target;
        if (completed) unlockBadge("b-explorador");
        return { ...ch, current: nextCurrent, completed };
      }),
    );
    notify("Progreso del desafío registrado");
  };

  // Flujo de inscripciones: Director solicita -> Organizador aprueba -> Acampante recibe credencial activa
  const submitRegistrationRequest = (memberNames: string[], notes?: string): boolean => {
    if (!hasPermission(authCtx, "registrations.submit", { clubId: user.clubId })) {
      notify("Solo el director de club puede enviar inscripciones");
      return false;
    }
    if (memberNames.length === 0) return false;
    const req: RegistrationRequest = {
      id: `reg-${Date.now()}`,
      camporeeId: camporee.id,
      clubId: user.clubId,
      clubName: user.clubName,
      associationName: user.associationName,
      submittedBy: user.fullName,
      memberCount: memberNames.length,
      memberNames,
      documentsReady: true,
      paymentStatus: "Verificado",
      status: "pending",
      submittedAt: `Hoy · ${nowHHMM()}`,
      notes: notes?.trim(),
    };
    setRegistrations((prev) => [req, ...prev]);
    persistRemote("registrations.submit", `${user.clubName} (${memberNames.length})`, () =>
      submitRegistrationRemote({
        camporeeSlug: camporee.id,
        clubSlug: user.clubId,
        memberNames,
        submittedByName: user.fullName,
        notes: notes?.trim(),
      }),
    );
    setNotifications((prev) => [
      {
        id: `n-reg-sub-${Date.now()}`,
        category: "Alerta",
        title: `Nueva inscripción · ${user.clubName}`,
        body: `${user.fullName} solicitó aprobar ${memberNames.length} miembro(s).`,
        timeAgo: "Ahora mismo",
        read: false,
        targetScreen: "org-manage",
        important: true,
        targetRoles: ["organizer"],
      },
      ...prev,
    ]);
    logAudit("registrations.submit", `${user.clubName} (${memberNames.length} miembros)`);
    notify("Solicitud enviada al organizador para aprobación");
    return true;
  };

  const reviewRegistrationRequest = (
    requestId: string,
    decision: "approved" | "rejected",
  ): boolean => {
    if (!hasPermission(authCtx, "registrations.approve", { camporeeId: camporee.id })) {
      notify("Solo organizadores autorizados pueden aprobar inscripciones");
      return false;
    }
    const target = registrations.find((r) => r.id === requestId);
    if (!target) return false;

    setRegistrations((prev) =>
      prev.map((r) =>
        r.id === requestId ? { ...r, status: decision, reviewedBy: user.fullName } : r,
      ),
    );
    persistRemote("registrations.approve", `${target.clubName} → ${decision}`, () =>
      reviewRegistrationRemote(requestId, decision, user.fullName),
    );

    if (decision === "approved") {
      setRoster((prev) =>
        prev.map((m) =>
          m.clubId === target.clubId && m.registrationStatus === "pending"
            ? { ...m, registrationStatus: "approved", credentialStatus: "active" }
            : m,
        ),
      );
      setCamporee((prev) => ({
        ...prev,
        participantsCount: prev.participantsCount + target.memberCount,
      }));
    }

    setNotifications((prev) => [
      {
        id: `n-reg-rev-${Date.now()}`,
        category: "Comunicado",
        title:
          decision === "approved"
            ? `Inscripción aprobada · ${target.clubName}`
            : `Inscripción observada · ${target.clubName}`,
        body:
          decision === "approved"
            ? "Credenciales digitales habilitadas para el camporee."
            : "Revisa la documentación y vuelve a enviar la solicitud.",
        timeAgo: "Ahora mismo",
        read: false,
        targetScreen: "credential",
        targetRoles: ["club_director", "camper"],
        clubId: target.clubId,
      },
      ...prev,
    ]);
    logAudit("registrations.approve", `${target.clubName} → ${decision}`);
    notify(
      decision === "approved"
        ? `Inscripción de ${target.clubName} aprobada`
        : `Solicitud de ${target.clubName} marcada para corrección`,
    );
    return true;
  };

  // Flujo de emergencias (simuladas): Acampante/Director reporta -> Organizador atiende -> Notifica confirmación
  const reportEmergencyIncident = (
    report: Omit<
      EmergencyReport,
      "id" | "reporterName" | "reporterRole" | "clubId" | "clubName" | "status" | "createdAt"
    >,
  ): boolean => {
    if (!hasPermission(authCtx, "emergencies.report")) return false;
    const created: EmergencyReport = {
      ...report,
      id: `em-${Date.now()}`,
      reporterName: user.fullName,
      reporterRole: role,
      clubId: user.clubId,
      clubName: user.clubName,
      status: "open",
      createdAt: `Hoy · ${nowHHMM()}`,
    };
    setEmergencyReports((prev) => [created, ...prev]);
    persistRemote("emergencies.report", `${created.type} · ${created.clubName}`, () =>
      reportEmergencyRemote(camporee.id, user.clubId, created),
    );
    setNotifications((prev) => [
      {
        id: `n-em-new-${Date.now()}`,
        category: "Alerta",
        title: `Incidente simulado (${created.type}) · ${created.clubName}`,
        body: `${created.summary} (${created.locationLabel})`,
        timeAgo: "Ahora mismo",
        read: false,
        targetScreen: "org-manage",
        important: true,
        targetRoles: ["organizer"],
      },
      ...prev,
    ]);
    logAudit("emergencies.report", `${created.type} · ${created.clubName}`);
    notify("Reporte de demostración registrado y enviado al personal autorizado");
    return true;
  };

  const updateEmergencyIncidentStatus = (
    reportId: string,
    status: EmergencyReport["status"],
    assignedTo?: string,
  ): boolean => {
    if (!hasPermission(authCtx, "emergencies.manage", { camporeeId: camporee.id })) {
      notify("No tienes permiso para gestionar incidentes");
      return false;
    }
    const target = emergencyReports.find((e) => e.id === reportId);
    setEmergencyReports((prev) =>
      prev.map((e) =>
        e.id === reportId
          ? {
              ...e,
              status,
              assignedTo: assignedTo || e.assignedTo || "Equipo de Respuesta",
              updatedAt: `Hoy · ${nowHHMM()}`,
            }
          : e,
      ),
    );
    persistRemote("emergencies.manage", `${reportId} → ${status}`, () =>
      updateEmergencyStatusRemote(reportId, status, assignedTo || user.fullName),
    );
    if (target) {
      setNotifications((prev) => [
        {
          id: `n-em-upd-${Date.now()}`,
          category: "Alerta",
          title: `Incidente actualizado: ${status === "resolved" ? "Resuelto" : "En atención"}`,
          body: `${target.summary} — Atendido por ${assignedTo || target.assignedTo || "Coordinación"}.`,
          timeAgo: "Ahora mismo",
          read: false,
          targetScreen: "emergency",
          targetRoles: ["camper", "club_director"],
          clubId: target.clubId,
        },
        ...prev,
      ]);
      logAudit("emergencies.manage", `${reportId} → ${status}`);
    }
    notify("Estado de incidente actualizado");
    return true;
  };

  // Gestión del Director de club (estrictamente limitada a su propio club)
  const addClubMember = (
    member: Omit<RosterParticipant, "id" | "clubId" | "club" | "checkedIn" | "registrationStatus">,
  ): boolean => {
    if (!hasPermission(authCtx, "clubs.manage_own", { clubId: user.clubId })) {
      notify("Solo el director puede registrar miembros en su club");
      return false;
    }
    const created: RosterParticipant = {
      ...member,
      id: `usr-${Date.now()}`,
      clubId: user.clubId,
      club: user.clubName,
      checkedIn: false,
      registrationStatus: "pending",
      credentialStatus: "pending",
      clubMeetingPresent: true,
    };
    setRoster((prev) => [created, ...prev]);
    persistRemote("clubs.add_member", created.name, () =>
      addClubMemberRemote(user.clubId, created),
    );
    logAudit("clubs.manage_own", `Nuevo miembro: ${created.name} (${user.clubName})`);
    notify(`${created.name} registrado en ${user.clubName}`);
    return true;
  };

  const toggleClubMeetingAttendance = (participantId: string): boolean => {
    const target = roster.find((p) => p.id === participantId);
    if (!target || !hasPermission(authCtx, "clubs.manage_own", { clubId: target.clubId })) {
      notify("Solo puedes registrar asistencia interna de tu propio club");
      return false;
    }
    const nextPresent = !target.clubMeetingPresent;
    setRoster((prev) =>
      prev.map((p) =>
        p.id === participantId ? { ...p, clubMeetingPresent: nextPresent } : p,
      ),
    );
    persistRemote("clubs.meeting_attendance", target.name, () =>
      toggleClubMemberMeetingRemote(target.code, nextPresent),
    );
    notify(`Asistencia interna actualizada · ${target.name}`);
    return true;
  };

  const publishClubAnnouncement = (title: string, body: string, pinned = false): boolean => {
    if (!hasPermission(authCtx, "announcements.publish_club", { clubId: user.clubId })) {
      notify("Solo el director puede publicar anuncios del club");
      return false;
    }
    const created: ClubAnnouncement = {
      id: `ca-${Date.now()}`,
      clubId: user.clubId,
      title: title.trim(),
      body: body.trim(),
      authorName: `${user.fullName} · Director`,
      createdAt: "Ahora mismo",
      pinned,
    };
    setClubAnnouncements((prev) => [created, ...prev]);
    persistRemote("announcements.publish_club", created.title, () =>
      publishClubAnnouncementRemote(
        camporee.id,
        user.clubId,
        created.title,
        created.body,
        created.authorName,
        pinned,
      ),
    );
    setNotifications((prev) => [
      {
        id: `n-ca-${Date.now()}`,
        category: "Comunicado",
        title: `Club ${user.clubName} · ${created.title}`,
        body: created.body,
        timeAgo: "Ahora mismo",
        read: false,
        targetScreen: "club",
        targetRoles: ["camper"],
        clubId: user.clubId,
      },
      ...prev,
    ]);
    logAudit("announcements.publish_club", created.title);
    notify("Anuncio enviado a los miembros de tu club");
    return true;
  };

  const addClubEquipment = (item: Omit<ClubEquipmentItem, "id" | "clubId">): boolean => {
    if (!hasPermission(authCtx, "clubs.manage_own", { clubId: user.clubId })) return false;
    setClubEquipment((prev) => [
      { ...item, id: `eq-${Date.now()}`, clubId: user.clubId },
      ...prev,
    ]);
    persistRemote("clubs.add_equipment", item.name, () =>
      addClubEquipmentRemote(user.clubId, item),
    );
    notify("Equipo agregado al inventario del club");
    return true;
  };

  const addClubBudgetEntry = (entry: Omit<ClubBudgetEntry, "id" | "clubId">): boolean => {
    if (!hasPermission(authCtx, "clubs.manage_own", { clubId: user.clubId })) return false;
    setClubBudget((prev) => [
      { ...entry, id: `bg-${Date.now()}`, clubId: user.clubId },
      ...prev,
    ]);
    persistRemote("clubs.add_budget", entry.concept, () =>
      addClubBudgetEntryRemote(user.clubId, entry),
    );
    notify("Movimiento registrado en presupuesto del club");
    return true;
  };

  const addMapLocation = (loc: Omit<MapLocation, "id">): boolean => {
    if (!hasPermission(authCtx, "map.manage", { camporeeId: camporee.id })) {
      notify("Solo organizadores pueden gestionar marcadores del mapa");
      return false;
    }
    const created: MapLocation = { ...loc, id: `loc-${Date.now()}` };
    setMapLocationsList((prev) => [...prev, created]);
    persistRemote("map.manage", created.name, () => addMapLocationRemote(camporee.id, created));
    logAudit("map.manage", `Nuevo marcador: ${loc.name}`);
    notify(`Marcador "${loc.shortLabel}" publicado en CampMaps`);
    return true;
  };

  // Notificaciones inteligentes filtradas por rol y club
  const roleNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (n.targetRoles && !n.targetRoles.includes(role)) return false;
      if (n.clubId && role !== "organizer" && n.clubId !== user.clubId) return false;
      return true;
    });
  }, [notifications, role, user.clubId]);

  const unreadNotificationsCount = useMemo(
    () => roleNotifications.filter((n) => !n.read).length,
    [roleNotifications],
  );

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    if (!offlineMode && isSupabaseConfigured) {
      void markNotificationReadRemote(id);
    }
  };

  const markAllNotificationsRead = () => {
    const visibleIds = new Set(roleNotifications.map((n) => n.id));
    setNotifications((prev) =>
      prev.map((n) => (visibleIds.has(n.id) ? { ...n, read: true } : n)),
    );
    if (!offlineMode && isSupabaseConfigured) {
      roleNotifications.forEach((n) => {
        if (!n.read) void markNotificationReadRemote(n.id);
      });
    }
    notify("Todas las notificaciones marcadas como leídas");
  };

  const sendOrganizerAlert = (
    title: string,
    body: string,
    important: boolean,
    targetRoles: UserRole[] = ["camper", "club_director", "organizer"],
    clubId?: string,
  ): boolean => {
    if (!hasPermission(authCtx, "announcements.publish_event", { camporeeId: camporee.id })) {
      notify("Solo organizadores pueden emitir alertas globales");
      return false;
    }
    setNotifications((prev) => [
      {
        id: `n-org-${Date.now()}`,
        category: important ? "Alerta" : "Comunicado",
        title,
        body,
        timeAgo: "Ahora mismo",
        read: false,
        important,
        targetScreen: "notifications",
        targetRoles,
        clubId,
      },
      ...prev,
    ]);
    persistRemote("notifications.broadcast", title, () =>
      sendNotificationRemote({ title, body, important, targetRoles, clubSlug: clubId }),
    );
    logAudit("announcements.publish_event", `Alerta: ${title}`);
    notify("Alerta oficial difundida");
    return true;
  };

  const addLostItem = (item: Omit<LostItem, "id" | "reportedAt">) => {
    setLostItems((prev) => [{ ...item, id: `li-${Date.now()}`, reportedAt: "Ahora mismo" }, ...prev]);
    persistRemote("lost_items.create", item.title, () => addLostItemRemote(camporee.id, item));
    notify("Reporte publicado en Objetos Perdidos");
  };

  const redeemMeal = (mealId: string) => {
    const target = meals.find((m) => m.id === mealId);
    if (!target) return;
    if (target.redeemed) {
      notify("Este turno ya fue entregado");
      return;
    }
    setMeals((prev) =>
      prev.map((m) =>
        m.id === mealId ? { ...m, redeemed: true, redeemedAt: `Sáb 17 · ${nowHHMM()}` } : m,
      ),
    );
    notify(`Entrega simulada registrada: ${target.type}`);
  };

  const isClubLeader = hasPermission(authCtx, "clubs.upload_camp_photos");

  const addClubCampPhoto = (
    campSiteId: string,
    photo: Omit<ClubCampPhoto, "id" | "authorName" | "authorRole" | "uploadedAt">,
    updatedReferenceNote?: string,
  ): boolean => {
    const targetSite = clubCampSites.find((s) => s.id === campSiteId);
    if (
      !targetSite ||
      !hasPermission(authCtx, "clubs.upload_camp_photos", { clubId: targetSite.clubId })
    ) {
      notify("Solo dirigentes autorizados del club pueden subir fotos aquí");
      return false;
    }
    const newPhoto: ClubCampPhoto = {
      ...photo,
      id: `cph-${Date.now()}`,
      authorName: user.fullName,
      authorRole: ROLE_LABELS[role],
      uploadedAt: `Hoy · ${nowHHMM()}`,
    };
    setClubCampSites((prev) =>
      prev.map((site) =>
        site.id === campSiteId
          ? {
              ...site,
              referenceNote: updatedReferenceNote?.trim()
                ? updatedReferenceNote.trim()
                : site.referenceNote,
              photos: [newPhoto, ...site.photos],
            }
          : site,
      ),
    );
    persistRemote("clubs.upload_camp_photos", `${targetSite.clubName} (${targetSite.parcelCode})`, async () => {
      const res = await addClubCampPhotoRemote({
        campSiteId,
        clubSlug: targetSite.clubId,
        imageUri: photo.imageUri,
        caption: photo.caption,
        authorName: newPhoto.authorName,
        authorRole: newPhoto.authorRole,
        updatedReferenceNote,
      });
      if (res.ok && res.uploadedUrl) {
        setClubCampSites((prev) =>
          prev.map((site) =>
            site.id === campSiteId
              ? {
                  ...site,
                  photos: site.photos.map((p) =>
                    p.id === newPhoto.id ? { ...p, imageUri: res.uploadedUrl } : p,
                  ),
                }
              : site,
          ),
        );
      }
      return res;
    });
    logAudit("clubs.upload_camp_photos", `${targetSite.clubName} (${targetSite.parcelCode})`);
    notify("Foto del campamento publicada en el mapa");
    return true;
  };

  const updateClubCampReference = (
    campSiteId: string,
    referenceNote: string,
    parcelCode?: string,
  ): boolean => {
    const targetSite = clubCampSites.find((s) => s.id === campSiteId);
    if (
      !targetSite ||
      !hasPermission(authCtx, "clubs.upload_camp_photos", { clubId: targetSite.clubId })
    ) {
      return false;
    }
    setClubCampSites((prev) =>
      prev.map((site) =>
        site.id === campSiteId
          ? {
              ...site,
              referenceNote: referenceNote.trim() || site.referenceNote,
              parcelCode: parcelCode?.trim() || site.parcelCode,
            }
          : site,
      ),
    );
    persistRemote("clubs.update_camp_reference", targetSite.clubName, () =>
      updateClubCampReferenceRemote(campSiteId, targetSite.clubId, referenceNote.trim(), parcelCode),
    );
    notify("Ubicación del club actualizada");
    return true;
  };

  const addClubMealEntry = (entry: Omit<ClubMealEntry, "id">): boolean => {
    if (!hasPermission(authCtx, "clubs.manage_menu", { clubId: entry.clubId })) {
      notify("Solo el director del club puede modificar el menú de su club");
      return false;
    }
    setClubMenus((prev) => {
      const existingIdx = prev.findIndex(
        (m) => m.clubId === entry.clubId && m.dayId === entry.dayId && m.type === entry.type,
      );
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = { ...entry, id: prev[existingIdx].id };
        return next;
      }
      return [...prev, { ...entry, id: `cm-${Date.now()}` }];
    });
    persistRemote("clubs.manage_menu", `${entry.type} · ${entry.dayLabel}`, () =>
      addClubMealEntryRemote(camporee.id, entry),
    );
    logAudit("clubs.manage_menu", `${entry.type} · ${entry.dayLabel}`);
    notify(`Menú de ${entry.type.toLowerCase()} guardado para tu club`);
    return true;
  };

  const addPrayer = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setPrayers((prev) => [
      { id: `pr-${Date.now()}`, text: clean, createdAt: "Hoy · Privada", answered: false },
      ...prev,
    ]);
    notify("Petición guardada en este dispositivo");
  };

  const togglePrayerAnswered = (id: string) => {
    setPrayers((prev) => prev.map((p) => (p.id === id ? { ...p, answered: !p.answered } : p)));
  };

  const loginDemo = (initialRole: UserRole = "camper") => {
    const profile = demoProfilesByRole[initialRole];
    if (camporee.id !== defaultCamporeeInfo.id || camporee.announced === false) setCamporee(defaultCamporeeInfo);
    setUser(profile);
    setRoleState(initialRole);
    setIsAuthenticated(true);
    setHistory([]);
    const startScreen = getDefaultHomeForRole(initialRole);
    setScreen(startScreen);
    setTab("home");
    notify(`Bienvenido, ${profile.firstName} (${ROLE_LABELS[initialRole]})`);
  };

  /**
   * Entra con un perfil real de la base de datos (registro, login o recuperación).
   * El rol viene de la base de datos, donde el usuario no puede cambiárselo a sí mismo;
   * los perfiles armados en la app (sin isDemoAccount=false de la BD) entran como acampantes.
   */
  const completeAuth = (profile: UserProfile) => {
    const safeRole: UserRole = profile.isDemoAccount ? "camper" : profile.role;
    const safeProfile: UserProfile = { ...profile, role: safeRole };
    setUser(safeProfile);
    setRoleState(safeRole);
    setIsAuthenticated(true);
    setHistory([]);
    setScreen(getDefaultHomeForRole(safeRole));
    setTab("home");
    notify(`¡Bienvenido, ${safeProfile.firstName}!`);
    void refreshFromSupabase();
  };

  const logout = () => {
    if (!user.isDemoAccount) authService.signOut();
    setIsAuthenticated(false);
    setRoleState("camper");
    setScreen("home");
    setTab("home");
    setHistory([]);
    notify("Sesión cerrada correctamente");
  };

  const resetLocalData = () => {
    storageService.clearAll();
    setCamporee(defaultCamporeeInfo);
    setRoleState("camper");
    setUser(demoProfilesByRole.camper);
    setScreen("home");
    setTab("home");
    setActivities(initialActivities);
    setFavorites([204, 205, 207]);
    setReminders([205, 207]);
    setSpecialties(initialSpecialties);
    setMasterGuideRequirements(initialMasterGuideRequirements);
    setPosts(initialPosts);
    setRankedClubs(initialRankedClubs);
    setBadges(initialBadges);
    setChallenges(initialChallenges);
    setNotifications(initialNotifications);
    setLostItems(initialLostItems);
    setMeals(initialMeals);
    setMapLocationsList(initialMapLocations);
    setClubCampSites(initialClubCampSites);
    setClubMenus(initialClubMenus);
    setRegistrations(initialRegistrations);
    setEmergencyReports(initialEmergencyReports);
    setClubAnnouncements(initialClubAnnouncements);
    setClubEquipment(initialClubEquipment);
    setClubBudget(initialClubBudget);
    setDevotionalCompleted(false);
    setPrayers(initialPrayers);
    setCertificates(initialCertificates);
    setRoster(initialRoster);
    setAuditLogs(initialAuditLogs);
    setOfflineQueue(initialOfflineQueue);
    setOfflineMode(false);
  };

  const resetDemoData = () => {
    resetLocalData();
    if (user.isDemoAccount) setUser(demoUserProfile);
    notify("Datos de la app restaurados");
  };

  const deleteAccount = async () => {
    if (user.isDemoAccount) throw new Error("La cuenta demostrativa no se puede eliminar.");
    await authService.deleteAccount();
    resetLocalData();
    setUser(demoUserProfile);
    setRoleState("camper");
    setIsAuthenticated(false);
    setScreen("home");
    setTab("home");
    setHistory([]);
    notify("Tu cuenta fue eliminada");
  };

  const theme = dark ? darkPalette : lightPalette;

  const value = useMemo<AppStateValue>(
    () => ({
      hydrated,
      theme,
      isAuthenticated,
      user,
      camporee,
      updateCamporeeInfo,
      saveCamporeeSchedule,
      camporeePhase,
      simulateCamporeeDay,
      participatingClubIds,
      loginDemo,
      completeAuth,
      logout,
      deleteAccount,
      supabaseConnected,
      refreshFromSupabase,
      screen,
      tab,
      selectedMapLocationId,
      navigate,
      goBack,
      openOnMap,
      selectedCamporeeId,
      openCamporee,
      setSelectedMapLocationId,
      role,
      setRole,
      dark,
      toggleDark: () => setDark((d) => !d),
      offlineMode,
      toggleOfflineMode: () => {
        setOfflineMode((prev) => {
          const next = !prev;
          notify(
            next
              ? "Modo offline activado · Operaciones en cola local"
              : "Conexión restaurada · Listo para sincronizar",
          );
          return next;
        });
      },
      offlineQueue,
      syncOfflineQueue,
      toast,
      notify,
      unlockedBadgeToast,
      dismissUnlockedBadge: () => setUnlockedBadgeToast(null),
      countdownPreviewMode,
      toggleCountdownPreview: () => setCountdownPreviewMode((v) => !v),
      setCredentialStatus: (status) => {
        setUser((prev) => ({ ...prev, credentialStatus: status }));
        const labels: Record<CredentialStatus, string> = {
          active: "activo",
          pending: "pendiente",
          expired: "expirado",
          unregistered: "no inscrito",
          no_club: "sin club",
          inactive: "inactivo",
          rejected: "rechazado",
        };
        notify(`Estado de tu QR: ${labels[status]}`);
      },
      activities: phasedActivities,
      attendanceActivities,
      favorites,
      reminders,
      toggleFavorite: (id) => {
        setFavorites((prev) => {
          const exists = prev.includes(id);
          notify(exists ? "Quitada de tu agenda" : "Guardada en tu agenda");
          return exists ? prev.filter((item) => item !== id) : [...prev, id];
        });
      },
      toggleReminder: (id) => {
        setReminders((prev) => {
          const exists = prev.includes(id);
          notify(exists ? "Recordatorio desactivado" : "Recordatorio activado 15 min antes");
          return exists ? prev.filter((item) => item !== id) : [...prev, id];
        });
      },
      attendedCount,
      totalTrackedAttendance,
      createActivity,
      updateActivitySchedule,
      cancelActivity,
      validateAttendanceForParticipant,
      specialties,
      createSpecialty,
      toggleSpecialtyRequirement,
      toggleSpecialtyEnrollment,
      validateSpecialtyByOrganizer,
      validateSpecialtyAttendanceByQr,
      completedSpecialtiesCount,
      masterGuideRequirements,
      submitMasterGuideEvidence,
      reviewMasterGuideRequirement,
      posts,
      toggleLikePost,
      toggleSavePost,
      addCommentToPost,
      publishOfficialPost,
      rankedClubs: visibleRankedClubs,
      recordClubEvaluation,
      requestScoreReview,
      badges,
      challenges,
      advanceChallenge,
      notifications,
      roleNotifications,
      unreadNotificationsCount,
      markNotificationRead,
      markAllNotificationsRead,
      sendOrganizerAlert,
      lostItems,
      addLostItem,
      meals,
      redeemMeal,
      mapLocationsList,
      addMapLocation,
      clubCampSites,
      isClubLeader,
      addClubCampPhoto,
      updateClubCampReference,
      clubMenus,
      addClubMealEntry,
      registrations,
      submitRegistrationRequest,
      reviewRegistrationRequest,
      emergencyReports,
      reportEmergencyIncident,
      updateEmergencyIncidentStatus,
      clubAnnouncements,
      publishClubAnnouncement,
      clubEquipment,
      addClubEquipment,
      clubBudget,
      addClubBudgetEntry,
      addClubMember,
      toggleClubMeetingAttendance,
      devotionalCompleted,
      toggleDevotionalCompleted: () => {
        setDevotionalCompleted((prev) => {
          const next = !prev;
          notify(next ? "Lectura devocional completada" : "Lectura desmarcada");
          return next;
        });
      },
      prayers,
      addPrayer,
      togglePrayerAnswered,
      certificates,
      roster,
      auditLogs,
      resetDemoData,
    }),
    [
      camporeePhase,
      phasedActivities,
      visibleRankedClubs,
      participatingClubIds,
      hydrated,
      theme,
      isAuthenticated,
      user,
      camporee,
      screen,
      tab,
      selectedMapLocationId,
      selectedCamporeeId,
      role,
      dark,
      offlineMode,
      supabaseConnected,
      offlineQueue,
      toast,
      unlockedBadgeToast,
      countdownPreviewMode,
      activities,
      attendanceActivities,
      favorites,
      reminders,
      attendedCount,
      totalTrackedAttendance,
      specialties,
      completedSpecialtiesCount,
      masterGuideRequirements,
      posts,
      rankedClubs,
      badges,
      challenges,
      notifications,
      roleNotifications,
      unreadNotificationsCount,
      lostItems,
      meals,
      mapLocationsList,
      clubCampSites,
      isClubLeader,
      clubMenus,
      registrations,
      emergencyReports,
      clubAnnouncements,
      clubEquipment,
      clubBudget,
      devotionalCompleted,
      prayers,
      certificates,
      roster,
      auditLogs,
      history,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

/** Alias semántico solicitado por la arquitectura */
export const AuthProvider = AppStateProvider;

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState must be used inside AppStateProvider");
  return ctx;
}

function emptyRankedClub(c: { id: string; name: string; association: string }, rank: number): RankedClub {
  return {
    id: c.id,
    name: c.name,
    association: c.association,
    district: "",
    category: "Conquistadores",
    score: 0,
    previousRank: rank,
    medals: { gold: 0, silver: 0, bronze: 0 },
    evaluations: [],
  };
}
