# 3. Arquitectura del código

## Tecnologías
| Pieza | Uso |
|---|---|
| **Expo SDK 58 + React Native 0.88** | App para Android, iOS y web desde un mismo código |
| **TypeScript** | Tipos en todo el proyecto (`npm run typecheck`) |
| **Supabase** (`@supabase/supabase-js`) | Base de datos PostgreSQL, autenticación y API |
| **AsyncStorage** | Guarda la sesión y los datos locales en el teléfono |
| **react-native-reanimated** | Animaciones |
| **lucide-react-native** | Iconos |

## Estructura de carpetas
```
App.tsx                 Enrutador: decide qué pantalla mostrar
index.ts                Punto de entrada de Expo
app.json                Nombre (CampoDex), identificadores y configuración de Expo
.env                    Claves de Supabase (no se sube a git) — ver docs/04
src/
  state/AppState.tsx    Estado global: usuario, pantalla actual, tema y acciones
  services/
    supabase.ts         Cliente de Supabase (lee .env)
    authService.ts      Registro, login, perfil, contraseñas, eliminar cuenta
    catalogService.ts   Asociaciones, zonas, clubes, iglesias, documentos legales
    camporeeService.ts  Camporees y canciones (BD + copia local), estados y fechas
    storageService.ts   Guardado local (AsyncStorage)
  screens/              Una pantalla por archivo (auth/, organizer/, …)
  components/           Piezas reutilizables (ui.tsx, SelectField, BottomSheet…)
  data/                 Datos incluidos en la app (camporees.json, camporeeSongs.json,
                        legalDocuments.json, mockData.ts de la demo)
  types/index.ts        Tipos de datos
  config/appInfo.ts     Datos de "Acerca de" (versión, contacto, créditos)
supabase/
  schema.sql            Tablas, seguridad y funciones
  seed.sql              Datos (generado)
  setup.sql             schema + seed en un solo archivo (generado) ← el que se instala
  build_seed.py         Genera seed.sql, setup.sql y src/data/legalDocuments.json
  data/catalog.json     Zonas → distritos → iglesias de cada asociación
  legal/*.md            Textos de Términos y Privacidad
scripts/check-db.mjs    Verificador de la conexión (npm run db:check)
docs/                   Esta documentación
```

## Cómo funciona la navegación
No usa una librería de navegación. `AppState` guarda la pantalla actual (`screen`), y `App.tsx` la dibuja dentro de `AppShell`, que es el marco con la barra superior y las 5 pestañas. `navigate("settings")` cambia de pantalla y `goBack()` vuelve atrás. Las pantallas nuevas se añaden en tres sitios: el tipo `Screen` (`src/types`), el `switch` de `App.tsx` y el botón o la pantalla que las abre.

## Flujo de una cuenta
```
Registro (AuthFlow)
  └─ authService.signUp()  →  supabase.auth.signUp(datos en options.data)
        └─ trigger SQL handle_new_user()  →  crea la fila en profiles
  └─ si hay sesión: authService.fetchProfile() → completeAuth(perfil)
     si no (confirmación de correo activa): aviso "revisa tu correo"
Inicio de la app
  └─ AppState lee lo guardado → si la cuenta es real, comprueba la sesión
     de Supabase y refresca el perfil (si no hay internet, usa el guardado)
Eliminar cuenta
  └─ rpc("delete_my_account") → borra auth.users → profiles se borra en cascada
```

## Datos con copia local
Los camporees, las canciones y los textos legales se leen de Supabase. Si no hay base de datos o conexión, se usa la copia incluida en `src/data/*.json`. Ambas se generan desde los mismos archivos, así que coinciden.

## Modo demo
Todo lo que no es cuenta, clubes, camporees ni textos legales sigue usando `src/data/mockData.ts` y se guarda solo en el teléfono (`storageService`). Para pasar una función a la base de datos:
1. Crear su tabla y sus políticas RLS en `schema.sql`.
2. Hacer un servicio en `src/services`.
3. Sustituir las llamadas de `AppState` por el servicio.
