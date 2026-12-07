# Clases progresivas y tarjeta de clase

## Qué hace

- **Registro.** Si la categoría es *Conquistador*, hay un paso nuevo: «¿Qué clase estás haciendo?».
  - Aparecen las 6 clases con su emblema y su color.
  - Guía Mayor no aparece porque la imparte la asociación o misión, no el club.
- **Evidencia.** Si la clase no es Amigo, se pide una foto de la clase anterior: la tarjeta firmada o el certificado de graduación.
  - La foto se puede tomar con la cámara o elegir de la galería.
  - Se puede marcar «La subiré después».
- **Mi tarjeta de clase.** Se abre desde Explorar o desde Perfil.
  - Muestra la tarjeta de tu clase con sus secciones.
  - Cada punto se tacha al tocarlo y guarda la fecha en que lo completaste.
  - Arriba hay una barra con tu progreso.
- **Revisión.** El director del club, o un organizador, aprueba o rechaza la evidencia con `review_class_evidence()`.
  - Si se rechaza, el conquistador puede subir otra foto desde su tarjeta.

| Clase | Color | Edad |
|---|---|---|
| Amigo | Azul | 10 |
| Compañero | Rojo | 11 |
| Explorador | Verde | 12 |
| Orientador | Gris | 13 |
| Viajero | Morado | 14 |
| Guía | Dorado | 15 |

- Los colores y los emblemas están en `src/data/clasesProgresivas.ts` y `src/components/ClassBadge.tsx`.
- Los emblemas son un diseño propio de CampoDex, no las insignias oficiales.

## Requisitos

- Son los requisitos **básicos** de la tarjeta de la División Interamericana, resumidos con nuestras palabras.
  - La fuente es mundoja.org, en la sección de clases de Conquistadores.
- La tarjeta oficial firmada por el instructor sigue siendo la que vale; la app es un control personal.
- Para corregir un punto, edita `src/data/clasesProgresivas.ts`.
  - Cada punto se identifica por su posición (`clase-sección-punto`): si insertas o quitas puntos en medio, los ya tachados se corren.

## Base de datos (`supabase/schema_clases.sql`, incluido en `setup.sql`)

- `class_enrollments` guarda la clase, el estado (`sin-evidencia`, `pendiente`, `aprobada`, `rechazada`) y las rutas de las fotos.
  - Solo se escribe con `set_my_class()` y con `review_class_evidence()`.
  - La ven el dueño, el director de su club y los organizadores.
- `class_progress` guarda los puntos tachados. Cada quien marca solo los suyos.
- Hay un bucket **privado** `class-evidence`, porque las fotos son documentos de menores.
  - Cada uno sube solo a su carpeta.
  - Las fotos las ven el dueño, su director y los organizadores, con enlaces temporales.
- Amigo queda aprobada automáticamente.
- Al cambiar de clase, se borra el progreso de la anterior.

**Para activarlo:** vuelve a ejecutar `supabase/setup.sql` en el SQL Editor de Supabase.

## Registro sin sesión

- Al registrarse, la cuenta todavía no existe: la clase y las fotos se guardan en el teléfono.
- Se suben solas la primera vez que la persona entra a la app (`classService.flushPending`).
- En modo demo todo se guarda en el teléfono.
