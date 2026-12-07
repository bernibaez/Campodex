import type { Screen, UserProfile, UserRole } from "../types";

/**
 * Permisos granulares de Campodex (principio de mínimo privilegio y denegación por defecto).
 */
export type Permission =
  // Camporees
  | "camporees.read"
  | "camporees.create"
  | "camporees.update"
  | "camporees.publish"
  // Eventos y agenda
  | "events.read"
  | "events.create"
  | "events.update"
  | "events.delete"
  // Asistencia y escáner
  | "attendance.scan"
  | "attendance.scan_club"
  | "attendance.read_own"
  | "attendance.read_club"
  | "attendance.read_event"
  | "attendance.export"
  // Clubes y miembros
  | "clubs.read_own"
  | "clubs.manage_own"
  | "clubs.manage_all"
  | "clubs.upload_camp_photos"
  | "clubs.manage_menu"
  | "clubs.create"
  | "members.manage"
  | "meetings.manage"
  | "roles.assign_director"
  // Inscripciones
  | "registrations.submit"
  | "registrations.approve"
  | "registrations.read_club"
  | "registrations.read_event"
  // Competencias y evaluaciones
  | "scores.read"
  | "scores.evaluate"
  | "scores.publish"
  | "scores.request_review"
  // Especialidades y Carpeta Guía Mayor
  | "specialties.read"
  | "specialties.enroll"
  | "specialties.create"
  | "specialties.validate"
  | "specialties.award"
  | "master_guide.read_own"
  | "master_guide.submit_evidence"
  | "master_guide.review_club"
  | "master_guide.approve"
  // Certificados
  | "certificates.read_own"
  | "certificates.issue"
  // Comunicaciones y anuncios
  | "announcements.read"
  | "announcements.publish_club"
  | "announcements.publish_event"
  | "alerts.publish_official"
  // Mapa
  | "map.read"
  | "map.manage"
  // Emergencias y datos protegidos
  | "emergencies.report"
  | "emergencies.manage"
  | "emergencies.view_medical"
  // Reportes y auditoría
  | "reports.read_club"
  | "reports.read_event"
  | "reports.export"
  | "audit.read";

export interface ResourceScope {
  camporeeId?: string;
  associationId?: string;
  clubId?: string;
  ownerUserId?: string;
}

export interface AuthorizationContext {
  userId: string;
  role: UserRole;
  clubId: string;
  associationId: string;
  camporeeIds: string[];
  assignedAssociationIds?: string[];
  canViewMedicalData?: boolean;
  accountStatus: "active" | "suspended" | "pending";
}

export const ROLE_LABELS: Record<UserRole, string> = {
  organizer: "Organizador",
  club_director: "Director de club",
  camper: "Acampante",
};

/**
 * Matriz central de permisos por rol (denegación por defecto).
 */
export const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<Permission>> = {
  organizer: new Set<Permission>([
    "camporees.read",
    "camporees.create",
    "camporees.update",
    "camporees.publish",
    "events.read",
    "events.create",
    "events.update",
    "events.delete",
    "attendance.scan",
    "attendance.read_event",
    "attendance.export",
    "clubs.manage_all",
    "clubs.create",
    "roles.assign_director",
    "clubs.upload_camp_photos",
    "registrations.approve",
    "registrations.read_event",
    "scores.read",
    "scores.evaluate",
    "scores.publish",
    "specialties.read",
    "specialties.create",
    "specialties.validate",
    "specialties.award",
    "master_guide.approve",
    "certificates.issue",
    "announcements.read",
    "announcements.publish_event",
    "alerts.publish_official",
    "map.read",
    "map.manage",
    "emergencies.report",
    "emergencies.manage",
    "reports.read_event",
    "reports.export",
    "audit.read",
  ]),

  club_director: new Set<Permission>([
    "camporees.read",
    "events.read",
    "attendance.scan_club",
    "attendance.read_club",
    "meetings.manage",
    "members.manage",
    "clubs.read_own",
    "clubs.manage_own",
    "clubs.upload_camp_photos",
    "clubs.manage_menu",
    "registrations.submit",
    "registrations.read_club",
    "scores.read",
    "scores.request_review",
    "specialties.read",
    "specialties.enroll",
    "specialties.award",
    "master_guide.review_club",
    "master_guide.approve",
    "announcements.read",
    "announcements.publish_club",
    "map.read",
    "emergencies.report",
    "reports.read_club",
    // El director también es acampante: todo lo del acampante para sí mismo.
    "attendance.read_own",
    "master_guide.read_own",
    "master_guide.submit_evidence",
    "certificates.read_own",
  ]),

  camper: new Set<Permission>([
    "camporees.read",
    "events.read",
    "attendance.read_own",
    "clubs.read_own",
    "scores.read",
    "specialties.read",
    "specialties.enroll",
    "master_guide.read_own",
    "master_guide.submit_evidence",
    "certificates.read_own",
    "announcements.read",
    "map.read",
    "emergencies.report",
  ]),
};

/**
 * Permisos requeridos por pantalla protegida.
 */
export const SCREEN_ACCESS_POLICY: Partial<
  Record<Screen, { roles?: UserRole[]; permission?: Permission }>
> = {
  organizer: { roles: ["organizer"] },
  "org-events": { roles: ["organizer"], permission: "events.create" },
  "org-manage": { roles: ["organizer"], permission: "camporees.update" },
  "organizer-roster": { roles: ["organizer"], permission: "clubs.manage_all" },
  "organizer-content": { roles: ["organizer"], permission: "announcements.publish_event" },
  "organizer-eval": { roles: ["organizer"], permission: "scores.evaluate" },
  scanner: { roles: ["organizer", "club_director"] },
  director: { roles: ["club_director"] },
  "director-club": { roles: ["club_director"], permission: "clubs.manage_own" },
  "director-manage": { roles: ["club_director"], permission: "clubs.manage_own" },
  "club-requests": { roles: ["club_director", "organizer"] },
  "camporee-roster": { roles: ["club_director"], permission: "clubs.manage_own" },
  "master-guide": { roles: ["camper", "club_director", "organizer"] },
  "org-clubs": { roles: ["organizer"], permission: "clubs.create" },
  "honor-award": { roles: ["organizer", "club_director"], permission: "specialties.award" },
};

export function createAuthContext(user: UserProfile, role: UserRole): AuthorizationContext {
  return {
    userId: user.id,
    role,
    clubId: user.clubId,
    associationId: user.associationId,
    camporeeIds: user.camporeeIds || ["cc-firmes-2027"],
    assignedAssociationIds: user.assignedAssociationIds,
    canViewMedicalData: Boolean(user.canViewMedicalData),
    accountStatus: user.accountStatus || "active",
  };
}

/**
 * Evalúa si un usuario tiene un permiso específico sobre un recurso concreto.
 * Aplica denegación por defecto, aislamiento por club/camporee/asociación
 * y protección especial para datos médicos y auto-aprobación.
 */
export function hasPermission(
  ctx: AuthorizationContext | null | undefined,
  permission: Permission,
  scope?: ResourceScope,
): boolean {
  if (!ctx || ctx.accountStatus !== "active") {
    return false;
  }

  // Datos médicos requieren permiso explícito asignado al perfil (no automático)
  if (permission === "emergencies.view_medical") {
    return ctx.role === "organizer" && Boolean(ctx.canViewMedicalData);
  }

  // Nadie se aprueba especialidades a sí mismo (ni director ni organizador).
  if (permission === "specialties.award" && scope?.ownerUserId && scope.ownerUserId === ctx.userId) {
    return false;
  }

  const basePermissions = ROLE_PERMISSIONS[ctx.role];
  if (!basePermissions || !basePermissions.has(permission)) {
    return false;
  }

  // Validaciones de alcance por rol
  if (ctx.role === "organizer") {
    if (scope?.camporeeId && !ctx.camporeeIds.includes(scope.camporeeId)) {
      return false;
    }
    if (
      scope?.associationId &&
      ctx.assignedAssociationIds &&
      ctx.assignedAssociationIds.length > 0 &&
      !ctx.assignedAssociationIds.includes(scope.associationId)
    ) {
      return false;
    }
    return true;
  }

  if (ctx.role === "club_director") {
    // Un director NUNCA puede administrar, aprobar ni ver datos internos de otro club
    if (scope?.clubId && scope.clubId !== ctx.clubId) {
      return false;
    }
    // No puede auto-aprobar sus propios requisitos si ownerUserId === ctx.userId
    if (
      (permission === "master_guide.approve" || permission === "specialties.validate") &&
      scope?.ownerUserId &&
      scope.ownerUserId === ctx.userId
    ) {
      return false;
    }
    return true;
  }

  if (ctx.role === "camper") {
    // Un acampante solo accede a sus propios recursos personales y a lectura de su propio club
    if (scope?.ownerUserId && scope.ownerUserId !== ctx.userId) {
      return false;
    }
    if (scope?.clubId && scope.clubId !== ctx.clubId) {
      return false;
    }
    return true;
  }

  return false;
}

export function canAccessScreen(
  ctx: AuthorizationContext | null | undefined,
  screen: Screen,
): boolean {
  if (!ctx || ctx.accountStatus !== "active") return false;
  const policy = SCREEN_ACCESS_POLICY[screen];
  if (!policy) return true;
  if (policy.roles && !policy.roles.includes(ctx.role)) return false;
  if (policy.permission && !hasPermission(ctx, policy.permission)) return false;
  return true;
}

export function getDefaultHomeForRole(role: UserRole): Screen {
  if (role === "organizer") return "organizer";
  // El director entra al Inicio del acampante (con su tarjeta de director arriba).
  return "home";
}
