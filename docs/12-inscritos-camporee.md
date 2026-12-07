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
