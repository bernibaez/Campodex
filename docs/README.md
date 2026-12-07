# Documentación de CampoDex

CampoDex es una app móvil (y web) para los camporees de Aventureros, Conquistadores y Guías Mayores de la Iglesia Adventista en República Dominicana.

| # | Documento | Para quién |
|---|---|---|
| 1 | [Qué es CampoDex](01-que-es-campodex.md) | Todos |
| 2 | [Guía de uso](02-guia-de-uso.md) | Usuarios y líderes de club |
| 3 | [Arquitectura del código](03-arquitectura.md) | Desarrolladores |
| 4 | [Configurar la base de datos](04-configurar-base-de-datos.md) | Quien instala la app (**empieza aquí**) |
| 5 | [Base de datos: tablas y seguridad](05-base-de-datos.md) | Desarrolladores |
| 6 | [Datos y fuentes (catálogo, camporees, canciones)](06-datos-y-fuentes.md) | Quien mantiene la información |
| 7 | [Legal y privacidad](07-legal-y-privacidad.md) | Responsables del proyecto |
| 8 | [Tipos de cuenta y especialidades](08-tipos-de-cuenta-y-especialidades.md) | Todos (**roles, QR y firma**) |
| 9 | [Social, modo camporee y misiones](09-red-social.md) | Todos |
| 10 | [Clases progresivas y tarjeta de clase](10-clases-y-tarjetas.md) | Todos |
| 11 | [Membresía del club y estado del QR](11-membresia-y-qr.md) | Todos |
| 12 | [Inscritos al camporee y entrada por el director](12-inscritos-camporee.md) | Directores y organizadores |

## Arranque rápido

```powershell
npm install
npm run db:check     # comprueba la conexión con Supabase (después del paso 4)
npm start            # QR para Expo Go en el celular
npm run web          # versión navegador
```

| Comando | Qué hace |
|---|---|
| `npm start` | Inicia Expo (celular con Expo Go) |
| `npm run web` | Abre la app en el navegador |
| `npm run typecheck` | Revisa errores de TypeScript |
| `npm test` | Pruebas de roles y permisos |
| `npm run db:check` | Verifica `.env`, tablas, funciones y ajustes de Supabase |
| `npm run db:build` | Regenera `supabase/setup.sql` y `supabase/especialidades/` desde los datos (`src/data`, `supabase/data`, `supabase/legal`) |
