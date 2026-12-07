import type { LucideIcon } from "lucide-react-native";

/** Exactamente tres roles principales de Campodex */
export type UserRole = "organizer" | "club_director" | "camper";

export type Tab =
  | "home"
  | "agenda"
  | "map"
  | "explore"
  | "social"
  | "profile"
  | "org-events"
  | "scanner"
  | "org-manage"
  | "director-club"
  | "director-manage";

export type Screen =
  | Tab
  | "credential"
  | "notifications"
  | "attendance"
  | "specialties"
  | "ranking"
  | "passport"
  | "master-guide"
  | "community"
  | "club"
  | "emergency"
  | "lost"
  | "food"
  | "certificates"
  | "devotional"
  | "organizer"
  | "organizer-roster"
  | "organizer-content"
  | "organizer-eval"
  | "settings"
  | "camporees"
  | "camporee"
  | "about"
  | "terms"
  | "privacy"
  | "director"
  | "account-types"
  | "org-clubs"
  | "honor-award"
  | "specialty-workshops"
  | "person"
  | "chat"
  | "ranks"
  | "class-card"
  | "club-requests"
  | "camporee-roster";

export type MemberCategory = "Aventurero" | "Conquistador" | "Guía Mayor";
export type ClubPosition =
  | "Miembro"
  | "Capitán de Unidad"
  | "Secretario"
  | "Consejero"
  | "Instructor"
  | "Director Asociado"
  | "Director"
  | "Coordinador General";
export type CredentialStatus =
  | "active"
  | "pending"
  | "expired"
  | "unregistered"
  /** No pertenece a ningún club. */
  | "no_club"
  /** Cuenta suspendida o marcada inactiva por el director. */
  | "inactive"
  /** El director rechazó su solicitud. */
  | "rejected";
export type AccountStatus = "active" | "suspended" | "pending";
export type VerificationStatus = "verified" | "pending" | "unverified";

export interface UnionOrg {
  id: string;
  name: string;
  country: string;
}

export interface AssociationOrg {
  id: string;
  unionId: string;
  name: string;
  shortName: string;
}

export interface DistrictOrg {
  id: string;
  associationId: string;
  name: string;
}

export interface ChurchOrg {
  id: string;
  districtId: string;
  name: string;
}

export interface ClubOrg {
  id: string;
  churchId: string;
  districtId: string;
  associationId: string;
  name: string;
  motto: string;
  director: string;
  foundedYear: number;
  memberCount: number;
  presentCount: number;
  color: string;
  category?: MemberCategory | "Mixto";
}

export interface UserProfile {
  id: string;
  uniqueCode: string;
  fullName: string;
  firstName: string;
  email: string;
  avatarInitials: string;
  photoUrl?: string;
  role: UserRole;
  category: MemberCategory;
  position: ClubPosition;
  unionId: string;
  unionName: string;
  associationId: string;
  associationName: string;
  zoneName: string;
  districtId: string;
  districtName: string;
  churchId: string;
  churchName: string;
  clubId: string;
  clubName: string;
  clubCategory: MemberCategory | "Mixto";
  camporeeIds: string[];
  assignedAssociationIds?: string[];
  canViewMedicalData?: boolean;
  accountStatus: AccountStatus;
  verificationStatus: VerificationStatus;
  credentialStatus: CredentialStatus;
  /** Cuenta creada por un organizador con contraseña temporal: debe cambiarla al entrar. */
  mustChangePassword?: boolean;
  completedSpecialtiesBase: number;
  isDemoAccount: boolean;
  /** Datos que vienen de la base de datos (cuentas reales). */
  birthDate?: string; // AAAA-MM-DD
  zoneId?: string;
  clubType?: ClubType;
}

export type ClubType = "Aventureros" | "Conquistadores" | "Guías Mayores";

/** Catálogo que vive en Supabase. */
export interface DbAssociation {
  id: string;
  code: string;
  name: string;
  territory: string | null;
  camporee_notes: string | null;
  has_catalog: boolean;
  website?: string | null;
  instagram_url?: string | null;
}
export interface DbZone {
  id: string;
  association_id: string;
  name: string;
}
export interface DbChurch {
  id: string;
  name: string;
  zone_id: string;
  district: { name: string; is_advanced: boolean } | null;
}
export interface DbClub {
  id: string;
  name: string;
  club_type: ClubType;
  verified: boolean;
  zone_id: string | null;
  church: { id: string; name: string } | null;
}
export interface Camporee {
  id: string;
  association_id: string | null; // null = nacional / interamericano
  title: string;
  theme: string | null;
  club_type: string | null;
  scope: "Asociación" | "Nacional" | "Interamericano" | string;
  start_date: string; // AAAA-MM-DD
  end_date: string | null;
  date_precision: "day" | "month" | "year";
  venue: string | null;
  city: string | null;
  campers: number | null;
  campers_note: string | null;
  clubs: number | null;
  baptisms: number | null;
  highlights: string | null;
  album_url: string | null;
  album_kind: "event" | "general" | "video" | null;
  source_url: string | null;
  source_name: string | null;
  cover_url: string | null;
  gallery: string[];
}

export interface CamporeeSong {
  id: string;
  camporee_id: string;
  kind: "oficial" | "zona" | "asociacion" | "otra";
  zone_label: string | null;
  association_id: string | null;
  title: string;
  artists: string | null;
  youtube_id: string;
  channel: string | null;
  duration: string | null;
  sort: number;
}

export interface LegalDocument {
  slug: string;
  title: string;
  version: string;
  content: string;
  updated_at: string;
}

export interface CamporeeInfo {
  id: string;
  name: string;
  motto: string;
  country: string;
  location: string;
  union: string;
  association: string;
  datesLabel: string;
  startIso: string;
  currentDay: number;
  totalDays: number;
  participantsCount: number;
  clubsCount: number;
  districtsCount: number;
  associationsCount?: number;
  registrationsOpen?: boolean;
  maxCapacity?: number;
  status?: "active" | "upcoming" | "finished";
  categories?: MemberCategory[];
  regulationsSummary?: string;
  /** false si la asociación no ha anunciado ningún camporee (cuentas reales). */
  announced?: boolean;
}

export type ActivityCategory =
  | "Espiritual"
  | "Deportivo"
  | "Especialidades"
  | "Competencias"
  | "Recreación"
  | "Formación";

export type ActivityStatus = "completed" | "now" | "upcoming";
export type AttendanceStatus = "attended" | "pending" | "absent";

export interface Activity {
  id: number;
  dayId: string;
  dayLabel: string;
  time: string;
  endTime: string;
  title: string;
  description: string;
  category: ActivityCategory;
  place: string;
  locationId: string;
  leader: string;
  capacity?: number;
  requirements: string[];
  materials: string[];
  status: ActivityStatus;
  attendanceStatus: AttendanceStatus;
  attendedAt?: string;
  scheduleChanged?: boolean;
  scheduleChangeNote?: string;
  cancelled?: boolean;
}

export type MapCategory =
  | "Todos"
  | "Eventos"
  | "Clubes"
  | "Salud"
  | "Servicios"
  | "Deportes"
  | "Emergencia";

export interface MapLocation {
  id: string;
  name: string;
  shortLabel: string;
  category: Exclude<MapCategory, "Todos">;
  type:
    | "platform"
    | "clubs"
    | "medical"
    | "restrooms"
    | "dining"
    | "specialties"
    | "sports"
    | "competitions"
    | "hydration"
    | "security"
    | "reception"
    | "exit";
  x: number;
  y: number;
  distanceMeters: number;
  walkMinutes: number;
  hours: string;
  description: string;
  amenities: string[];
  emergency?: boolean;
  restricted?: boolean;
}

export interface ClubCampPhoto {
  id: string;
  imageUri?: string;
  useLocalHero?: boolean;
  caption: string;
  authorName: string;
  authorRole: string;
  uploadedAt: string;
}

export interface ClubCampSite {
  id: string;
  clubId: string;
  clubName: string;
  sector: string;
  parcelCode: string;
  x: number;
  y: number;
  distanceMeters: number;
  walkMinutes: number;
  director: string;
  referenceNote: string;
  kitchenArea: string;
  photos: ClubCampPhoto[];
}

export interface ClubMealEntry {
  id: string;
  clubId: string;
  dayId: string;
  dayLabel: string;
  type: "Desayuno" | "Almuerzo" | "Cena";
  time: string;
  dishes: string[];
  drink: string;
  kitchenLead: string;
  notes?: string;
  allergens: string[];
}

export type SpecialtyCategory =
  | "Naturaleza"
  | "Artes y habilidades manuales"
  | "Actividades recreativas"
  | "Salud y ciencia"
  | "Actividades misioneras"
  | "Vocacionales"
  | "Habilidades domésticas";

export type SpecialtyDifficulty = "Básica" | "Intermedia" | "Avanzada";
export type InstructorValidation = "not_submitted" | "pending" | "validated";

export interface SpecialtyRequirement {
  id: string;
  text: string;
  completed: boolean;
  evidenceNote?: string;
}

export interface SpecialtyEnrollment {
  fullName: string;
  club: string;
  zone: string;
  role?: UserRole;
  enrolledAt: string;
  qrCode: string;
  qrPayload: string;
  attendanceValidated?: boolean;
  attendanceValidatedAt?: string;
  attendanceValidatedBy?: string;
}

export interface Specialty {
  id: string;
  name: string;
  category: SpecialtyCategory;
  difficulty: SpecialtyDifficulty;
  coverImage: string;
  accentColor: string;
  description: string;
  instructor: string;
  schedule: string;
  location: string;
  locationId: string;
  spotsAvailable: number;
  totalSpots: number;
  enrolled: boolean;
  recommended?: boolean;
  validationStatus: InstructorValidation;
  instructorFeedback?: string;
  materials: string[];
  requirements: SpecialtyRequirement[];
  enrollment?: SpecialtyEnrollment;
}

/** Carpeta digital de Guía Mayor */
export type MasterGuideReqStatus = "pending" | "submitted" | "approved" | "changes_requested";

export interface MasterGuideRequirement {
  id: string;
  section: "Prerrequisitos" | "Desarrollo Espiritual" | "Liderazgo" | "Estilo de Vida y Campamento";
  title: string;
  description: string;
  status: MasterGuideReqStatus;
  evidenceText?: string;
  evidencePhotoLabel?: string;
  submittedAt?: string;
  reviewerName?: string;
  reviewerFeedback?: string;
  reviewedAt?: string;
}

export type PostType = "Noticia oficial" | "Comunicado" | "Resultados" | "Galería";

export interface PostComment {
  id: string;
  author: string;
  club: string;
  text: string;
  timeAgo: string;
  moderated: boolean;
}

export interface CommunityPost {
  id: string;
  type: PostType;
  official: boolean;
  featured?: boolean;
  association: string;
  camporee: string;
  clubId?: string;
  audience?: "all" | "club" | "association";
  author: string;
  authorRole: string;
  timeAgo: string;
  title: string;
  body: string;
  image?: string;
  useLocalHero?: boolean;
  gallery?: string[];
  likes: number;
  likedByMe: boolean;
  savedByMe: boolean;
  comments: PostComment[];
}

export interface EvaluationCriterion {
  label: string;
  score: number;
  max: number;
}

export interface ClubEvaluation {
  id: string;
  competition: string;
  dateLabel: string;
  totalScore: number;
  maxScore: number;
  penalty: number;
  penaltyReason?: string;
  evaluator: string;
  observations?: string;
  published?: boolean;
  reviewRequested?: boolean;
  reviewNote?: string;
  criteria: EvaluationCriterion[];
  medal?: "Oro" | "Plata" | "Bronce";
}

export interface RankedClub {
  id: string;
  name: string;
  association: string;
  district: string;
  category: "Conquistadores" | "Guías Mayores" | "General";
  score: number;
  previousRank: number;
  medals: { gold: number; silver: number; bronze: number };
  evaluations: ClubEvaluation[];
}

export interface PassportBadge {
  id: string;
  name: string;
  description: string;
  category: string;
  unlocked: boolean;
  unlockedDate?: string;
  iconName: "compass" | "heart" | "trophy" | "tent" | "award" | "check";
}

export interface DailyChallenge {
  id: string;
  title: string;
  description: string;
  badgeName: string;
  current: number;
  target: number;
  xp: number;
  completed: boolean;
}

export type NotificationCategory =
  | "Horario"
  | "Recordatorio"
  | "Comunicado"
  | "Resultado"
  | "Alerta";

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  timeAgo: string;
  read: boolean;
  targetScreen?: Screen;
  important?: boolean;
  targetRoles?: UserRole[];
  clubId?: string;
}

export interface LostItem {
  id: string;
  status: "found" | "lost";
  title: string;
  category: "Mochilas" | "Documentos" | "Botellas" | "Biblias" | "Accesorios" | "Otros";
  description: string;
  location: string;
  locationId?: string;
  reportedAt: string;
  reporter: string;
  contactPoint: string;
}

export interface MealItem {
  id: string;
  type: "Desayuno" | "Almuerzo" | "Cena";
  time: string;
  hall: string;
  locationId: string;
  menu: string[];
  allergens: string[];
  vegetarianNote: string;
  redeemed: boolean;
  redeemedAt?: string;
}

export interface PrayerRequest {
  id: string;
  text: string;
  createdAt: string;
  answered: boolean;
}

export interface CertificateItem {
  id: string;
  title: string;
  type: "Participación" | "Especialidad";
  camporee: string;
  issuedDate: string;
  verificationId: string;
  status: "Disponible" | "En progreso";
  issuer: string;
  recipient: string;
}

export interface RosterParticipant {
  id: string;
  code: string;
  name: string;
  clubId: string;
  club: string;
  unitName: string;
  category: MemberCategory;
  role: ClubPosition;
  isMinor?: boolean;
  registrationStatus: "approved" | "pending" | "rejected";
  checkedIn: boolean;
  checkedInAt?: string;
  clubMeetingPresent?: boolean;
  credentialStatus?: CredentialStatus;
}

/** Inscripciones de club al camporee (Director solicita -> Organizador aprueba) */
export interface RegistrationRequest {
  id: string;
  camporeeId: string;
  clubId: string;
  clubName: string;
  associationName: string;
  submittedBy: string;
  memberCount: number;
  memberNames: string[];
  documentsReady: boolean;
  paymentStatus: "Verificado" | "Pendiente" | "Exonerado";
  status: "pending" | "approved" | "rejected";
  submittedAt: string;
  reviewedBy?: string;
  notes?: string;
}

/** Reportes de incidentes y emergencias simuladas (Acampante/Director -> Organizador) */
export interface EmergencyReport {
  id: string;
  reporterName: string;
  reporterRole: UserRole;
  clubId: string;
  clubName: string;
  type: "Médica" | "Seguridad" | "Extravío" | "Logística";
  severity: "Alta" | "Media" | "Baja";
  summary: string;
  locationLabel: string;
  locationSharedWithConsent: boolean;
  medicalNotes?: string;
  status: "open" | "in_progress" | "resolved";
  assignedTo?: string;
  createdAt: string;
  updatedAt?: string;
}

/** Anuncios internos del club (Director -> Acampantes de su club) */
export interface ClubAnnouncement {
  id: string;
  clubId: string;
  title: string;
  body: string;
  authorName: string;
  createdAt: string;
  pinned?: boolean;
}

/** Operaciones internas del club (inventario, presupuesto, reuniones) */
export interface ClubEquipmentItem {
  id: string;
  clubId: string;
  name: string;
  quantity: number;
  condition: "Óptimo" | "Revisar" | "Faltante";
  responsible: string;
}

export interface ClubBudgetEntry {
  id: string;
  clubId: string;
  concept: string;
  type: "Ingreso" | "Gasto";
  amount: number;
  dateLabel: string;
}

/** Cola offline y auditoría */
export type SyncStatus = "synced" | "pending" | "rejected";

export interface OfflineOperation {
  id: string;
  action: string;
  payloadSummary: string;
  createdAt: string;
  status: SyncStatus;
  retries: number;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  resource: string;
  timestamp: string;
}

export interface FeatureCardItem {
  screen: Screen;
  title: string;
  description: string;
  icon: LucideIcon;
  tone?: "danger" | "default";
  badge?: string;
}
