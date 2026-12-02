import {
  canAccessScreen,
  hasPermission,
  type AuthorizationContext,
} from "./permissions";

function assertEqual<T>(actual: T, expected: T, label?: string) {
  if (actual !== expected) {
    throw new Error(`${label || "Assertion failed"}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

const organizerCtx: AuthorizationContext = {
  userId: "usr-carlos-0001",
  role: "organizer",
  clubId: "cl-staff",
  associationId: "a-acd",
  camporeeIds: ["cc-firmes-2027"],
  assignedAssociationIds: ["a-acd", "a-and", "a-asd", "a-mnd"],
  canViewMedicalData: true,
  accountStatus: "active",
};

const organizerNoMedicalCtx: AuthorizationContext = {
  ...organizerCtx,
  canViewMedicalData: false,
};

const directorCtx: AuthorizationContext = {
  userId: "usr-josue-0115",
  role: "club_director",
  clubId: "cl-leones",
  associationId: "a-acd",
  camporeeIds: ["cc-firmes-2027"],
  canViewMedicalData: false,
  accountStatus: "active",
};

const camperCtx: AuthorizationContext = {
  userId: "usr-daniel-0842",
  role: "camper",
  clubId: "cl-leones",
  associationId: "a-acd",
  camporeeIds: ["cc-firmes-2027"],
  canViewMedicalData: false,
  accountStatus: "active",
};

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  PASS: ${name}`);
}

console.log("Ejecutando pruebas de autorización RBAC de Campodex...");

// 1. Organizador — acceso autorizado y límites de alcance
test("Organizador puede crear eventos y aprobar inscripciones en su camporee asignado", () => {
  assertEqual(hasPermission(organizerCtx, "events.create", { camporeeId: "cc-firmes-2027" }), true);
  assertEqual(hasPermission(organizerCtx, "registrations.approve", { camporeeId: "cc-firmes-2027" }), true);
  assertEqual(hasPermission(organizerCtx, "scores.evaluate", { camporeeId: "cc-firmes-2027" }), true);
  assertEqual(canAccessScreen(organizerCtx, "organizer"), true);
  assertEqual(canAccessScreen(organizerCtx, "org-manage"), true);
});

test("Organizador NO puede acceder a camporees ni asociaciones fuera de su alcance", () => {
  assertEqual(hasPermission(organizerCtx, "events.create", { camporeeId: "cc-otro-evento-2028" }), false);
  assertEqual(hasPermission(organizerCtx, "clubs.manage_all", { associationId: "a-epr" }), false);
});

test("Organizador sin permiso médico explícito NO puede ver información médica", () => {
  assertEqual(hasPermission(organizerCtx, "emergencies.view_medical"), true);
  assertEqual(hasPermission(organizerNoMedicalCtx, "emergencies.view_medical"), false);
});

// 2. Director de club — aislamiento estricto de club
test("Director puede gestionar su propio club, menú, fotos e inscripciones", () => {
  assertEqual(hasPermission(directorCtx, "clubs.manage_own", { clubId: "cl-leones" }), true);
  assertEqual(hasPermission(directorCtx, "clubs.manage_menu", { clubId: "cl-leones" }), true);
  assertEqual(hasPermission(directorCtx, "registrations.submit", { clubId: "cl-leones" }), true);
  assertEqual(hasPermission(directorCtx, "announcements.publish_club", { clubId: "cl-leones" }), true);
  assertEqual(hasPermission(directorCtx, "specialties.enroll"), true);
  assertEqual(hasPermission(directorCtx, "specialties.create", { camporeeId: "cc-firmes-2027" }), false);
  assertEqual(canAccessScreen(directorCtx, "specialties"), true);
  assertEqual(canAccessScreen(directorCtx, "director"), true);
  assertEqual(canAccessScreen(directorCtx, "director-club"), true);
});

test("Director NO puede administrar otros clubes ni acceder a pantallas de Organizador", () => {
  assertEqual(hasPermission(directorCtx, "clubs.manage_own", { clubId: "cl-aguilas" }), false);
  assertEqual(hasPermission(directorCtx, "clubs.manage_menu", { clubId: "cl-centinelas" }), false);
  assertEqual(hasPermission(directorCtx, "registrations.approve", { camporeeId: "cc-firmes-2027" }), false);
  assertEqual(hasPermission(directorCtx, "scores.evaluate", { camporeeId: "cc-firmes-2027" }), false);
  assertEqual(canAccessScreen(directorCtx, "organizer"), false);
  assertEqual(canAccessScreen(directorCtx, "org-manage"), false);
  assertEqual(canAccessScreen(directorCtx, "organizer-eval"), false);
});

test("Director puede aprobar requisitos de miembros de su club, pero NO auto-aprobarse", () => {
  assertEqual(
    hasPermission(directorCtx, "master_guide.approve", {
      clubId: "cl-leones",
      ownerUserId: "usr-daniel-0842",
    }),
    true,
  );
  assertEqual(
    hasPermission(directorCtx, "master_guide.approve", {
      clubId: "cl-leones",
      ownerUserId: directorCtx.userId,
    }),
    false,
  );
});

// 3. Acampante — mínimo privilegio y cero modificaciones privilegiadas
test("Acampante puede inscribirse en especialidades, enviar evidencias y leer su propia asistencia", () => {
  assertEqual(hasPermission(camperCtx, "specialties.enroll"), true);
  assertEqual(hasPermission(camperCtx, "master_guide.submit_evidence", { ownerUserId: camperCtx.userId }), true);
  assertEqual(hasPermission(camperCtx, "attendance.read_own", { ownerUserId: camperCtx.userId }), true);
  assertEqual(canAccessScreen(camperCtx, "home"), true);
  assertEqual(canAccessScreen(camperCtx, "master-guide"), true);
});

test("Acampante NO puede aprobar sus propios requisitos, editar puntuaciones ni acceder a rutas administrativas", () => {
  assertEqual(hasPermission(camperCtx, "master_guide.approve", { ownerUserId: camperCtx.userId }), false);
  assertEqual(hasPermission(camperCtx, "specialties.validate"), false);
  assertEqual(hasPermission(camperCtx, "scores.evaluate"), false);
  assertEqual(hasPermission(camperCtx, "clubs.manage_own", { clubId: "cl-leones" }), false);
  assertEqual(hasPermission(camperCtx, "attendance.scan"), false);
  assertEqual(canAccessScreen(camperCtx, "organizer"), false);
  assertEqual(canAccessScreen(camperCtx, "director"), false);
  assertEqual(canAccessScreen(camperCtx, "scanner"), false);
});

test("Cuenta suspendida recibe denegación por defecto en todos los permisos", () => {
  const suspendedCtx = { ...organizerCtx, accountStatus: "suspended" as const };
  assertEqual(hasPermission(suspendedCtx, "events.read"), false);
  assertEqual(canAccessScreen(suspendedCtx, "home"), false);
});

test("Especialidades: solo director (su club) u organizador aprueban, y nunca a sí mismos", () => {
  assertEqual(hasPermission(camperCtx, "specialties.award"), false, "acampante no aprueba");
  assertEqual(hasPermission(directorCtx, "specialties.award", { clubId: directorCtx.clubId, ownerUserId: "otro" }), true, "director su club");
  assertEqual(hasPermission(directorCtx, "specialties.award", { clubId: "cl-otro-club", ownerUserId: "otro" }), false, "director otro club");
  assertEqual(hasPermission(directorCtx, "specialties.award", { ownerUserId: directorCtx.userId }), false, "director a sí mismo");
  assertEqual(hasPermission(organizerCtx, "specialties.award", { ownerUserId: "otro" }), true, "organizador");
  assertEqual(hasPermission(organizerCtx, "specialties.award", { ownerUserId: organizerCtx.userId }), false, "organizador a sí mismo");
});

test("Solo el organizador crea clubes, nombra directores y publica alertas oficiales", () => {
  for (const p of ["clubs.create", "roles.assign_director", "alerts.publish_official"] as const) {
    assertEqual(hasPermission(organizerCtx, p), true, `organizador ${p}`);
    assertEqual(hasPermission(directorCtx, p), false, `director ${p}`);
    assertEqual(hasPermission(camperCtx, p), false, `acampante ${p}`);
  }
});

test("El director gestiona asistencia, reuniones y miembros solo de su club", () => {
  for (const p of ["meetings.manage", "members.manage", "attendance.scan_club"] as const) {
    assertEqual(hasPermission(directorCtx, p, { clubId: directorCtx.clubId }), true, `director ${p}`);
    assertEqual(hasPermission(directorCtx, p, { clubId: "cl-otro-club" }), false, `director ${p} otro club`);
    assertEqual(hasPermission(camperCtx, p), false, `acampante ${p}`);
  }
});

console.log(`\nTodas las pruebas RBAC pasaron (${passed}/${passed}).`);
