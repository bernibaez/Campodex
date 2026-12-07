# 9. Social, modo camporee y misiones diarias

CampoDex tiene una red social básica para el club y el camporee. Cada persona tiene un perfil público, puede agregar amigos, chatear con ellos y subir de rango con XP.

## Dónde está

| Lugar | Qué hace |
|---|---|
| Pestaña **Social** (reemplaza a Mapa) | Chats, amigos y buscar personas |
| **Explorar** | Tarjeta de mi rango y XP, y «Rangos y XP» |
| **Inicio** | Reflexión del día y misiones de hoy |
| Ícono de mensaje en el encabezado | Lleva a Social y muestra cuántos mensajes hay sin leer |
| Social › Chats | Conversaciones con amigos |
| Social › Amigos | Solicitudes recibidas (aceptar/rechazar), amigos y solicitudes enviadas |
| Social › Buscar | Buscar por nombre o código y abrir el perfil |
| Perfil público | Foto, frase, club, rango, especialidades obtenidas y botón **Agregar amigo / Mensaje** |
| Perfil (pestaña) | Cambiar foto (tocar el avatar), editar la frase, ver mi rango y **Ver mi perfil público** |
| Rangos | De dónde sale tu XP, todos los rangos y cómo se gana XP |

## Reglas de seguridad

- **Menores de 18** solo pueden conectar con personas de **su mismo club**. Los adultos pueden conectar con adultos de cualquier club.
- Solo se puede escribir a **amigos** (la solicitud debe estar aceptada).
- **Bloquear** impide que la otra persona te escriba o te envíe solicitudes.
- **Reportar** envía el caso a los organizadores; solo ellos lo ven.
- Nadie puede editar mensajes ajenos; solo quien recibe marca como leído.

Estas reglas viven en la base de datos (`supabase/schema_social.sql`, con RLS), no solo en la app. Se pueden ajustar más adelante.

## XP y rangos

| Acción | XP |
|---|---|
| Especialidad nivel 1 | 40 |
| Especialidad nivel 2 | 60 |
| Especialidad nivel 3 / avanzada | 90 |
| Maestría completa (extra) | 250 |
| Actividad del camporee (entrada registrada) | 10 |
| Reunión del club (entrada registrada) | 15 |
| Tareas del club | Lo que asigne el director (1–500 por tarea) |
| Misiones diarias | Hasta 30 al día (ver abajo) |

| Rango | Desde |
|---|---|
| Recluta | 0 |
| Rastreador | 150 |
| Senderista | 400 |
| Montañero | 800 |
| Guardián | 1 400 |
| Centinela | 2 200 |
| Capitán | 3 200 |
| Comandante | 4 500 |
| Leyenda JA | 6 500 |

Los valores están en `src/services/rankService.ts` (`XP_RULES` y `RANKS`). Los rangos son una dinámica propia de la app, no las clases oficiales.

Los puntos de tareas se guardan en la tabla `xp_awards`. Solo un organizador o el director del club de la persona puede darlos, y nunca a sí mismo. (Todavía no hay pantalla para darlos; está pendiente.)

## Misiones diarias

Están en **Inicio**, debajo de la reflexión del día. Se renuevan cada día y cada una cuenta una sola vez por día.

| Misión | XP | Cómo se cumple |
|---|---|---|
| Lee la reflexión del día | 5 | Botón «Amén» en la reflexión |
| Comparte la reflexión | 10 | Botón «Compartir» (WhatsApp u otra app) |
| Escríbele a un amigo | 5 | Enviar un mensaje (la base de datos lo comprueba) |
| Repasa una especialidad | 5 | Abrir los requisitos de una especialidad |
| Revisa tu agenda | 5 | Abrir la Agenda |

La **reflexión del día** es un versículo de la Biblia (Reina-Valera 1960) con una idea corta. Hay 80 en `src/data/reflexiones.ts`; cambia cada día y es la misma para todos. También aparece en *Espacio espiritual*.

Los puntos los fija la base de datos (`claim_mission`), no la app.

## Modo camporee

El mapa, el ranking de clubes, las comidas, objetos perdidos y los talleres **solo se ven dentro del camporee**. Fuera, esas pantallas explican cómo se activan.

1. El acampante llega a la entrada del camporee con su credencial.
2. Un **organizador** abre *Escanear › Puerta › Llega al camporee* y escanea su código.
3. La app del acampante entra en modo camporee al momento (aviso verde en Inicio con Mapa, Ranking y Comidas).
4. Al irse: *Puerta › Se va del camporee*. También se apaga solo un día después de que termina el camporee.

Solo un organizador puede cambiar este estado (función `set_camporee_presence`). Los organizadores siempre ven estas pantallas. La lista de pantallas está en `CAMPOREE_ONLY_SCREENS` (`src/services/camporeeModeService.ts`).

## Logros

El antiguo «Pasaporte digital» ahora es solo **Logros**: las insignias desbloqueadas y el acceso a certificados. Los desafíos diarios pasaron a ser las misiones diarias de Inicio.

## Base de datos

`setup.sql` ya incluye `schema_social.sql` y `schema_camporee_misiones.sql`. Si ya habías instalado la base, vuelve a ejecutar **solo `setup.sql`** en el SQL Editor; las partes de especialidades no hace falta repetirlas.

Tablas nuevas: `friendships`, `messages`, `user_blocks`, `user_reports`, `xp_awards`, `camporee_presence`, `mission_claims`, y la columna `profiles.bio`. Las fotos de perfil se suben al bucket `campconex-media` en la carpeta `avatars`.

## Modo demo

Las cuentas demo guardan todo en el teléfono y traen personas de prueba (Sofía, Mateo, Valeria, Andrés). Las solicitudes que envías se aceptan solas a los pocos segundos y los amigos responden mensajes automáticamente.

Para probar el modo camporee en la demo: entra como **Organizador › Escanear › Puerta › Llega al camporee**, pulsa «Simular escaneo (Daniel Martínez)», cierra sesión y entra como **Acampante**.
