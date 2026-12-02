# 4. Configurar la base de datos (Supabase)

Sin base de datos, CampoDex solo funciona con la **cuenta demostrativa**: no se pueden crear cuentas, iniciar sesión, agregar clubes ni eliminar cuentas. Esta guía conecta la app a una base de datos real en unos 10 minutos. Todo es **gratis**.

> **Lo que necesitas:** un correo electrónico y la carpeta del proyecto abierta en tu PC.

> **¿Eres del equipo y la base de datos ya existe?** Salta esta guía. Solo pide el archivo `.env` al responsable y sigue la sección *"Si eres del equipo"* del [README](../README.md). Crear otro proyecto te dejaría con una base de datos distinta y vacía de cuentas.

---

## Paso 1 · Crear el proyecto en Supabase

1. Entra en **https://supabase.com** y pulsa **Start your project**. Regístrate con tu correo o con GitHub.
2. Pulsa **New project** y rellena:
   - **Name:** `campodex`
   - **Database Password:** pulsa **Generate a password** y **guárdala en un lugar seguro** (por ejemplo, tu gestor de contraseñas). La app no la necesita, pero Supabase la puede pedir más adelante.
   - **Region:** `East US (North Virginia)`, la más cercana a República Dominicana.
   - **Plan:** Free.
3. Pulsa **Create new project** y espera 1–2 minutos a que termine de prepararse.

## Paso 2 · Instalar las tablas y los datos

Son dos tandas, porque el SQL Editor de Supabase rechaza archivos muy grandes
(«Query is too large to be run via the SQL Editor»).

**2a. El archivo principal**
1. En el menú de la izquierda abre **SQL Editor** → **New query**.
2. En tu PC, abre el archivo **`supabase/setup.sql`** con el Bloc de notas o VS Code.
3. Selecciona **todo** (`Ctrl + A`), cópialo (`Ctrl + C`) y pégalo en el editor de Supabase (`Ctrl + V`).
4. Pulsa **Run** (o `Ctrl + Enter`). Debe terminar con **Success. No rows returned**.

**2b. Las especialidades JA (6 partes)**
Repite lo mismo con cada archivo de la carpeta **`supabase/especialidades/`**, en orden:
`parte-1.sql`, `parte-2.sql`, … `parte-6.sql`. Para cada uno: **New query** (o borra el editor con `Ctrl + A` → `Supr`), pega, **Run**.

Esto crea:
- Las tablas de cuentas, clubes y catálogo: 6 asociaciones, 30 zonas, 195 distritos y 1.180 iglesias.
- Los 34 camporees con sus 72 canciones, fotos y portadas.
- Los tipos de cuenta, los contactos de cada asociación y las 17 maestrías.
- Las 809 especialidades JA con su descripción y sus requisitos oficiales (las partes).
- Los Términos y Condiciones y la Política de Privacidad.
- Las reglas de seguridad y las funciones para crear clubes, nombrar directores y eliminar cuentas.

> Si Supabase muestra un aviso de **"destructive operation"** o **"RLS"**, pulsa **Run this query** para confirmar. Todos los archivos se pueden ejecutar varias veces: actualizan los datos sin borrar cuentas.

## Paso 3 · Conectar la app (archivo `.env`)

1. En Supabase abre **Project Settings** (el engranaje) → **API Keys**. También lo encuentras en el botón **Connect** de arriba.
2. Copia dos datos:
   - **Project URL**: algo como `https://abcdxyz.supabase.co`.
   - La clave pública: **`anon` `public`** o **Publishable key** (empieza por `sb_publishable_` o por `eyJ`).
3. En la carpeta del proyecto, copia `.env.example` y renombra la copia a **`.env`**. En PowerShell:
   ```powershell
   Copy-Item .env.example .env
   ```
4. Abre `.env` y reemplaza los valores de ejemplo:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://abcdxyz.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=pega-aqui-la-clave-publica
   ```

> ⚠️ **Nunca** pegues la clave **`service_role`** ni la **Secret key**. Esas dan control total de la base de datos. La app solo usa la clave pública, y las reglas de seguridad (RLS) se encargan de que cada usuario solo vea lo suyo. El archivo `.env` no se sube a GitHub (está en `.gitignore`).

## Paso 4 · Ajustes de inicio de sesión (recomendado)

En **Authentication → Sign In / Providers → Email**:

| Ajuste | Para probar | Para publicar |
|---|---|---|
| **Enable Email provider** | Activado | Activado |
| **Confirm email** | **Desactivado**: la cuenta entra directo al registrarse | Activado: la persona debe confirmar su correo |
| **Minimum password length** | 8 | 8 |

### Código para recuperar la contraseña
CampoDex permite recuperar la contraseña **sin salir de la app**: llega un código por correo y se escribe en la app. Para eso, el correo debe incluir el código:

1. Abre **Authentication → Emails** (o *Email Templates*) → **Reset Password**.
2. Cambia el mensaje por algo así y guarda:
   ```html
   <h2>Recupera tu contraseña de CampoDex</h2>
   <p>Tu código es: <strong>{{ .Token }}</strong></p>
   <p>Escríbelo en la app junto con tu nueva contraseña. Si no lo pediste, ignora este correo.</p>
   ```

> El servicio de correo gratuito de Supabase envía **pocos correos por hora** y es solo para pruebas. Antes de publicar la app, configura un servicio de correo propio (SMTP) en **Project Settings → Authentication → SMTP**. Por ejemplo, Resend o Brevo tienen planes gratis.

## Paso 5 · Verificar

En la carpeta del proyecto:
```powershell
npm run db:check
```
Si todo está bien verás una lista de ✔ y el mensaje **"Todo listo"**. Si algo falla, el mensaje dice qué corregir.

Después reinicia Expo para que lea el `.env`:
```powershell
npx expo start -c
```

## Paso 6 · Probar en la app
1. **Registrarme** → llena nombre, correo, contraseña y fecha de nacimiento.
2. Elige asociación → zona → club. Si tu club no aparece: **Mi club no aparece** → agrégalo.
3. Acepta los Términos (y el consentimiento del tutor si eres menor) → **Crear mi cuenta**.
4. En Supabase → **Authentication → Users** verás la cuenta, y en **Table Editor → profiles** su perfil.
5. Prueba **Configuración → Eliminar mi cuenta**: desaparece de las dos tablas.

---

## Problemas comunes

| Mensaje / síntoma | Solución |
|---|---|
| "Modo sin base de datos" en el login | Falta `.env` o Expo no se reinició. Haz el paso 3 y ejecuta `npx expo start -c`. |
| `relation "…" does not exist` | No se ejecutó `setup.sql` completo. Repite el paso 2. |
| `Query is too large to be run via the SQL Editor` | Estás pegando un archivo viejo o demasiado grande. Ejecuta `npm run db:build` y sigue el paso 2 (setup.sql y luego las partes). |
| "Debes confirmar tu correo" | Abre el enlace del correo o desactiva **Confirm email** (paso 4). |
| "Demasiados intentos" | Límite de correos gratis de Supabase. Espera una hora o configura SMTP. |
| No llega el código de recuperación | Revisa la carpeta de spam y que la plantilla tenga `{{ .Token }}` (paso 4). |
| El proyecto dejó de responder | Los proyectos gratis se **pausan tras 7 días sin uso**. Entra en Supabase y pulsa **Restore project**. |

## Actualizar datos más adelante
Si cambias camporees, canciones, zonas o textos legales (ver [06-datos-y-fuentes.md](06-datos-y-fuentes.md)):
```powershell
npm run db:build
```
Esto regenera `supabase/setup.sql` y `supabase/especialidades/parte-*.sql`. Vuelve a pegar `setup.sql` en el SQL Editor (y las partes, si cambiaste especialidades). Las cuentas existentes no se tocan.
