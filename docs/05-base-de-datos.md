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
| `profiles` | Perfil de cada cuenta: nombre, correo, fecha de nacimiento, asociación, zona, club, categoría, cargo, código, rol, consentimientos | **Solo su dueño** | Su dueño, y solo nombre, fecha, organización, categoría y cargo |
| `camporees` | Camporees: fechas, lugar, acampantes, bautismos, portada, galería (`gallery` jsonb) | Todos | Administradores |
| `camporee_songs` | Canciones: `oficial`, `asociacion`, `zona` u `otra`; etiqueta de zona; video de YouTube | Todos | Administradores |
| `legal_documents` | Términos (`terminos`) y Privacidad (`privacidad`) con versión | Todos | Administradores |

## Funciones (RPC)
| Función | Qué hace | Quién puede llamarla |
|---|---|---|
| `register_club(asociación, zona, nombre, tipo, iglesia)` | Busca el club; si no existe, lo crea. Comprueba que la zona sea de la asociación y la iglesia de la zona. No crea duplicados, aunque cambien las mayúsculas o los espacios. | Cualquiera (se usa durante el registro) |
| `delete_my_account()` | Borra el usuario que llama (`auth.uid()`) y, en cascada, su perfil | Solo usuarios con sesión |
| `handle_new_user()` *(trigger)* | Al registrarse alguien, crea su perfil con los datos del formulario y le asigna un código único (`CQ-2026-XXXXXX`) | Automático |

## Seguridad
- **RLS (Row Level Security)** está activado en todas las tablas.
- La app usa solo la **clave pública**. Lo que puede hacer cada usuario lo limitan las políticas RLS, no la app.
- Un usuario **no puede** cambiarse el rol a organizador ni modificar su código o su consentimiento: solo tiene permiso de escritura sobre las columnas permitidas (`grant update (…)`).
- Hacer a alguien **organizador** (desde SQL Editor):
  ```sql
  update public.profiles set role = 'organizer'
  where email = 'correo@ejemplo.com';
  ```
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
