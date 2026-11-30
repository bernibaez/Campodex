import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  demoUserProfile,
  initialAbsentActivity,
  initialActivities,
  initialBadges,
  initialCertificates,
  initialChallenges,
  initialClubCampSites,
  initialClubMenus,
  initialLostItems,
  initialMeals,
  initialNotifications,
  initialPosts,
  initialPrayers,
  initialRankedClubs,
  initialRoster,
  initialSpecialties,
  mapLocations,
} from "../data";
import { storageService } from "../services/storageService";
import { darkPalette, lightPalette, type ThemePalette } from "../theme/tokens";
import type {
  Activity,
  AppNotification,
  CertificateItem,
  ClubCampPhoto,
  ClubCampSite,
  ClubEvaluation,
  ClubMealEntry,
  CommunityPost,
  CredentialStatus,
  DailyChallenge,
  LostItem,
  MealItem,
  PassportBadge,
  PrayerRequest,
  RankedClub,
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
  loginDemo: () => void;
  completeAuth: (profile: UserProfile) => void;
  logout: () => void;

  screen: Screen;
  tab: Tab;
  selectedMapLocationId: string;
  navigate: (next: Screen) => void;
  goBack: () => void;
  openOnMap: (locationId: string) => void;
  setSelectedMapLocationId: (locationId: string) => void;

  role: UserRole;
  setRole: (role: UserRole) => void;
  dark: boolean;
  toggleDark: () => void;
  offlineMode: boolean;
  toggleOfflineMode: () => void;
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
  validateAttendanceForParticipant: (
    participantCode: string,
    activityId?: number,
  ) => { status: "success" | "duplicate" | "invalid"; participantName?: string };
  updateActivitySchedule: (activityId: number, newTime: string, note: string) => void;

  specialties: Specialty[];
  toggleSpecialtyRequirement: (specialtyId: string, reqId: string) => void;
  toggleSpecialtyEnrollment: (
    specialtyId: string,
    enrollmentInfo?: { fullName: string; club: string; zone: string }
  ) => void;
  validateSpecialtyByOrganizer: (specialtyId: string) => void;
  completedSpecialtiesCount: number;

  posts: CommunityPost[];
  toggleLikePost: (postId: string) => void;
  toggleSavePost: (postId: string) => void;
  addCommentToPost: (postId: string, text: string) => void;
  publishOfficialPost: (
    post: Omit<CommunityPost, "id" | "likes" | "likedByMe" | "savedByMe" | "comments" | "timeAgo">,
  ) => void;

  rankedClubs: RankedClub[];
  recordClubEvaluation: (
    clubId: string,
    evaluation: Omit<ClubEvaluation, "id" | "dateLabel">,
  ) => void;

  badges: PassportBadge[];
  challenges: DailyChallenge[];
  advanceChallenge: (challengeId: string) => void;

  notifications: AppNotification[];
  unreadNotificationsCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  sendOrganizerAlert: (title: string, body: string, important: boolean) => void;

  lostItems: LostItem[];
  addLostItem: (item: Omit<LostItem, "id" | "reportedAt">) => void;

  meals: MealItem[];
  redeemMeal: (mealId: string) => void;

  clubCampSites: ClubCampSite[];
  isClubLeader: boolean;
  addClubCampPhoto: (
    campSiteId: string,
    photo: Omit<ClubCampPhoto, "id" | "authorName" | "authorRole" | "uploadedAt">,
    updatedReferenceNote?: string,
  ) => void;
  updateClubCampReference: (campSiteId: string, referenceNote: string, parcelCode?: string) => void;

  clubMenus: ClubMealEntry[];
  addClubMealEntry: (entry: Omit<ClubMealEntry, "id">) => void;

  devotionalCompleted: boolean;
  toggleDevotionalCompleted: () => void;
  prayers: PrayerRequest[];
  addPrayer: (text: string) => void;
  togglePrayerAnswered: (id: string) => void;

  certificates: CertificateItem[];
  roster: RosterParticipant[];
  resetDemoData: () => void;
}

const AppStateContext = createContext<AppStateValue | null>(null);
const MAIN_TABS: Tab[] = ["home", "agenda", "map", "explore", "profile"];

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<UserProfile>(demoUserProfile);

  const [screen, setScreen] = useState<Screen>("home");
  const [tab, setTab] = useState<Tab>("home");
  const [history, setHistory] = useState<Screen[]>([]);
  const [selectedMapLocationId, setSelectedMapLocationId] = useState<string>(mapLocations[0].id);

  const [role, setRoleState] = useState<UserRole>("participant");
  const [dark, setDark] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [countdownPreviewMode, setCountdownPreviewMode] = useState(false);

  const [activities, setActivities] = useState<Activity[]>(initialActivities);
  const [favorites, setFavorites] = useState<number[]>([204, 205, 207]);
  const [reminders, setReminders] = useState<number[]>([205, 207]);
  const [specialties, setSpecialties] = useState<Specialty[]>(initialSpecialties);
  const [posts, setPosts] = useState<CommunityPost[]>(initialPosts);
  const [rankedClubs, setRankedClubs] = useState<RankedClub[]>(initialRankedClubs);
  const [badges, setBadges] = useState<PassportBadge[]>(initialBadges);
  const [challenges, setChallenges] = useState<DailyChallenge[]>(initialChallenges);
  const [notifications, setNotifications] = useState<AppNotification[]>(initialNotifications);
  const [lostItems, setLostItems] = useState<LostItem[]>(initialLostItems);
  const [meals, setMeals] = useState<MealItem[]>(initialMeals);
  const [clubCampSites, setClubCampSites] = useState<ClubCampSite[]>(initialClubCampSites);
  const [clubMenus, setClubMenus] = useState<ClubMealEntry[]>(initialClubMenus);
  const [devotionalCompleted, setDevotionalCompleted] = useState(false);
  const [prayers, setPrayers] = useState<PrayerRequest[]>(initialPrayers);
  const [certificates, setCertificates] = useState<CertificateItem[]>(initialCertificates);
  const [roster, setRoster] = useState<RosterParticipant[]>(initialRoster);

  const [toast, setToast] = useState("");
  const [unlockedBadgeToast, setUnlockedBadgeToast] = useState<PassportBadge | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hydrate persisted state from native AsyncStorage on launch
  useEffect(() => {
    let active = true;
    (async () => {
      const [
        sAuth,
        sUser,
        sRole,
        sDark,
        sOffline,
        sActivities,
        sFavs,
        sRems,
        sSpecs,
        sPosts,
        sClubs,
        sBadges,
        sChals,
        sNotifs,
        sLost,
        sMeals,
        sClubSites,
        sClubMenus,
        sDev,
        sPrayers,
        sCerts,
        sRoster,
      ] = await Promise.all([
        storageService.get("authenticated", false),
        storageService.get("user", demoUserProfile),
        storageService.get<UserRole>("role", "participant"),
        storageService.get("dark", false),
        storageService.get("offline", false),
        storageService.get("activities", initialActivities),
        storageService.get("favorites", [204, 205, 207]),
        storageService.get("reminders", [205, 207]),
        storageService.get("specialties", initialSpecialties),
        storageService.get("posts", initialPosts),
        storageService.get("rankedClubs", initialRankedClubs),
        storageService.get("badges", initialBadges),
        storageService.get("challenges", initialChallenges),
        storageService.get("notifications", initialNotifications),
        storageService.get("lostItems", initialLostItems),
        storageService.get("meals", initialMeals),
        storageService.get("clubCampSites", initialClubCampSites),
        storageService.get("clubMenus", initialClubMenus),
        storageService.get("devotionalCompleted", false),
        storageService.get("prayers", initialPrayers),
        storageService.get("certificates", initialCertificates),
        storageService.get("roster", initialRoster),
      ]);
      if (!active) return;
      setIsAuthenticated(sAuth);
      setUser(sUser);
      setRoleState(sRole);
      setDark(sDark);
      setOfflineMode(sOffline);
      setActivities(sActivities);
      setFavorites(sFavs);
      setReminders(sRems);
      setSpecialties(sSpecs);
      setPosts(sPosts);
      setRankedClubs(sClubs);
      setBadges(sBadges);
      setChallenges(sChals);
      setNotifications(sNotifs);
      setLostItems(sLost);
      setMeals(sMeals);
      setClubCampSites(sClubSites);
      setClubMenus(sClubMenus);
      setDevotionalCompleted(sDev);
      setPrayers(sPrayers);
      setCertificates(sCerts);
      setRoster(sRoster);
      setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Persist changes once hydrated
  useEffect(() => {
    if (!hydrated) return;
    storageService.set("authenticated", isAuthenticated);
    storageService.set("user", user);
    storageService.set("role", role);
    storageService.set("dark", dark);
    storageService.set("offline", offlineMode);
    storageService.set("activities", activities);
    storageService.set("favorites", favorites);
    storageService.set("reminders", reminders);
    storageService.set("specialties", specialties);
    storageService.set("posts", posts);
    storageService.set("rankedClubs", rankedClubs);
    storageService.set("badges", badges);
    storageService.set("challenges", challenges);
    storageService.set("notifications", notifications);
    storageService.set("lostItems", lostItems);
    storageService.set("meals", meals);
    storageService.set("clubCampSites", clubCampSites);
    storageService.set("clubMenus", clubMenus);
    storageService.set("devotionalCompleted", devotionalCompleted);
    storageService.set("prayers", prayers);
    storageService.set("certificates", certificates);
    storageService.set("roster", roster);
  }, [
    hydrated,
    isAuthenticated,
    user,
    role,
    dark,
    offlineMode,
    activities,
    favorites,
    reminders,
    specialties,
    posts,
    rankedClubs,
    badges,
    challenges,
    notifications,
    lostItems,
    meals,
    clubCampSites,
    clubMenus,
    devotionalCompleted,
    prayers,
    certificates,
    roster,
  ]);

  const notify = (message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(""), 2800);
  };

  const navigate = (next: Screen) => {
    if (next === screen) return;
    setHistory((prev) => [...prev.slice(-12), screen]);
    setScreen(next);
    if (MAIN_TABS.includes(next as Tab)) setTab(next as Tab);
  };

  const goBack = () => {
    const previous = history.at(-1) || (role === "organizer" ? "organizer" : tab);
    setHistory((prev) => prev.slice(0, -1));
    setScreen(previous);
    if (MAIN_TABS.includes(previous as Tab)) setTab(previous as Tab);
  };

  const openOnMap = (locationId: string) => {
    setSelectedMapLocationId(locationId);
    navigate("map");
  };

  const setRole = (next: UserRole) => {
    setRoleState(next);
    if (next === "organizer") {
      navigate("organizer");
      notify("Vista Organizador activada (modo demostrativo)");
    } else {
      navigate("home");
      notify("Vista Participante activada");
    }
  };

  const attendanceActivities = useMemo(() => {
    const trackedIds = [101, 102, 103, 104, 105, 200, 201, 202, 203, 204];
    const base = [...activities, initialAbsentActivity];
    return trackedIds
      .map((id) => base.find((a) => a.id === id))
      .filter((a): a is Activity => Boolean(a));
  }, [activities]);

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
  ): { status: "success" | "duplicate" | "invalid"; participantName?: string } => {
    const cleanCode = participantCode.trim().toUpperCase();
    const targetPerson = roster.find(
      (p) =>
        p.code.toUpperCase() === cleanCode ||
        p.name.toLowerCase().includes(participantCode.trim().toLowerCase()),
    );
    if (!targetPerson) return { status: "invalid" };
    if (targetPerson.checkedIn) {
      return { status: "duplicate", participantName: targetPerson.name };
    }
    const now = new Date();
    const nowTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    setRoster((prev) =>
      prev.map((p) =>
        p.id === targetPerson.id ? { ...p, checkedIn: true, checkedInAt: nowTime } : p,
      ),
    );

    if (
      targetPerson.code.toUpperCase() === user.uniqueCode.toUpperCase() ||
      targetPerson.id === user.id
    ) {
      setActivities((prev) =>
        prev.map((a) =>
          a.id === activityId
            ? { ...a, attendanceStatus: "attended", attendedAt: `Sáb 17 · ${nowTime}` }
            : a,
        ),
      );
      setNotifications((prev) => [
        {
          id: `n-att-${Date.now()}`,
          category: "Recordatorio",
          title: "Asistencia validada · Marchas y orden cerrado",
          body: `Tu asistencia fue confirmada a las ${nowTime} sin duplicados.`,
          timeAgo: "Ahora mismo",
          read: false,
          targetScreen: "attendance",
        },
        ...prev,
      ]);
      unlockBadge("b-asistencia");
    }

    return { status: "success", participantName: targetPerson.name };
  };

  const updateActivitySchedule = (activityId: number, newTime: string, note: string) => {
    const target = activities.find((a) => a.id === activityId);
    setActivities((prev) =>
      prev.map((a) =>
        a.id === activityId
          ? { ...a, time: newTime, scheduleChanged: true, scheduleChangeNote: note }
          : a,
      ),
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
        },
        ...prev,
      ]);
    }
    notify("Horario actualizado y notificación enviada");
  };

  const toggleSpecialtyRequirement = (specialtyId: string, reqId: string) => {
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
    notify("Progreso de especialidad actualizado");
  };

  const toggleSpecialtyEnrollment = (
    specialtyId: string,
    enrollmentInfo?: { fullName: string; club: string; zone: string }
  ) => {
    let enrolledNow = false;
    let enrolledName = "";
    setSpecialties((prev) =>
      prev.map((sp) => {
        if (sp.id !== specialtyId) return sp;
        enrolledNow = !sp.enrolled;
        const nowStr = new Date().toLocaleTimeString("es-DO", {
          hour: "2-digit",
          minute: "2-digit",
        });
        const enrollment = enrolledNow
          ? {
              fullName: enrollmentInfo?.fullName || user.fullName,
              club: enrollmentInfo?.club || user.clubName,
              zone: enrollmentInfo?.zone || user.districtName || "Zona Central",
              enrolledAt: nowStr,
            }
          : undefined;
        enrolledName = enrollment?.fullName || "";
        return {
          ...sp,
          enrolled: enrolledNow,
          enrollment,
          spotsAvailable: enrolledNow
            ? Math.max(0, sp.spotsAvailable - 1)
            : Math.min(sp.totalSpots, sp.spotsAvailable + 1),
        };
      }),
    );
    notify(
      enrolledNow
        ? `Inscripción confirmada para ${enrolledName || user.firstName}`
        : "Inscripción cancelada",
    );
  };

  const validateSpecialtyByOrganizer = (specialtyId: string) => {
    const target = specialties.find((sp) => sp.id === specialtyId);
    setSpecialties((prev) =>
      prev.map((sp) =>
        sp.id === specialtyId
          ? {
              ...sp,
              enrolled: true,
              validationStatus: "validated",
              requirements: sp.requirements.map((r) => ({ ...r, completed: true })),
            }
          : sp,
      ),
    );
    if (target) {
      setCertificates((prev) =>
        prev.map((c) =>
          c.title.toLowerCase().includes(target.name.toLowerCase())
            ? { ...c, status: "Disponible", issuedDate: "17 de julio, 2027" }
            : c,
        ),
      );
      setNotifications((prev) => [
        {
          id: `n-sp-${Date.now()}`,
          category: "Resultado",
          title: `Especialidad validada · ${target.name}`,
          body: "El instructor confirmó tus requisitos. Tu certificado ya está disponible.",
          timeAgo: "Ahora mismo",
          read: false,
          targetScreen: "certificates",
        },
        ...prev,
      ]);
    }
    notify("Especialidad validada por instructor");
  };

  const completedSpecialtiesCount = useMemo(() => {
    const extraValidated = specialties.filter(
      (s) => s.id !== "sp-ecology" && s.validationStatus === "validated",
    ).length;
    return user.completedSpecialtiesBase + extraValidated;
  }, [specialties, user.completedSpecialtiesBase]);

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
  ) => {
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
    setNotifications((prev) => [
      {
        id: `n-post-${Date.now()}`,
        category: "Comunicado",
        title: created.title,
        body: created.body.slice(0, 100),
        timeAgo: "Ahora mismo",
        read: false,
        targetScreen: "community",
      },
      ...prev,
    ]);
    notify("Publicación oficial difundida");
  };

  const recordClubEvaluation = (
    clubId: string,
    evaluation: Omit<ClubEvaluation, "id" | "dateLabel">,
  ) => {
    const now = new Date();
    const nowLabel = `Sábado 17 · ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const newEval: ClubEvaluation = {
      ...evaluation,
      id: `ev-${Date.now()}`,
      dateLabel: nowLabel,
    };
    setRankedClubs((prev) => {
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
    setNotifications((prev) => [
      {
        id: `n-rank-${Date.now()}`,
        category: "Resultado",
        title: `Nueva evaluación · ${clubName}`,
        body: `${evaluation.competition}: ${evaluation.totalScore}/${evaluation.maxScore} pts registrados.`,
        timeAgo: "Ahora mismo",
        read: false,
        targetScreen: "ranking",
      },
      ...prev,
    ]);
    notify(`Ranking actualizado para ${clubName}`);
  };

  const advanceChallenge = (challengeId: string) => {
    setChallenges((prev) =>
      prev.map((ch) => {
        if (ch.id !== challengeId || ch.completed) return ch;
        const nextCurrent = Math.min(ch.target, ch.current + 1);
        const done = nextCurrent >= ch.target;
        if (done) notify(`¡Desafío completado! +${ch.xp} XP`);
        return { ...ch, current: nextCurrent, completed: done };
      }),
    );
  };

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    notify("Todas las notificaciones marcadas como leídas");
  };

  const sendOrganizerAlert = (title: string, body: string, important: boolean) => {
    setNotifications((prev) => [
      {
        id: `n-alert-${Date.now()}`,
        category: important ? "Alerta" : "Comunicado",
        title,
        body,
        timeAgo: "Ahora mismo",
        read: false,
        important,
      },
      ...prev,
    ]);
    notify("Alerta oficial difundida en la simulación");
  };

  const addLostItem = (item: Omit<LostItem, "id" | "reportedAt">) => {
    setLostItems((prev) => [{ ...item, id: `li-${Date.now()}`, reportedAt: "Ahora mismo" }, ...prev]);
    notify("Reporte publicado en Objetos Perdidos");
  };

  const redeemMeal = (mealId: string) => {
    const target = meals.find((m) => m.id === mealId);
    if (!target) return;
    if (target.redeemed) {
      notify("Este turno ya fue entregado");
      return;
    }
    const now = new Date();
    const nowTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    setMeals((prev) =>
      prev.map((m) =>
        m.id === mealId ? { ...m, redeemed: true, redeemedAt: `Sáb 17 · ${nowTime}` } : m,
      ),
    );
    notify(`Entrega simulada registrada: ${target.type}`);
  };

  const isClubLeader =
    role === "organizer" ||
    ["Director", "Director Asociado", "Consejero", "Instructor", "Secretario"].includes(
      user.position,
    );

  const addClubCampPhoto = (
    campSiteId: string,
    photo: Omit<ClubCampPhoto, "id" | "authorName" | "authorRole" | "uploadedAt">,
    updatedReferenceNote?: string,
  ) => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const newPhoto: ClubCampPhoto = {
      ...photo,
      id: `cph-${Date.now()}`,
      authorName: user.fullName,
      authorRole: role === "organizer" ? "Organizador" : user.position,
      uploadedAt: `Hoy · ${hhmm}`,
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
    notify("Foto del campamento publicada en el mapa");
  };

  const updateClubCampReference = (
    campSiteId: string,
    referenceNote: string,
    parcelCode?: string,
  ) => {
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
    notify("Ubicación del club actualizada");
  };

  const addClubMealEntry = (entry: Omit<ClubMealEntry, "id">) => {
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
    notify(`Menú de ${entry.type.toLowerCase()} guardado para tu club`);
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

  const loginDemo = () => {
    setUser(demoUserProfile);
    setIsAuthenticated(true);
    setRoleState("participant");
    setScreen("home");
    setTab("home");
    notify("Bienvenido a la cuenta demostrativa, Daniel");
  };

  const completeAuth = (profile: UserProfile) => {
    setUser(profile);
    setIsAuthenticated(true);
    setRoleState("participant");
    setScreen("home");
    setTab("home");
    notify(`Perfil confirmado · ¡Bienvenido, ${profile.firstName}!`);
  };

  const logout = () => {
    setIsAuthenticated(false);
    setScreen("home");
    setTab("home");
    setHistory([]);
    notify("Sesión cerrada correctamente");
  };

  const resetDemoData = () => {
    storageService.clearAll();
    setUser(demoUserProfile);
    setActivities(initialActivities);
    setFavorites([204, 205, 207]);
    setReminders([205, 207]);
    setSpecialties(initialSpecialties);
    setPosts(initialPosts);
    setRankedClubs(initialRankedClubs);
    setBadges(initialBadges);
    setChallenges(initialChallenges);
    setNotifications(initialNotifications);
    setLostItems(initialLostItems);
    setMeals(initialMeals);
    setClubCampSites(initialClubCampSites);
    setClubMenus(initialClubMenus);
    setDevotionalCompleted(false);
    setPrayers(initialPrayers);
    setCertificates(initialCertificates);
    setRoster(initialRoster);
    setOfflineMode(false);
    notify("Datos demostrativos restaurados");
  };

  const theme = dark ? darkPalette : lightPalette;

  const value = useMemo<AppStateValue>(
    () => ({
      hydrated,
      theme,
      isAuthenticated,
      user,
      loginDemo,
      completeAuth,
      logout,
      screen,
      tab,
      selectedMapLocationId,
      navigate,
      goBack,
      openOnMap,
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
              ? "Modo offline simulado · Agenda, mapa y credencial activos"
              : "Conexión restaurada",
          );
          return next;
        });
      },
      toast,
      notify,
      unlockedBadgeToast,
      dismissUnlockedBadge: () => setUnlockedBadgeToast(null),
      countdownPreviewMode,
      toggleCountdownPreview: () => setCountdownPreviewMode((v) => !v),
      setCredentialStatus: (status) => {
        setUser((prev) => ({ ...prev, credentialStatus: status }));
        notify(`Estado de credencial: ${status}`);
      },
      activities,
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
      validateAttendanceForParticipant,
      updateActivitySchedule,
      specialties,
      toggleSpecialtyRequirement,
      toggleSpecialtyEnrollment,
      validateSpecialtyByOrganizer,
      completedSpecialtiesCount,
      posts,
      toggleLikePost,
      toggleSavePost,
      addCommentToPost,
      publishOfficialPost,
      rankedClubs,
      recordClubEvaluation,
      badges,
      challenges,
      advanceChallenge,
      notifications,
      unreadNotificationsCount,
      markNotificationRead,
      markAllNotificationsRead,
      sendOrganizerAlert,
      lostItems,
      addLostItem,
      meals,
      redeemMeal,
      clubCampSites,
      isClubLeader,
      addClubCampPhoto,
      updateClubCampReference,
      clubMenus,
      addClubMealEntry,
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
      resetDemoData,
    }),
    [
      hydrated,
      theme,
      isAuthenticated,
      user,
      screen,
      tab,
      selectedMapLocationId,
      role,
      dark,
      offlineMode,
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
      posts,
      rankedClubs,
      badges,
      challenges,
      notifications,
      unreadNotificationsCount,
      lostItems,
      meals,
      clubCampSites,
      isClubLeader,
      clubMenus,
      devotionalCompleted,
      prayers,
      certificates,
      roster,
      history,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState must be used inside AppStateProvider");
  return ctx;
}
