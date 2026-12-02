# CampoDex

App (Expo / React Native) para camporees de Aventureros, Conquistadores y Guías Mayores en República Dominicana.

📚 **Documentación completa: [docs/](docs/README.md)**

## Ejecutar

```bash
npm install
npm start        # QR para Expo Go en el celular
npm run web      # versión navegador
```

Sin base de datos solo funciona la **cuenta demostrativa**.

## Si eres del equipo (la base de datos ya existe)

La base de datos ya está creada y con datos. **No vuelvas a crearla ni a ejecutar el SQL.** Solo necesitas conectarte a ella:

1. Clona el repo e instala las dependencias:
   ```bash
   git clone https://github.com/bernibaez/Campodex.git
   cd Campodex
   npm install
   ```
2. Pide al responsable del proyecto el contenido del archivo **`.env`** (por WhatsApp o un mensaje privado; **no** lo subas a GitHub). Créalo en la carpeta del proyecto:
   ```powershell
   Copy-Item .env.example .env
   ```
   Luego pega las dos líneas que te pasaron (`EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY`).
3. Verifica y arranca:
   ```bash
   npm run db:check
   npx expo start -c
   ```

Todos los del equipo usan **la misma base de datos**: una cuenta creada por uno la ven todos en Supabase. Para entrar al panel de Supabase, el responsable debe invitarte desde **Organization settings → Team → Invite**.

## Conectar la base de datos por primera vez (Supabase, gratis)

Guía paso a paso: **[docs/04-configurar-base-de-datos.md](docs/04-configurar-base-de-datos.md)**. En resumen:

1. Crea un proyecto en https://supabase.com.
2. **SQL Editor → New query** → pega **todo** `supabase/setup.sql` → **Run**. Luego, uno por uno, `supabase/especialidades/parte-1.sql` … `parte-6.sql`.
3. `Copy-Item .env.example .env` y pega la **Project URL** y la clave **anon/publishable**.
4. `npm run db:check` para verificar, y luego `npx expo start -c`.

## Archivos de datos

| Archivo | Qué es |
|---|---|
| `supabase/setup.sql` | **Instalación** (esquema + datos). Generado, no editar a mano |
| `supabase/especialidades/parte-N.sql` | Especialidades JA con requisitos, en partes para el SQL Editor. Generado |
| `supabase/schema.sql` | Cuentas, catálogo, camporees: tablas, seguridad (RLS) y funciones |
| `supabase/schema_operacion.sql` | Roles y operación del camporee (agenda, asistencia, especialidades, club…) |
| `supabase/data/catalog.json` | Zonas → distritos → iglesias por asociación |
| `src/data/camporees.json`, `camporeeSongs.json` | Camporees, fotos y canciones |
| `supabase/legal/*.md` | Términos y Condiciones y Política de Privacidad |
| `supabase/build_seed.py` | Regenera los archivos generados: `npm run db:build` |
