import type { LucideIcon } from "lucide-react-native";

export type Tab = "home" | "agenda" | "map" | "explore" | "profile";

export type Screen =
  | Tab
  | "credential"
  | "notifications"
  | "attendance"
  | "specialties"
  | "ranking"
  | "passport"
  | "community"
  | "club"
  | "emergency"
  | "lost"
  | "food"
  | "certificates"
  | "devotional"
  | "organizer"
  | "scanner"
  | "organizer-roster"
  | "organizer-content"
  | "organizer-eval"
  | "settings";

export type UserRole = "participant" | "organizer";
export type MemberCategory = "Aventurero" | "Conquistador" | "Guía Mayor";
export type ClubPosition =
  | "Miembro"
  | "Capitán de Unidad"
  | "Secretario"
  | "Consejero"
  | "Instructor"
  | "Director Asociado"
  | "Director";
export type CredentialStatus = "active" | "pending" | "expired" | "unregistered";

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
}

export interface UserProfile {
  id: string;
  uniqueCode: string;
  fullName: string;
  firstName: string;
  email: string;
  avatarInitials: string;
  category: MemberCategory;
  position: ClubPosition;
  unionId: string;
  unionName: string;
  associationId: string;
  associationName: string;
  districtId: string;
  districtName: string;
  churchId: string;
  churchName: string;
  clubId: string;
  clubName: string;
  credentialStatus: CredentialStatus;
  completedSpecialtiesBase: number;
  isDemoAccount: boolean;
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
  requirements: string[];
  materials: string[];
  status: ActivityStatus;
  attendanceStatus: AttendanceStatus;
  attendedAt?: string;
  scheduleChanged?: boolean;
  scheduleChangeNote?: string;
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
}

export interface SpecialtyEnrollment {
  fullName: string;
  club: string;
  zone: string;
  enrolledAt: string;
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
  materials: string[];
  requirements: SpecialtyRequirement[];
  enrollment?: SpecialtyEnrollment;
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
  club: string;
  category: MemberCategory;
  role: ClubPosition;
  checkedIn: boolean;
  checkedInAt?: string;
}

export interface FeatureCardItem {
  screen: Screen;
  title: string;
  description: string;
  icon: LucideIcon;
  tone?: "danger" | "default";
  badge?: string;
}
