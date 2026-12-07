# Inscritos al camporee y entrada por el QR del director

## Idea

En la puerta no hace falta escanear a cada conquistador. El director prepara antes la lista de los miembros de su club que van al camporee. En la puerta se escanea **solo el QR del director**, y entra todo su grupo.

## El recorrido

1. **El director arma la lista.** Va a *Mi club → Inscritos camporee*, o al acceso del mismo nombre en su Inicio.
   - Elige el camporee. Por defecto sale el camporee activo de la app.
   - Marca a los miembros que van. *Seleccionar a todos los activos* los marca a todos de una vez.
   - Pulsa **Guardar lista**.
   - Solo se pueden inscribir miembros de su club con el **QR activo**. Los pendientes, rechazados o inactivos aparecen sin casilla.
2. **En la puerta.** El organizador, en modo *Puerta → Llega al camporee*, escanea el QR del director.
   - Entran el director y todos sus inscritos. Ejemplo: «Leones de Judá · 3 personas».
   - Si un inscrito ya no tiene el QR activo (por ejemplo, el director lo desactivó después), se queda fuera y se cuenta como omitido.
   - *Se va del camporee* también mueve a todo el grupo.
3. **Personas sueltas.** Cualquier acampante con el QR activo puede seguir entrando con su propio código.

## El director también es acampante

El director tiene todo lo del acampante, más lo de su club:

- **Inicio**: el mismo Inicio del acampante, con una tarjeta oscura arriba con *Panel del club*, *Solicitudes* (con el número de pendientes) e *Inscritos camporee*.
- **Mi club**: panel, gestión, solicitudes de ingreso, inscritos y escáner de especialidades.
- **Social**, **Explorar** (catálogo, mapa, tarjeta de clase) y **Perfil** (credencial, asistencia, ajustes), igual que el acampante.

## Base de datos (`supabase/schema_inscritos.sql`)

| Pieza | Qué hace |
|---|---|
| Tabla `camporee_club_roster` | Quién de cada club va a cada camporee. La leen la propia persona, su director y los organizadores |
| `set_camporee_roster(camporee, perfiles[], club)` | Reemplaza la lista. Solo el director del club o un organizador. Rechaza miembros de otro club o sin QR activo |
| `camporee_roster(camporee, club)` | Devuelve los miembros del club con su estado de QR, si están inscritos y si ya están dentro |
| `set_camporee_presence` (redefinida) | En la puerta exige QR activo. Si el código es de un director, mueve también a sus inscritos y devuelve `{full_name, status, group, club, count, skipped}` |

Después de actualizar el código hay que volver a ejecutar `supabase/setup.sql` en Supabase.

## Modo demo

- La lista se guarda en el dispositivo (`demo_camp_roster_<camporee>`).
- El código de director de prueba es `DIR-2027-0115` (Josué Rodríguez, Leones de Judá). Escanéalo como organizador en la puerta para ver la entrada en grupo.

## Cuándo existe el modo camporee

El modo camporee depende de la **fecha real** (hora de República Dominicana), no de que alguien lo active:

| Fase | Cuándo | Qué pasa |
|---|---|---|
| Sin camporee | La asociación no ha anunciado ninguno | Nadie está en modo camporee. Inicio dice «No hay ningún camporee anunciado» |
| Próximo | Anunciado, pero no ha llegado la fecha | Inicio muestra «Faltan N días». La agenda no tiene nada «en curso» y nadie tiene asistencia. La puerta está cerrada y no se dan puntos |
| En curso | Entre la fecha de inicio y la de fin | «Día X de Y». El acampante entra en modo camporee cuando lo escanean en la puerta. El organizador lo tiene activo sin que lo escaneen |
| Terminado | Después de la fecha de fin | El modo camporee se apaga para todos. Los resultados quedan cerrados |

- Las actividades de la agenda se marcan como terminadas, en curso o próximas según el día y la hora.
- El mapa, el ranking, las comidas, los objetos perdidos y los talleres solo se abren con el camporee en curso, también para el organizador.

## Clubes participantes y puntos

- Un club **participa** en un camporee cuando su inscripción (*Gestión › Inscripciones*) está **aprobada** por la organización.
- Solo los clubes participantes aparecen en el ranking y en *Evaluar*, y solo ellos reciben puntos.
- Los puntos solo se pueden dar mientras el camporee está en curso. Antes de que empiece, todos los clubes inscritos están en 0.
- En la puerta solo entran miembros de clubes participantes (los organizadores no necesitan club).
- El director puede preparar la lista de inscritos antes de que aprueben su club. La pantalla le avisa que su club todavía no está inscrito.

En la base de datos (`schema_inscritos.sql`):

| Pieza | Qué hace |
|---|---|
| `camporee_is_live(camporee)` | ¿Hoy está entre la fecha de inicio y la de fin? |
| `club_in_camporee(camporee, club)` | ¿El club tiene la inscripción aprobada? |
| `camporee_participating_clubs(camporee)` | Lista de clubes participantes (para el ranking) |
| Trigger `competition_scores_guard` | Rechaza puntos fuera de las fechas o para clubes no inscritos |
| `set_camporee_presence` | La puerta solo abre en las fechas y solo para clubes inscritos |
| `my_camporee_status` | Solo devuelve «dentro» durante las fechas del camporee |

## Simular la fecha en la demo

En la demo, el camporee de prueba (*Firmes en la Fe 2027*, 16–19 de julio de 2027) todavía no ha empezado, así que todo está apagado. Para probar el modo camporee, entra como **Organizador** y, en Inicio, usa **Demo · Simular fecha** (Día 1 a Día 4). **Fecha real** lo devuelve a la fecha de hoy. La simulación solo existe en la cuenta demo.

## El organizador anuncia y programa el camporee

En **Gestión › Camporee** el organizador:

- Anuncia el camporee de su asociación o cambia sus datos: nombre, lema, lugar, fecha de inicio (DD/MM/AAAA) y duración (1 a 7 días).
  - En cuentas reales se usa la función `organizer_save_camporee` de `schema_inscritos.sql`.
  - Solo un organizador puede usarla, y solo sobre camporees de su propia asociación.
- Abre o cierra las inscripciones.
- Entra a las funciones del modo camporee: Puerta, Evaluar, Ranking, Mapa, Comidas y Talleres.
  - Evaluar y Ranking aparecen con candado hasta que empieza el camporee.

Las fechas deciden la fase (próximo, en curso o terminado) y, con ella, si existe el modo camporee.

## Botón de demostración

Todas las cuentas demo (acampante, director y organizador) tienen la tarjeta «Demostración · Modo camporee», con el botón **Probar modo camporee**.

- Simula el día 1 del camporee.
- Si la cuenta no es de organizador, marca su entrada como si la hubieran escaneado en la puerta.
- Mientras está activo, se puede cambiar de día.
- **Salir del modo camporee** vuelve a la fecha real.
