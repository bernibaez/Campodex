// Comprueba que la app puede hablar con tu base de datos de Supabase.
// Uso:  npm run db:check
// Lee .env (EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY) y consulta las tablas públicas.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const ok = (m) => console.log(`  ✔ ${m}`);
const bad = (m) => console.log(`  ✘ ${m}`);
let failures = 0;

console.log("\nCampoDex · verificación de la base de datos\n");

// 1. Archivo .env
const envPath = path.join(root, ".env");
if (!fs.existsSync(envPath)) {
  bad("No existe el archivo .env. Copia .env.example como .env y pega tus claves (ver docs/04-configurar-base-de-datos.md).");
  process.exit(1);
}
const env = Object.fromEntries(
  fs
    .readFileSync(envPath, "utf8")
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.trim().startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    }),
);
const url = (env.EXPO_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
const key = env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) {
  bad(`EXPO_PUBLIC_SUPABASE_URL no parece válida: "${url || "(vacía)"}". Debe ser https://TU-PROYECTO.supabase.co`);
  failures++;
} else ok(`URL del proyecto: ${url}`);
if (key.length < 20 || key.includes("tu-clave")) {
  bad("EXPO_PUBLIC_SUPABASE_ANON_KEY está vacía o es el texto de ejemplo.");
  failures++;
} else if (/service_role|sb_secret_/.test(key) || (key.startsWith("eyJ") && atob(key.split(".")[1] ?? "").includes("service_role"))) {
  bad("¡Pegaste la clave SECRETA (service_role)! Usa la clave anon / publishable. Cámbiala ya en .env.");
  process.exit(1);
} else ok("Clave pública (anon/publishable) presente");
if (failures) process.exit(1);

const headers = { apikey: key, Authorization: `Bearer ${key}` };
async function count(table) {
  let r;
  // Reintenta si falla la conexión (no si el servidor responde con un error).
  for (let attempt = 1; ; attempt++) {
    try {
      r = await fetch(`${url}/rest/v1/${table}?select=*&limit=1`, {
        headers: { ...headers, Prefer: "count=exact" },
      });
      break;
    } catch (e) {
      if (attempt >= 5) throw new Error(`sin conexión con Supabase (${e.message}). Revisa tu internet`);
      await new Promise((res) => setTimeout(res, 1000 * attempt));
    }
  }
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 160)}`);
  return Number((r.headers.get("content-range") ?? "*/0").split("/")[1]);
}

// 2. Tablas y datos
const expected = {
  associations: 6,
  zones: 30,
  churches: 1000,
  camporees: 30,
  camporee_songs: 60,
  legal_documents: 2,
  roles: 3,
  events: 0,
  honor_masters: 17,
  honors: 809,
};
for (const [table, min] of Object.entries(expected)) {
  try {
    const n = await count(table);
    if (n >= min) ok(min === 0 ? `${table}: tabla instalada (${n} filas)` : `${table}: ${n} filas`);
    else {
      bad(
        table === "honors"
          ? `honors: solo ${n} especialidades (se esperaban ${min}). Ejecuta TODAS las partes de supabase/especialidades/ (parte-1.sql, parte-2.sql…).`
          : `${table}: solo ${n} filas (se esperaban al menos ${min}). ¿Ejecutaste supabase/setup.sql completo?`,
      );
      failures++;
    }
  } catch (e) {
    bad(`${table}: no se pudo leer (${e.message}). Ejecuta supabase/setup.sql en el SQL Editor.`);
    failures++;
  }
}

// 3. Funciones
try {
  const r = await fetch(`${url}/rest/v1/rpc/delete_my_account`, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: "{}" });
  // Sin sesión debe fallar por permisos (401/403) o por "No autenticado": eso confirma que existe y está protegida.
  if (r.status === 404) {
    bad("Falta la función delete_my_account. Vuelve a ejecutar supabase/setup.sql.");
    failures++;
  } else ok("Función para eliminar cuenta instalada y protegida");
} catch (e) {
  bad(`No se pudo comprobar delete_my_account: ${e.message}`);
  failures++;
}

// 4. Ajustes de autenticación
try {
  const r = await fetch(`${url}/auth/v1/settings`, { headers });
  const s = await r.json();
  if (s.external?.email === false) {
    bad("El inicio de sesión con correo está desactivado (Authentication → Sign In / Providers → Email).");
    failures++;
  } else ok("Inicio de sesión con correo y contraseña activo");
  console.log(
    s.mailer_autoconfirm
      ? "  ℹ Confirmación de correo DESACTIVADA: las cuentas entran directo al registrarse (bien para pruebas)."
      : "  ℹ Confirmación de correo ACTIVADA: tras registrarse, cada persona debe abrir el enlace que le llega por correo.",
  );
  if (s.disable_signup) {
    bad("Los registros nuevos están desactivados en Supabase (Authentication → Sign In / Providers → Allow new users to sign up).");
    failures++;
  }
} catch (e) {
  bad(`No se pudieron leer los ajustes de autenticación: ${e.message}`);
  failures++;
}

console.log(failures ? `\n${failures} problema(s). Revisa docs/04-configurar-base-de-datos.md\n` : "\nTodo listo: la app ya puede registrar cuentas. Reinicia Expo con  npx expo start -c\n");
process.exit(failures ? 1 : 0);
