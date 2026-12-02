# 5. Base de datos: tablas y seguridad

Motor: PostgreSQL en Supabase. Definición completa en [`supabase/schema.sql`](../supabase/schema.sql).

## Diagrama
```
associations ─┬─< zones ─┬─< districts ─< churches
              │          └─< clubs >── churches (opcional)
              ├─< camporees ─< camporee_songs
              └─< profiles >── zones, churches, clubs
auth.users (Supabase) ──1:1── profiles
legal_documents (independiente)
```

## Tablas

| Tabla | Qué guarda | Quién puede leer | Quién puede escribir |
|---|---|---|---|
| `associations` | Asociaciones y misiones, su territorio, Instagram y notas de camporees | Todos | Solo administradores (SQL) |
| `zones` | Zonas de cada asociación (p. ej. "Zona IV - Sabana Perdida") | Todos | Administradores |
| `districts` | Distritos y avanzadas de cada zona | Todos | Administradores |
| `churches` | Iglesias y grupos (IGL, GO, GNO) | Todos | Administradores |
| `clubs` | Clubes por zona; `verified` indica si la asociación lo validó | Todos | Los usuarios, **solo** con la función `register_club` |
| `profiles` | Perfil de cada cuenta: nombre, correo, fecha de nacimiento, asociación, zona, club, categoría, cargo, código, rol, consentimientos | Su dueño; el director, los de su club; el organizador, todos | Su dueño, y solo nombre, fecha, organización, categoría y cargo |
| `camporees` | Camporees: fechas, lugar, acampantes, bautismos, portada, galería (`gallery` jsonb) | Todos | Administradores |
| `camporee_songs` | Canciones: `oficial`, `asociacion`, `zona` u `otra`; etiqueta de zona; video de YouTube | Todos | Administradores |
| `legal_documents` | Términos (`terminos`) y Privacidad (`privacidad`) con versión | Todos | Administradores |

## Módulo de operación del camporee (`supabase/schema_operacion.sql`)
Lo diseñó bernibaez (roles y operación) y está adaptado a esta base de datos. Trabaja sobre el **camporee en curso o próximo** de la asociación del usuario.

| Tablas | Para qué | Quién escribe |
|---|---|---|
| `events`, `map_locations`, `specialties`, `specialty_requirements`, `master_guide_requirements`, `competitions`, `competition_scores` | Agenda, mapa, especialidades, requisitos de Guía Mayor, competencias | Organizador |
| `club_camp_sites`, `club_camp_photos`, `club_menus`, `club_equipment`, `club_budget`, `club_members` | Parcela, fotos, menú, inventario, presupuesto y miembros del club | Director de ese club u organizador |
| `camporee_registrations` | Inscripción del club al camporee | Director inscribe · organizador aprueba |
| `specialty_enrollments`, `master_guide_progress` | Inscripción en especialidades y carpeta de Guía Mayor | El acampante lo suyo · director/organizador revisan (nadie se aprueba a sí mismo) |
| `announcements`, `notifications` | Avisos y notificaciones | Organizador (todos) · director (su club) |
| `attendance_records`, `emergency_reports`, `lost_items` | Asistencia, emergencias y objetos perdidos | Usuarios con sesión · organización atiende |
| `audit_logs` | Registro de acciones | Cada uno las suyas · solo organización lee |
| `roles` | Catálogo de roles | — |

Las fotos se suben a **Supabase Storage**, en el bucket público `campconex-media`. Cada usuario solo puede subir dentro de su carpeta.

> `supabase/migrations/001_campconex_rbac_schema.sql` es el diseño original y queda **solo como referencia**. No lo ejecutes: crearía tablas incompatibles.

## Tipos de cuenta, clubes y especialidades (`supabase/schema_roles.sql`)
| Tabla / función | Para qué |
|---|---|
| `register_club(...)` | Ahora **solo organizadores**; el club queda verificado |
| `set_club_director(perfil, sí/no)` | El organizador nombra o retira al director (uno por club: índice `profiles_one_director_per_club`) |
| `set_member_club(perfil, club)` | El organizador (o el director, para quien no tiene club) asigna el club |
| `association_contacts` | Contactos para "Mi club no aparece"; los publica el organizador |
| `honors`, `honor_masters`, `honor_master_items` | Catálogo de especialidades JA y maestrías (lectura pública) |
| `member_honors` | Especialidades obtenidas: solo las escribe un organizador o el director del club de esa persona, nunca la propia persona |

## Funciones (RPC)
| Función | Qué hace | Quién puede llamarla |
|---|---|---|
| `register_club(asociación, zona, nombre, tipo, iglesia)` | Busca el club; si no existe, lo crea. Comprueba que la zona sea de la asociación y la iglesia de la zona. No crea duplicados, aunque cambien las mayúsculas o los espacios. | Cualquiera (se usa durante el registro) |
| `delete_my_account()` | Borra el usuario que llama (`auth.uid()`) y, en cascada, su perfil | Solo usuarios con sesión |
| `my_role()`, `my_club()`, `is_organizer()`, `is_director_of(club)`, `can_manage_club(club)` | Ayudan a las reglas de acceso a saber el rol y el club de quien consulta, sin recursión | Internas (RLS) |
| `handle_new_user()` *(trigger)* | Al registrarse alguien, crea su perfil con los datos del formulario y le asigna un código único (`CQ-2026-XXXXXX`) | Automático |

## Seguridad
- **RLS (Row Level Security)** está activado en todas las tablas.
- La app usa solo la **clave pública**. Lo que puede hacer cada usuario lo limitan las políticas RLS, no la app.
- Un usuario **no puede** cambiarse el rol a organizador ni modificar su código o su consentimiento: solo tiene permiso de escritura sobre las columnas permitidas (`grant update (…)`).
- **Roles** (`profiles.role`): `camper` (acampante, el de todos al registrarse), `club_director` (director de club) y `organizer` (organizador). Solo se cambian desde el SQL Editor:
  ```sql
  -- Director del club al que ya pertenece su perfil
  -- (mejor desde la app: Gestión → Clubes y directores, que comprueba que el club no tenga ya director)
  update public.profiles set role = 'club_director' where email = 'correo@ejemplo.com';
  -- Organizador del camporee (solo por SQL)
  update public.profiles set role = 'organizer' where email = 'correo@ejemplo.com';
  ```
  El usuario debe cerrar sesión y volver a entrar para ver su nuevo menú.
- Marcar un club como **verificado**:
  ```sql
  update public.clubs set verified = true where id = '…';
  ```

## Consultas útiles (SQL Editor)
```sql
-- Cuántas cuentas hay por asociación
select a.code, count(*) from profiles p join associations a on a.id = p.association_id group by 1;

-- Clubes agregados por los usuarios, pendientes de verificar
select c.name, c.club_type, z.name as zona, c.created_at
from clubs c left join zones z on z.id = c.zone_id
where not c.verified order by c.created_at desc;

-- Menores registrados con consentimiento del tutor
select full_name, birth_date, guardian_consent from profiles
where birth_date > current_date - interval '18 years';
```

## Copias de seguridad
El plan gratuito de Supabase **no incluye copias automáticas descargables**. Para guardar una copia: **Table Editor** → cada tabla → **Export to CSV**, o, con la CLI de Supabase, `supabase db dump`.
