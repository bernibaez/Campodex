-- CampoDex · INSTALACIÓN COMPLETA (esquema + datos).
-- Generado por supabase/build_seed.py — no editar a mano.
-- Pega TODO este archivo en Supabase → SQL Editor → Run.
-- Después ejecuta, una por una, supabase/especialidades/parte-1.sql, parte-2.sql…
-- Se puede ejecutar varias veces: actualiza sin borrar cuentas.

-- =====================================================================
-- Campodex · Esquema de base de datos (Supabase / PostgreSQL)
-- Ejecutar PRIMERO este archivo en: Supabase → SQL Editor → New query
-- Luego ejecutar seed.sql (catálogo de asociaciones, zonas, iglesias y
-- documentos legales).
-- Es seguro volver a ejecutarlo: usa "if not exists" / "or replace".
-- =====================================================================

-- ---------- Catálogo organizacional ----------------------------------

create table if not exists public.associations (
  id              text primary key,             -- ej. 'adose'
  code            text not null,                -- siglas: ACD, ADOSE...
  name            text not null,
  union_name      text not null default 'Unión Dominicana',
  territory       text,
  headquarters    text,
  website         text,
  camporee_notes  text,                         -- camporees conocidos
  has_catalog     boolean not null default false, -- ¿tenemos zonas cargadas?
  sort            int not null default 0
);

create table if not exists public.zones (
  id              text primary key,             -- ej. 'adose-z5'
  association_id  text not null references public.associations(id) on delete cascade,
  name            text not null,                -- ej. 'Zona IV - Sabana Perdida'
  sort            int not null default 0
);
create index if not exists zones_association_idx on public.zones(association_id);

create table if not exists public.districts (
  id              text primary key,
  zone_id         text not null references public.zones(id) on delete cascade,
  name            text not null,
  is_advanced     boolean not null default false, -- "Avanzada"
  sort            int not null default 0
);
create index if not exists districts_zone_idx on public.districts(zone_id);

create table if not exists public.churches (
  id              text primary key,
  district_id     text not null references public.districts(id) on delete cascade,
  zone_id         text not null references public.zones(id) on delete cascade,
  association_id  text not null references public.associations(id) on delete cascade,
  name            text not null,
  kind            text,                         -- IGL | GO | GNO | Proyecto
  sort            int not null default 0
);
create index if not exists churches_zone_idx on public.churches(zone_id);

-- Clubes: el centro del registro. Se filtran por zona.
create table if not exists public.clubs (
  id              uuid primary key default gen_random_uuid(),
  association_id  text not null references public.associations(id) on delete cascade,
  zone_id         text references public.zones(id) on delete set null,
  church_id       text references public.churches(id) on delete set null,
  name            text not null,
  club_type       text not null default 'Conquistadores'
                  check (club_type in ('Aventureros','Conquistadores','Guías Mayores')),
  verified        boolean not null default false, -- validado por la asociación
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now()
);
create index if not exists clubs_zone_idx on public.clubs(zone_id);
create unique index if not exists clubs_unique_name
  on public.clubs (association_id, coalesce(zone_id,''), club_type, lower(name));

-- ---------- Usuarios ---------------------------------------------------

create table if not exists public.profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  full_name         text not null,
  email             text not null,
  birth_date        date not null,
  association_id    text references public.associations(id),
  zone_id           text references public.zones(id),
  church_id         text references public.churches(id),
  club_id           uuid references public.clubs(id) on delete set null,
  category          text not null default 'Conquistador'
                    check (category in ('Aventurero','Conquistador','Guía Mayor')),
  position          text not null default 'Miembro',
  unique_code       text unique,
  role              text not null default 'camper'
                    check (role in ('camper','club_director','organizer')),
  terms_version     text,
  terms_accepted_at timestamptz,
  guardian_consent  boolean not null default false, -- menores de 18
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ---------- Documentos legales ----------------------------------------

create table if not exists public.legal_documents (
  slug        text primary key,                 -- 'terminos' | 'privacidad'
  title       text not null,
  version     text not null,
  content     text not null,                    -- texto con formato simple
  updated_at  timestamptz not null default now()
);

-- ---------- Camporees ---------------------------------------------------
-- association_id nulo = camporee nacional o interamericano (lo ven todos).
create table if not exists public.camporees (
  id              text primary key,
  association_id  text references public.associations(id) on delete cascade,
  title           text not null,
  theme           text,
  club_type       text,                          -- Conquistadores, Aventureros...
  scope           text not null default 'Asociación', -- Asociación | Nacional | Interamericano
  start_date      date not null,
  end_date        date,
  date_precision  text not null default 'day' check (date_precision in ('day','month','year')),
  venue           text,
  city            text,
  campers         int,
  campers_note    text,
  clubs           int,
  baptisms        int,
  highlights      text,
  album_url       text,
  album_kind      text check (album_kind in ('event','general','video')),
  source_url      text,
  source_name     text,
  updated_at      timestamptz not null default now()
);
-- Portada y galería (añadidas después: "add column" para bases ya creadas)
alter table public.camporees add column if not exists cover_url text;
alter table public.camporees add column if not exists gallery jsonb not null default '[]'::jsonb;

-- Canciones de cada camporee: canto tema oficial, canciones de cada zona y,
-- en los nacionales, la canción de cada asociación.
create table if not exists public.camporee_songs (
  id              text primary key,
  camporee_id     text not null references public.camporees(id) on delete cascade,
  kind            text not null check (kind in ('oficial','zona','asociacion','otra')),
  zone_label      text,                          -- "Zona 5", "Zona 6 Imperial"...
  association_id  text references public.associations(id) on delete set null,
  title           text not null,
  artists         text,
  youtube_id      text not null,
  channel         text,
  duration        text,
  sort            int not null default 0
);
create index if not exists camporee_songs_camporee_idx on public.camporee_songs(camporee_id, sort);

alter table public.associations add column if not exists instagram_url text;

create index if not exists camporees_association_idx on public.camporees(association_id, start_date desc);

-- ---------- Seguridad (Row Level Security) ----------------------------

alter table public.associations    enable row level security;
alter table public.zones           enable row level security;
alter table public.districts       enable row level security;
alter table public.churches        enable row level security;
alter table public.clubs           enable row level security;
alter table public.profiles        enable row level security;
alter table public.legal_documents enable row level security;
alter table public.camporees       enable row level security;
alter table public.camporee_songs  enable row level security;

-- El catálogo y los documentos legales los puede leer cualquiera
-- (se necesitan en la pantalla de registro, antes de iniciar sesión).
drop policy if exists "catalogo lectura" on public.associations;
create policy "catalogo lectura" on public.associations for select using (true);
drop policy if exists "catalogo lectura" on public.zones;
create policy "catalogo lectura" on public.zones for select using (true);
drop policy if exists "catalogo lectura" on public.districts;
create policy "catalogo lectura" on public.districts for select using (true);
drop policy if exists "catalogo lectura" on public.churches;
create policy "catalogo lectura" on public.churches for select using (true);
drop policy if exists "catalogo lectura" on public.clubs;
create policy "catalogo lectura" on public.clubs for select using (true);
drop policy if exists "legal lectura" on public.legal_documents;
create policy "legal lectura" on public.legal_documents for select using (true);
drop policy if exists "camporees lectura" on public.camporees;
create policy "camporees lectura" on public.camporees for select using (true);
drop policy if exists "canciones lectura" on public.camporee_songs;
create policy "canciones lectura" on public.camporee_songs for select using (true);

-- Cada usuario solo ve y edita su propio perfil.
drop policy if exists "perfil propio lectura" on public.profiles;
create policy "perfil propio lectura" on public.profiles
  for select using (auth.uid() = id);
drop policy if exists "perfil propio edicion" on public.profiles;
create policy "perfil propio edicion" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Permisos de la API. Los proyectos nuevos de Supabase ya no los conceden
-- solos, así que se dan aquí de forma explícita. RLS sigue filtrando las filas.
grant usage on schema public to anon, authenticated;
grant select on public.associations, public.zones, public.districts, public.churches,
                public.clubs, public.camporees, public.camporee_songs, public.legal_documents
  to anon, authenticated;
revoke all on public.profiles from anon;
grant select on public.profiles to authenticated;

-- El usuario no puede cambiarse a sí mismo el rol, el código ni el
-- consentimiento: solo estas columnas son editables desde la app.
revoke update on public.profiles from anon, authenticated;
grant update (full_name, birth_date, association_id, zone_id, church_id, club_id,
              category, position) on public.profiles to authenticated;

-- Los clubes nuevos se crean con la función register_club (abajo),
-- así se pueden registrar incluso antes de confirmar el correo.

-- ---------- Funciones --------------------------------------------------

-- Busca o crea un club (en una zona, o solo en la asociación si esta
-- todavía no tiene zonas cargadas). Devuelve su id.
create or replace function public.register_club(
  p_association_id text, p_zone_id text, p_name text, p_club_type text,
  p_church_id text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_name text := btrim(regexp_replace(coalesce(p_name,''), '\s+', ' ', 'g'));
begin
  if length(v_name) < 3 or length(v_name) > 80 then
    raise exception 'Nombre de club inválido';
  end if;
  if not exists (select 1 from associations where id = p_association_id) then
    raise exception 'Asociación inexistente';
  end if;
  if p_zone_id is not null and not exists (
    select 1 from zones where id = p_zone_id and association_id = p_association_id) then
    raise exception 'La zona no pertenece a la asociación';
  end if;
  if p_church_id is not null and not exists (
    select 1 from churches where id = p_church_id and zone_id is not distinct from p_zone_id) then
    raise exception 'La iglesia no pertenece a la zona';
  end if;

  select id into v_id from clubs
   where association_id = p_association_id
     and zone_id is not distinct from p_zone_id
     and club_type = p_club_type and lower(name) = lower(v_name);
  if v_id is not null then return v_id; end if;

  insert into clubs (association_id, zone_id, church_id, name, club_type, created_by)
  values (p_association_id, p_zone_id, p_church_id, v_name, p_club_type, auth.uid())
  returning id into v_id;
  return v_id;
end $$;
grant execute on function public.register_club(text,text,text,text,text) to anon, authenticated;

-- Crea el perfil automáticamente cuando alguien se registra.
-- Los datos llegan en options.data de supabase.auth.signUp().
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_cat text := coalesce(m->>'category', 'Conquistador');
  v_prefix text := case v_cat when 'Aventurero' then 'AV' when 'Guía Mayor' then 'GM' else 'CQ' end;
  v_club uuid := nullif(m->>'club_id','')::uuid;
  v_church text := nullif(m->>'church_id','');
begin
  if v_church is null and v_club is not null then
    select church_id into v_church from clubs where id = v_club;
  end if;
  insert into profiles (
    id, full_name, email, birth_date, association_id, zone_id, church_id, club_id,
    category, position, unique_code, terms_version, terms_accepted_at, guardian_consent
  ) values (
    new.id,
    coalesce(m->>'full_name', split_part(new.email,'@',1)),
    new.email,
    coalesce(nullif(m->>'birth_date','')::date, current_date),
    nullif(m->>'association_id',''),
    nullif(m->>'zone_id',''),
    v_church,
    v_club,
    v_cat,
    coalesce(m->>'position','Miembro'),
    v_prefix || '-' || to_char(now(),'YYYY') || '-' || upper(substr(replace(new.id::text,'-',''),1,6)),
    m->>'terms_version',
    case when m->>'terms_version' is not null then now() end,
    coalesce((m->>'guardian_consent')::boolean, false)
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Eliminar la cuenta propia: borra el usuario de auth y, en cascada,
-- su perfil. Los clubes que creó se conservan (created_by queda vacío).
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'No autenticado'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Mantener updated_at al día
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();


-- =====================================================================
-- CampoDex · Módulo de OPERACIÓN DEL CAMPOREE y ROLES
-- (agenda, asistencia, especialidades, carpeta de Guías Mayores,
--  avisos, notificaciones, mapa, parcelas, menús, inventario, presupuesto,
--  miembros, inscripciones, emergencias, objetos perdidos y auditoría).
-- Basado en el diseño de bernibaez (migrations/001_campconex_rbac_schema.sql)
-- adaptado a esta base de datos: usa los camporees, clubes y perfiles reales.
-- build_seed.py lo añade a setup.sql después de schema.sql.
-- =====================================================================

-- ---------- Roles --------------------------------------------------------
create table if not exists public.roles (
  code        text primary key check (code in ('organizer','club_director','camper')),
  name        text not null,
  description text
);
insert into public.roles (code, name, description) values
  ('organizer',     'Organizador',      'Equipo administrativo del camporee'),
  ('club_director', 'Director de club', 'Dirección de su club y sus miembros'),
  ('camper',        'Acampante',        'Aventurero, Conquistador o Guía Mayor')
on conflict (code) do update set name = excluded.name, description = excluded.description;

-- Perfiles: roles nuevos (antes "participant") y datos de la cuenta.
alter table public.profiles drop constraint if exists profiles_role_check;
update public.profiles set role = 'camper' where role not in ('camper','club_director','organizer');
alter table public.profiles alter column role set default 'camper';
alter table public.profiles add constraint profiles_role_check
  check (role in ('camper','club_director','organizer'));
alter table public.profiles add column if not exists photo_url text;
alter table public.profiles add column if not exists can_view_medical_data boolean not null default false;
alter table public.profiles add column if not exists account_status text not null default 'active';
alter table public.profiles add column if not exists verification_status text not null default 'pending';

-- Clubes: "slug" = id (lo usa la app para unir datos) y nombre del director.
alter table public.clubs add column if not exists slug text generated always as (id::text) stored;
alter table public.clubs add column if not exists director_name text;

-- Camporees: datos de operación del evento en curso.
alter table public.camporees add column if not exists slug text generated always as (id) stored;
alter table public.camporees add column if not exists name text;
alter table public.camporees add column if not exists motto text;
alter table public.camporees add column if not exists location text;
alter table public.camporees add column if not exists dates_label text;
alter table public.camporees add column if not exists registrations_open boolean not null default false;
alter table public.camporees add column if not exists max_capacity int;
alter table public.camporees add column if not exists regulations_summary text;
alter table public.camporees add column if not exists status text not null default 'finished';

create or replace function public.camporee_fill_defaults()
returns trigger language plpgsql as $$
begin
  new.name := coalesce(new.name, new.theme, new.title);
  new.motto := coalesce(new.motto, new.theme);
  new.location := coalesce(new.location, nullif(concat_ws(', ', new.venue, new.city), ''));
  new.status := case
    when new.start_date > current_date then 'upcoming'
    when coalesce(new.end_date, new.start_date) >= current_date then 'active'
    else 'finished' end;
  return new;
end $$;
drop trigger if exists camporees_fill on public.camporees;
create trigger camporees_fill before insert or update on public.camporees
  for each row execute function public.camporee_fill_defaults();
update public.camporees set name = name;  -- rellena las filas existentes

-- ---------- Funciones de rol (sin recursión en RLS) -----------------------
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid() and account_status = 'active'
$$;
create or replace function public.my_club() returns uuid
language sql stable security definer set search_path = public as $$
  select club_id from profiles where id = auth.uid()
$$;
create or replace function public.is_organizer() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() = 'organizer', false)
$$;
create or replace function public.is_director_of(target_club uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() = 'club_director' and public.my_club() = target_club, false)
$$;
create or replace function public.can_manage_club(target_club uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_organizer() or public.is_director_of(target_club)
$$;
grant execute on function public.my_role(), public.my_club(), public.is_organizer(),
  public.is_director_of(uuid), public.can_manage_club(uuid) to anon, authenticated;

-- ---------- Tablas de operación ------------------------------------------
create table if not exists public.events (
  id                   uuid primary key default gen_random_uuid(),
  camporee_id          text not null references public.camporees(id) on delete cascade,
  external_id          int,
  day_id               text,
  day_label            text,
  start_time           text,
  end_time             text,
  title                text not null,
  description          text,
  category             text,
  location_label       text,
  location_slug        text,
  leader_name          text,
  capacity             int,
  status               text not null default 'upcoming',
  cancelled            boolean not null default false,
  schedule_changed     boolean not null default false,
  schedule_change_note text,
  requirements         jsonb not null default '[]'::jsonb,
  materials            jsonb not null default '[]'::jsonb,
  created_at           timestamptz not null default now(),
  unique (camporee_id, external_id)
);

create table if not exists public.map_locations (
  id              uuid primary key default gen_random_uuid(),
  camporee_id     text not null references public.camporees(id) on delete cascade,
  slug            text,
  name            text not null,
  short_label     text,
  category        text,
  location_type   text,
  coord_x         numeric not null default 0,
  coord_y         numeric not null default 0,
  distance_meters int,
  walk_minutes    int,
  hours           text,
  description     text,
  amenities       jsonb not null default '[]'::jsonb,
  is_restricted   boolean not null default false,
  is_emergency    boolean not null default false,
  unique (camporee_id, slug)
);

create table if not exists public.club_camp_sites (
  id             uuid primary key default gen_random_uuid(),
  camporee_id    text references public.camporees(id) on delete cascade,
  club_id        uuid not null references public.clubs(id) on delete cascade,
  slug           text unique,
  sector         text,
  parcel_code    text,
  coord_x        numeric not null default 0,
  coord_y        numeric not null default 0,
  reference_note text,
  kitchen_area   text
);

create table if not exists public.club_camp_photos (
  id           uuid primary key default gen_random_uuid(),
  camp_site_id uuid not null references public.club_camp_sites(id) on delete cascade,
  club_id      uuid references public.clubs(id) on delete cascade,
  image_url    text not null,
  caption      text,
  author_id    uuid references public.profiles(id) on delete set null,
  author_name  text,
  author_role  text,
  created_at   timestamptz not null default now()
);

create table if not exists public.club_menus (
  id           uuid primary key default gen_random_uuid(),
  camporee_id  text references public.camporees(id) on delete cascade,
  club_id      uuid not null references public.clubs(id) on delete cascade,
  day_id       text,
  day_label    text,
  meal_type    text,
  time_range   text,
  dishes       jsonb not null default '[]'::jsonb,
  drink        text,
  kitchen_lead text,
  notes        text,
  allergens    jsonb not null default '[]'::jsonb
);

create table if not exists public.specialties (
  id              uuid primary key default gen_random_uuid(),
  camporee_id     text references public.camporees(id) on delete cascade,
  slug            text unique,
  name            text not null,
  category        text,
  difficulty      text,
  description     text,
  instructor_name text,
  schedule_label  text,
  location_label  text,
  total_spots     int not null default 30,
  spots_available int
);

create table if not exists public.specialty_requirements (
  id           uuid primary key default gen_random_uuid(),
  specialty_id uuid not null references public.specialties(id) on delete cascade,
  description  text not null,
  sort_order   int not null default 0
);

create table if not exists public.specialty_enrollments (
  id                      uuid primary key default gen_random_uuid(),
  specialty_id            uuid not null references public.specialties(id) on delete cascade,
  profile_id              uuid not null references public.profiles(id) on delete cascade,
  validation_status       text not null default 'not_submitted'
                          check (validation_status in ('not_submitted','pending','validated')),
  qr_code                 text,
  qr_payload              text,
  participant_name        text,
  club_name               text,
  zone_name               text,
  attendance_validated    boolean not null default false,
  attendance_validated_at timestamptz,
  attendance_validated_by uuid references public.profiles(id) on delete set null,
  created_at              timestamptz not null default now(),
  unique (specialty_id, profile_id)
);

create table if not exists public.master_guide_requirements (
  id                 uuid primary key default gen_random_uuid(),
  slug               text unique,
  curriculum_version text not null default '2027',
  section            text not null,
  title              text not null,
  description        text not null
);

create table if not exists public.master_guide_progress (
  id                uuid primary key default gen_random_uuid(),
  profile_id        uuid not null references public.profiles(id) on delete cascade,
  requirement_id    uuid not null references public.master_guide_requirements(id) on delete cascade,
  status            text not null default 'pending'
                    check (status in ('pending','submitted','approved','changes_requested')),
  evidence_text     text,
  evidence_url      text,
  reviewer_id       uuid references public.profiles(id) on delete set null,
  reviewer_feedback text,
  updated_at        timestamptz not null default now(),
  unique (profile_id, requirement_id),
  check (reviewer_id is null or reviewer_id <> profile_id)   -- nadie se aprueba a sí mismo
);

create table if not exists public.competitions (
  id          uuid primary key default gen_random_uuid(),
  camporee_id text not null references public.camporees(id) on delete cascade,
  name        text not null,
  category    text not null default 'General',
  max_score   int not null default 100
);

create table if not exists public.competition_scores (
  id             uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  club_id        uuid not null references public.clubs(id) on delete cascade,
  evaluator_id   uuid references public.profiles(id) on delete set null,
  evaluator_name text,
  total_score    int not null,
  penalty        int not null default 0,
  penalty_reason text,
  observations   text,
  medal          text,
  published      boolean not null default false,
  created_at     timestamptz not null default now()
);

create table if not exists public.announcements (
  id           uuid primary key default gen_random_uuid(),
  camporee_id  text references public.camporees(id) on delete cascade,
  club_id      uuid references public.clubs(id) on delete cascade,
  author_id    uuid references public.profiles(id) on delete set null,
  author_label text,
  title        text not null,
  body         text not null,
  audience     text not null default 'all',
  post_type    text,
  featured     boolean not null default false,
  pinned       boolean not null default false,
  image_url    text,
  likes_count  int not null default 0,
  created_at   timestamptz not null default now()
);

create table if not exists public.notifications (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid references public.profiles(id) on delete cascade,  -- nulo = para todos
  club_id       uuid references public.clubs(id) on delete cascade,
  category      text not null,
  title         text not null,
  body          text not null,
  target_screen text,
  important     boolean not null default false,
  target_roles  text[] not null default '{}',
  read          boolean not null default false,
  created_at    timestamptz not null default now()
);

create table if not exists public.lost_items (
  id             uuid primary key default gen_random_uuid(),
  camporee_id    text references public.camporees(id) on delete cascade,
  status         text not null default 'lost',
  title          text not null,
  category       text,
  description    text,
  location_label text,
  location_slug  text,
  reporter_id    uuid references public.profiles(id) on delete set null,
  reporter_name  text,
  contact_point  text,
  created_at     timestamptz not null default now()
);

create table if not exists public.club_equipment (
  id          uuid primary key default gen_random_uuid(),
  club_id     uuid not null references public.clubs(id) on delete cascade,
  name        text not null,
  quantity    int not null default 1,
  condition   text,
  responsible text
);

create table if not exists public.club_budget (
  id         uuid primary key default gen_random_uuid(),
  club_id    uuid not null references public.clubs(id) on delete cascade,
  concept    text not null,
  entry_type text not null,
  amount     numeric not null,
  date_label text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.club_members (
  id                   uuid primary key default gen_random_uuid(),
  club_id              uuid not null references public.clubs(id) on delete cascade,
  profile_id           uuid references public.profiles(id) on delete set null,
  member_code          text,
  full_name            text not null,
  unit_name            text,
  category             text,
  position             text not null default 'Miembro',
  is_minor             boolean not null default false,
  registration_status  text not null default 'pending',
  checked_in           boolean not null default false,
  checked_in_at        text,
  club_meeting_present boolean not null default false,
  credential_status    text not null default 'active'
);

create table if not exists public.camporee_registrations (
  id                uuid primary key default gen_random_uuid(),
  camporee_id       text not null references public.camporees(id) on delete cascade,
  club_id           uuid not null references public.clubs(id) on delete cascade,
  submitted_by      uuid references public.profiles(id) on delete set null,
  submitted_by_name text,
  reviewed_by       uuid references public.profiles(id) on delete set null,
  reviewed_by_name  text,
  status            text not null default 'pending' check (status in ('pending','approved','rejected')),
  payment_status    text not null default 'pending',
  member_names      text[] not null default '{}',
  member_count      int,
  documents_ready   boolean not null default false,
  notes             text,
  created_at        timestamptz not null default now()
);

create table if not exists public.attendance_records (
  id           uuid primary key default gen_random_uuid(),
  camporee_id  text references public.camporees(id) on delete cascade,
  event_id     uuid references public.events(id) on delete cascade,
  profile_id   uuid references public.profiles(id) on delete cascade,
  club_id      uuid references public.clubs(id) on delete set null,
  scanned_by   uuid references public.profiles(id) on delete set null,
  record_scope text not null default 'camporee_event',
  direction    text not null default 'entry' check (direction in ('entry','exit')),
  scanned_at   timestamptz not null default now()
);

create table if not exists public.emergency_reports (
  id               uuid primary key default gen_random_uuid(),
  camporee_id      text references public.camporees(id) on delete cascade,
  reporter_id      uuid references public.profiles(id) on delete set null,
  reporter_name    text,
  reporter_role    text,
  club_id          uuid references public.clubs(id) on delete set null,
  report_type      text not null,
  severity         text not null,
  summary          text not null,
  location_label   text,
  location_consent boolean not null default false,
  medical_notes    text,
  status           text not null default 'open' check (status in ('open','in_progress','resolved')),
  assigned_to      uuid references public.profiles(id) on delete set null,
  assigned_to_name text,
  created_at       timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id         uuid primary key default gen_random_uuid(),
  actor_id   uuid references public.profiles(id) on delete set null,
  actor_name text,
  actor_role text,
  action     text not null,
  resource   text not null,
  metadata   jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------- Permisos de la API ------------------------------------------
grant select on public.roles, public.events, public.map_locations, public.club_camp_sites,
  public.club_camp_photos, public.club_menus, public.specialties, public.specialty_requirements,
  public.master_guide_requirements, public.announcements, public.lost_items,
  public.competitions, public.competition_scores
  to anon, authenticated;
grant select, insert, update, delete on public.events, public.map_locations, public.club_camp_sites,
  public.club_camp_photos, public.club_menus, public.specialties, public.specialty_requirements,
  public.specialty_enrollments, public.master_guide_requirements, public.master_guide_progress,
  public.competitions, public.competition_scores, public.announcements, public.notifications,
  public.lost_items, public.club_equipment, public.club_budget, public.club_members,
  public.camporee_registrations, public.attendance_records, public.emergency_reports
  to authenticated;
grant select, insert on public.audit_logs to authenticated;
grant update (name, motto, location, dates_label, registrations_open, max_capacity,
              regulations_summary) on public.camporees to authenticated;

-- ---------- Reglas de acceso (RLS) ---------------------------------------
do $$
declare t text;
begin
  foreach t in array array['roles','events','map_locations','club_camp_sites','club_camp_photos',
    'club_menus','specialties','specialty_requirements','specialty_enrollments',
    'master_guide_requirements','master_guide_progress','competitions','competition_scores',
    'announcements','notifications','lost_items','club_equipment','club_budget','club_members',
    'camporee_registrations','attendance_records','emergency_reports','audit_logs']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Helper para (re)crear políticas sin errores al volver a ejecutar.
create or replace function pg_temp.policy(t text, n text, body text) returns void
language plpgsql as $$
begin
  execute format('drop policy if exists %I on public.%I', n, t);
  execute format('create policy %I on public.%I %s', n, t, body);
end $$;

-- Lectura pública (catálogo del evento)
select pg_temp.policy('roles', 'lectura', 'for select using (true)');
select pg_temp.policy('events', 'lectura', 'for select using (true)');
select pg_temp.policy('map_locations', 'lectura', 'for select using (true)');
select pg_temp.policy('club_camp_sites', 'lectura', 'for select using (true)');
select pg_temp.policy('club_camp_photos', 'lectura', 'for select using (true)');
select pg_temp.policy('club_menus', 'lectura', 'for select using (true)');
select pg_temp.policy('specialties', 'lectura', 'for select using (true)');
select pg_temp.policy('specialty_requirements', 'lectura', 'for select using (true)');
select pg_temp.policy('master_guide_requirements', 'lectura', 'for select using (true)');
select pg_temp.policy('announcements', 'lectura', 'for select using (true)');
select pg_temp.policy('lost_items', 'lectura', 'for select using (true)');
select pg_temp.policy('competitions', 'lectura', 'for select using (true)');
select pg_temp.policy('competition_scores', 'lectura', 'for select using (published or public.is_organizer())');

-- Solo organizadores: agenda, mapa, especialidades, requisitos de GM, competencias y puntuaciones
select pg_temp.policy('events', 'organizador escribe', 'for all to authenticated using (public.is_organizer()) with check (public.is_organizer())');
select pg_temp.policy('map_locations', 'organizador escribe', 'for all to authenticated using (public.is_organizer()) with check (public.is_organizer())');
select pg_temp.policy('specialties', 'organizador escribe', 'for all to authenticated using (public.is_organizer()) with check (public.is_organizer())');
select pg_temp.policy('specialty_requirements', 'organizador escribe', 'for all to authenticated using (public.is_organizer()) with check (public.is_organizer())');
select pg_temp.policy('master_guide_requirements', 'organizador escribe', 'for all to authenticated using (public.is_organizer()) with check (public.is_organizer())');
select pg_temp.policy('competitions', 'organizador escribe', 'for all to authenticated using (public.is_organizer()) with check (public.is_organizer())');
select pg_temp.policy('competition_scores', 'organizador escribe', 'for all to authenticated using (public.is_organizer()) with check (public.is_organizer())');

-- Organizador o director de ESE club: parcela, fotos, menús, inventario, presupuesto y miembros
select pg_temp.policy('club_camp_sites', 'club escribe', 'for all to authenticated using (public.can_manage_club(club_id)) with check (public.can_manage_club(club_id))');
select pg_temp.policy('club_camp_photos', 'club escribe', 'for all to authenticated using (public.can_manage_club(club_id)) with check (public.can_manage_club(club_id) and author_id = auth.uid())');
select pg_temp.policy('club_menus', 'club escribe', 'for all to authenticated using (public.can_manage_club(club_id)) with check (public.can_manage_club(club_id))');
select pg_temp.policy('club_equipment', 'club gestiona', 'for all to authenticated using (public.can_manage_club(club_id)) with check (public.can_manage_club(club_id))');
select pg_temp.policy('club_budget', 'club gestiona', 'for all to authenticated using (public.can_manage_club(club_id)) with check (public.can_manage_club(club_id))');
select pg_temp.policy('club_members', 'club gestiona', 'for all to authenticated using (public.can_manage_club(club_id)) with check (public.can_manage_club(club_id))');
select pg_temp.policy('club_members', 'miembro se ve', 'for select to authenticated using (profile_id = auth.uid())');

-- Avisos: organizador (todos) o director (solo su club)
select pg_temp.policy('announcements', 'autor publica', 'for insert to authenticated with check (author_id = auth.uid() and (public.is_organizer() or (club_id is not null and public.is_director_of(club_id))))');
select pg_temp.policy('announcements', 'autor edita', 'for update to authenticated using (public.is_organizer() or author_id = auth.uid())');
select pg_temp.policy('announcements', 'autor borra', 'for delete to authenticated using (public.is_organizer() or author_id = auth.uid())');

-- Notificaciones: cada uno ve las suyas, las generales y las de su club
select pg_temp.policy('notifications', 'destinatario ve', 'for select to authenticated using (profile_id = auth.uid() or (profile_id is null and (club_id is null or club_id = public.my_club())) or public.is_organizer())');
select pg_temp.policy('notifications', 'emisor envía', 'for insert to authenticated with check (public.is_organizer() or (club_id is not null and public.is_director_of(club_id)))');
select pg_temp.policy('notifications', 'marcar leída', 'for update to authenticated using (profile_id = auth.uid() or public.is_organizer())');

-- Objetos perdidos: cualquiera con sesión reporta; organizador gestiona
select pg_temp.policy('lost_items', 'reportar', 'for insert to authenticated with check (reporter_id = auth.uid())');
select pg_temp.policy('lost_items', 'gestionar', 'for update to authenticated using (public.is_organizer() or reporter_id = auth.uid())');

-- Especialidades: cada acampante su inscripción; organizador valida
select pg_temp.policy('specialty_enrollments', 'propia', 'for all to authenticated using (profile_id = auth.uid()) with check (profile_id = auth.uid() and validation_status in (''not_submitted'',''pending'') and not attendance_validated)');
select pg_temp.policy('specialty_enrollments', 'organizador valida', 'for all to authenticated using (public.is_organizer()) with check (public.is_organizer())');

-- Carpeta de Guía Mayor: el acampante envía; director/organizador revisa (nunca a sí mismo)
select pg_temp.policy('master_guide_progress', 'propia', 'for all to authenticated using (profile_id = auth.uid()) with check (profile_id = auth.uid() and status in (''pending'',''submitted'') and reviewer_id is null)');
select pg_temp.policy('master_guide_progress', 'revisor', 'for all to authenticated using (public.is_organizer() or exists (select 1 from public.profiles p where p.id = profile_id and public.is_director_of(p.club_id))) with check (reviewer_id = auth.uid() and profile_id <> auth.uid())');

-- Inscripciones al camporee: el director inscribe su club; el organizador revisa
select pg_temp.policy('camporee_registrations', 'director inscribe', 'for insert to authenticated with check (public.is_director_of(club_id) and status = ''pending'' and submitted_by = auth.uid())');
select pg_temp.policy('camporee_registrations', 'ver', 'for select to authenticated using (public.can_manage_club(club_id))');
select pg_temp.policy('camporee_registrations', 'organizador revisa', 'for update to authenticated using (public.is_organizer()) with check (public.is_organizer())');

-- Asistencia: quien escanea es el usuario; la ven el propio acampante, su director y organización
select pg_temp.policy('attendance_records', 'registrar', 'for insert to authenticated with check (scanned_by = auth.uid())');
select pg_temp.policy('attendance_records', 'ver', 'for select to authenticated using (profile_id = auth.uid() or public.can_manage_club(club_id))');

-- Emergencias: cualquiera reporta; ven el que reporta, su director y organización; organización atiende
select pg_temp.policy('emergency_reports', 'reportar', 'for insert to authenticated with check (reporter_id = auth.uid())');
select pg_temp.policy('emergency_reports', 'ver', 'for select to authenticated using (reporter_id = auth.uid() or public.can_manage_club(club_id))');
select pg_temp.policy('emergency_reports', 'atender', 'for update to authenticated using (public.is_organizer()) with check (public.is_organizer())');

-- Auditoría: cada uno registra lo suyo; solo organización la lee
select pg_temp.policy('audit_logs', 'registrar', 'for insert to authenticated with check (actor_id = auth.uid())');
select pg_temp.policy('audit_logs', 'organizador lee', 'for select to authenticated using (public.is_organizer())');

-- Perfiles: además del propio, el director ve los de su club y la organización todos
drop policy if exists "perfil visible a director y organizador" on public.profiles;
create policy "perfil visible a director y organizador" on public.profiles
  for select to authenticated using (public.is_organizer() or public.is_director_of(club_id));

-- Camporee: solo la organización edita los datos del evento
drop policy if exists "organizador edita camporee" on public.camporees;
create policy "organizador edita camporee" on public.camporees
  for update to authenticated using (public.is_organizer()) with check (public.is_organizer());

-- ---------- Almacenamiento de fotos (Supabase Storage) -------------------
-- Bucket público "campconex-media"; cada usuario sube solo dentro de su carpeta
-- (carpeta/<su id>/archivo). Se omite si la base de datos no tiene Storage.
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public)
    values ('campconex-media', 'campconex-media', true)
    on conflict (id) do update set public = true;

    drop policy if exists "campodex subir fotos propias" on storage.objects;
    create policy "campodex subir fotos propias" on storage.objects
      for insert to authenticated
      with check (bucket_id = 'campconex-media' and (storage.foldername(name))[2] = auth.uid()::text);

    drop policy if exists "campodex leer fotos" on storage.objects;
    create policy "campodex leer fotos" on storage.objects
      for select using (bucket_id = 'campconex-media');
  end if;
end $$;


-- =====================================================================
-- CampoDex · TIPOS DE CUENTA, CLUBES, CONTACTOS y ESPECIALIDADES JA
-- Se ejecuta después de schema.sql y schema_operacion.sql (lo hace setup.sql).
--
--  Acampante (camper)        → consulta; no administra nada; no marca sus especialidades.
--  Director  (club_director) → administra UN club (uno por club): miembros, asistencia,
--                              reuniones, información de su club; aprueba especialidades
--                              de los miembros de su club leyendo su QR.
--  Organizador (organizer)   → crea clubes, nombra directores, publica alertas e
--                              información oficial; aprueba especialidades de cualquiera.
-- =====================================================================

-- ---------- Un solo director por club -----------------------------------
create unique index if not exists profiles_one_director_per_club
  on public.profiles (club_id) where role = 'club_director' and club_id is not null;

-- ---------- Solo el organizador crea clubes -----------------------------
create or replace function public.register_club(
  p_association_id text, p_zone_id text, p_name text, p_club_type text,
  p_church_id text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_name text := btrim(regexp_replace(coalesce(p_name,''), '\s+', ' ', 'g'));
begin
  if not public.is_organizer() then
    raise exception 'Solo un organizador puede crear clubes';
  end if;
  if length(v_name) < 3 or length(v_name) > 80 then
    raise exception 'Nombre de club inválido';
  end if;
  if not exists (select 1 from associations where id = p_association_id) then
    raise exception 'Asociación inexistente';
  end if;
  if p_zone_id is not null and not exists (
    select 1 from zones where id = p_zone_id and association_id = p_association_id) then
    raise exception 'La zona no pertenece a la asociación';
  end if;
  if p_church_id is not null and not exists (
    select 1 from churches where id = p_church_id and zone_id is not distinct from p_zone_id) then
    raise exception 'La iglesia no pertenece a la zona';
  end if;

  select id into v_id from clubs
   where association_id = p_association_id
     and zone_id is not distinct from p_zone_id
     and club_type = p_club_type and lower(name) = lower(v_name);
  if v_id is not null then
    update clubs set verified = true where id = v_id;
    return v_id;
  end if;

  insert into clubs (association_id, zone_id, church_id, name, club_type, created_by, verified)
  values (p_association_id, p_zone_id, p_church_id, v_name, p_club_type, auth.uid(), true)
  returning id into v_id;
  return v_id;
end $$;
revoke execute on function public.register_club(text,text,text,text,text) from public, anon;
grant execute on function public.register_club(text,text,text,text,text) to authenticated;

-- ---------- El organizador nombra o retira directores --------------------
create or replace function public.set_club_director(p_profile uuid, p_make_director boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_club uuid; v_role text;
begin
  if not public.is_organizer() then
    raise exception 'Solo un organizador puede nombrar directores';
  end if;
  select club_id, role into v_club, v_role from profiles where id = p_profile;
  if not found then raise exception 'Perfil inexistente'; end if;
  if v_role = 'organizer' then raise exception 'No se puede cambiar el rol de un organizador'; end if;
  if p_make_director then
    if v_club is null then raise exception 'La persona debe pertenecer a un club'; end if;
    if exists (select 1 from profiles where club_id = v_club and role = 'club_director' and id <> p_profile) then
      raise exception 'Ese club ya tiene un director';
    end if;
    update profiles set role = 'club_director' where id = p_profile;
  else
    update profiles set role = 'camper' where id = p_profile;
  end if;
end $$;
revoke execute on function public.set_club_director(uuid, boolean) from public, anon;
grant execute on function public.set_club_director(uuid, boolean) to authenticated;

-- El organizador puede asignar el club de una persona (p. ej. quien se registró sin club).
create or replace function public.set_member_club(p_profile uuid, p_club uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_zone text; v_assoc text; v_church text;
begin
  if not (public.is_organizer() or public.is_director_of(p_club)) then
    raise exception 'Solo un organizador o el director de ese club pueden asignar miembros';
  end if;
  select zone_id, association_id, church_id into v_zone, v_assoc, v_church from clubs where id = p_club;
  if not found then raise exception 'Club inexistente'; end if;
  update profiles
     set club_id = p_club, zone_id = coalesce(v_zone, zone_id),
         association_id = v_assoc, church_id = coalesce(v_church, church_id)
   where id = p_profile
     and (public.is_organizer() or club_id is null);   -- un director solo suma a quien no tiene club
  if not found then raise exception 'No se pudo asignar el club'; end if;
end $$;
revoke execute on function public.set_member_club(uuid, uuid) from public, anon;
grant execute on function public.set_member_club(uuid, uuid) to authenticated;

-- ---------- Contactos para "Mi club no aparece" --------------------------
create table if not exists public.association_contacts (
  id             uuid primary key default gen_random_uuid(),
  association_id text not null references public.associations(id) on delete cascade,
  name           text not null,
  role_label     text,
  phone          text,
  whatsapp       text,
  email          text,
  sort           int not null default 0,
  created_at     timestamptz not null default now()
);
alter table public.association_contacts enable row level security;
grant select on public.association_contacts to anon, authenticated;
grant insert, update, delete on public.association_contacts to authenticated;
drop policy if exists "contactos lectura" on public.association_contacts;
create policy "contactos lectura" on public.association_contacts for select using (true);
drop policy if exists "organizador gestiona contactos" on public.association_contacts;
create policy "organizador gestiona contactos" on public.association_contacts
  for all to authenticated using (public.is_organizer()) with check (public.is_organizer());

-- ---------- Catálogo de especialidades JA y maestrías --------------------
create table if not exists public.honors (
  id         text primary key,            -- ej. 'artes-manuales-ceramica'
  code       text,
  name       text not null,
  category   text not null,
  level      int,
  english    text,
  origin     text,                        -- quién la creó (Asociación General, DSA…)
  sort       int not null default 0
);
alter table public.honors add column if not exists origin text;
alter table public.honors add column if not exists description text;
alter table public.honors add column if not exists requirements jsonb not null default '[]'::jsonb;
create index if not exists honors_category_idx on public.honors(category, sort);

-- Maestrías: "groups" = [{label, min, honor_ids[]}]; "mandatory" = ids obligatorios.
create table if not exists public.honor_masters (
  id             text primary key,
  name           text not null,
  english        text,
  category       text,
  required_count int not null,
  rule           text,
  mandatory      jsonb not null default '[]'::jsonb,
  groups         jsonb not null default '[]'::jsonb,
  sort           int not null default 0
);

-- Especialidades obtenidas: SOLO las registra un director (de su club) o un organizador,
-- normalmente tras leer el QR del acampante. Nadie se registra especialidades a sí mismo.
create table if not exists public.member_honors (
  id                uuid primary key default gen_random_uuid(),
  profile_id        uuid not null references public.profiles(id) on delete cascade,
  honor_id          text not null references public.honors(id) on delete cascade,
  club_id           uuid references public.clubs(id) on delete set null,
  approved_by       uuid references public.profiles(id) on delete set null,
  approved_by_name  text not null,
  approved_at       timestamptz not null default now(),
  evidence_url      text,               -- foto de la firma (Storage)
  signature_svg     text,               -- firma digital dibujada (trazos SVG)
  notes             text,
  unique (profile_id, honor_id),
  check (approved_by is null or approved_by <> profile_id)
);
create index if not exists member_honors_profile_idx on public.member_honors(profile_id);

alter table public.honors enable row level security;
alter table public.honor_masters enable row level security;
alter table public.member_honors enable row level security;
grant select on public.honors, public.honor_masters to anon, authenticated;
grant select, insert, update, delete on public.member_honors to authenticated;

drop policy if exists "catalogo lectura" on public.honors;
create policy "catalogo lectura" on public.honors for select using (true);
drop policy if exists "catalogo lectura" on public.honor_masters;
create policy "catalogo lectura" on public.honor_masters for select using (true);

drop policy if exists "ver especialidades" on public.member_honors;
create policy "ver especialidades" on public.member_honors for select to authenticated using (
  profile_id = auth.uid()
  or public.is_organizer()
  or exists (select 1 from public.profiles p where p.id = profile_id and public.is_director_of(p.club_id))
);
drop policy if exists "aprobar especialidades" on public.member_honors;
create policy "aprobar especialidades" on public.member_honors for insert to authenticated with check (
  approved_by = auth.uid() and profile_id <> auth.uid()
  and (public.is_organizer()
       or exists (select 1 from public.profiles p where p.id = profile_id and public.is_director_of(p.club_id)))
);
drop policy if exists "corregir especialidades" on public.member_honors;
create policy "corregir especialidades" on public.member_honors for update to authenticated using (
  public.is_organizer() or approved_by = auth.uid()
) with check (approved_by = auth.uid() and profile_id <> auth.uid());
drop policy if exists "retirar especialidades" on public.member_honors;
create policy "retirar especialidades" on public.member_honors for delete to authenticated using (
  public.is_organizer() or approved_by = auth.uid()
);

-- ---------- Avisos oficiales: solo el organizador publica para todos -----
-- (schema_operacion ya limita al director a su propio club)


-- =====================================================================
-- CampoDex · RED SOCIAL: perfiles públicos, amistades, mensajes, XP
-- Se ejecuta después de schema_roles.sql (lo hace setup.sql).
--
--  · Cada persona tiene foto y una frase ("bio") que edita ella misma.
--  · Solicitudes de amistad: se envían desde el perfil de la otra persona.
--  · Mensajes directos: solo entre amigos aceptados.
--  · Protección de menores: un menor de 18 años solo puede conectar con
--    personas de SU MISMO CLUB (y viceversa). Cualquiera puede bloquear y
--    reportar; los reportes los revisa un organizador.
--  · XP: especialidades (según nivel), maestrías, asistencia a actividades,
--    reuniones de club y tareas que el director premia (tabla xp_awards).
-- =====================================================================

-- ---------- Perfil público ---------------------------------------------
alter table public.profiles add column if not exists photo_url text;
alter table public.profiles add column if not exists bio text;
alter table public.profiles drop constraint if exists profiles_bio_len;
alter table public.profiles add constraint profiles_bio_len check (bio is null or length(bio) <= 160);
grant update (photo_url, bio) on public.profiles to authenticated;

create or replace function public.is_minor(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select birth_date > (current_date - interval '18 years')::date
                   from profiles where id = p), true)
$$;

-- ---------- Bloqueos y reportes ----------------------------------------
create table if not exists public.user_blocks (
  blocker    uuid not null references public.profiles(id) on delete cascade,
  blocked    uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);

create table if not exists public.user_reports (
  id          uuid primary key default gen_random_uuid(),
  reporter    uuid not null references public.profiles(id) on delete cascade,
  reported    uuid not null references public.profiles(id) on delete cascade,
  message_id  uuid,
  reason      text not null check (length(reason) between 3 and 500),
  status      text not null default 'open' check (status in ('open','reviewed')),
  created_at  timestamptz not null default now()
);

-- ¿Pueden conectar estas dos personas? (amistad y mensajes)
create or replace function public.can_connect(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select a is not null and b is not null and a <> b
     and exists (select 1 from profiles where id = a)
     and exists (select 1 from profiles where id = b)
     and not exists (select 1 from user_blocks
                      where (blocker = a and blocked = b) or (blocker = b and blocked = a))
     and (
       (not public.is_minor(a) and not public.is_minor(b))
       or exists (select 1 from profiles pa join profiles pb on pa.club_id = pb.club_id
                   where pa.id = a and pb.id = b and pa.club_id is not null)
     )
$$;

-- ---------- Amistades ---------------------------------------------------
create table if not exists public.friendships (
  id            uuid primary key default gen_random_uuid(),
  requester     uuid not null references public.profiles(id) on delete cascade,
  addressee     uuid not null references public.profiles(id) on delete cascade,
  status        text not null default 'pending' check (status in ('pending','accepted')),
  created_at    timestamptz not null default now(),
  responded_at  timestamptz,
  check (requester <> addressee)
);
create unique index if not exists friendships_pair_idx
  on public.friendships (least(requester, addressee), greatest(requester, addressee));

create or replace function public.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from friendships
                  where status = 'accepted'
                    and ((requester = a and addressee = b) or (requester = b and addressee = a)))
$$;

-- ---------- Mensajes directos ------------------------------------------
create table if not exists public.messages (
  id          uuid primary key default gen_random_uuid(),
  sender      uuid not null references public.profiles(id) on delete cascade,
  recipient   uuid not null references public.profiles(id) on delete cascade,
  body        text not null check (length(btrim(body)) between 1 and 2000),
  created_at  timestamptz not null default now(),
  read_at     timestamptz,
  check (sender <> recipient)
);
create index if not exists messages_pair_idx on public.messages (sender, recipient, created_at desc);
create index if not exists messages_recipient_idx on public.messages (recipient, read_at);

-- ---------- XP por tareas y reuniones (lo da el director u organizador) --
create table if not exists public.xp_awards (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  club_id     uuid references public.clubs(id) on delete set null,
  awarded_by  uuid references public.profiles(id) on delete set null,
  kind        text not null default 'tarea' check (kind in ('tarea','reunion','servicio','otro')),
  points      int not null check (points between 1 and 500),
  reason      text not null check (length(reason) between 3 and 200),
  created_at  timestamptz not null default now(),
  check (awarded_by is null or awarded_by <> profile_id)
);
create index if not exists xp_awards_profile_idx on public.xp_awards (profile_id);

-- ---------- Seguridad (RLS) -------------------------------------------
alter table public.user_blocks  enable row level security;
alter table public.user_reports enable row level security;
alter table public.friendships  enable row level security;
alter table public.messages     enable row level security;
alter table public.xp_awards    enable row level security;

grant select, insert, delete on public.user_blocks to authenticated;
grant select, insert, update on public.user_reports to authenticated;
grant select, insert, update, delete on public.friendships to authenticated;
grant select, insert, delete on public.messages to authenticated;
grant update (read_at) on public.messages to authenticated;
grant select, insert, delete on public.xp_awards to authenticated;

drop policy if exists "mis bloqueos" on public.user_blocks;
create policy "mis bloqueos" on public.user_blocks for all to authenticated
  using (blocker = auth.uid()) with check (blocker = auth.uid());

drop policy if exists "reportar" on public.user_reports;
create policy "reportar" on public.user_reports for insert to authenticated
  with check (reporter = auth.uid() and reported <> auth.uid());
drop policy if exists "ver reportes" on public.user_reports;
create policy "ver reportes" on public.user_reports for select to authenticated
  using (reporter = auth.uid() or public.is_organizer());
drop policy if exists "revisar reportes" on public.user_reports;
create policy "revisar reportes" on public.user_reports for update to authenticated
  using (public.is_organizer()) with check (public.is_organizer());

drop policy if exists "ver mis amistades" on public.friendships;
create policy "ver mis amistades" on public.friendships for select to authenticated
  using (requester = auth.uid() or addressee = auth.uid());
drop policy if exists "enviar solicitud" on public.friendships;
create policy "enviar solicitud" on public.friendships for insert to authenticated
  with check (requester = auth.uid() and status = 'pending' and public.can_connect(requester, addressee));
drop policy if exists "aceptar solicitud" on public.friendships;
create policy "aceptar solicitud" on public.friendships for update to authenticated
  using (addressee = auth.uid() and status = 'pending')
  with check (addressee = auth.uid() and status = 'accepted' and public.can_connect(requester, addressee));
drop policy if exists "quitar amistad" on public.friendships;
create policy "quitar amistad" on public.friendships for delete to authenticated
  using (requester = auth.uid() or addressee = auth.uid());

drop policy if exists "ver mis mensajes" on public.messages;
create policy "ver mis mensajes" on public.messages for select to authenticated
  using (sender = auth.uid() or recipient = auth.uid());
drop policy if exists "enviar mensaje" on public.messages;
create policy "enviar mensaje" on public.messages for insert to authenticated
  with check (sender = auth.uid() and public.are_friends(sender, recipient)
              and public.can_connect(sender, recipient));
drop policy if exists "marcar leido" on public.messages;
create policy "marcar leido" on public.messages for update to authenticated
  using (recipient = auth.uid()) with check (recipient = auth.uid());
drop policy if exists "borrar mi mensaje" on public.messages;
create policy "borrar mi mensaje" on public.messages for delete to authenticated
  using (sender = auth.uid());

drop policy if exists "ver xp" on public.xp_awards;
create policy "ver xp" on public.xp_awards for select to authenticated
  using (profile_id = auth.uid() or public.is_organizer()
         or exists (select 1 from profiles p where p.id = profile_id and public.is_director_of(p.club_id)));
drop policy if exists "dar xp" on public.xp_awards;
create policy "dar xp" on public.xp_awards for insert to authenticated
  with check (awarded_by = auth.uid() and profile_id <> auth.uid()
              and (public.is_organizer()
                   or exists (select 1 from profiles p where p.id = profile_id and public.is_director_of(p.club_id))));
drop policy if exists "retirar xp" on public.xp_awards;
create policy "retirar xp" on public.xp_awards for delete to authenticated
  using (awarded_by = auth.uid() or public.is_organizer());

-- Mensajes en tiempo real (Supabase Realtime), si la publicación existe.
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when others then null; end $$;

-- ---------- Funciones para la app (solo devuelven datos públicos) -----

-- Datos para calcular el XP y el rango de una persona.
create or replace function public.xp_inputs(p uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'honors', coalesce((select jsonb_agg(jsonb_build_object('honor_id', honor_id, 'approved_at', approved_at)
                                         order by approved_at desc)
                        from member_honors where profile_id = p), '[]'::jsonb),
    'events', (select count(*) from attendance_records
                where profile_id = p and direction = 'entry' and record_scope = 'camporee_event'),
    'meetings', (select count(*) from attendance_records
                  where profile_id = p and direction = 'entry' and record_scope = 'club_meeting'),
    'task_points', coalesce((select sum(points) from xp_awards where profile_id = p), 0)
  )
$$;

-- Buscar personas con quienes puedo conectar.
create or replace function public.search_people(q text) returns table (
  id uuid, full_name text, photo_url text, category text, club_name text, association_code text
) language sql stable security definer set search_path = public as $$
  select pr.id, pr.full_name, pr.photo_url, pr.category, c.name, a.code
    from profiles pr
    left join clubs c on c.id = pr.club_id
    left join associations a on a.id = pr.association_id
   where auth.uid() is not null
     and pr.id <> auth.uid()
     and length(btrim(coalesce(q, ''))) >= 2
     and (pr.full_name ilike '%' || btrim(q) || '%' or pr.unique_code ilike btrim(q))
     and public.can_connect(auth.uid(), pr.id)
   order by (pr.club_id is not distinct from (select club_id from profiles where id = auth.uid())) desc,
            pr.full_name
   limit 30
$$;

-- Perfil público de una persona (solo si puedo conectar con ella, es mi amiga o soy organizador).
create or replace function public.public_profile(p uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); r jsonb; f record;
begin
  if me is null then return null; end if;
  if not (p = me or public.are_friends(me, p) or public.can_connect(me, p) or public.is_organizer()) then
    return null;
  end if;
  select * into f from friendships
   where (requester = me and addressee = p) or (requester = p and addressee = me);
  select jsonb_build_object(
    'id', pr.id, 'full_name', pr.full_name, 'photo_url', pr.photo_url, 'bio', pr.bio,
    'category', pr.category, 'position', pr.position, 'role', pr.role,
    'club_name', c.name, 'association_name', a.name, 'member_since', pr.created_at,
    'friend_count', (select count(*) from friendships
                      where status = 'accepted' and (requester = p or addressee = p)),
    'friendship', case when f.id is null then 'none'
                       when f.status = 'accepted' then 'friends'
                       when f.requester = me then 'sent' else 'received' end,
    'friendship_id', f.id,
    'blocked', exists (select 1 from user_blocks where blocker = me and blocked = p),
    'can_connect', public.can_connect(me, p),
    'xp', public.xp_inputs(p)
  ) into r
  from profiles pr
  left join clubs c on c.id = pr.club_id
  left join associations a on a.id = pr.association_id
  where pr.id = p;
  return r;
end $$;

-- Mis amistades y solicitudes, con los datos públicos de la otra persona.
create or replace function public.my_friends() returns table (
  friendship_id uuid, other_id uuid, full_name text, photo_url text, club_name text,
  status text, direction text, created_at timestamptz
) language sql stable security definer set search_path = public as $$
  select f.id, o.id, o.full_name, o.photo_url, c.name, f.status,
         case when f.requester = auth.uid() then 'sent' else 'received' end, f.created_at
    from friendships f
    join profiles o on o.id = case when f.requester = auth.uid() then f.addressee else f.requester end
    left join clubs c on c.id = o.club_id
   where auth.uid() in (f.requester, f.addressee)
   order by f.status, o.full_name
$$;

-- Mis conversaciones: último mensaje y no leídos por persona.
create or replace function public.my_conversations() returns table (
  other_id uuid, full_name text, photo_url text, last_body text, last_at timestamptz,
  last_from_me boolean, unread int
) language sql stable security definer set search_path = public as $$
  with mine as (
    select m.*, case when m.sender = auth.uid() then m.recipient else m.sender end as other
      from messages m where auth.uid() in (m.sender, m.recipient)
  ), last as (
    select distinct on (other) other, body, created_at, sender = auth.uid() as from_me
      from mine order by other, created_at desc
  )
  select l.other, o.full_name, o.photo_url, l.body, l.created_at, l.from_me,
         (select count(*)::int from mine x where x.other = l.other and x.recipient = auth.uid() and x.read_at is null)
    from last l join profiles o on o.id = l.other
   order by l.created_at desc
$$;

revoke execute on function public.is_minor(uuid), public.can_connect(uuid, uuid), public.are_friends(uuid, uuid),
  public.xp_inputs(uuid), public.search_people(text), public.public_profile(uuid),
  public.my_friends(), public.my_conversations() from public, anon;
grant execute on function public.is_minor(uuid), public.can_connect(uuid, uuid), public.are_friends(uuid, uuid),
  public.xp_inputs(uuid), public.search_people(text), public.public_profile(uuid),
  public.my_friends(), public.my_conversations() to authenticated;


-- =====================================================================
-- CampoDex · MODO CAMPOREE y MISIONES DIARIAS
-- Se ejecuta después de schema_social.sql (lo hace setup.sql).
--
--  · Modo camporee: cuando un acampante llega al camporee, un ORGANIZADOR
--    en la puerta lo marca como "dentro" (escaneando su código). Mientras
--    esté dentro, la app le muestra el mapa, el ranking de clubes y las
--    demás funciones que solo se usan en el camporee. Solo un organizador
--    puede cambiar este estado.
--  · Misiones diarias: tareas pequeñas que dan poco XP (máximo 30 al día).
--    Se reclaman con claim_mission(); los puntos los fija la base de datos.
-- =====================================================================

-- ---------- Modo camporee -----------------------------------------------
create table if not exists public.camporee_presence (
  camporee_id    text not null references public.camporees(id) on delete cascade,
  profile_id     uuid not null references public.profiles(id) on delete cascade,
  status         text not null default 'in' check (status in ('in','out')),
  checked_in_at  timestamptz not null default now(),
  checked_out_at timestamptz,
  updated_by     uuid references public.profiles(id) on delete set null,
  primary key (camporee_id, profile_id)
);
create index if not exists camporee_presence_profile_idx on public.camporee_presence (profile_id);

alter table public.camporee_presence enable row level security;
grant select on public.camporee_presence to authenticated;
-- Nadie escribe directamente: solo con set_camporee_presence() (organizadores).
drop policy if exists "ver presencia" on public.camporee_presence;
create policy "ver presencia" on public.camporee_presence for select to authenticated
  using (profile_id = auth.uid() or public.is_organizer()
         or exists (select 1 from profiles p where p.id = profile_id and public.is_director_of(p.club_id)));

do $$ begin
  alter publication supabase_realtime add table public.camporee_presence;
exception when others then null; end $$;

-- Fecha de hoy en República Dominicana.
create or replace function public.today_rd() returns date
language sql stable as $$ select (now() at time zone 'America/Santo_Domingo')::date $$;

-- El organizador marca entrada (p_in = true) o salida (false) por código o id.
create or replace function public.set_camporee_presence(p_code text, p_camporee text, p_in boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_name text;
begin
  if not public.is_organizer() then
    raise exception 'Solo un organizador puede activar el modo camporee' using errcode = '42501';
  end if;
  select id, full_name into v_id, v_name from profiles
   where unique_code ilike btrim(p_code) or id::text = btrim(p_code)
   limit 1;
  if v_id is null then
    raise exception 'No existe nadie con el código %', p_code using errcode = 'P0002';
  end if;
  if not exists (select 1 from camporees where id = p_camporee) then
    raise exception 'Camporee desconocido' using errcode = 'P0002';
  end if;
  -- (schema_inscritos.sql la redefine: exige QR activo y hace entrar al grupo del director.)
  insert into camporee_presence (camporee_id, profile_id, status, checked_in_at, checked_out_at, updated_by)
  values (p_camporee, v_id, case when p_in then 'in' else 'out' end, now(),
          case when p_in then null else now() end, auth.uid())
  on conflict (camporee_id, profile_id) do update
    set status = excluded.status,
        checked_in_at = case when p_in then now() else camporee_presence.checked_in_at end,
        checked_out_at = case when p_in then null else now() end,
        updated_by = auth.uid();
  return jsonb_build_object('profile_id', v_id, 'full_name', v_name, 'status', case when p_in then 'in' else 'out' end);
end $$;

-- ¿Estoy dentro de un camporee ahora? Solo durante sus fechas: antes de que
-- empiece o después de que termine nadie está en modo camporee.
create or replace function public.my_camporee_status() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('camporee_id', c.id, 'title', c.title, 'since', cp.checked_in_at)
    from camporee_presence cp
    join camporees c on c.id = cp.camporee_id
   where cp.profile_id = auth.uid()
     and cp.status = 'in'
     and c.date_precision = 'day'
     and public.today_rd() between c.start_date and coalesce(c.end_date, c.start_date)
   order by cp.checked_in_at desc
   limit 1
$$;

-- ---------- Misiones diarias -------------------------------------------
create table if not exists public.mission_claims (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  day        date not null,
  mission    text not null,
  points     int not null check (points between 1 and 50),
  created_at timestamptz not null default now(),
  primary key (profile_id, day, mission)
);
alter table public.mission_claims enable row level security;
grant select on public.mission_claims to authenticated;
drop policy if exists "mis misiones" on public.mission_claims;
create policy "mis misiones" on public.mission_claims for select to authenticated
  using (profile_id = auth.uid());

-- Puntos de cada misión (la app muestra los mismos en rankService.ts).
create or replace function public.mission_points(m text) returns int
language sql immutable as $$
  select case m
    when 'reflexion-leer'      then 5
    when 'reflexion-compartir' then 10
    when 'mensaje-amigo'       then 5
    when 'especialidad'        then 5
    when 'agenda'              then 5
  end
$$;

create or replace function public.claim_mission(m text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_pts int := public.mission_points(m);
  v_day date := public.today_rd();
  v_new int;
begin
  if auth.uid() is null then
    raise exception 'Inicia sesión' using errcode = '42501';
  end if;
  if v_pts is null then
    raise exception 'Misión desconocida' using errcode = '22023';
  end if;
  -- Esta se puede comprobar: tiene que haber un mensaje enviado hoy.
  if m = 'mensaje-amigo' and not exists (
       select 1 from messages where sender = auth.uid()
          and (created_at at time zone 'America/Santo_Domingo')::date = v_day) then
    raise exception 'Primero envía un mensaje a un amigo' using errcode = '22023';
  end if;
  insert into mission_claims (profile_id, day, mission, points)
  values (auth.uid(), v_day, m, v_pts)
  on conflict do nothing;
  get diagnostics v_new = row_count;
  return jsonb_build_object('mission', m, 'points', v_pts, 'new', v_new > 0);
end $$;

create or replace function public.my_missions_today() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(mission), '{}') from mission_claims
   where profile_id = auth.uid() and day = public.today_rd()
$$;

-- XP: ahora también suma las misiones (reemplaza la versión de schema_social.sql).
create or replace function public.xp_inputs(p uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'honors', coalesce((select jsonb_agg(jsonb_build_object('honor_id', honor_id, 'approved_at', approved_at)
                                         order by approved_at desc)
                        from member_honors where profile_id = p), '[]'::jsonb),
    'events', (select count(*) from attendance_records
                where profile_id = p and direction = 'entry' and record_scope = 'camporee_event'),
    'meetings', (select count(*) from attendance_records
                  where profile_id = p and direction = 'entry' and record_scope = 'club_meeting'),
    'task_points', coalesce((select sum(points) from xp_awards where profile_id = p), 0),
    'mission_points', coalesce((select sum(points) from mission_claims where profile_id = p), 0)
  )
$$;

revoke execute on function public.set_camporee_presence(text, text, boolean), public.my_camporee_status(),
  public.claim_mission(text), public.my_missions_today() from public, anon;
grant execute on function public.set_camporee_presence(text, text, boolean), public.my_camporee_status(),
  public.claim_mission(text), public.my_missions_today(), public.today_rd(), public.mission_points(text)
  to authenticated;


-- =====================================================================
-- CampoDex · CLASES PROGRESIVAS y TARJETA DE CLASE
-- Se ejecuta después de schema_camporee_misiones.sql (lo hace setup.sql).
--
--  · Cada conquistador elige la clase que está haciendo (Amigo, Compañero,
--    Explorador, Orientador, Viajero o Guía). Guía Mayor no está: la
--    imparte la asociación/misión.
--  · Si no es Amigo, sube fotos (tarjeta firmada o certificado de
--    graduación) de la clase anterior. Las fotos van a un bucket PRIVADO:
--    solo las ven el dueño, el director de su club y los organizadores.
--  · El director u organizador aprueba o rechaza la evidencia.
--  · class_progress guarda los puntos de la tarjeta que se van tachando.
-- =====================================================================

create table if not exists public.class_enrollments (
  profile_id  uuid primary key references public.profiles(id) on delete cascade,
  class_id    text not null check (class_id in ('amigo','companero','explorador','orientador','viajero','guia')),
  status      text not null default 'sin-evidencia'
              check (status in ('sin-evidencia','pendiente','aprobada','rechazada')),
  evidence    jsonb not null default '[]'::jsonb,   -- [{kind:'tarjeta'|'certificado', path:'<uid>/archivo.jpg'}]
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  updated_at  timestamptz not null default now()
);

alter table public.class_enrollments enable row level security;
grant select on public.class_enrollments to authenticated;
-- Se escribe solo con set_my_class() y review_class_evidence().
drop policy if exists "ver clase" on public.class_enrollments;
create policy "ver clase" on public.class_enrollments for select to authenticated
  using (profile_id = auth.uid() or public.is_organizer()
         or exists (select 1 from profiles p where p.id = profile_id and public.is_director_of(p.club_id)));

create table if not exists public.class_progress (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  class_id   text not null check (class_id in ('amigo','companero','explorador','orientador','viajero','guia')),
  item_id    text not null check (item_id ~ '^[a-z]+-[0-9]+-[0-9]+$'),
  done_at    timestamptz not null default now(),
  primary key (profile_id, class_id, item_id)
);

alter table public.class_progress enable row level security;
grant select, insert, update, delete on public.class_progress to authenticated;
drop policy if exists "ver progreso de clase" on public.class_progress;
create policy "ver progreso de clase" on public.class_progress for select to authenticated
  using (profile_id = auth.uid() or public.is_organizer()
         or exists (select 1 from profiles p where p.id = profile_id and public.is_director_of(p.club_id)));
drop policy if exists "marcar mi progreso" on public.class_progress;
create policy "marcar mi progreso" on public.class_progress for insert to authenticated
  with check (profile_id = auth.uid());
drop policy if exists "editar mi progreso" on public.class_progress;
create policy "editar mi progreso" on public.class_progress for update to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
drop policy if exists "borrar mi progreso" on public.class_progress;
create policy "borrar mi progreso" on public.class_progress for delete to authenticated
  using (profile_id = auth.uid());

-- Elegir o cambiar la clase propia. Las rutas de evidencia deben estar
-- en la carpeta del propio usuario. Amigo queda aprobada (no hay clase anterior).
create or replace function public.set_my_class(p_class text, p_evidence jsonb default '[]'::jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  ev jsonb := coalesce(p_evidence, '[]'::jsonb);
  st text;
  prev text;
  x jsonb;
begin
  if me is null then raise exception 'Inicia sesión'; end if;
  if p_class not in ('amigo','companero','explorador','orientador','viajero','guia') then
    raise exception 'Clase no válida';
  end if;
  if jsonb_typeof(ev) <> 'array' or jsonb_array_length(ev) > 6 then
    raise exception 'Evidencia no válida';
  end if;
  for x in select * from jsonb_array_elements(ev) loop
    if (x->>'kind') not in ('tarjeta','certificado')
       or coalesce(x->>'path','') not like me::text || '/%' then
      raise exception 'Evidencia no válida';
    end if;
  end loop;

  select class_id into prev from class_enrollments where profile_id = me;
  st := case when p_class = 'amigo' then 'aprobada'
             when jsonb_array_length(ev) > 0 then 'pendiente'
             else 'sin-evidencia' end;

  insert into class_enrollments (profile_id, class_id, status, evidence, updated_at)
  values (me, p_class, st, ev, now())
  on conflict (profile_id) do update
    set class_id = excluded.class_id, status = excluded.status, evidence = excluded.evidence,
        reviewed_by = null, reviewed_at = null, updated_at = now();

  -- Si cambió de clase, empieza la tarjeta nueva desde cero.
  if prev is not null and prev <> p_class then
    delete from class_progress where profile_id = me and class_id = prev;
  end if;
  return jsonb_build_object('class', p_class, 'status', st);
end $$;

-- Director del club de la persona u organizador: aprueba o rechaza la evidencia.
create or replace function public.review_class_evidence(p_profile uuid, p_approve boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  select club_id into c from profiles where id = p_profile;
  if not (public.is_organizer() or public.is_director_of(c)) then
    raise exception 'Solo el director del club o un organizador puede revisar';
  end if;
  update class_enrollments
     set status = case when p_approve then 'aprobada' else 'rechazada' end,
         reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now()
   where profile_id = p_profile;
end $$;

revoke all on function public.set_my_class(text, jsonb) from public, anon;
revoke all on function public.review_class_evidence(uuid, boolean) from public, anon;
grant execute on function public.set_my_class(text, jsonb) to authenticated;
grant execute on function public.review_class_evidence(uuid, boolean) to authenticated;

-- ---------- Bucket privado para las fotos de evidencia -------------------
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public)
    values ('class-evidence', 'class-evidence', false)
    on conflict (id) do update set public = false;

    drop policy if exists "evidencia de clase subir" on storage.objects;
    create policy "evidencia de clase subir" on storage.objects
      for insert to authenticated
      with check (bucket_id = 'class-evidence' and (storage.foldername(name))[1] = auth.uid()::text);

    drop policy if exists "evidencia de clase ver" on storage.objects;
    create policy "evidencia de clase ver" on storage.objects
      for select to authenticated
      using (bucket_id = 'class-evidence' and (
        (storage.foldername(name))[1] = auth.uid()::text
        or public.is_organizer()
        or exists (select 1 from profiles p
                   where p.id::text = (storage.foldername(name))[1] and public.is_director_of(p.club_id))));
  end if;
end $$;


-- =====================================================================
-- CampoDex · MEMBRESÍA DEL CLUB y ESTADO DEL QR
-- Se ejecuta después de schema_clases.sql (lo hace setup.sql).
--
--  1. El organizador crea un club y le asigna su director en el mismo paso
--     (create_club_with_director).
--  2. Quien se registra eligiendo un club queda como solicitud "pendiente".
--  3. El director de ese club ve la solicitud y la evidencia de su clase, y
--     la aprueba o rechaza (review_member). Al aprobar, la evidencia de la
--     clase queda aprobada también.
--  4. El QR solo queda ACTIVO si la persona tiene club, su membresía está
--     activa y la evidencia de su clase fue aprobada (my_credential_status).
--     El director puede marcar a un miembro como inactivo.
-- =====================================================================

-- ---------- Estado de la membresía ---------------------------------------
--  none     → sin club
--  pending  → pidió entrar al club; espera al director
--  active   → miembro aprobado
--  rejected → el director rechazó la solicitud
--  inactive → el director lo marcó como inactivo
alter table public.profiles add column if not exists membership_status text;
-- Solo la primera vez: quien ya tenía club se considera miembro activo.
update public.profiles
   set membership_status = case when club_id is null then 'none' else 'active' end
 where membership_status is null;
alter table public.profiles alter column membership_status set default 'none';
alter table public.profiles alter column membership_status set not null;
alter table public.profiles drop constraint if exists profiles_membership_status_check;
alter table public.profiles add constraint profiles_membership_status_check
  check (membership_status in ('none','pending','active','rejected','inactive'));
alter table public.profiles add column if not exists membership_note text;
alter table public.profiles add column if not exists membership_reviewed_at timestamptz;

-- Las funciones de confianza (director/organizador) marcan la transacción
-- para que el disparador no vuelva a poner la membresía en "pendiente".
create or replace function public.mark_trusted() returns void
language sql as $$ select set_config('campodex.trusted', 'on', true) $$;
revoke all on function public.mark_trusted() from public, anon, authenticated;

create or replace function public.membership_guard()
returns trigger language plpgsql as $$
declare trusted boolean := coalesce(current_setting('campodex.trusted', true), '') = 'on';
begin
  if tg_op = 'INSERT' then
    if not trusted then
      new.membership_status := case when new.club_id is null then 'none' else 'pending' end;
    end if;
    return new;
  end if;
  if new.club_id is distinct from old.club_id and not trusted then
    -- Cambiar de club uno mismo = nueva solicitud al director del club nuevo.
    new.membership_status := case when new.club_id is null then 'none' else 'pending' end;
    new.membership_note := null;
    new.membership_reviewed_at := null;
    -- Un director que se cambia de club deja de ser director.
    if old.role = 'club_director' then new.role := 'camper'; end if;
  end if;
  return new;
end $$;
drop trigger if exists profiles_membership_guard on public.profiles;
create trigger profiles_membership_guard before insert or update on public.profiles
  for each row execute function public.membership_guard();

-- ---------- Funciones existentes, ahora con membresía activa -------------
create or replace function public.set_club_director(p_profile uuid, p_make_director boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_club uuid; v_role text;
begin
  if not public.is_organizer() then
    raise exception 'Solo un organizador puede nombrar directores';
  end if;
  select club_id, role into v_club, v_role from profiles where id = p_profile;
  if not found then raise exception 'Perfil inexistente'; end if;
  if v_role = 'organizer' then raise exception 'No se puede cambiar el rol de un organizador'; end if;
  perform public.mark_trusted();
  if p_make_director then
    if v_club is null then raise exception 'La persona debe pertenecer a un club'; end if;
    if exists (select 1 from profiles where club_id = v_club and role = 'club_director' and id <> p_profile) then
      raise exception 'Ese club ya tiene un director';
    end if;
    update profiles set role = 'club_director', membership_status = 'active',
                        membership_reviewed_at = now() where id = p_profile;
  else
    update profiles set role = 'camper' where id = p_profile;
  end if;
end $$;

create or replace function public.set_member_club(p_profile uuid, p_club uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_zone text; v_assoc text; v_church text;
begin
  if not (public.is_organizer() or public.is_director_of(p_club)) then
    raise exception 'Solo un organizador o el director de ese club pueden asignar miembros';
  end if;
  select zone_id, association_id, church_id into v_zone, v_assoc, v_church from clubs where id = p_club;
  if not found then raise exception 'Club inexistente'; end if;
  perform public.mark_trusted();
  update profiles
     set club_id = p_club, zone_id = coalesce(v_zone, zone_id),
         association_id = v_assoc, church_id = coalesce(v_church, church_id),
         membership_status = 'active', membership_note = null, membership_reviewed_at = now()
   where id = p_profile
     and (public.is_organizer() or club_id is null or club_id = p_club);
  if not found then raise exception 'No se pudo asignar el club'; end if;
end $$;

-- ---------- 1. Crear club con su director --------------------------------
-- p_director: código único (CQ-2026-ABC123) o correo de una persona con cuenta.
-- Contraseña temporal: el organizador puede crear la cuenta del director (correo y
-- contraseña temporal) justo antes de llamar a esta función con p_temp_password = true.
-- Esa cuenta debe cambiar la contraseña al entrar (must_change_password).
alter table public.profiles add column if not exists must_change_password boolean not null default false;

drop function if exists public.create_club_with_director(text,text,text,text,text,text);
create or replace function public.create_club_with_director(
  p_association_id text, p_zone_id text, p_name text, p_club_type text,
  p_church_id text, p_director text, p_temp_password boolean default false
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_club uuid;
  v_dir  uuid;
  v_role text;
  v_old_club uuid;
  v_dir_name text;
  v_created timestamptz;
  v_key text := lower(btrim(coalesce(p_director, '')));
begin
  if not public.is_organizer() then
    raise exception 'Solo un organizador puede crear clubes';
  end if;
  if v_key = '' then raise exception 'Indica el director del club'; end if;

  select id, role, club_id, full_name, created_at into v_dir, v_role, v_old_club, v_dir_name, v_created
    from profiles
   where lower(unique_code) = v_key or lower(email) = v_key
   limit 1;
  if v_dir is null then
    raise exception 'No hay ninguna cuenta con ese código o correo. El director debe registrarse primero';
  end if;
  if v_role = 'organizer' then raise exception 'Un organizador no puede ser director de club'; end if;
  -- Solo se marca «cambiar contraseña» en una cuenta recién creada y sin club
  -- (la que el organizador acaba de crear), nunca en la cuenta de otra persona.
  if p_temp_password and (v_old_club is not null or v_created < now() - interval '1 hour') then
    raise exception 'Ese correo ya tenía cuenta: usa la opción «Ya tiene cuenta»';
  end if;

  v_club := public.register_club(p_association_id, p_zone_id, p_name, p_club_type, p_church_id);

  if exists (select 1 from profiles where club_id = v_club and role = 'club_director' and id <> v_dir) then
    raise exception 'Ese club ya tiene un director';
  end if;
  if v_role = 'club_director' and v_old_club is not null and v_old_club <> v_club then
    raise exception 'Esa persona ya es director de otro club';
  end if;

  perform public.mark_trusted();
  update profiles p
     set club_id = v_club,
         association_id = c.association_id,
         zone_id = coalesce(c.zone_id, p.zone_id),
         church_id = coalesce(c.church_id, p.church_id),
         role = 'club_director',
         position = 'Director',
         must_change_password = p_temp_password or p.must_change_password,
         membership_status = 'active', membership_note = null, membership_reviewed_at = now()
    from clubs c
   where c.id = v_club and p.id = v_dir;
  update clubs set director_name = v_dir_name where id = v_club;

  return jsonb_build_object('club_id', v_club, 'director_id', v_dir, 'director_name', v_dir_name);
end $$;
revoke all on function public.create_club_with_director(text,text,text,text,text,text,boolean) from public, anon;
grant execute on function public.create_club_with_director(text,text,text,text,text,text,boolean) to authenticated;

-- Primer ingreso de una cuenta con contraseña temporal: después de cambiarla
-- (supabase.auth.updateUser) la persona acepta los términos y se quita la marca.
create or replace function public.finish_temp_account(p_terms_version text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(btrim(p_terms_version), '') = '' then
    raise exception 'Debes aceptar los Términos y la Política de Privacidad';
  end if;
  update profiles
     set must_change_password = false,
         terms_version = p_terms_version,
         terms_accepted_at = now()
   where id = auth.uid();
end $$;
revoke all on function public.finish_temp_account(text) from public, anon;
grant execute on function public.finish_temp_account(text) to authenticated;

-- ---------- 2-3. Solicitudes y miembros del club --------------------------
-- Lista para el director (su club) o el organizador (p_club indicado).
create or replace function public.club_roster(p_club uuid default null)
returns table (
  id uuid, full_name text, unique_code text, category text, "position" text, birth_date date,
  membership_status text, membership_note text, created_at timestamptz,
  class_id text, class_status text, class_evidence jsonb
)
language plpgsql stable security definer set search_path = public as $$
declare v_club uuid := coalesce(p_club, public.my_club());
begin
  if v_club is null or not (public.is_organizer() or public.is_director_of(v_club)) then
    raise exception 'Solo el director del club o un organizador';
  end if;
  return query
    select p.id, p.full_name, p.unique_code, p.category, p.position, p.birth_date,
           p.membership_status, p.membership_note, p.created_at,
           e.class_id, e.status, coalesce(e.evidence, '[]'::jsonb)
      from profiles p
      left join class_enrollments e on e.profile_id = p.id
     where p.club_id = v_club and p.id <> auth.uid()
     order by (p.membership_status = 'pending') desc, p.full_name;
end $$;
revoke all on function public.club_roster(uuid) from public, anon;
grant execute on function public.club_roster(uuid) to authenticated;

-- Aprobar o rechazar la solicitud (y la evidencia de la clase, si la hay).
create or replace function public.review_member(p_profile uuid, p_approve boolean, p_note text default null)
returns text
language plpgsql security definer set search_path = public as $$
declare v_club uuid; v_status text;
begin
  select club_id into v_club from profiles where id = p_profile;
  if v_club is null then raise exception 'Esa persona no tiene club'; end if;
  if not (public.is_organizer() or public.is_director_of(v_club)) then
    raise exception 'Solo el director del club o un organizador puede revisar';
  end if;
  if p_profile = auth.uid() then raise exception 'No puedes aprobarte a ti mismo'; end if;
  v_status := case when p_approve then 'active' else 'rejected' end;
  perform public.mark_trusted();
  update profiles
     set membership_status = v_status,
         membership_note = nullif(btrim(coalesce(p_note, '')), ''),
         membership_reviewed_at = now()
   where id = p_profile;
  -- La evidencia de la clase se revisa junto con la solicitud.
  update class_enrollments
     set status = case when p_approve then 'aprobada' else 'rechazada' end,
         reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now()
   where profile_id = p_profile and status in ('pendiente', 'sin-evidencia', 'rechazada')
     and (not p_approve or status = 'pendiente' or class_id = 'amigo');
  return v_status;
end $$;
revoke all on function public.review_member(uuid, boolean, text) from public, anon;
grant execute on function public.review_member(uuid, boolean, text) to authenticated;

-- Activar o desactivar a un miembro ya aprobado.
create or replace function public.set_member_active(p_profile uuid, p_active boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare v_club uuid; v_role text;
begin
  select club_id, role into v_club, v_role from profiles where id = p_profile;
  if v_club is null then raise exception 'Esa persona no tiene club'; end if;
  if not (public.is_organizer() or public.is_director_of(v_club)) then
    raise exception 'Solo el director del club o un organizador';
  end if;
  if v_role <> 'camper' then raise exception 'Solo se puede desactivar a acampantes'; end if;
  perform public.mark_trusted();
  update profiles
     set membership_status = case when p_active then 'active' else 'inactive' end,
         membership_reviewed_at = now()
   where id = p_profile;
end $$;
revoke all on function public.set_member_active(uuid, boolean) from public, anon;
grant execute on function public.set_member_active(uuid, boolean) to authenticated;

-- ---------- 4. Estado del QR ----------------------------------------------
--  active       → club, membresía activa y clase aprobada (o sin clase que revisar)
--  pending      → solicitud o evidencia esperando al director
--  no_club      → no pertenece a ningún club
--  inactive     → cuenta suspendida o marcada inactiva por el director
--  rejected     → solicitud rechazada
create or replace function public.credential_status(p uuid)
returns text
language sql stable security definer set search_path = public as $$
  select case
    when pr.id is null then 'no_club'
    when pr.role = 'organizer' then 'active'
    when pr.account_status <> 'active' then 'inactive'
    when pr.club_id is null then 'no_club'
    when pr.membership_status = 'inactive' then 'inactive'
    when pr.membership_status = 'rejected' then 'rejected'
    when pr.membership_status <> 'active' then 'pending'
    when pr.role = 'camper' and e.status is not null and e.status <> 'aprobada' then 'pending'
    else 'active'
  end
  from (select p as k) x
  left join profiles pr on pr.id = x.k
  left join class_enrollments e on e.profile_id = pr.id
$$;

create or replace function public.my_credential_status()
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'status', public.credential_status(auth.uid()),
    'membership', p.membership_status,
    'note', p.membership_note,
    'class_status', e.status)
  from profiles p
  left join class_enrollments e on e.profile_id = p.id
  where p.id = auth.uid()
$$;

-- Para quien escanea: solo organizadores o el director del club de esa persona.
create or replace function public.credential_status_by_code(p_code text)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_id uuid; v_club uuid; v_name text;
begin
  select id, club_id, full_name into v_id, v_club, v_name
    from profiles where lower(unique_code) = lower(btrim(p_code));
  if v_id is null then return jsonb_build_object('status', 'unregistered'); end if;
  if not (public.is_organizer() or public.is_director_of(v_club)) then
    raise exception 'Sin permiso para consultar esta credencial';
  end if;
  return jsonb_build_object('status', public.credential_status(v_id), 'full_name', v_name);
end $$;

revoke all on function public.credential_status(uuid) from public, anon, authenticated;
revoke all on function public.my_credential_status() from public, anon;
revoke all on function public.credential_status_by_code(text) from public, anon;
grant execute on function public.my_credential_status() to authenticated;
grant execute on function public.credential_status_by_code(text) to authenticated;

-- Avisos en vivo para el director cuando llega una solicitud o cambia un estado.
do $$ begin
  alter publication supabase_realtime add table public.class_enrollments;
exception when others then null; end $$;


-- =====================================================================
-- CampoDex · MIEMBROS INSCRITOS PARA EL CAMPOREE y PUERTA POR GRUPO
-- Se ejecuta después de schema_membresia.sql (lo hace setup.sql).
--
--  · El director elige, de su club, quiénes van a cada camporee
--    (set_camporee_roster). Solo puede inscribir miembros con QR activo.
--  · En la puerta basta con escanear el QR del DIRECTOR: entran (o salen)
--    él y todos los inscritos de su club para ese camporee.
--  · Escanear a un acampante suelto sigue funcionando como antes.
--  · La puerta solo abre durante las fechas del camporee, y solo para
--    clubes con la inscripción aprobada (camporee_registrations).
--  · Los puntos (competition_scores) solo se dan mientras el camporee está
--    en curso y solo a clubes inscritos.
-- =====================================================================

-- ---------- ¿El camporee está en curso? ¿El club participa? -------------
create or replace function public.camporee_is_live(p_camporee text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from camporees c
     where c.id = p_camporee and c.date_precision = 'day'
       and public.today_rd() between c.start_date and coalesce(c.end_date, c.start_date))
$$;

create or replace function public.club_in_camporee(p_camporee text, p_club uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from camporee_registrations r
     where r.camporee_id = p_camporee and r.club_id = p_club and r.status = 'approved')
$$;

-- Clubes que participan (inscripción aprobada). slug = id del club en texto.
create or replace function public.camporee_participating_clubs(p_camporee text)
returns table (slug text, name text, association text)
language sql stable security definer set search_path = public as $$
  select c.id::text, c.name, a.name
    from clubs c left join associations a on a.id = c.association_id
   where public.club_in_camporee(p_camporee, c.id)
   order by c.name
$$;

revoke all on function public.camporee_is_live(text), public.club_in_camporee(text, uuid),
  public.camporee_participating_clubs(text) from public, anon;
grant execute on function public.camporee_is_live(text), public.club_in_camporee(text, uuid),
  public.camporee_participating_clubs(text) to authenticated;

-- Puntos: solo durante el camporee y solo para clubes inscritos.
create or replace function public.competition_scores_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_camp text;
begin
  select camporee_id into v_camp from competitions where id = new.competition_id;
  if not public.camporee_is_live(v_camp) then
    raise exception 'Solo se pueden dar puntos mientras el camporee está en curso' using errcode = '42501';
  end if;
  if not public.club_in_camporee(v_camp, new.club_id) then
    raise exception 'Ese club no está inscrito en este camporee' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists competition_scores_guard on public.competition_scores;
create trigger competition_scores_guard
  before insert or update of competition_id, club_id, total_score, penalty on public.competition_scores
  for each row execute function public.competition_scores_guard();

create table if not exists public.camporee_club_roster (
  camporee_id text not null references public.camporees(id) on delete cascade,
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  club_id     uuid not null references public.clubs(id) on delete cascade,
  added_by    uuid references public.profiles(id) on delete set null,
  added_at    timestamptz not null default now(),
  primary key (camporee_id, profile_id)
);
create index if not exists camporee_club_roster_club_idx on public.camporee_club_roster (camporee_id, club_id);

alter table public.camporee_club_roster enable row level security;
grant select on public.camporee_club_roster to authenticated;
-- Se escribe solo con set_camporee_roster().
drop policy if exists "ver inscritos" on public.camporee_club_roster;
create policy "ver inscritos" on public.camporee_club_roster for select to authenticated
  using (profile_id = auth.uid() or public.is_organizer() or public.is_director_of(club_id));

-- El director (o un organizador, indicando el club) guarda la lista completa.
create or replace function public.set_camporee_roster(p_camporee text, p_profiles uuid[], p_club uuid default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_club uuid := coalesce(p_club, public.my_club());
  v_ids uuid[] := coalesce(p_profiles, '{}');
  v_bad text;
begin
  if v_club is null or not (public.is_organizer() or public.is_director_of(v_club)) then
    raise exception 'Solo el director del club o un organizador';
  end if;
  if not exists (select 1 from camporees where id = p_camporee) then
    raise exception 'Camporee desconocido';
  end if;
  if coalesce(array_length(v_ids, 1), 0) > 500 then raise exception 'Lista demasiado larga'; end if;

  -- Todos deben ser del club y tener el QR activo.
  select string_agg(coalesce(p.full_name, x::text), ', ') into v_bad
    from unnest(v_ids) x
    left join profiles p on p.id = x
   where p.id is null or p.club_id is distinct from v_club or public.credential_status(p.id) <> 'active';
  if v_bad is not null then
    raise exception 'No se pueden inscribir (no son del club o su QR no está activo): %', v_bad;
  end if;

  delete from camporee_club_roster
   where camporee_id = p_camporee and club_id = v_club and not (profile_id = any (v_ids));
  insert into camporee_club_roster (camporee_id, profile_id, club_id, added_by)
  select p_camporee, x, v_club, auth.uid() from unnest(v_ids) x
  on conflict (camporee_id, profile_id) do update
    set club_id = excluded.club_id, added_by = excluded.added_by;

  return jsonb_build_object('camporee', p_camporee, 'count', coalesce(array_length(v_ids, 1), 0));
end $$;

-- Lista para el director: miembros del club con su QR y si están inscritos.
create or replace function public.camporee_roster(p_camporee text, p_club uuid default null)
returns table (id uuid, full_name text, unique_code text, category text, "position" text,
               credential text, enrolled boolean, present text)
language plpgsql stable security definer set search_path = public as $$
declare v_club uuid := coalesce(p_club, public.my_club());
begin
  if v_club is null or not (public.is_organizer() or public.is_director_of(v_club)) then
    raise exception 'Solo el director del club o un organizador';
  end if;
  return query
    select p.id, p.full_name, p.unique_code, p.category, p.position,
           public.credential_status(p.id),
           exists (select 1 from camporee_club_roster r where r.camporee_id = p_camporee and r.profile_id = p.id),
           (select cp.status from camporee_presence cp where cp.camporee_id = p_camporee and cp.profile_id = p.id)
      from profiles p
     where p.club_id = v_club and p.id <> auth.uid() and p.membership_status <> 'rejected'
     order by p.full_name;
end $$;

revoke all on function public.set_camporee_roster(text, uuid[], uuid) from public, anon;
revoke all on function public.camporee_roster(text, uuid) from public, anon;
grant execute on function public.set_camporee_roster(text, uuid[], uuid) to authenticated;
grant execute on function public.camporee_roster(text, uuid) to authenticated;

-- ---------- Puerta: el QR del director hace entrar a su grupo ------------
create or replace function public.set_camporee_presence(p_code text, p_camporee text, p_in boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_name text;
  v_role text;
  v_club uuid;
  v_st text;
  v_count int := 0;
  v_skipped text[] := '{}';
  r record;
begin
  if not public.is_organizer() then
    raise exception 'Solo un organizador puede activar el modo camporee' using errcode = '42501';
  end if;
  select id, full_name, role, club_id into v_id, v_name, v_role, v_club from profiles
   where unique_code ilike btrim(p_code) or id::text = btrim(p_code)
   limit 1;
  if v_id is null then
    raise exception 'No existe nadie con el código %', p_code using errcode = 'P0002';
  end if;
  if not exists (select 1 from camporees where id = p_camporee) then
    raise exception 'Camporee desconocido' using errcode = 'P0002';
  end if;
  -- La puerta solo abre en las fechas del camporee (salir siempre se puede).
  if p_in and not public.camporee_is_live(p_camporee) then
    raise exception 'El camporee no está en curso: la puerta abre en sus fechas' using errcode = '42501';
  end if;

  if p_in then
    v_st := public.credential_status(v_id);
    if v_st <> 'active' then
      raise exception 'QR de % no está activo (%): no puede entrar', v_name,
        case v_st when 'pending' then 'pendiente de aprobación del director'
                  when 'no_club' then 'sin club'
                  when 'inactive' then 'inactivo'
                  when 'rejected' then 'solicitud rechazada'
                  else v_st end
        using errcode = '42501';
    end if;
    -- Solo entran los clubes con la inscripción aprobada (los organizadores no tienen club que inscribir).
    if v_role <> 'organizer' and (v_club is null or not public.club_in_camporee(p_camporee, v_club)) then
      raise exception '% no está inscrito en este camporee',
        coalesce((select name from clubs where id = v_club), 'Su club') using errcode = '42501';
    end if;
  end if;

  -- La persona escaneada (y, si es director, todo su grupo inscrito).
  for r in
    select v_id as pid, v_name as pname
    union
    select cr.profile_id, p.full_name
      from camporee_club_roster cr join profiles p on p.id = cr.profile_id
     where v_role = 'club_director' and cr.camporee_id = p_camporee and cr.club_id = v_club
  loop
    if p_in and r.pid <> v_id and public.credential_status(r.pid) <> 'active' then
      v_skipped := v_skipped || r.pname;   -- su QR dejó de estar activo: no entra
      continue;
    end if;
    insert into camporee_presence (camporee_id, profile_id, status, checked_in_at, checked_out_at, updated_by)
    values (p_camporee, r.pid, case when p_in then 'in' else 'out' end, now(),
            case when p_in then null else now() end, auth.uid())
    on conflict (camporee_id, profile_id) do update
      set status = excluded.status,
          checked_in_at = case when p_in then now() else camporee_presence.checked_in_at end,
          checked_out_at = case when p_in then null else now() end,
          updated_by = auth.uid();
    v_count := v_count + 1;
  end loop;

  return jsonb_build_object(
    'profile_id', v_id, 'full_name', v_name,
    'status', case when p_in then 'in' else 'out' end,
    'group', v_role = 'club_director',
    'club', (select name from clubs where id = v_club),
    'count', v_count,
    'skipped', to_jsonb(v_skipped));
end $$;

-- ---------- El organizador anuncia o reprograma el camporee -----------------
-- Crea (p_id nulo) o actualiza el camporee de SU asociación con fecha exacta.
-- Las fechas deciden la fase (próximo / en curso / terminado) y con ella el
-- modo camporee. No se pueden tocar camporees nacionales ni de otra asociación.
create or replace function public.organizer_save_camporee(
  p_id     text,
  p_title  text,
  p_theme  text,
  p_start  date,
  p_days   int,
  p_venue  text default null,
  p_city   text default null
) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_assoc text;
  v_id    text := nullif(trim(coalesce(p_id, '')), '');
  v_title text := nullif(trim(coalesce(p_title, '')), '');
begin
  if not public.is_organizer() then
    raise exception 'Solo la organización puede anunciar camporees' using errcode = '42501';
  end if;
  select association_id into v_assoc from profiles where id = auth.uid();
  if v_assoc is null then
    raise exception 'Tu cuenta no tiene asociación asignada';
  end if;
  if v_title is null then raise exception 'Escribe el nombre del camporee'; end if;
  if p_start is null then raise exception 'Indica la fecha de inicio'; end if;
  if p_days is null or p_days < 1 or p_days > 10 then
    raise exception 'La duración debe ser de 1 a 10 días';
  end if;
  if p_start < current_date - 30 or p_start > current_date + 730 then
    raise exception 'La fecha de inicio no es válida';
  end if;

  if v_id is null then
    v_id := v_assoc || '-' || to_char(p_start, 'YYYY') || '-' || substr(md5(random()::text), 1, 6);
    insert into camporees (id, association_id, title, theme, club_type, scope, start_date, end_date,
                           date_precision, venue, city, registrations_open)
    values (v_id, v_assoc, v_title, nullif(trim(coalesce(p_theme, '')), ''), 'Conquistadores', 'Asociación',
            p_start, p_start + (p_days - 1), 'day', nullif(trim(coalesce(p_venue, '')), ''),
            nullif(trim(coalesce(p_city, '')), ''), true);
  else
    update camporees set
      title = v_title,
      name = v_title,
      theme = coalesce(nullif(trim(coalesce(p_theme, '')), ''), theme),
      motto = coalesce(nullif(trim(coalesce(p_theme, '')), ''), motto),
      start_date = p_start,
      end_date = p_start + (p_days - 1),
      date_precision = 'day',
      venue = coalesce(nullif(trim(coalesce(p_venue, '')), ''), venue),
      city = coalesce(nullif(trim(coalesce(p_city, '')), ''), city),
      location = coalesce(nullif(concat_ws(', ', nullif(trim(coalesce(p_venue, '')), ''),
                                                 nullif(trim(coalesce(p_city, '')), '')), ''), location),
      updated_at = now()
    where id = v_id and association_id = v_assoc;
    if not found then
      raise exception 'Ese camporee no es de tu asociación' using errcode = '42501';
    end if;
  end if;
  return v_id;
end $$;
revoke all on function public.organizer_save_camporee(text, text, text, date, int, text, text) from public;
grant execute on function public.organizer_save_camporee(text, text, text, date, int, text, text) to authenticated;


-- Generado por supabase/build_seed.py — no editar a mano.
-- Ejecutar DESPUÉS de schema.sql. Es seguro volver a ejecutarlo.
begin;
insert into public.associations (id, code, name, territory, headquarters, website, camporee_notes, instagram_url, has_catalog, sort) values
 ('acd', 'ACD', 'Asociación Central Dominicana', 'Distrito Nacional (parte), Santo Domingo Oeste, Los Alcarrizos, Pedro Brand, San Cristóbal, Haina y Villa Altagracia', 'Juan Sánchez Ramírez No. 40, Gazcue, Santo Domingo', 'https://adventistas.do', 'Realiza su camporee de Conquistadores cada verano (ej. «Conquistando el santuario»). Participó en el Camporee Nacional «Nehemías: Tiempo de Reforma», 15–20 de abril de 2025, Najayo, San Cristóbal.', 'https://www.instagram.com/jovenesacd/', true, 0),
 ('adose', 'ADOSE', 'Asociación Dominicana del Sureste', 'Santo Domingo Este, Santo Domingo Norte, Distrito Nacional (parte), Boca Chica, La Caleta, Monte Plata, Bayaguana y Yamasá', 'Calle Jesús de Galíndez No. 54, Ensanche Ozama, Santo Domingo Este', 'https://adventistassureste.org', 'Camporee de Guías Mayores «Blindados 2026». Participó en el Camporee Nacional 2025.', 'https://www.instagram.com/jovenessureste/', true, 1),
 ('adn', 'ADN', 'Asociación Dominicana del Norte', 'Santiago, Puerto Plata, Espaillat (Moca), Valverde (Mao), Montecristi, Dajabón y Santiago Rodríguez', 'Av. Juan Pablo Duarte No. 178, esq. México, Santiago de los Caballeros', 'https://adventistasnorte.org.do', 'Participó en el Camporee Nacional 2025. No se encontró un camporee propio publicado en su web.', null, true, 2),
 ('adne', 'ADNE', 'Asociación Dominicana del Nordeste', 'Duarte (San Francisco de Macorís), Hermanas Mirabal, Monseñor Nouel (Bonao), Sánchez Ramírez (Cotuí), María Trinidad Sánchez (Nagua), Samaná y La Vega (Constanza, Jarabacoa)', 'Av. Libertad #2, San Francisco de Macorís', 'https://adventistasnordeste.do', 'Camporee de Aventureros «Héroes de la Biblia» (junio 2024). Tiene clubes de Aventureros, Conquistadores y Guías Mayores. Participó en el Camporee Nacional 2025.', 'https://www.instagram.com/jovenesadoneoficial/', true, 3),
 ('ade', 'ADE', 'Asociación Dominicana del Este', 'Región este del país (sede en San Pedro de Macorís)', 'San Pedro de Macorís', null, 'Participó en el Camporee Nacional 2025. Zonas y distritos pendientes de cargar.', 'https://www.instagram.com/jovenesade/', false, 4),
 ('mds', 'MDS', 'Misión Dominicana del Sur', 'Región sur del país (sede en Azua)', 'Azua', null, 'Participó en el Camporee Nacional 2025. Zonas y distritos pendientes de cargar.', null, false, 5)
on conflict (id) do update set code = excluded.code, name = excluded.name, territory = excluded.territory, headquarters = excluded.headquarters, website = excluded.website, camporee_notes = excluded.camporee_notes, instagram_url = excluded.instagram_url, has_catalog = excluded.has_catalog, sort = excluded.sort;

insert into public.zones (id, association_id, name, sort) values
 ('acd-z1', 'acd', 'Zona I', 1),
 ('acd-z2', 'acd', 'Zona II', 2),
 ('acd-z3', 'acd', 'Zona III', 3),
 ('acd-z4', 'acd', 'Zona IV', 4),
 ('acd-z5', 'acd', 'Zona V', 5),
 ('acd-z6', 'acd', 'Zona VI', 6),
 ('acd-z7', 'acd', 'Zona VII', 7),
 ('acd-z8', 'acd', 'Zona VIII', 8),
 ('acd-z9', 'acd', 'Zona IX', 9),
 ('acd-z10', 'acd', 'Zona X', 10),
 ('adose-z1', 'adose', 'Zona I', 1),
 ('adose-z2', 'adose', 'Zona II - Ozama', 2),
 ('adose-z3', 'adose', 'Zona II - San Isidro', 3),
 ('adose-z4', 'adose', 'Zona III', 4),
 ('adose-z5', 'adose', 'Zona IV - Sabana Perdida', 5),
 ('adose-z6', 'adose', 'Zona IV - Villa Mella', 6),
 ('adose-z7', 'adose', 'Zona V', 7),
 ('adose-z8', 'adose', 'Zona VI', 8),
 ('adose-z9', 'adose', 'Zona VII', 9),
 ('adn-z1', 'adn', 'Zona I', 1),
 ('adn-z2', 'adn', 'Zona II', 2),
 ('adn-z3', 'adn', 'Zona III', 3),
 ('adn-z4', 'adn', 'Zona IV', 4),
 ('adn-z5', 'adn', 'Zona V', 5),
 ('adne-z1', 'adne', 'Zona I', 1),
 ('adne-z2', 'adne', 'Zona II', 2),
 ('adne-z3', 'adne', 'Zona III', 3),
 ('adne-z4', 'adne', 'Zona IV', 4),
 ('adne-z5', 'adne', 'Zona V', 5),
 ('adne-z6', 'adne', 'Zona VI', 6)
on conflict (id) do update set association_id = excluded.association_id, name = excluded.name, sort = excluded.sort;

insert into public.districts (id, zone_id, name, is_advanced, sort) values
 ('acd-z1-d1', 'acd-z1', 'Cambita Central', false, 1),
 ('acd-z1-d2', 'acd-z1', 'El Pueblecito', false, 2),
 ('acd-z1-d3', 'acd-z1', 'La Toma', true, 3),
 ('acd-z1-d4', 'acd-z1', 'El Cacao', true, 4),
 ('acd-z2-d1', 'acd-z2', 'San Cristóbal Central', false, 1),
 ('acd-z2-d2', 'acd-z2', 'Las Flores', false, 2),
 ('acd-z2-d3', 'acd-z2', 'Villa Esperanza', false, 3),
 ('acd-z2-d4', 'acd-z2', 'Manantial de Salvación', true, 4),
 ('acd-z2-d5', 'acd-z2', 'Madre Vieja Sur', false, 5),
 ('acd-z2-d6', 'acd-z2', 'Madre Vieja Norte', false, 6),
 ('acd-z2-d7', 'acd-z2', 'Hatillo', true, 7),
 ('acd-z2-d8', 'acd-z2', 'Palenque', false, 8),
 ('acd-z2-d9', 'acd-z2', 'Pueblo Nuevo', false, 9),
 ('acd-z3-d1', 'acd-z3', 'Bethel', false, 1),
 ('acd-z3-d2', 'acd-z3', 'Las Caobas', false, 2),
 ('acd-z3-d3', 'acd-z3', 'Bethania', false, 3),
 ('acd-z3-d4', 'acd-z3', 'Esmirna', false, 4),
 ('acd-z3-d5', 'acd-z3', 'Nuevo Edén', false, 5),
 ('acd-z3-d6', 'acd-z3', 'Remanso de Paz', false, 6),
 ('acd-z3-d7', 'acd-z3', 'Jerusalén', false, 7),
 ('acd-z3-d8', 'acd-z3', 'Sinaí', true, 8),
 ('acd-z4-d1', 'acd-z4', 'Redención', false, 1),
 ('acd-z4-d2', 'acd-z4', 'Apocalipsis Central', false, 2),
 ('acd-z4-d3', 'acd-z4', 'Monte de Sión', false, 3),
 ('acd-z4-d4', 'acd-z4', 'Remanente', false, 4),
 ('acd-z4-d5', 'acd-z4', 'Heraldos de Sión', false, 5),
 ('acd-z4-d6', 'acd-z4', 'Ciudad Sátelite', true, 6),
 ('acd-z4-d7', 'acd-z4', 'Villa Altagracia', true, 7),
 ('acd-z4-d8', 'acd-z4', 'Luz de Apocalipsis', false, 8),
 ('acd-z4-d9', 'acd-z4', 'Agape', true, 9),
 ('acd-z4-d10', 'acd-z4', 'Plenitud en Cristo', true, 10),
 ('acd-z5-d1', 'acd-z5', '30 de Mayo', false, 1),
 ('acd-z5-d2', 'acd-z5', 'Luz Eterna', false, 2),
 ('acd-z5-d3', 'acd-z5', 'Mirador Sur', false, 3),
 ('acd-z5-d4', 'acd-z5', 'Quisqueya II', false, 4),
 ('acd-z5-d5', 'acd-z5', 'Pérgamo I', false, 5),
 ('acd-z5-d6', 'acd-z5', 'Pérgamo II', false, 6),
 ('acd-z5-d7', 'acd-z5', 'Pérgamo III', true, 7),
 ('acd-z6-d1', 'acd-z6', 'Los Jardines', false, 1),
 ('acd-z6-d2', 'acd-z6', 'Quisqueya Central', false, 2),
 ('acd-z6-d3', 'acd-z6', 'Piantini', false, 3),
 ('acd-z6-d4', 'acd-z6', 'Naco', false, 4),
 ('acd-z6-d5', 'acd-z6', 'Gazcue', false, 5),
 ('acd-z7-d1', 'acd-z7', 'Haina I', false, 1),
 ('acd-z7-d2', 'acd-z7', 'Sabaneta', false, 2),
 ('acd-z7-d3', 'acd-z7', 'Itabo-Nigua', true, 3),
 ('acd-z7-d4', 'acd-z7', 'Villa Lisa (Haina II)', false, 4),
 ('acd-z8-d1', 'acd-z8', 'Linaje Real', false, 1),
 ('acd-z8-d2', 'acd-z8', 'Arroyo Hondo', false, 2),
 ('acd-z8-d3', 'acd-z8', 'Colinas del Norte', false, 3),
 ('acd-z8-d4', 'acd-z8', 'Pantoja', false, 4),
 ('acd-z8-d5', 'acd-z8', 'Ángeles de Luz', false, 5),
 ('acd-z8-d6', 'acd-z8', 'Girasoles', false, 6),
 ('acd-z8-d7', 'acd-z8', 'Maranatha', false, 7),
 ('acd-z9-d1', 'acd-z9', 'La Paz', false, 1),
 ('acd-z9-d2', 'acd-z9', 'Nazaret', false, 2),
 ('acd-z9-d3', 'acd-z9', 'Mella', false, 3),
 ('acd-z9-d4', 'acd-z9', 'Misionera de Paz', false, 4),
 ('acd-z9-d5', 'acd-z9', 'La Agustina', false, 5),
 ('acd-z10-d1', 'acd-z10', 'Canastica', false, 1),
 ('acd-z10-d2', 'acd-z10', 'Shalom Km 5', false, 2),
 ('acd-z10-d3', 'acd-z10', 'Sendero de Luz', false, 3),
 ('acd-z10-d4', 'acd-z10', 'Luz Divina', false, 4),
 ('acd-z10-d5', 'acd-z10', 'Yaguate', false, 5),
 ('acd-z10-d6', 'acd-z10', 'Hato Damas', false, 6),
 ('adose-z1-d1', 'adose-z1', 'La Fe', false, 1),
 ('adose-z1-d2', 'adose-z1', 'Bethesda', false, 2),
 ('adose-z1-d3', 'adose-z1', 'Eben Ezer', false, 3),
 ('adose-z1-d4', 'adose-z1', 'La Caridad', false, 4),
 ('adose-z1-d5', 'adose-z1', 'La Esperanza', false, 5),
 ('adose-z1-d6', 'adose-z1', 'Luz de Esperanza', false, 6),
 ('adose-z2-d1', 'adose-z2', 'Alma Rosa', false, 1),
 ('adose-z2-d2', 'adose-z2', 'Effata', false, 2),
 ('adose-z2-d3', 'adose-z2', 'El Edén', false, 3),
 ('adose-z2-d4', 'adose-z2', 'El Faro', false, 4),
 ('adose-z2-d5', 'adose-z2', 'Villa Duarte', false, 5),
 ('adose-z2-d6', 'adose-z2', 'Ozama II', false, 6),
 ('adose-z2-d7', 'adose-z2', 'Ozama', false, 7),
 ('adose-z2-d8', 'adose-z2', 'Refugio', false, 8),
 ('adose-z3-d1', 'adose-z3', 'Brisas del Este', false, 1),
 ('adose-z3-d2', 'adose-z3', 'Brisas de Amor', false, 2),
 ('adose-z3-d3', 'adose-z3', 'Mendoza', false, 3),
 ('adose-z3-d4', 'adose-z3', 'Las Campanas', false, 4),
 ('adose-z3-d5', 'adose-z3', 'Franconia', false, 5),
 ('adose-z3-d6', 'adose-z3', 'Villa Esfuerzo', false, 6),
 ('adose-z3-d7', 'adose-z3', 'Villa Faro', false, 7),
 ('adose-z3-d8', 'adose-z3', 'Los Trinitarios', false, 8),
 ('adose-z3-d9', 'adose-z3', 'Último Pregón', false, 9),
 ('adose-z4-d1', 'adose-z4', 'Luz del Camino', false, 1),
 ('adose-z4-d2', 'adose-z4', 'Los Mina II', false, 2),
 ('adose-z4-d3', 'adose-z4', 'Génesis', false, 3),
 ('adose-z4-d4', 'adose-z4', 'La Misericordia', false, 4),
 ('adose-z4-d5', 'adose-z4', 'Los Mina', false, 5),
 ('adose-z4-d6', 'adose-z4', 'Mi Hogar', false, 6),
 ('adose-z4-d7', 'adose-z4', 'Prados del Señor', false, 7),
 ('adose-z4-d8', 'adose-z4', 'Sol Naciente', false, 8),
 ('adose-z5-d1', 'adose-z5', 'Sabana Perdida II', false, 1),
 ('adose-z5-d2', 'adose-z5', 'Sabana Perdida I', false, 2),
 ('adose-z5-d3', 'adose-z5', 'Sabana Perdida III', false, 3),
 ('adose-z5-d4', 'adose-z5', 'Tesoros de Luz', false, 4),
 ('adose-z6-d1', 'adose-z6', 'Getsemaní', false, 1),
 ('adose-z6-d2', 'adose-z6', 'Antorcha Encendida', false, 2),
 ('adose-z6-d3', 'adose-z6', 'Espada Encendida', false, 3),
 ('adose-z6-d4', 'adose-z6', 'Los Guaricanos', false, 4),
 ('adose-z6-d5', 'adose-z6', 'Buena Vista', false, 5),
 ('adose-z6-d6', 'adose-z6', 'Ciudad del Cielo', false, 6),
 ('adose-z6-d7', 'adose-z6', 'Luz del Alba', false, 7),
 ('adose-z6-d8', 'adose-z6', 'El Alba', false, 8),
 ('adose-z7-d1', 'adose-z7', 'San Luis', false, 1),
 ('adose-z7-d2', 'adose-z7', 'Guerra', false, 2),
 ('adose-z7-d3', 'adose-z7', 'Luz del Bonito', false, 3),
 ('adose-z7-d4', 'adose-z7', 'El Almirante', false, 4),
 ('adose-z7-d5', 'adose-z7', 'El Bonito', false, 5),
 ('adose-z7-d6', 'adose-z7', 'Hainamosa', false, 6),
 ('adose-z7-d7', 'adose-z7', 'El Tamarindo', false, 7),
 ('adose-z8-d1', 'adose-z8', 'Frailes II', false, 1),
 ('adose-z8-d2', 'adose-z8', 'Orión', false, 2),
 ('adose-z8-d3', 'adose-z8', 'Frailes I', false, 3),
 ('adose-z8-d4', 'adose-z8', 'Boca Chica I', false, 4),
 ('adose-z8-d5', 'adose-z8', 'Boca Chica II', false, 5),
 ('adose-z8-d6', 'adose-z8', 'La Caleta', false, 6),
 ('adose-z8-d7', 'adose-z8', 'Ciudad Juan Bosch', false, 7),
 ('adose-z8-d8', 'adose-z8', 'Valiente', false, 8),
 ('adose-z8-d9', 'adose-z8', 'La Ureña', false, 9),
 ('adose-z9-d1', 'adose-z9', 'Bayaguana', false, 1),
 ('adose-z9-d2', 'adose-z9', 'Monte Plata', false, 2),
 ('adose-z9-d3', 'adose-z9', 'Sabana Grande de Boyá', false, 3),
 ('adose-z9-d4', 'adose-z9', 'Río Boyá', false, 4),
 ('adose-z9-d5', 'adose-z9', 'Yamasá', false, 5),
 ('adn-z1-d1', 'adn-z1', 'Central Santiago', false, 1),
 ('adn-z1-d2', 'adn-z1', 'Orión', false, 2),
 ('adn-z1-d3', 'adn-z1', 'Galilea', true, 3),
 ('adn-z1-d4', 'adn-z1', 'Bethania', false, 4),
 ('adn-z1-d5', 'adn-z1', 'Bella Vista', false, 5),
 ('adn-z1-d6', 'adn-z1', 'Shalom', false, 6),
 ('adn-z1-d7', 'adn-z1', 'Shekinah', true, 7),
 ('adn-z1-d8', 'adn-z1', 'La Sierra', true, 8),
 ('adn-z2-d1', 'adn-z2', 'Tamboril', false, 1),
 ('adn-z2-d2', 'adn-z2', 'Sion', false, 2),
 ('adn-z2-d3', 'adn-z2', 'Amanecer', false, 3),
 ('adn-z2-d4', 'adn-z2', 'Moca', false, 4),
 ('adn-z2-d5', 'adn-z2', 'Jábaba', false, 5),
 ('adn-z2-d6', 'adn-z2', 'Los Tres Angeles-(Moca II)', true, 6),
 ('adn-z3-d1', 'adn-z3', 'Belén', false, 1),
 ('adn-z3-d2', 'adn-z3', 'Libertad', false, 2),
 ('adn-z3-d3', 'adn-z3', 'Caridad', false, 3),
 ('adn-z3-d4', 'adn-z3', 'Bethel', false, 4),
 ('adn-z3-d5', 'adn-z3', 'Hermosa', false, 5),
 ('adn-z3-d6', 'adn-z3', 'Navarrete', false, 6),
 ('adn-z4-d1', 'adn-z4', 'Puerto Plata', false, 1),
 ('adn-z4-d2', 'adn-z4', 'Buen Pastor', false, 2),
 ('adn-z4-d3', 'adn-z4', 'Rey de Reyes', false, 3),
 ('adn-z4-d4', 'adn-z4', 'Sosua', true, 4),
 ('adn-z4-d5', 'adn-z4', 'Luperon', false, 5),
 ('adn-z4-d6', 'adn-z4', 'Imbert', false, 6),
 ('adn-z4-d7', 'adn-z4', 'Gaspar Hernandez', false, 7),
 ('adn-z4-d8', 'adn-z4', 'Villa Isabela', false, 8),
 ('adn-z4-d9', 'adn-z4', 'Mamey', false, 9),
 ('adn-z5-d1', 'adn-z5', 'Montecristi', false, 1),
 ('adn-z5-d2', 'adn-z5', 'Guayubín', true, 2),
 ('adn-z5-d3', 'adn-z5', 'Dajabon', false, 3),
 ('adn-z5-d4', 'adn-z5', 'Santiago Rodriguez', false, 4),
 ('adn-z5-d5', 'adn-z5', 'Esperanza', false, 5),
 ('adn-z5-d6', 'adn-z5', 'Mao', false, 6),
 ('adne-z1-d1', 'adne-z1', 'San Francisco 1', false, 1),
 ('adne-z1-d2', 'adne-z1', 'San Francisco 2', false, 2),
 ('adne-z1-d3', 'adne-z1', 'San Francisco 3', false, 3),
 ('adne-z1-d4', 'adne-z1', 'San Francisco 4', false, 4),
 ('adne-z1-d5', 'adne-z1', 'Castillo', false, 5),
 ('adne-z1-d6', 'adne-z1', 'Salcedo', false, 6),
 ('adne-z2-d1', 'adne-z2', 'Sonador', false, 1),
 ('adne-z2-d2', 'adne-z2', 'Bonao', false, 2),
 ('adne-z2-d3', 'adne-z2', 'Bonao 2', false, 3),
 ('adne-z2-d4', 'adne-z2', 'Piedra Blanca', false, 4),
 ('adne-z2-d5', 'adne-z2', 'Maimón', false, 5),
 ('adne-z2-d6', 'adne-z2', 'UNAD', false, 6),
 ('adne-z3-d1', 'adne-z3', 'Arenoso', false, 1),
 ('adne-z3-d2', 'adne-z3', 'Cabrera', false, 2),
 ('adne-z3-d3', 'adne-z3', 'Las Coles', false, 3),
 ('adne-z3-d4', 'adne-z3', 'Nagua', false, 4),
 ('adne-z3-d5', 'adne-z3', 'Nagua 2', false, 5),
 ('adne-z4-d1', 'adne-z4', 'Cotui 1', false, 1),
 ('adne-z4-d2', 'adne-z4', 'Cotui 2', false, 2),
 ('adne-z4-d3', 'adne-z4', 'Cotui 3', false, 3),
 ('adne-z4-d4', 'adne-z4', 'Cotui 4', false, 4),
 ('adne-z5-d1', 'adne-z5', 'Samana', false, 1),
 ('adne-z5-d2', 'adne-z5', 'Samana 2', false, 2),
 ('adne-z5-d3', 'adne-z5', 'Las Terrenas', false, 3),
 ('adne-z5-d4', 'adne-z5', 'Samana 3', false, 4),
 ('adne-z5-d5', 'adne-z5', 'Sanchez', false, 5),
 ('adne-z6-d1', 'adne-z6', 'La Vega', false, 1),
 ('adne-z6-d2', 'adne-z6', 'La Vega 2', false, 2),
 ('adne-z6-d3', 'adne-z6', 'La Vega 3', false, 3),
 ('adne-z6-d4', 'adne-z6', 'Constanza', false, 4),
 ('adne-z6-d5', 'adne-z6', 'Jarabacoa', false, 5)
on conflict (id) do update set zone_id = excluded.zone_id, name = excluded.name, is_advanced = excluded.is_advanced, sort = excluded.sort;

insert into public.churches (id, district_id, zone_id, association_id, name, kind, sort) values
 ('acd-z1-d1-c1', 'acd-z1-d1', 'acd-z1', 'acd', 'Cambita Central', 'IGL', 1),
 ('acd-z1-d1-c2', 'acd-z1-d1', 'acd-z1', 'acd', 'Altos de los Ubaldos', 'GNO', 2),
 ('acd-z1-d2-c1', 'acd-z1-d2', 'acd-z1', 'acd', 'Buenas Nuevas', 'IGL', 1),
 ('acd-z1-d2-c2', 'acd-z1-d2', 'acd-z1', 'acd', 'Nueva Jerusaén (El Cajón)', 'IGL', 2),
 ('acd-z1-d2-c3', 'acd-z1-d2', 'acd-z1', 'acd', 'Luz de Esperanza', 'IGL', 3),
 ('acd-z1-d2-c4', 'acd-z1-d2', 'acd-z1', 'acd', 'Esperanza de Vida (Codetel)', 'IGL', 4),
 ('acd-z1-d2-c5', 'acd-z1-d2', 'acd-z1', 'acd', 'La Colonia', 'IGL', 5),
 ('acd-z1-d2-c6', 'acd-z1-d2', 'acd-z1', 'acd', 'Luz de Vida', 'GNO', 6),
 ('acd-z1-d3-c1', 'acd-z1-d3', 'acd-z1', 'acd', 'La Toma I', 'IGL', 1),
 ('acd-z1-d3-c2', 'acd-z1-d3', 'acd-z1', 'acd', 'La Toma II IGL', null, 2),
 ('acd-z1-d3-c3', 'acd-z1-d3', 'acd-z1', 'acd', 'Torre de Salvación', 'IGL', 3),
 ('acd-z1-d3-c4', 'acd-z1-d3', 'acd-z1', 'acd', 'Mucha Agua', 'IGL', 4),
 ('acd-z1-d3-c5', 'acd-z1-d3', 'acd-z1', 'acd', 'Botoncillo', 'IGL', 5),
 ('acd-z1-d3-c6', 'acd-z1-d3', 'acd-z1', 'acd', 'La Jaguita', 'GO', 6),
 ('acd-z1-d3-c7', 'acd-z1-d3', 'acd-z1', 'acd', 'Las Coles', 'GO', 7),
 ('acd-z1-d4-c1', 'acd-z1-d4', 'acd-z1', 'acd', 'El Cacao', 'IGL', 1),
 ('acd-z1-d4-c2', 'acd-z1-d4', 'acd-z1', 'acd', 'Valle de Salvación', 'IGL', 2),
 ('acd-z1-d4-c3', 'acd-z1-d4', 'acd-z1', 'acd', 'Sendero de Salvación (Los Hozaderos)', 'GO', 3),
 ('acd-z1-d4-c4', 'acd-z1-d4', 'acd-z1', 'acd', 'Tesoro de Cristo (Los Mineros)', 'GO', 4),
 ('acd-z1-d4-c5', 'acd-z1-d4', 'acd-z1', 'acd', 'Camino de Esperanza (Las Tres Veredas)', 'GO', 5),
 ('acd-z1-d4-c6', 'acd-z1-d4', 'acd-z1', 'acd', 'Pancholo', 'GO', 6),
 ('acd-z2-d1-c1', 'acd-z2-d1', 'acd-z2', 'acd', 'San Cristóbal', 'IGL', 1),
 ('acd-z2-d2-c1', 'acd-z2-d2', 'acd-z2', 'acd', 'Las Flores', 'IGL', 1),
 ('acd-z2-d2-c2', 'acd-z2-d2', 'acd-z2', 'acd', 'El Amor (Los Nova)', 'IGL', 2),
 ('acd-z2-d2-c3', 'acd-z2-d2', 'acd-z2', 'acd', 'Rayo de Luz (Los Molinas)', 'IGL', 3),
 ('acd-z2-d2-c4', 'acd-z2-d2', 'acd-z2', 'acd', 'Villa Progreso', 'GO', 4),
 ('acd-z2-d2-c5', 'acd-z2-d2', 'acd-z2', 'acd', 'Luz de Puerto Rico', 'GNO', 5),
 ('acd-z2-d3-c1', 'acd-z2-d3', 'acd-z2', 'acd', 'Villa Esperanza', 'IGL', 1),
 ('acd-z2-d3-c2', 'acd-z2-d3', 'acd-z2', 'acd', 'Arca de Salvación (San Antonio)', 'IGL', 2),
 ('acd-z2-d3-c3', 'acd-z2-d3', 'acd-z2', 'acd', 'Luz del Valle (Samangola)', 'GO', 3),
 ('acd-z2-d3-c4', 'acd-z2-d3', 'acd-z2', 'acd', 'Pregoneros del Reino (Loma de los Fructuosos)', 'GO', 4),
 ('acd-z2-d4-c1', 'acd-z2-d4', 'acd-z2', 'acd', 'Manantial de Salvación', 'IGL', 1),
 ('acd-z2-d4-c2', 'acd-z2-d4', 'acd-z2', 'acd', 'Oasis de Salvación (Sainagua)', 'IGL', 2),
 ('acd-z2-d4-c3', 'acd-z2-d4', 'acd-z2', 'acd', 'Oasis de Amor', 'GO', 3),
 ('acd-z2-d4-c4', 'acd-z2-d4', 'acd-z2', 'acd', 'Puerta de Sión', 'IGL', 4),
 ('acd-z2-d5-c1', 'acd-z2-d5', 'acd-z2', 'acd', 'Madre Vieja Sur', 'IGL', 1),
 ('acd-z2-d5-c2', 'acd-z2-d5', 'acd-z2', 'acd', 'Remanente de Cristo (Favidrio)', 'IGL', 2),
 ('acd-z2-d5-c3', 'acd-z2-d5', 'acd-z2', 'acd', 'Fuente de Paz', 'IGL', 3),
 ('acd-z2-d5-c4', 'acd-z2-d5', 'acd-z2', 'acd', 'Villa Mercedes', 'IGL', 4),
 ('acd-z2-d5-c5', 'acd-z2-d5', 'acd-z2', 'acd', 'Nueva Luz (Santes)', 'GO', 5),
 ('acd-z2-d6-c1', 'acd-z2-d6', 'acd-z2', 'acd', 'Madre Vieja Norte', 'IGL', 1),
 ('acd-z2-d6-c2', 'acd-z2-d6', 'acd-z2', 'acd', 'Manantial de Luz (Barrio Nuevo)', 'IGL', 2),
 ('acd-z2-d6-c3', 'acd-z2-d6', 'acd-z2', 'acd', 'Amisadai (Barrio David)', 'IGL', 3),
 ('acd-z2-d6-c4', 'acd-z2-d6', 'acd-z2', 'acd', 'Manantial de Luz II', 'IGL', 4),
 ('acd-z2-d6-c5', 'acd-z2-d6', 'acd-z2', 'acd', 'La Estrella', 'IGL', 5),
 ('acd-z2-d7-c1', 'acd-z2-d7', 'acd-z2', 'acd', 'Manantial en el Desierto (Hatillo Norte)', 'IGL', 1),
 ('acd-z2-d7-c2', 'acd-z2-d7', 'acd-z2', 'acd', 'Fuente de Esperanza (Doña Chucha)', 'IGL', 2),
 ('acd-z2-d7-c3', 'acd-z2-d7', 'acd-z2', 'acd', 'Nuevo Amanecer (Los Chivos)', 'IGL', 3),
 ('acd-z2-d7-c4', 'acd-z2-d7', 'acd-z2', 'acd', 'Arca de Noé (Km. 26)', 'IGL', 4),
 ('acd-z2-d7-c5', 'acd-z2-d7', 'acd-z2', 'acd', 'Hatillo Sur', 'GO', 5),
 ('acd-z2-d7-c6', 'acd-z2-d7', 'acd-z2', 'acd', 'Hatillo II', 'GO', 6),
 ('acd-z2-d8-c1', 'acd-z2-d8', 'acd-z2', 'acd', 'Sabana Grande Palenque', 'IGL', 1),
 ('acd-z2-d8-c2', 'acd-z2-d8', 'acd-z2', 'acd', 'Sabana Palenque', 'IGL', 2),
 ('acd-z2-d8-c3', 'acd-z2-d8', 'acd-z2', 'acd', 'Juan Barón', 'IGL', 3),
 ('acd-z2-d8-c4', 'acd-z2-d8', 'acd-z2', 'acd', 'Najayo', 'IGL', 4),
 ('acd-z2-d8-c5', 'acd-z2-d8', 'acd-z2', 'acd', 'Ofasa', 'IGL', 5),
 ('acd-z2-d8-c6', 'acd-z2-d8', 'acd-z2', 'acd', 'Los Cajuiles', 'GO', 6),
 ('acd-z2-d8-c7', 'acd-z2-d8', 'acd-z2', 'acd', 'Amiel', 'IGL', 7),
 ('acd-z2-d8-c8', 'acd-z2-d8', 'acd-z2', 'acd', 'Dios Dirá', 'GO', 8),
 ('acd-z2-d9-c1', 'acd-z2-d9', 'acd-z2', 'acd', 'Pueblo Nuevo', 'IGL', 1),
 ('acd-z2-d9-c2', 'acd-z2-d9', 'acd-z2', 'acd', 'El Cerro', 'IGL', 2),
 ('acd-z2-d9-c3', 'acd-z2-d9', 'acd-z2', 'acd', 'Nueva Vida (Conani)', 'IGL', 3),
 ('acd-z2-d9-c4', 'acd-z2-d9', 'acd-z2', 'acd', 'Nueva Esperanza (San Isidro)', 'IGL', 4),
 ('acd-z2-d9-c5', 'acd-z2-d9', 'acd-z2', 'acd', 'Pregoneros de la Verdad', 'GO', 5),
 ('acd-z2-d9-c6', 'acd-z2-d9', 'acd-z2', 'acd', 'Tesoros de Bella Vista', 'GO', 6),
 ('acd-z3-d1-c1', 'acd-z3-d1', 'acd-z3', 'acd', 'Bethel I', 'IGL', 1),
 ('acd-z3-d1-c2', 'acd-z3-d1', 'acd-z3', 'acd', 'Bethel II', 'IGL', 2),
 ('acd-z3-d1-c3', 'acd-z3-d1', 'acd-z3', 'acd', 'La Fidelidad I', 'IGL', 3),
 ('acd-z3-d1-c4', 'acd-z3-d1', 'acd-z3', 'acd', 'Salem', 'IGL', 4),
 ('acd-z3-d2-c1', 'acd-z3-d2', 'acd-z3', 'acd', 'Caoba I', 'IGL', 1),
 ('acd-z3-d2-c2', 'acd-z3-d2', 'acd-z3', 'acd', 'Caoba II', 'IGL', 2),
 ('acd-z3-d2-c3', 'acd-z3-d2', 'acd-z3', 'acd', 'Caoba III (El Caliche)', 'IGL', 3),
 ('acd-z3-d2-c4', 'acd-z3-d2', 'acd-z3', 'acd', 'Caoba IV', 'IGL', 4),
 ('acd-z3-d3-c1', 'acd-z3-d3', 'acd-z3', 'acd', 'Bethania', 'IGL', 1),
 ('acd-z3-d3-c2', 'acd-z3-d3', 'acd-z3', 'acd', 'Las Palmas I', 'IGL', 2),
 ('acd-z3-d3-c3', 'acd-z3-d3', 'acd-z3', 'acd', 'Las Palmas II (Eliam)', 'IGL', 3),
 ('acd-z3-d3-c4', 'acd-z3-d3', 'acd-z3', 'acd', 'Reparto Rosa', 'IGL', 4),
 ('acd-z3-d3-c5', 'acd-z3-d3', 'acd-z3', 'acd', 'Pregoneros de Esperanza', 'IGL', 5),
 ('acd-z3-d4-c1', 'acd-z3-d4', 'acd-z3', 'acd', 'Esmirna I', 'IGL', 1),
 ('acd-z3-d4-c2', 'acd-z3-d4', 'acd-z3', 'acd', 'Esmirna II (La Mina)', 'IGL', 2),
 ('acd-z3-d4-c3', 'acd-z3-d4', 'acd-z3', 'acd', 'Renacer para Cristo', 'IGL', 3),
 ('acd-z3-d4-c4', 'acd-z3-d4', 'acd-z3', 'acd', 'El Milagro', 'IGL', 4),
 ('acd-z3-d4-c5', 'acd-z3-d4', 'acd-z3', 'acd', 'Esmirna III', 'GO', 5),
 ('acd-z3-d4-c6', 'acd-z3-d4', 'acd-z3', 'acd', 'Heraldos del Palmar', 'IGL', 6),
 ('acd-z3-d4-c7', 'acd-z3-d4', 'acd-z3', 'acd', 'Heraldos del Abanico', 'IGL', 7),
 ('acd-z3-d5-c1', 'acd-z3-d5', 'acd-z3', 'acd', 'Nuevo Edén', 'IGL', 1),
 ('acd-z3-d5-c2', 'acd-z3-d5', 'acd-z3', 'acd', 'Filadelfia', 'IGL', 2),
 ('acd-z3-d5-c3', 'acd-z3-d5', 'acd-z3', 'acd', 'El Amor de Manoguayabo', 'IGL', 3),
 ('acd-z3-d5-c4', 'acd-z3-d5', 'acd-z3', 'acd', 'Villa Nazareth', 'IGL', 4),
 ('acd-z3-d5-c5', 'acd-z3-d5', 'acd-z3', 'acd', 'Faro del Edén', 'IGL', 5),
 ('acd-z3-d6-c1', 'acd-z3-d6', 'acd-z3', 'acd', 'Remanso de Paz I', 'IGL', 1),
 ('acd-z3-d6-c2', 'acd-z3-d6', 'acd-z3', 'acd', 'Remanente de Paz II', 'IGL', 2),
 ('acd-z3-d6-c3', 'acd-z3-d6', 'acd-z3', 'acd', 'Remanso de Paz (Arroyo Bonito)', 'IGL', 3),
 ('acd-z3-d6-c4', 'acd-z3-d6', 'acd-z3', 'acd', 'Remanso de Paz III', 'GO', 4),
 ('acd-z3-d7-c1', 'acd-z3-d7', 'acd-z3', 'acd', 'Jerusalén', 'IGL', 1),
 ('acd-z3-d7-c2', 'acd-z3-d7', 'acd-z3', 'acd', 'Éfeso (Villa Aura Olimpo)', 'GO', 2),
 ('acd-z3-d7-c3', 'acd-z3-d7', 'acd-z3', 'acd', 'Fuente de Amor (La venta)', 'IGL', 3),
 ('acd-z3-d7-c4', 'acd-z3-d7', 'acd-z3', 'acd', 'Filipos', 'GO', 4),
 ('acd-z3-d8-c1', 'acd-z3-d8', 'acd-z3', 'acd', 'Sinaí I', 'IGL', 1),
 ('acd-z3-d8-c2', 'acd-z3-d8', 'acd-z3', 'acd', 'Caballona (La Hermosa)', 'IGL', 2),
 ('acd-z3-d8-c3', 'acd-z3-d8', 'acd-z3', 'acd', 'Refugio Eterno', 'IGL', 3),
 ('acd-z3-d8-c4', 'acd-z3-d8', 'acd-z3', 'acd', 'Refugio de Paz (Roalba)', 'IGL', 4),
 ('acd-z3-d8-c5', 'acd-z3-d8', 'acd-z3', 'acd', 'Sinaí II', 'GO', 5),
 ('acd-z3-d8-c6', 'acd-z3-d8', 'acd-z3', 'acd', 'Morada de Dios', 'GO', 6),
 ('acd-z4-d1-c1', 'acd-z4-d1', 'acd-z4', 'acd', 'La Redención', 'IGL', 1),
 ('acd-z4-d1-c2', 'acd-z4-d1', 'acd-z4', 'acd', 'Redención II', 'GO', 2),
 ('acd-z4-d1-c3', 'acd-z4-d1', 'acd-z4', 'acd', 'Redención III (El Brisal)', 'IGL', 3),
 ('acd-z4-d2-c1', 'acd-z4-d2', 'acd-z4', 'acd', 'Apocalipsis I', 'IGL', 1),
 ('acd-z4-d2-c2', 'acd-z4-d2', 'acd-z4', 'acd', 'Apocalipsis II', 'IGL', 2),
 ('acd-z4-d2-c3', 'acd-z4-d2', 'acd-z4', 'acd', 'Luz en las Mercedes', 'IGL', 3),
 ('acd-z4-d2-c4', 'acd-z4-d2', 'acd-z4', 'acd', 'Savica', 'IGL', 4),
 ('acd-z4-d2-c5', 'acd-z4-d2', 'acd-z4', 'acd', 'Apocalipsis III (Luz en la 41)', 'IGL', 5),
 ('acd-z4-d3-c1', 'acd-z4-d3', 'acd-z4', 'acd', 'Monte de Sión', 'IGL', 1),
 ('acd-z4-d3-c2', 'acd-z4-d3', 'acd-z4', 'acd', 'Faro de Sión', 'IGL', 2),
 ('acd-z4-d3-c3', 'acd-z4-d3', 'acd-z4', 'acd', 'Fuente de las Aguas Vivas', 'IGL', 3),
 ('acd-z4-d3-c4', 'acd-z4-d3', 'acd-z4', 'acd', 'Luz de Sión', 'IGL', 4),
 ('acd-z4-d3-c5', 'acd-z4-d3', 'acd-z4', 'acd', 'Roca de Sión', 'IGL', 5),
 ('acd-z4-d3-c6', 'acd-z4-d3', 'acd-z4', 'acd', 'Vislumbre de Sión', 'IGL', 6),
 ('acd-z4-d4-c1', 'acd-z4-d4', 'acd-z4', 'acd', 'Remanente', 'IGL', 1),
 ('acd-z4-d4-c2', 'acd-z4-d4', 'acd-z4', 'acd', 'Renacer', 'IGL', 2),
 ('acd-z4-d4-c3', 'acd-z4-d4', 'acd-z4', 'acd', 'Primicia Pablo Mella', 'IGL', 3),
 ('acd-z4-d4-c4', 'acd-z4-d4', 'acd-z4', 'acd', 'Misioneros del Remanente', 'IGL', 4),
 ('acd-z4-d5-c1', 'acd-z4-d5', 'acd-z4', 'acd', 'Heraldos de Sión', 'IGL', 1),
 ('acd-z4-d5-c2', 'acd-z4-d5', 'acd-z4', 'acd', 'Fe de Sión', 'IGL', 2),
 ('acd-z4-d5-c3', 'acd-z4-d5', 'acd-z4', 'acd', 'Mensajeros de Sión', 'IGL', 3),
 ('acd-z4-d5-c4', 'acd-z4-d5', 'acd-z4', 'acd', 'Fuente de las Aguas', 'IGL', 4),
 ('acd-z4-d5-c5', 'acd-z4-d5', 'acd-z4', 'acd', 'Voz de Salvación I', 'IGL', 5),
 ('acd-z4-d5-c6', 'acd-z4-d5', 'acd-z4', 'acd', 'Voz de Salvación II', 'IGL', 6),
 ('acd-z4-d5-c7', 'acd-z4-d5', 'acd-z4', 'acd', 'Salvación en el Progreso', 'IGL', 7),
 ('acd-z4-d5-c8', 'acd-z4-d5', 'acd-z4', 'acd', 'Brisas de Paz', 'GO', 8),
 ('acd-z4-d5-c9', 'acd-z4-d5', 'acd-z4', 'acd', 'Luz en los Prados', 'GO', 9),
 ('acd-z4-d6-c1', 'acd-z4-d6', 'acd-z4', 'acd', 'Ciudad Satélite', 'IGL', 1),
 ('acd-z4-d6-c2', 'acd-z4-d6', 'acd-z4', 'acd', 'Redención IV (Villa Linda)', 'IGL', 2),
 ('acd-z4-d6-c3', 'acd-z4-d6', 'acd-z4', 'acd', 'Fe de Jesús II', 'IGL', 3),
 ('acd-z4-d6-c4', 'acd-z4-d6', 'acd-z4', 'acd', 'Peniel', 'IGL', 4),
 ('acd-z4-d6-c5', 'acd-z4-d6', 'acd-z4', 'acd', 'Herederos de Promesa', 'GNO', 5),
 ('acd-z4-d7-c1', 'acd-z4-d7', 'acd-z4', 'acd', 'Villa Altagracia', 'IGL', 1),
 ('acd-z4-d7-c2', 'acd-z4-d7', 'acd-z4', 'acd', 'Flor del Valle (Guananito)', 'IGL', 2),
 ('acd-z4-d7-c3', 'acd-z4-d7', 'acd-z4', 'acd', 'La Cuchilla', 'IGL', 3),
 ('acd-z4-d7-c4', 'acd-z4-d7', 'acd-z4', 'acd', 'Orión Villa Altagracia', 'IGL', 4),
 ('acd-z4-d7-c5', 'acd-z4-d7', 'acd-z4', 'acd', 'Roca Fuerte', 'GO', 5),
 ('acd-z4-d7-c6', 'acd-z4-d7', 'acd-z4', 'acd', 'Luz del Puerto', 'GNO', 6),
 ('acd-z4-d7-c7', 'acd-z4-d7', 'acd-z4', 'acd', 'Mogotes', 'GNO', 7),
 ('acd-z4-d7-c8', 'acd-z4-d7', 'acd-z4', 'acd', 'El Silencio', 'GNO', 8),
 ('acd-z4-d8-c1', 'acd-z4-d8', 'acd-z4', 'acd', 'Luz de Apocalipsis', 'IGL', 1),
 ('acd-z4-d8-c2', 'acd-z4-d8', 'acd-z4', 'acd', 'Encuentro de Paz', 'IGL', 2),
 ('acd-z4-d8-c3', 'acd-z4-d8', 'acd-z4', 'acd', 'Nuevos Horizontes', 'IGL', 3),
 ('acd-z4-d8-c4', 'acd-z4-d8', 'acd-z4', 'acd', 'Vislumbre Celestial', 'IGL', 4),
 ('acd-z4-d8-c5', 'acd-z4-d8', 'acd-z4', 'acd', 'Monte de Sión II', 'IGL', 5),
 ('acd-z4-d8-c6', 'acd-z4-d8', 'acd-z4', 'acd', 'Amanecer de Sión', 'IGL', 6),
 ('acd-z4-d9-c1', 'acd-z4-d9', 'acd-z4', 'acd', 'Ágape', 'GO', 1),
 ('acd-z4-d9-c2', 'acd-z4-d9', 'acd-z4', 'acd', 'El Roi', 'GNO', 2),
 ('acd-z4-d9-c3', 'acd-z4-d9', 'acd-z4', 'acd', 'Monte Moria', 'GNO', 3),
 ('acd-z4-d9-c4', 'acd-z4-d9', 'acd-z4', 'acd', 'Luz del Alba', 'GO', 4),
 ('acd-z4-d9-c5', 'acd-z4-d9', 'acd-z4', 'acd', 'Luz de Bendición', 'GO', 5),
 ('acd-z4-d9-c6', 'acd-z4-d9', 'acd-z4', 'acd', 'Yacot', 'Proyecto', 6),
 ('acd-z4-d9-c7', 'acd-z4-d9', 'acd-z4', 'acd', 'Luz del camino', 'Proyecto', 7),
 ('acd-z4-d9-c8', 'acd-z4-d9', 'acd-z4', 'acd', 'El Chacaro (Antigua Bendición de Dios)', null, 8),
 ('acd-z4-d10-c1', 'acd-z4-d10', 'acd-z4', 'acd', 'Plenitud en Cristo (Ciénaga)', 'IGL', 1),
 ('acd-z4-d10-c2', 'acd-z4-d10', 'acd-z4', 'acd', 'Valle de Canaán', 'IGL', 2),
 ('acd-z4-d10-c3', 'acd-z4-d10', 'acd-z4', 'acd', 'Perseverancia del 14', 'IGL', 3),
 ('acd-z4-d10-c4', 'acd-z4-d10', 'acd-z4', 'acd', 'Manantial de Esperanza (Villa Verde)', 'IGL', 4),
 ('acd-z4-d10-c5', 'acd-z4-d10', 'acd-z4', 'acd', 'Roca de Sion II', 'IGL', 5),
 ('acd-z4-d10-c6', 'acd-z4-d10', 'acd-z4', 'acd', 'Luz de Villa Ogando', 'GO', 6),
 ('acd-z5-d1-c1', 'acd-z5-d1', 'acd-z5', 'acd', 'Humildad I', 'IGL', 1),
 ('acd-z5-d1-c2', 'acd-z5-d1', 'acd-z5', 'acd', 'Humildad II', 'IGL', 2),
 ('acd-z5-d1-c3', 'acd-z5-d1', 'acd-z5', 'acd', 'Humildad III', 'IGL', 3),
 ('acd-z5-d1-c4', 'acd-z5-d1', 'acd-z5', 'acd', 'Humildad IV (Manresa)', 'IGL', 4),
 ('acd-z5-d1-c5', 'acd-z5-d1', 'acd-z5', 'acd', 'Humildad VI', 'IGL', 5),
 ('acd-z5-d1-c6', 'acd-z5-d1', 'acd-z5', 'acd', 'Humildad VII', 'IGL', 6),
 ('acd-z5-d2-c1', 'acd-z5-d2', 'acd-z5', 'acd', 'Iglesia Nueva', 'IGL', 1),
 ('acd-z5-d2-c2', 'acd-z5-d2', 'acd-z5', 'acd', 'Nuevo Renacer', 'IGL', 2),
 ('acd-z5-d2-c3', 'acd-z5-d2', 'acd-z5', 'acd', 'Luz de Bella Vista', 'IGL', 3),
 ('acd-z5-d2-c4', 'acd-z5-d2', 'acd-z5', 'acd', 'Bella Vista', 'IGL', 4),
 ('acd-z5-d3-c1', 'acd-z5-d3', 'acd-z5', 'acd', 'Mirador Sur', 'IGL', 1),
 ('acd-z5-d3-c2', 'acd-z5-d3', 'acd-z5', 'acd', 'Regalo de Dios', 'IGL', 2),
 ('acd-z5-d4-c1', 'acd-z5-d4', 'acd-z5', 'acd', 'Quisqueya II', 'IGL', 1),
 ('acd-z5-d4-c2', 'acd-z5-d4', 'acd-z5', 'acd', 'Los Praditos', 'IGL', 2),
 ('acd-z5-d4-c3', 'acd-z5-d4', 'acd-z5', 'acd', 'Manganagua', 'IGL', 3),
 ('acd-z5-d4-c4', 'acd-z5-d4', 'acd-z5', 'acd', 'Los Prados', 'GO', 4),
 ('acd-z5-d4-c5', 'acd-z5-d4', 'acd-z5', 'acd', 'San Gerónimo', 'IGL', 5),
 ('acd-z5-d5-c1', 'acd-z5-d5', 'acd-z5', 'acd', 'Franco Creol - (Mella)', 'IGL', 1),
 ('acd-z5-d5-c2', 'acd-z5-d5', 'acd-z5', 'acd', 'Pregón de Pérgamo - (Agustinita)', 'IGL', 2),
 ('acd-z5-d5-c3', 'acd-z5-d5', 'acd-z5', 'acd', 'Bethesda de Bayona', 'IGL', 3),
 ('acd-z5-d5-c4', 'acd-z5-d5', 'acd-z5', 'acd', 'Luz de Pérgamo (San Miguel)', 'IGL', 4),
 ('acd-z5-d5-c5', 'acd-z5-d5', 'acd-z5', 'acd', 'Horeb II (Buenos Aires Herrera)', 'IGL', 5),
 ('acd-z5-d5-c6', 'acd-z5-d5', 'acd-z5', 'acd', 'Morija (Los Girasoles Haitianos)', 'IGL', 6),
 ('acd-z5-d5-c7', 'acd-z5-d5', 'acd-z5', 'acd', 'Rios de Pérgamos', 'GO', 7),
 ('acd-z5-d6-c1', 'acd-z5-d6', 'acd-z5', 'acd', 'Horeb I (Haitiana)', 'IGL', 1),
 ('acd-z5-d6-c2', 'acd-z5-d6', 'acd-z5', 'acd', 'Siloé I (Hato nuevo Siloé Haitiano)', 'IGL', 2),
 ('acd-z5-d6-c3', 'acd-z5-d6', 'acd-z5', 'acd', 'Siloé II (Palabé)', 'IGL', 3),
 ('acd-z5-d6-c4', 'acd-z5-d6', 'acd-z5', 'acd', 'Siloé III (Lechería Caballona)', 'IGL', 4),
 ('acd-z5-d6-c5', 'acd-z5-d6', 'acd-z5', 'acd', 'Siloé IV (El Catorce Haitiano)', 'GO', 5),
 ('acd-z5-d6-c6', 'acd-z5-d6', 'acd-z5', 'acd', 'Efrain I - (Los Alcarrizos)', 'IGL', 6),
 ('acd-z5-d6-c7', 'acd-z5-d6', 'acd-z5', 'acd', 'Efrain II - (Los Alcarrizos)', 'IGL', 7),
 ('acd-z5-d6-c8', 'acd-z5-d6', 'acd-z5', 'acd', 'Bienvenido - (Manoguayabo)', 'IGL', 8),
 ('acd-z5-d7-c1', 'acd-z5-d7', 'acd-z5', 'acd', 'Ebenezer - (Pintura)', 'IGL', 1),
 ('acd-z5-d7-c2', 'acd-z5-d7', 'acd-z5', 'acd', 'Eloime -(Haina)', 'GO', 2),
 ('acd-z5-d7-c3', 'acd-z5-d7', 'acd-z5', 'acd', 'El Naranjal Haina', 'IGL', 3),
 ('acd-z5-d7-c4', 'acd-z5-d7', 'acd-z5', 'acd', 'Siloé V (Café de Herrera)', 'IGL', 4),
 ('acd-z5-d7-c5', 'acd-z5-d7', 'acd-z5', 'acd', 'Mahanaím I - (Las Flores (San Cristobal)', 'IGL', 5),
 ('acd-z5-d7-c6', 'acd-z5-d7', 'acd-z5', 'acd', 'Ríos de Vida - (Canastica San Cristobal)', 'GO', 6),
 ('acd-z5-d7-c7', 'acd-z5-d7', 'acd-z5', 'acd', 'Shekinah', 'GO', 7),
 ('acd-z6-d1-c1', 'acd-z6-d1', 'acd-z6', 'acd', 'Los Jardines', 'IGL', 1),
 ('acd-z6-d2-c1', 'acd-z6-d2', 'acd-z6', 'acd', 'Quisqueya', 'IGL', 1),
 ('acd-z6-d2-c2', 'acd-z6-d2', 'acd-z6', 'acd', 'El Millón Las Praderas', 'GNO', 2),
 ('acd-z6-d3-c1', 'acd-z6-d3', 'acd-z6', 'acd', 'Piantini', 'IGL', 1),
 ('acd-z6-d4-c1', 'acd-z6-d4', 'acd-z6', 'acd', 'Naco', 'IGL', 1),
 ('acd-z6-d5-c1', 'acd-z6-d5', 'acd-z6', 'acd', 'Gazcue', 'IGL', 1),
 ('acd-z6-d5-c2', 'acd-z6-d5', 'acd-z6', 'acd', 'DISTRITOS, IGLESIAS Y GRUPOS ORGANIZADOS ZONA', null, 2),
 ('acd-z7-d1-c1', 'acd-z7-d1', 'acd-z7', 'acd', 'Haina', 'IGL', 1),
 ('acd-z7-d1-c2', 'acd-z7-d1', 'acd-z7', 'acd', 'Cristo Fuente de Vida', 'IGL', 2),
 ('acd-z7-d1-c3', 'acd-z7-d1', 'acd-z7', 'acd', 'Manantial de Vida', 'IGL', 3),
 ('acd-z7-d1-c4', 'acd-z7-d1', 'acd-z7', 'acd', 'Vista Mar', 'IGL', 4),
 ('acd-z7-d1-c5', 'acd-z7-d1', 'acd-z7', 'acd', 'Embajadores de Vida', 'GO', 5),
 ('acd-z7-d2-c1', 'acd-z7-d2', 'acd-z7', 'acd', 'Sabaneta', 'IGL', 1),
 ('acd-z7-d2-c2', 'acd-z7-d2', 'acd-z7', 'acd', 'Valle de Esperanza', 'IGL', 2),
 ('acd-z7-d2-c3', 'acd-z7-d2', 'acd-z7', 'acd', 'La Feliciana', 'IGL', 3),
 ('acd-z7-d2-c4', 'acd-z7-d2', 'acd-z7', 'acd', 'Monte Largo I (Luz en monte largo)', 'IGL', 4),
 ('acd-z7-d2-c5', 'acd-z7-d2', 'acd-z7', 'acd', 'Luz en el Cajuilito', 'GO', 5),
 ('acd-z7-d2-c6', 'acd-z7-d2', 'acd-z7', 'acd', 'Luz en el Carril', 'GO', 6),
 ('acd-z7-d2-c7', 'acd-z7-d2', 'acd-z7', 'acd', 'Bendaño', 'GNO', 7),
 ('acd-z7-d3-c1', 'acd-z7-d3', 'acd-z7', 'acd', 'Itabo', 'IGL', 1),
 ('acd-z7-d3-c2', 'acd-z7-d3', 'acd-z7', 'acd', 'Cambelén', 'IGL', 2),
 ('acd-z7-d3-c3', 'acd-z7-d3', 'acd-z7', 'acd', 'Puerta Blanca (Nigua)', 'IGL', 3),
 ('acd-z7-d3-c4', 'acd-z7-d3', 'acd-z7', 'acd', 'Esperanza de Salvación (Buenos Aires - Boca de Nigua)', 'IGL', 4),
 ('acd-z7-d3-c5', 'acd-z7-d3', 'acd-z7', 'acd', 'Luz que Resplandece (Yogo - Yogo)', 'IGL', 5),
 ('acd-z7-d3-c6', 'acd-z7-d3', 'acd-z7', 'acd', 'La Luz del Mundo', 'GO', 6),
 ('acd-z7-d3-c7', 'acd-z7-d3', 'acd-z7', 'acd', 'Remanente de Salvación (Loma de San Nicolás)', 'GO', 7),
 ('acd-z7-d4-c1', 'acd-z7-d4', 'acd-z7', 'acd', 'Villa Lisa (Haina II)', 'IGL', 1),
 ('acd-z7-d4-c2', 'acd-z7-d4', 'acd-z7', 'acd', 'Barsequillo', 'IGL', 2),
 ('acd-z7-d4-c3', 'acd-z7-d4', 'acd-z7', 'acd', 'Camboya de Haina II', 'IGL', 3),
 ('acd-z7-d4-c4', 'acd-z7-d4', 'acd-z7', 'acd', 'Humildad V (Vista del Valle)', 'IGL', 4),
 ('acd-z7-d4-c5', 'acd-z7-d4', 'acd-z7', 'acd', 'Villa María', 'IGL', 5),
 ('acd-z7-d4-c6', 'acd-z7-d4', 'acd-z7', 'acd', 'Luz del Edén', 'IGL', 6),
 ('acd-z7-d4-c7', 'acd-z7-d4', 'acd-z7', 'acd', 'Barsequillo II (Los Cocos)', 'IGL', 7),
 ('acd-z7-d4-c8', 'acd-z7-d4', 'acd-z7', 'acd', 'Faro de Salvación', 'GO', 8),
 ('acd-z8-d1-c1', 'acd-z8-d1', 'acd-z8', 'acd', 'Linaje Real', 'IGL', 1),
 ('acd-z8-d1-c2', 'acd-z8-d1', 'acd-z8', 'acd', 'Alto Arroyo Hondo', 'GO', 2),
 ('acd-z8-d1-c3', 'acd-z8-d1', 'acd-z8', 'acd', 'Revival Church', 'GNO', 3),
 ('acd-z8-d2-c1', 'acd-z8-d2', 'acd-z8', 'acd', 'Arroyo Hondo Central', 'IGL', 1),
 ('acd-z8-d2-c2', 'acd-z8-d2', 'acd-z8', 'acd', 'Ríos de Esperanza', 'IGL', 2),
 ('acd-z8-d2-c3', 'acd-z8-d2', 'acd-z8', 'acd', 'Jardines Celestiales', 'IGL', 3),
 ('acd-z8-d3-c1', 'acd-z8-d3', 'acd-z8', 'acd', 'Colinas del Norte', 'IGL', 1),
 ('acd-z8-d3-c2', 'acd-z8-d3', 'acd-z8', 'acd', 'Carmen Renata III', 'IGL', 2),
 ('acd-z8-d4-c1', 'acd-z8-d4', 'acd-z8', 'acd', 'Pantoja', 'IGL', 1),
 ('acd-z8-d4-c2', 'acd-z8-d4', 'acd-z8', 'acd', 'Los Humildes', 'IGL', 2),
 ('acd-z8-d4-c3', 'acd-z8-d4', 'acd-z8', 'acd', 'Nueva Canaán', 'IGL', 3),
 ('acd-z8-d4-c4', 'acd-z8-d4', 'acd-z8', 'acd', 'Camino de Luz (Palmarejito)', 'GO', 4),
 ('acd-z8-d4-c5', 'acd-z8-d4', 'acd-z8', 'acd', 'Fuente de Luz', 'GO', 5),
 ('acd-z8-d5-c1', 'acd-z8-d5', 'acd-z8', 'acd', 'Ángeles de Luz', 'IGL', 1),
 ('acd-z8-d5-c2', 'acd-z8-d5', 'acd-z8', 'acd', 'Mensajeros de Luz', 'GO', 2),
 ('acd-z8-d6-c1', 'acd-z8-d6', 'acd-z8', 'acd', 'Los Girasoles', 'IGL', 1),
 ('acd-z8-d6-c2', 'acd-z8-d6', 'acd-z8', 'acd', 'Los Girasoles II', 'IGL', 2),
 ('acd-z8-d6-c3', 'acd-z8-d6', 'acd-z8', 'acd', 'Los Girasoles III', 'IGL', 3),
 ('acd-z8-d6-c4', 'acd-z8-d6', 'acd-z8', 'acd', 'Roca Eterna', 'IGL', 4),
 ('acd-z8-d6-c5', 'acd-z8-d6', 'acd-z8', 'acd', 'Samaria (Reparto Samaria)', 'IGL', 5),
 ('acd-z8-d6-c6', 'acd-z8-d6', 'acd-z8', 'acd', 'Fuente de Salvación', 'GO', 6),
 ('acd-z8-d6-c7', 'acd-z8-d6', 'acd-z8', 'acd', 'El Fuerte Pregón II', 'GO', 7),
 ('acd-z8-d7-c1', 'acd-z8-d7', 'acd-z8', 'acd', 'Maranatha', 'IGL', 1),
 ('acd-z8-d7-c2', 'acd-z8-d7', 'acd-z8', 'acd', 'Los Ángeles', 'IGL', 2),
 ('acd-z8-d7-c3', 'acd-z8-d7', 'acd-z8', 'acd', 'Rio Jordán', 'GO', 3),
 ('acd-z9-d1-c1', 'acd-z9-d1', 'acd-z9', 'acd', 'La Paz', 'IGL', 1),
 ('acd-z9-d1-c2', 'acd-z9-d1', 'acd-z9', 'acd', 'Yireh', 'IGL', 2),
 ('acd-z9-d1-c3', 'acd-z9-d1', 'acd-z9', 'acd', 'Huellas de Jesús', 'GO', 3),
 ('acd-z9-d1-c4', 'acd-z9-d1', 'acd-z9', 'acd', 'Luz de Paz', 'GO', 4),
 ('acd-z9-d2-c1', 'acd-z9-d2', 'acd-z9', 'acd', 'Nazaret', 'IGL', 1),
 ('acd-z9-d2-c2', 'acd-z9-d2', 'acd-z9', 'acd', 'Luz de Nazaret', 'IGL', 2),
 ('acd-z9-d2-c3', 'acd-z9-d2', 'acd-z9', 'acd', 'La Voz de la Esperanza', 'IGL', 3),
 ('acd-z9-d2-c4', 'acd-z9-d2', 'acd-z9', 'acd', 'Puerto Isabela', 'GNO', 4),
 ('acd-z9-d3-c1', 'acd-z9-d3', 'acd-z9', 'acd', 'Mella Central', 'IGL', 1),
 ('acd-z9-d4-c1', 'acd-z9-d4', 'acd-z9', 'acd', 'Misionera de Paz', 'IGL', 1),
 ('acd-z9-d4-c2', 'acd-z9-d4', 'acd-z9', 'acd', 'Ciudad Nueva', 'IGL', 2),
 ('acd-z9-d4-c3', 'acd-z9-d4', 'acd-z9', 'acd', 'Tres Ángeles', 'IGL', 3),
 ('acd-z9-d4-c4', 'acd-z9-d4', 'acd-z9', 'acd', 'La Felicidad', 'IGL', 4),
 ('acd-z9-d5-c1', 'acd-z9-d5', 'acd-z9', 'acd', 'La Agustina', 'IGL', 1),
 ('acd-z9-d5-c2', 'acd-z9-d5', 'acd-z9', 'acd', 'Fuerte Pregón', 'IGL', 2),
 ('acd-z10-d1-c1', 'acd-z10-d1', 'acd-z10', 'acd', 'Canastica', 'IGL', 1),
 ('acd-z10-d1-c2', 'acd-z10-d1', 'acd-z10', 'acd', 'Enmanuel', 'IGL', 2),
 ('acd-z10-d1-c3', 'acd-z10-d1', 'acd-z10', 'acd', 'Faro de Amor', 'IGL', 3),
 ('acd-z10-d1-c4', 'acd-z10-d1', 'acd-z10', 'acd', 'Canastica II', 'IGL', 4),
 ('acd-z10-d1-c5', 'acd-z10-d1', 'acd-z10', 'acd', 'Colinas de bendición', 'GNO', 5),
 ('acd-z10-d2-c1', 'acd-z10-d2', 'acd-z10', 'acd', 'Shamlom Km 5', 'IGL', 1),
 ('acd-z10-d2-c2', 'acd-z10-d2', 'acd-z10', 'acd', 'La Altagracia (Fuente de Vida)', 'IGL', 2),
 ('acd-z10-d2-c3', 'acd-z10-d2', 'acd-z10', 'acd', 'El Cuatro (Faro de Luz)', 'IGL', 3),
 ('acd-z10-d2-c4', 'acd-z10-d2', 'acd-z10', 'acd', 'Faro de Esperanza (Cambita Uribe)', 'IGL', 4),
 ('acd-z10-d2-c5', 'acd-z10-d2', 'acd-z10', 'acd', 'Sterling', 'IGL', 5),
 ('acd-z10-d2-c6', 'acd-z10-d2', 'acd-z10', 'acd', 'Los Toros', 'IGL', 6),
 ('acd-z10-d2-c7', 'acd-z10-d2', 'acd-z10', 'acd', 'Faro de Bendición (El Fondo)', 'GO', 7),
 ('acd-z10-d2-c8', 'acd-z10-d2', 'acd-z10', 'acd', 'Shalom II', 'GO', 8),
 ('acd-z10-d3-c1', 'acd-z10-d3', 'acd-z10', 'acd', 'Sendero de Luz (La Guandulera)', 'IGL', 1),
 ('acd-z10-d3-c2', 'acd-z10-d3', 'acd-z10', 'acd', 'Manantial de Amor (Moscú)', 'IGL', 2),
 ('acd-z10-d3-c3', 'acd-z10-d3', 'acd-z10', 'acd', 'Sendero de Luz II (5 de abril)', 'IGL', 3),
 ('acd-z10-d3-c4', 'acd-z10-d3', 'acd-z10', 'acd', 'Villa Fundación', 'IGL', 4),
 ('acd-z10-d3-c5', 'acd-z10-d3', 'acd-z10', 'acd', 'Sendero de Esperanza', 'GNO', 5),
 ('acd-z10-d3-c6', 'acd-z10-d3', 'acd-z10', 'acd', 'Manantial de Paz', 'GNO', 6),
 ('acd-z10-d3-c7', 'acd-z10-d3', 'acd-z10', 'acd', 'Manantial de Aguas Vivas', 'GNO', 7),
 ('acd-z10-d4-c1', 'acd-z10-d4', 'acd-z10', 'acd', 'Luz Divina I (La Lechería)', 'IGL', 1),
 ('acd-z10-d4-c2', 'acd-z10-d4', 'acd-z10', 'acd', 'Luz Divina II', 'IGL', 2),
 ('acd-z10-d4-c3', 'acd-z10-d4', 'acd-z10', 'acd', 'Luz Divina III', 'GO', 3),
 ('acd-z10-d4-c4', 'acd-z10-d4', 'acd-z10', 'acd', 'Arca de Pacto (Doña Ana I)', 'IGL', 4),
 ('acd-z10-d4-c5', 'acd-z10-d4', 'acd-z10', 'acd', 'Doña Ana II', 'IGL', 5),
 ('acd-z10-d4-c6', 'acd-z10-d4', 'acd-z10', 'acd', 'Ingenio Nuevo', 'IGL', 6),
 ('acd-z10-d5-c1', 'acd-z10-d5', 'acd-z10', 'acd', 'Yaguate', 'IGL', 1),
 ('acd-z10-d5-c2', 'acd-z10-d5', 'acd-z10', 'acd', 'Semana Santa', 'IGL', 2),
 ('acd-z10-d5-c3', 'acd-z10-d5', 'acd-z10', 'acd', 'Mana de Yaguate', 'GO', 3),
 ('acd-z10-d5-c4', 'acd-z10-d5', 'acd-z10', 'acd', 'Lucas Días', 'GO', 4),
 ('acd-z10-d5-c5', 'acd-z10-d5', 'acd-z10', 'acd', 'Ministerios Carcelarios (Preventiva Hombres, Najayo Mujeres, Bienvenido |Carcel de menores| Batey, Carcel Ciudad del Niño |Caballona|)', null, 5),
 ('acd-z10-d6-c1', 'acd-z10-d6', 'acd-z10', 'acd', 'Hato Damas', 'IGL', 1),
 ('acd-z10-d6-c2', 'acd-z10-d6', 'acd-z10', 'acd', 'El Amor de Dios (El Pomier)', 'IGL', 2),
 ('acd-z10-d6-c3', 'acd-z10-d6', 'acd-z10', 'acd', 'La Rosa', 'IGL', 3),
 ('acd-z10-d6-c4', 'acd-z10-d6', 'acd-z10', 'acd', 'Luz del Sendero (San Francisco)', 'GO', 4),
 ('acd-z10-d6-c5', 'acd-z10-d6', 'acd-z10', 'acd', 'Jamey', 'GNO', 5),
 ('acd-z10-d6-c6', 'acd-z10-d6', 'acd-z10', 'acd', 'Daza', 'GNO', 6),
 ('adose-z1-d1-c1', 'adose-z1-d1', 'adose-z1', 'adose', 'Amor Divino', null, 1),
 ('adose-z1-d1-c2', 'adose-z1-d1', 'adose-z1', 'adose', 'Esperanza de Vida', null, 2),
 ('adose-z1-d1-c3', 'adose-z1-d1', 'adose-z1', 'adose', 'Fuente de Vida', null, 3),
 ('adose-z1-d1-c4', 'adose-z1-d1', 'adose-z1', 'adose', 'La Fe', null, 4),
 ('adose-z1-d1-c5', 'adose-z1-d1', 'adose-z1', 'adose', 'La Fe de Jesús', null, 5),
 ('adose-z1-d1-c6', 'adose-z1-d1', 'adose-z1', 'adose', 'La Verdad Presente', null, 6),
 ('adose-z1-d1-c7', 'adose-z1-d1', 'adose-z1', 'adose', 'Lirio de los Valles', null, 7),
 ('adose-z1-d1-c8', 'adose-z1-d1', 'adose-z1', 'adose', 'Rosa de Saron', null, 8),
 ('adose-z1-d1-c9', 'adose-z1-d1', 'adose-z1', 'adose', 'Sendero de Amor', null, 9),
 ('adose-z1-d2-c1', 'adose-z1-d2', 'adose-z1', 'adose', 'Beracah', null, 1),
 ('adose-z1-d2-c2', 'adose-z1-d2', 'adose-z1', 'adose', 'Bethel', null, 2),
 ('adose-z1-d2-c3', 'adose-z1-d2', 'adose-z1', 'adose', 'Bethesda II', null, 3),
 ('adose-z1-d2-c4', 'adose-z1-d2', 'adose-z1', 'adose', 'Bethesda III', null, 4),
 ('adose-z1-d2-c5', 'adose-z1-d2', 'adose-z1', 'adose', 'Bethesda IV', null, 5),
 ('adose-z1-d2-c6', 'adose-z1-d2', 'adose-z1', 'adose', 'Bethesda V', null, 6),
 ('adose-z1-d2-c7', 'adose-z1-d2', 'adose-z1', 'adose', 'Bethesda VI', null, 7),
 ('adose-z1-d2-c8', 'adose-z1-d2', 'adose-z1', 'adose', 'Bethesda VIII', null, 8),
 ('adose-z1-d2-c9', 'adose-z1-d2', 'adose-z1', 'adose', 'Filadelfia', null, 9),
 ('adose-z1-d2-c10', 'adose-z1-d2', 'adose-z1', 'adose', 'La Perseverancia II', null, 10),
 ('adose-z1-d3-c1', 'adose-z1-d3', 'adose-z1', 'adose', 'Eben-Ezer', null, 1),
 ('adose-z1-d3-c2', 'adose-z1-d3', 'adose-z1', 'adose', 'El Amor', null, 2),
 ('adose-z1-d3-c3', 'adose-z1-d3', 'adose-z1', 'adose', 'La Trinitaria', null, 3),
 ('adose-z1-d3-c4', 'adose-z1-d3', 'adose-z1', 'adose', 'Simon Bolivar', null, 4),
 ('adose-z1-d3-c5', 'adose-z1-d3', 'adose-z1', 'adose', 'Vislumbre de Paz', null, 5),
 ('adose-z1-d4-c1', 'adose-z1-d4', 'adose-z1', 'adose', 'Efeso I', null, 1),
 ('adose-z1-d4-c2', 'adose-z1-d4', 'adose-z1', 'adose', 'Efeso II', null, 2),
 ('adose-z1-d4-c3', 'adose-z1-d4', 'adose-z1', 'adose', 'La Caridad', null, 3),
 ('adose-z1-d4-c4', 'adose-z1-d4', 'adose-z1', 'adose', 'La Perseverancia', null, 4),
 ('adose-z1-d4-c5', 'adose-z1-d4', 'adose-z1', 'adose', 'Luz de Efeso', null, 5),
 ('adose-z1-d4-c6', 'adose-z1-d4', 'adose-z1', 'adose', 'Luz de la Caridad', null, 6),
 ('adose-z1-d4-c7', 'adose-z1-d4', 'adose-z1', 'adose', 'Luz Divina', null, 7),
 ('adose-z1-d5-c1', 'adose-z1-d5', 'adose-z1', 'adose', 'Esperanza II', null, 1),
 ('adose-z1-d5-c2', 'adose-z1-d5', 'adose-z1', 'adose', 'Esperanza III', null, 2),
 ('adose-z1-d5-c3', 'adose-z1-d5', 'adose-z1', 'adose', 'Esperanza IV', null, 3),
 ('adose-z1-d5-c4', 'adose-z1-d5', 'adose-z1', 'adose', 'La Esperanza', null, 4),
 ('adose-z1-d5-c5', 'adose-z1-d5', 'adose-z1', 'adose', 'Los Diez Mandamientos I', null, 5),
 ('adose-z1-d5-c6', 'adose-z1-d5', 'adose-z1', 'adose', 'Los Diez Mandamientos II', null, 6),
 ('adose-z1-d6-c1', 'adose-z1-d6', 'adose-z1', 'adose', 'La Bondad', null, 1),
 ('adose-z1-d6-c2', 'adose-z1-d6', 'adose-z1', 'adose', 'Luz de Esperanza I', null, 2),
 ('adose-z1-d6-c3', 'adose-z1-d6', 'adose-z1', 'adose', 'Luz de Esperanza II', null, 3),
 ('adose-z1-d6-c4', 'adose-z1-d6', 'adose-z1', 'adose', 'Luz de Esperanza III', null, 4),
 ('adose-z1-d6-c5', 'adose-z1-d6', 'adose-z1', 'adose', 'Luz de Esperanza IV', null, 5),
 ('adose-z1-d6-c6', 'adose-z1-d6', 'adose-z1', 'adose', 'Luz de Esperanza V', null, 6),
 ('adose-z2-d1-c1', 'adose-z2-d1', 'adose-z2', 'adose', 'Alma Rosa', null, 1),
 ('adose-z2-d1-c2', 'adose-z2-d1', 'adose-z2', 'adose', 'Luz de Alma Rosa', null, 2),
 ('adose-z2-d1-c3', 'adose-z2-d1', 'adose-z2', 'adose', 'Luz de Cristo', null, 3),
 ('adose-z2-d2-c1', 'adose-z2-d2', 'adose-z2', 'adose', 'Bilingüe Intercultural para Sordos Effata', null, 1),
 ('adose-z2-d3-c1', 'adose-z2-d3', 'adose-z2', 'adose', 'El Edén', null, 1),
 ('adose-z2-d3-c2', 'adose-z2-d3', 'adose-z2', 'adose', 'Isabelita I', null, 2),
 ('adose-z2-d3-c3', 'adose-z2-d3', 'adose-z2', 'adose', 'Isabelita II', null, 3),
 ('adose-z2-d3-c4', 'adose-z2-d3', 'adose-z2', 'adose', 'Isabelita III', null, 4),
 ('adose-z2-d3-c5', 'adose-z2-d3', 'adose-z2', 'adose', 'Luz del Edén', null, 5),
 ('adose-z2-d3-c6', 'adose-z2-d3', 'adose-z2', 'adose', 'Manantial de Luz', null, 6),
 ('adose-z2-d4-c1', 'adose-z2-d4', 'adose-z2', 'adose', 'El Faro I', null, 1),
 ('adose-z2-d4-c2', 'adose-z2-d4', 'adose-z2', 'adose', 'El Faro II', null, 2),
 ('adose-z2-d4-c3', 'adose-z2-d4', 'adose-z2', 'adose', 'Los Tres Ojos', null, 3),
 ('adose-z2-d4-c4', 'adose-z2-d4', 'adose-z2', 'adose', 'Luz del Faro', null, 4),
 ('adose-z2-d5-c1', 'adose-z2-d5', 'adose-z2', 'adose', 'Las Américas', null, 1),
 ('adose-z2-d5-c2', 'adose-z2-d5', 'adose-z2', 'adose', 'Luz de Las Americas', null, 2),
 ('adose-z2-d5-c3', 'adose-z2-d5', 'adose-z2', 'adose', 'Monte Sinai', null, 3),
 ('adose-z2-d5-c4', 'adose-z2-d5', 'adose-z2', 'adose', 'Pueblo Nuevo (Bethel)', null, 4),
 ('adose-z2-d5-c5', 'adose-z2-d5', 'adose-z2', 'adose', 'Villa Duarte', null, 5),
 ('adose-z2-d6-c1', 'adose-z2-d6', 'adose-z2', 'adose', 'Luz de Ozama', null, 1),
 ('adose-z2-d6-c2', 'adose-z2-d6', 'adose-z2', 'adose', 'Molinuevo', null, 2),
 ('adose-z2-d7-c1', 'adose-z2-d7', 'adose-z2', 'adose', 'Ozama', null, 1),
 ('adose-z2-d8-c1', 'adose-z2-d8', 'adose-z2', 'adose', 'REFUGIO DIGITAL', null, 1),
 ('adose-z3-d1-c1', 'adose-z3-d1', 'adose-z3', 'adose', 'Arca de Salvación', null, 1),
 ('adose-z3-d1-c2', 'adose-z3-d1', 'adose-z3', 'adose', 'Brisa Celestial', null, 2),
 ('adose-z3-d1-c3', 'adose-z3-d1', 'adose-z3', 'adose', 'Brisas del Este', null, 3),
 ('adose-z3-d1-c4', 'adose-z3-d1', 'adose-z3', 'adose', 'Esperanza de Villa Eloísa', null, 4),
 ('adose-z3-d1-c5', 'adose-z3-d1', 'adose-z3', 'adose', 'Luz de Brisas', null, 5),
 ('adose-z3-d1-c6', 'adose-z3-d1', 'adose-z3', 'adose', 'Mensajera de Esperanza y Salvación', null, 6),
 ('adose-z3-d2-c1', 'adose-z3-d2', 'adose-z3', 'adose', 'Brisas de Amor', null, 1),
 ('adose-z3-d2-c2', 'adose-z3-d2', 'adose-z3', 'adose', 'Prado Celestial', null, 2),
 ('adose-z3-d3-c1', 'adose-z3-d3', 'adose-z3', 'adose', 'Brisas de Mendoza', null, 1),
 ('adose-z3-d3-c2', 'adose-z3-d3', 'adose-z3', 'adose', 'Brisas del Edén', null, 2),
 ('adose-z3-d3-c3', 'adose-z3-d3', 'adose-z3', 'adose', 'Luz de Villa Carmen', null, 3),
 ('adose-z3-d3-c4', 'adose-z3-d3', 'adose-z3', 'adose', 'Mendoza I', null, 4),
 ('adose-z3-d3-c5', 'adose-z3-d3', 'adose-z3', 'adose', 'Mendoza II', null, 5),
 ('adose-z3-d3-c6', 'adose-z3-d3', 'adose-z3', 'adose', 'Mendoza III', null, 6),
 ('adose-z3-d3-c7', 'adose-z3-d3', 'adose-z3', 'adose', 'Refugio de Cristo', null, 7),
 ('adose-z3-d3-c8', 'adose-z3-d3', 'adose-z3', 'adose', 'Villa Carmen', null, 8),
 ('adose-z3-d3-c9', 'adose-z3-d3', 'adose-z3', 'adose', 'Villa Esfuerzo', null, 9),
 ('adose-z3-d4-c1', 'adose-z3-d4', 'adose-z3', 'adose', 'Campana I', null, 1),
 ('adose-z3-d4-c2', 'adose-z3-d4', 'adose-z3', 'adose', 'Campana II', null, 2),
 ('adose-z3-d4-c3', 'adose-z3-d4', 'adose-z3', 'adose', 'Campana III', null, 3),
 ('adose-z3-d4-c4', 'adose-z3-d4', 'adose-z3', 'adose', 'Campana IV', null, 4),
 ('adose-z3-d5-c1', 'adose-z3-d5', 'adose-z3', 'adose', 'Colirio de los Tres Ojos', null, 1),
 ('adose-z3-d5-c2', 'adose-z3-d5', 'adose-z3', 'adose', 'Corales del Sur', null, 2),
 ('adose-z3-d5-c3', 'adose-z3-d5', 'adose-z3', 'adose', 'Franconia', null, 3),
 ('adose-z3-d5-c4', 'adose-z3-d5', 'adose-z3', 'adose', 'Mirador del Este', null, 4),
 ('adose-z3-d5-c5', 'adose-z3-d5', 'adose-z3', 'adose', 'Valle del Señor', null, 5),
 ('adose-z3-d6-c1', 'adose-z3-d6', 'adose-z3', 'adose', 'Cristo es el Camino (Frailes IX)', null, 1),
 ('adose-z3-d6-c2', 'adose-z3-d6', 'adose-z3', 'adose', 'Jesús El Gran Maestro', null, 2),
 ('adose-z3-d6-c3', 'adose-z3-d6', 'adose-z3', 'adose', 'Paraiso Escogido', null, 3),
 ('adose-z3-d6-c4', 'adose-z3-d6', 'adose-z3', 'adose', 'Pescadores de Hombres', null, 4),
 ('adose-z3-d6-c5', 'adose-z3-d6', 'adose-z3', 'adose', 'Pradera Celestial', null, 5),
 ('adose-z3-d6-c6', 'adose-z3-d6', 'adose-z3', 'adose', 'Villa Esfuerzo II', null, 6),
 ('adose-z3-d7-c1', 'adose-z3-d7', 'adose-z3', 'adose', 'El Rosal I', null, 1),
 ('adose-z3-d7-c2', 'adose-z3-d7', 'adose-z3', 'adose', 'El Rosal II', null, 2),
 ('adose-z3-d7-c3', 'adose-z3-d7', 'adose-z3', 'adose', 'Villa Faro Central', null, 3),
 ('adose-z3-d7-c4', 'adose-z3-d7', 'adose-z3', 'adose', 'Villa Faro II', null, 4),
 ('adose-z3-d8-c1', 'adose-z3-d8', 'adose-z3', 'adose', 'Los Trinitarios', null, 1),
 ('adose-z3-d8-c2', 'adose-z3-d8', 'adose-z3', 'adose', 'Los Trinitarios II', null, 2),
 ('adose-z3-d8-c3', 'adose-z3-d8', 'adose-z3', 'adose', 'Nuevo Despertar', null, 3),
 ('adose-z3-d8-c4', 'adose-z3-d8', 'adose-z3', 'adose', 'Proyecto Duarte', null, 4),
 ('adose-z3-d9-c1', 'adose-z3-d9', 'adose-z3', 'adose', 'Luz de Vida', null, 1),
 ('adose-z3-d9-c2', 'adose-z3-d9', 'adose-z3', 'adose', 'Nueva Vida', null, 2),
 ('adose-z3-d9-c3', 'adose-z3-d9', 'adose-z3', 'adose', 'Ultimo Pregón', null, 3),
 ('adose-z4-d1-c1', 'adose-z4-d1', 'adose-z4', 'adose', 'Enmanuel de Genesis', null, 1),
 ('adose-z4-d1-c2', 'adose-z4-d1', 'adose-z4', 'adose', 'Luz del Camino I', null, 2),
 ('adose-z4-d1-c3', 'adose-z4-d1', 'adose-z4', 'adose', 'Luz Resplandeciente I', null, 3),
 ('adose-z4-d1-c4', 'adose-z4-d1', 'adose-z4', 'adose', 'Luz Resplandeciente II', null, 4),
 ('adose-z4-d1-c5', 'adose-z4-d1', 'adose-z4', 'adose', 'Vislumbre de Génesis', null, 5),
 ('adose-z4-d2-c1', 'adose-z4-d2', 'adose-z4', 'adose', 'Fe de Paciencia', null, 1),
 ('adose-z4-d2-c2', 'adose-z4-d2', 'adose-z4', 'adose', 'La Paciencia', null, 2),
 ('adose-z4-d2-c3', 'adose-z4-d2', 'adose-z4', 'adose', 'Luz Celestial', null, 3),
 ('adose-z4-d2-c4', 'adose-z4-d2', 'adose-z4', 'adose', 'Luz de Paciencia', null, 4),
 ('adose-z4-d2-c5', 'adose-z4-d2', 'adose-z4', 'adose', 'Luz de Vietnam', null, 5),
 ('adose-z4-d2-c6', 'adose-z4-d2', 'adose-z4', 'adose', 'Mansedumbre I', null, 6),
 ('adose-z4-d2-c7', 'adose-z4-d2', 'adose-z4', 'adose', 'Mirador del Ozama', null, 7),
 ('adose-z4-d3-c1', 'adose-z4-d3', 'adose-z4', 'adose', 'Genesis', null, 1),
 ('adose-z4-d3-c2', 'adose-z4-d3', 'adose-z4', 'adose', 'Luz del Camino II', null, 2),
 ('adose-z4-d3-c3', 'adose-z4-d3', 'adose-z4', 'adose', 'Mansedumbre II', null, 3),
 ('adose-z4-d3-c4', 'adose-z4-d3', 'adose-z4', 'adose', 'Moisés', null, 4),
 ('adose-z4-d3-c5', 'adose-z4-d3', 'adose-z4', 'adose', 'Remanente Fiel', null, 5),
 ('adose-z4-d4-c1', 'adose-z4-d4', 'adose-z4', 'adose', 'Koinonia Cristiana', null, 1),
 ('adose-z4-d4-c2', 'adose-z4-d4', 'adose-z4', 'adose', 'La Misericordia', null, 2),
 ('adose-z4-d4-c3', 'adose-z4-d4', 'adose-z4', 'adose', 'Luz en el Invi', null, 3),
 ('adose-z4-d4-c4', 'adose-z4-d4', 'adose-z4', 'adose', 'Luz Naciente', null, 4),
 ('adose-z4-d5-c1', 'adose-z4-d5', 'adose-z4', 'adose', 'Las Enfermeras', null, 1),
 ('adose-z4-d5-c2', 'adose-z4-d5', 'adose-z4', 'adose', 'Los Mina Central', null, 2),
 ('adose-z4-d5-c3', 'adose-z4-d5', 'adose-z4', 'adose', 'Nuevo Amanecer I', null, 3),
 ('adose-z4-d5-c4', 'adose-z4-d5', 'adose-z4', 'adose', 'Nuevo Amanecer II', null, 4),
 ('adose-z4-d5-c5', 'adose-z4-d5', 'adose-z4', 'adose', 'Rivera de Salvación', null, 5),
 ('adose-z4-d6-c1', 'adose-z4-d6', 'adose-z4', 'adose', 'Los Alpes', null, 1),
 ('adose-z4-d6-c2', 'adose-z4-d6', 'adose-z4', 'adose', 'Luz de los Alpes', null, 2),
 ('adose-z4-d6-c3', 'adose-z4-d6', 'adose-z4', 'adose', 'Luz de mi Hogar', null, 3),
 ('adose-z4-d6-c4', 'adose-z4-d6', 'adose-z4', 'adose', 'Mi Hogar', null, 4),
 ('adose-z4-d7-c1', 'adose-z4-d7', 'adose-z4', 'adose', 'Lucerna', null, 1),
 ('adose-z4-d7-c2', 'adose-z4-d7', 'adose-z4', 'adose', 'Luz de Prados I', null, 2),
 ('adose-z4-d7-c3', 'adose-z4-d7', 'adose-z4', 'adose', 'Prados del Señor', null, 3),
 ('adose-z4-d7-c4', 'adose-z4-d7', 'adose-z4', 'adose', 'Vista Hermosa', null, 4),
 ('adose-z4-d8-c1', 'adose-z4-d8', 'adose-z4', 'adose', 'Sol Naciente I', null, 1),
 ('adose-z4-d8-c2', 'adose-z4-d8', 'adose-z4', 'adose', 'Sol Naciente II', null, 2),
 ('adose-z4-d8-c3', 'adose-z4-d8', 'adose-z4', 'adose', 'Sol Naciente III', null, 3),
 ('adose-z4-d8-c4', 'adose-z4-d8', 'adose-z4', 'adose', 'Sol Naciente IV', null, 4),
 ('adose-z5-d1-c1', 'adose-z5-d1', 'adose-z5', 'adose', 'Canaan', null, 1),
 ('adose-z5-d1-c2', 'adose-z5-d1', 'adose-z5', 'adose', 'Centinelas del Maestro', null, 2),
 ('adose-z5-d1-c3', 'adose-z5-d1', 'adose-z5', 'adose', 'Las Colinas', null, 3),
 ('adose-z5-d1-c4', 'adose-z5-d1', 'adose-z5', 'adose', 'Luz de la Libertad', null, 4),
 ('adose-z5-d1-c5', 'adose-z5-d1', 'adose-z5', 'adose', 'Mejoramiento', null, 5),
 ('adose-z5-d1-c6', 'adose-z5-d1', 'adose-z5', 'adose', 'Sendas Antiguas', null, 6),
 ('adose-z5-d1-c7', 'adose-z5-d1', 'adose-z5', 'adose', 'Sinai', null, 7),
 ('adose-z5-d2-c1', 'adose-z5-d2', 'adose-z5', 'adose', 'Cerros de Luz', null, 1),
 ('adose-z5-d2-c2', 'adose-z5-d2', 'adose-z5', 'adose', 'La Jabilla', null, 2),
 ('adose-z5-d2-c3', 'adose-z5-d2', 'adose-z5', 'adose', 'Luz de los Palmares', null, 3),
 ('adose-z5-d2-c4', 'adose-z5-d2', 'adose-z5', 'adose', 'Luz de Orion - Sabana Perdida I', null, 4),
 ('adose-z5-d2-c5', 'adose-z5-d2', 'adose-z5', 'adose', 'Nueva Jerusalen - Sabana Perdida I', null, 5),
 ('adose-z5-d2-c6', 'adose-z5-d2', 'adose-z5', 'adose', 'Nuevo Horizonte', null, 6),
 ('adose-z5-d2-c7', 'adose-z5-d2', 'adose-z5', 'adose', 'Refugio Celestial', null, 7),
 ('adose-z5-d2-c8', 'adose-z5-d2', 'adose-z5', 'adose', 'Salomé Ureña', null, 8),
 ('adose-z5-d3-c1', 'adose-z5-d3', 'adose-z5', 'adose', 'El Arca', null, 1),
 ('adose-z5-d3-c2', 'adose-z5-d3', 'adose-z5', 'adose', 'Las Mercedes', null, 2),
 ('adose-z5-d3-c3', 'adose-z5-d3', 'adose-z5', 'adose', 'Luz del Majagual', null, 3),
 ('adose-z5-d3-c4', 'adose-z5-d3', 'adose-z5', 'adose', 'Tesoro de Luz II', null, 4),
 ('adose-z5-d3-c5', 'adose-z5-d3', 'adose-z5', 'adose', 'Vislumbre de Amor I', null, 5),
 ('adose-z5-d3-c6', 'adose-z5-d3', 'adose-z5', 'adose', 'Vislumbre de Amor II', null, 6),
 ('adose-z5-d4-c1', 'adose-z5-d4', 'adose-z5', 'adose', 'Hacienda Estrella', null, 1),
 ('adose-z5-d4-c2', 'adose-z5-d4', 'adose-z5', 'adose', 'Los Tres Angeles', null, 2),
 ('adose-z5-d4-c3', 'adose-z5-d4', 'adose-z5', 'adose', 'Manantial de Esperanza', null, 3),
 ('adose-z5-d4-c4', 'adose-z5-d4', 'adose-z5', 'adose', 'MANANTIAL DE ESPERANZA II', null, 4),
 ('adose-z5-d4-c5', 'adose-z5-d4', 'adose-z5', 'adose', 'Reconciliación', null, 5),
 ('adose-z5-d4-c6', 'adose-z5-d4', 'adose-z5', 'adose', 'Tesoro de Luz I', null, 6),
 ('adose-z5-d4-c7', 'adose-z5-d4', 'adose-z5', 'adose', 'Villa Esperanza', null, 7),
 ('adose-z5-d4-c8', 'adose-z5-d4', 'adose-z5', 'adose', 'Villa Primavera', null, 8),
 ('adose-z6-d1-c1', 'adose-z6-d1', 'adose-z6', 'adose', 'Agape', null, 1),
 ('adose-z6-d1-c2', 'adose-z6-d1', 'adose-z6', 'adose', 'Getsemani I', null, 2),
 ('adose-z6-d1-c3', 'adose-z6-d1', 'adose-z6', 'adose', 'Getsemaní II', null, 3),
 ('adose-z6-d1-c4', 'adose-z6-d1', 'adose-z6', 'adose', 'Jardín de Getsemaní', null, 4),
 ('adose-z6-d1-c5', 'adose-z6-d1', 'adose-z6', 'adose', 'Luz de Getsemani', null, 5),
 ('adose-z6-d1-c6', 'adose-z6-d1', 'adose-z6', 'adose', 'Misionera de Amor', null, 6),
 ('adose-z6-d2-c1', 'adose-z6-d2', 'adose-z6', 'adose', 'Antorcha Encendida', null, 1),
 ('adose-z6-d2-c2', 'adose-z6-d2', 'adose-z6', 'adose', 'Faro Encendido', null, 2),
 ('adose-z6-d2-c3', 'adose-z6-d2', 'adose-z6', 'adose', 'Fe Encendida (Marañon II)', null, 3),
 ('adose-z6-d2-c4', 'adose-z6-d2', 'adose-z6', 'adose', 'Lampara Encendida', null, 4),
 ('adose-z6-d3-c1', 'adose-z6-d3', 'adose-z6', 'adose', 'Barquita Encendida', null, 1),
 ('adose-z6-d3-c2', 'adose-z6-d3', 'adose-z6', 'adose', 'Espada Encendida', null, 2),
 ('adose-z6-d3-c3', 'adose-z6-d3', 'adose-z6', 'adose', 'Esperanza Encendida', null, 3),
 ('adose-z6-d3-c4', 'adose-z6-d3', 'adose-z6', 'adose', 'Estrella Encendida', null, 4),
 ('adose-z6-d4-c1', 'adose-z6-d4', 'adose-z6', 'adose', 'Brisa Divina', null, 1),
 ('adose-z6-d4-c2', 'adose-z6-d4', 'adose-z6', 'adose', 'Fe de los Martires I', null, 2),
 ('adose-z6-d4-c3', 'adose-z6-d4', 'adose-z6', 'adose', 'Fe de los Martires II', null, 3),
 ('adose-z6-d4-c4', 'adose-z6-d4', 'adose-z6', 'adose', 'Fe de los Martires III', null, 4),
 ('adose-z6-d4-c5', 'adose-z6-d4', 'adose-z6', 'adose', 'Fe de los Martires IV', null, 5),
 ('adose-z6-d4-c6', 'adose-z6-d4', 'adose-z6', 'adose', 'Los Guaricanos', null, 6),
 ('adose-z6-d4-c7', 'adose-z6-d4', 'adose-z6', 'adose', 'Luz de Belen I', null, 7),
 ('adose-z6-d4-c8', 'adose-z6-d4', 'adose-z6', 'adose', 'Luz de Belen II', null, 8),
 ('adose-z6-d5-c1', 'adose-z6-d5', 'adose-z6', 'adose', 'Buena Vista I', null, 1),
 ('adose-z6-d5-c2', 'adose-z6-d5', 'adose-z6', 'adose', 'Buena Vista II', null, 2),
 ('adose-z6-d5-c3', 'adose-z6-d5', 'adose-z6', 'adose', 'Faro de Luz', null, 3),
 ('adose-z6-d5-c4', 'adose-z6-d5', 'adose-z6', 'adose', 'Jardínes de Cristo', null, 4),
 ('adose-z6-d6-c1', 'adose-z6-d6', 'adose-z6', 'adose', 'Ciudad del Cielo', null, 1),
 ('adose-z6-d6-c2', 'adose-z6-d6', 'adose-z6', 'adose', 'Fe y Amor', null, 2),
 ('adose-z6-d6-c3', 'adose-z6-d6', 'adose-z6', 'adose', 'Jamaica', null, 3),
 ('adose-z6-d6-c4', 'adose-z6-d6', 'adose-z6', 'adose', 'Lluvias de Gracia', null, 4),
 ('adose-z6-d6-c5', 'adose-z6-d6', 'adose-z6', 'adose', 'Peniel', null, 5),
 ('adose-z6-d7-c1', 'adose-z6-d7', 'adose-z6', 'adose', 'Destellos de Esperanza', null, 1),
 ('adose-z6-d7-c2', 'adose-z6-d7', 'adose-z6', 'adose', 'La Fuente de Salvación', null, 2),
 ('adose-z6-d7-c3', 'adose-z6-d7', 'adose-z6', 'adose', 'Luz de Salvación', null, 3),
 ('adose-z6-d7-c4', 'adose-z6-d7', 'adose-z6', 'adose', 'Luz de Salvacion II', null, 4),
 ('adose-z6-d7-c5', 'adose-z6-d7', 'adose-z6', 'adose', 'Luz del Alba', null, 5),
 ('adose-z6-d7-c6', 'adose-z6-d7', 'adose-z6', 'adose', 'Luz Eterna', null, 6),
 ('adose-z6-d7-c7', 'adose-z6-d7', 'adose-z6', 'adose', 'Tierra de Valientes', null, 7),
 ('adose-z6-d8-c1', 'adose-z6-d8', 'adose-z6', 'adose', 'El Alba', null, 1),
 ('adose-z6-d8-c2', 'adose-z6-d8', 'adose-z6', 'adose', 'El Paraíso II', null, 2),
 ('adose-z6-d8-c3', 'adose-z6-d8', 'adose-z6', 'adose', 'Emmanuel - El Alba', null, 3),
 ('adose-z6-d8-c4', 'adose-z6-d8', 'adose-z6', 'adose', 'Fuente del Paraiso', null, 4),
 ('adose-z6-d8-c5', 'adose-z6-d8', 'adose-z6', 'adose', 'Luz de Canaán', null, 5),
 ('adose-z6-d8-c6', 'adose-z6-d8', 'adose-z6', 'adose', 'Luz de la Verdad', null, 6),
 ('adose-z6-d8-c7', 'adose-z6-d8', 'adose-z6', 'adose', 'Luz de los Morenos', null, 7),
 ('adose-z6-d8-c8', 'adose-z6-d8', 'adose-z6', 'adose', 'Luz del Paraíso', null, 8),
 ('adose-z6-d8-c9', 'adose-z6-d8', 'adose-z6', 'adose', 'Paraiso I - El Alba', null, 9),
 ('adose-z6-d8-c10', 'adose-z6-d8', 'adose-z6', 'adose', 'Portadores de Luz', null, 10),
 ('adose-z6-d8-c11', 'adose-z6-d8', 'adose-z6', 'adose', 'Principe de Paz - El Alba', null, 11),
 ('adose-z6-d8-c12', 'adose-z6-d8', 'adose-z6', 'adose', 'Siloh', null, 12),
 ('adose-z7-d1-c1', 'adose-z7-d1', 'adose-z7', 'adose', 'Confianza en Jesus', null, 1),
 ('adose-z7-d1-c2', 'adose-z7-d1', 'adose-z7', 'adose', 'Esperanza en Jesús', null, 2),
 ('adose-z7-d1-c3', 'adose-z7-d1', 'adose-z7', 'adose', 'Prados de Luz', null, 3),
 ('adose-z7-d1-c4', 'adose-z7-d1', 'adose-z7', 'adose', 'Roca de Salvación', null, 4),
 ('adose-z7-d1-c5', 'adose-z7-d1', 'adose-z7', 'adose', 'Sabaneta', null, 5),
 ('adose-z7-d1-c6', 'adose-z7-d1', 'adose-z7', 'adose', 'San Luis', null, 6),
 ('adose-z7-d1-c7', 'adose-z7-d1', 'adose-z7', 'adose', 'Villa Naranjo', null, 7),
 ('adose-z7-d2-c1', 'adose-z7-d2', 'adose-z7', 'adose', 'Cordero de Dios', null, 1),
 ('adose-z7-d2-c2', 'adose-z7-d2', 'adose-z7', 'adose', 'Estanque de Bethesda', null, 2),
 ('adose-z7-d2-c3', 'adose-z7-d2', 'adose-z7', 'adose', 'Estanque de Siloe', null, 3),
 ('adose-z7-d2-c4', 'adose-z7-d2', 'adose-z7', 'adose', 'Fe en Jesús', null, 4),
 ('adose-z7-d2-c5', 'adose-z7-d2', 'adose-z7', 'adose', 'Fuente de Paz', null, 5),
 ('adose-z7-d2-c6', 'adose-z7-d2', 'adose-z7', 'adose', 'Guerra', null, 6),
 ('adose-z7-d2-c7', 'adose-z7-d2', 'adose-z7', 'adose', 'Los Redimidos', null, 7),
 ('adose-z7-d2-c8', 'adose-z7-d2', 'adose-z7', 'adose', 'Luz de Bethel', null, 8),
 ('adose-z7-d2-c9', 'adose-z7-d2', 'adose-z7', 'adose', 'Perla de Gran Valor', null, 9),
 ('adose-z7-d2-c10', 'adose-z7-d2', 'adose-z7', 'adose', 'RENACER DE BELLA VISTA', null, 10),
 ('adose-z7-d3-c1', 'adose-z7-d3', 'adose-z7', 'adose', 'Cristo Salvador', null, 1),
 ('adose-z7-d3-c2', 'adose-z7-d3', 'adose-z7', 'adose', 'Estancia Nueva', null, 2),
 ('adose-z7-d3-c3', 'adose-z7-d3', 'adose-z7', 'adose', 'Luz de Cristo Salvador', null, 3),
 ('adose-z7-d3-c4', 'adose-z7-d3', 'adose-z7', 'adose', 'Luz de Estancia Nueva', null, 4),
 ('adose-z7-d3-c5', 'adose-z7-d3', 'adose-z7', 'adose', 'Luz del Bonito', null, 5),
 ('adose-z7-d4-c1', 'adose-z7-d4', 'adose-z7', 'adose', 'El Almirante', null, 1),
 ('adose-z7-d4-c2', 'adose-z7-d4', 'adose-z7', 'adose', 'Elohin', null, 2),
 ('adose-z7-d4-c3', 'adose-z7-d4', 'adose-z7', 'adose', 'Gerizín', null, 3),
 ('adose-z7-d4-c4', 'adose-z7-d4', 'adose-z7', 'adose', 'Lucero del Almirante', null, 4),
 ('adose-z7-d4-c5', 'adose-z7-d4', 'adose-z7', 'adose', 'Luz del Almirante', null, 5),
 ('adose-z7-d4-c6', 'adose-z7-d4', 'adose-z7', 'adose', 'Luz en la Corporanea', null, 6),
 ('adose-z7-d5-c1', 'adose-z7-d5', 'adose-z7', 'adose', 'El Bonito', null, 1),
 ('adose-z7-d5-c2', 'adose-z7-d5', 'adose-z7', 'adose', 'Luz de Sión', null, 2),
 ('adose-z7-d5-c3', 'adose-z7-d5', 'adose-z7', 'adose', 'Luz del Remanente', null, 3),
 ('adose-z7-d5-c4', 'adose-z7-d5', 'adose-z7', 'adose', 'Prados de Esperanza', null, 4),
 ('adose-z7-d5-c5', 'adose-z7-d5', 'adose-z7', 'adose', 'Senda de Salvacion', null, 5),
 ('adose-z7-d5-c6', 'adose-z7-d5', 'adose-z7', 'adose', 'Tercer Angel', null, 6),
 ('adose-z7-d6-c1', 'adose-z7-d6', 'adose-z7', 'adose', 'El Remanente - Hainamosa', null, 1),
 ('adose-z7-d6-c2', 'adose-z7-d6', 'adose-z7', 'adose', 'Hainamosa', null, 2),
 ('adose-z7-d6-c3', 'adose-z7-d6', 'adose-z7', 'adose', 'Invicea', null, 3),
 ('adose-z7-d6-c4', 'adose-z7-d6', 'adose-z7', 'adose', 'Nuevo Renacer I', null, 4),
 ('adose-z7-d6-c5', 'adose-z7-d6', 'adose-z7', 'adose', 'Nuevo Renacer II', null, 5),
 ('adose-z7-d6-c6', 'adose-z7-d6', 'adose-z7', 'adose', 'Pilares de Esperanza', null, 6),
 ('adose-z7-d6-c7', 'adose-z7-d6', 'adose-z7', 'adose', 'Profeta de Sabiduría', null, 7),
 ('adose-z7-d7-c1', 'adose-z7-d7', 'adose-z7', 'adose', 'El Tamarindo', null, 1),
 ('adose-z7-d7-c2', 'adose-z7-d7', 'adose-z7', 'adose', 'La Santa Chekinah', null, 2),
 ('adose-z7-d7-c3', 'adose-z7-d7', 'adose-z7', 'adose', 'Liberado por amor', null, 3),
 ('adose-z7-d7-c4', 'adose-z7-d7', 'adose-z7', 'adose', 'Los Rosales', null, 4),
 ('adose-z7-d7-c5', 'adose-z7-d7', 'adose-z7', 'adose', 'Perla Antillana', null, 5),
 ('adose-z7-d7-c6', 'adose-z7-d7', 'adose-z7', 'adose', 'Villa Liberacion', null, 6),
 ('adose-z7-d7-c7', 'adose-z7-d7', 'adose-z7', 'adose', 'Villa Tropicalia', null, 7),
 ('adose-z8-d1-c1', 'adose-z8-d1', 'adose-z8', 'adose', 'Arbol de Vida (Frailes IV)', null, 1),
 ('adose-z8-d1-c2', 'adose-z8-d1', 'adose-z8', 'adose', 'Frailes III', null, 2),
 ('adose-z8-d1-c3', 'adose-z8-d1', 'adose-z8', 'adose', 'Frailes X', null, 3),
 ('adose-z8-d1-c4', 'adose-z8-d1', 'adose-z8', 'adose', 'Los Molinos (Frailes VII)', null, 4),
 ('adose-z8-d1-c5', 'adose-z8-d1', 'adose-z8', 'adose', 'Los Molinos II', null, 5),
 ('adose-z8-d1-c6', 'adose-z8-d1', 'adose-z8', 'adose', 'Luz de los Frailes', null, 6),
 ('adose-z8-d1-c7', 'adose-z8-d1', 'adose-z8', 'adose', 'Luz de Nuevo Amanecer', null, 7),
 ('adose-z8-d2-c1', 'adose-z8-d2', 'adose-z8', 'adose', 'Arca de Noe', null, 1),
 ('adose-z8-d2-c2', 'adose-z8-d2', 'adose-z8', 'adose', 'Bethania I', null, 2),
 ('adose-z8-d2-c3', 'adose-z8-d2', 'adose-z8', 'adose', 'Bethania II', null, 3),
 ('adose-z8-d2-c4', 'adose-z8-d2', 'adose-z8', 'adose', 'Bethesda I', null, 4),
 ('adose-z8-d2-c5', 'adose-z8-d2', 'adose-z8', 'adose', 'Galaad', null, 5),
 ('adose-z8-d2-c6', 'adose-z8-d2', 'adose-z8', 'adose', 'Hebrón', null, 6),
 ('adose-z8-d2-c7', 'adose-z8-d2', 'adose-z8', 'adose', 'Luz de Orión', null, 7),
 ('adose-z8-d2-c8', 'adose-z8-d2', 'adose-z8', 'adose', 'Moriah', null, 8),
 ('adose-z8-d2-c9', 'adose-z8-d2', 'adose-z8', 'adose', 'Orión', null, 9),
 ('adose-z8-d3-c1', 'adose-z8-d3', 'adose-z8', 'adose', 'Barrio Nuevo', null, 1),
 ('adose-z8-d3-c2', 'adose-z8-d3', 'adose-z8', 'adose', 'Flor de los Valles', null, 2),
 ('adose-z8-d3-c3', 'adose-z8-d3', 'adose-z8', 'adose', 'Frailes I', null, 3),
 ('adose-z8-d3-c4', 'adose-z8-d3', 'adose-z8', 'adose', 'Frailes II - Urb. Celeste', null, 4),
 ('adose-z8-d3-c5', 'adose-z8-d3', 'adose-z8', 'adose', 'Frailes V', null, 5),
 ('adose-z8-d3-c6', 'adose-z8-d3', 'adose-z8', 'adose', 'Santuario de Amor', null, 6),
 ('adose-z8-d4-c1', 'adose-z8-d4', 'adose-z8', 'adose', 'Boca Chica I', null, 1),
 ('adose-z8-d4-c2', 'adose-z8-d4', 'adose-z8', 'adose', 'Boca Chica III', null, 2),
 ('adose-z8-d4-c3', 'adose-z8-d4', 'adose-z8', 'adose', 'Boca Chica IV', null, 3),
 ('adose-z8-d4-c4', 'adose-z8-d4', 'adose-z8', 'adose', 'Hogar Celestial I', null, 4),
 ('adose-z8-d4-c5', 'adose-z8-d4', 'adose-z8', 'adose', 'Monte de Sión', null, 5),
 ('adose-z8-d4-c6', 'adose-z8-d4', 'adose-z8', 'adose', 'Monte Horeb', null, 6),
 ('adose-z8-d4-c7', 'adose-z8-d4', 'adose-z8', 'adose', 'Villa Celestial', null, 7),
 ('adose-z8-d5-c1', 'adose-z8-d5', 'adose-z8', 'adose', 'Boca Chica II', null, 1),
 ('adose-z8-d5-c2', 'adose-z8-d5', 'adose-z8', 'adose', 'Brisas del Norte', null, 2),
 ('adose-z8-d5-c3', 'adose-z8-d5', 'adose-z8', 'adose', 'Caleta VII', null, 3),
 ('adose-z8-d5-c4', 'adose-z8-d5', 'adose-z8', 'adose', 'Hogar Celestial II', null, 4),
 ('adose-z8-d5-c5', 'adose-z8-d5', 'adose-z8', 'adose', 'Luz en Oriente', null, 5),
 ('adose-z8-d5-c6', 'adose-z8-d5', 'adose-z8', 'adose', 'Nueva Jerusalen - La Caleta', null, 6),
 ('adose-z8-d5-c7', 'adose-z8-d5', 'adose-z8', 'adose', 'Unidos en Cristo', null, 7),
 ('adose-z8-d6-c1', 'adose-z8-d6', 'adose-z8', 'adose', 'Caleta II', null, 1),
 ('adose-z8-d6-c2', 'adose-z8-d6', 'adose-z8', 'adose', 'Caleta III', null, 2),
 ('adose-z8-d6-c3', 'adose-z8-d6', 'adose-z8', 'adose', 'Caleta IV', null, 3),
 ('adose-z8-d6-c4', 'adose-z8-d6', 'adose-z8', 'adose', 'Caleta IX Casa de Oracion', null, 4),
 ('adose-z8-d6-c5', 'adose-z8-d6', 'adose-z8', 'adose', 'Caleta V', null, 5),
 ('adose-z8-d6-c6', 'adose-z8-d6', 'adose-z8', 'adose', 'Caleta VIII', null, 6),
 ('adose-z8-d6-c7', 'adose-z8-d6', 'adose-z8', 'adose', 'EL PEDREGAL DE CRISTO', null, 7),
 ('adose-z8-d6-c8', 'adose-z8-d6', 'adose-z8', 'adose', 'La Caleta', null, 8),
 ('adose-z8-d7-c1', 'adose-z8-d7', 'adose-z8', 'adose', 'Ciudad Juan Bosch', null, 1),
 ('adose-z8-d8-c1', 'adose-z8-d8', 'adose-z8', 'adose', 'El Paraiso - Valiente', null, 1),
 ('adose-z8-d8-c2', 'adose-z8-d8', 'adose-z8', 'adose', 'El Santuario', null, 2),
 ('adose-z8-d8-c3', 'adose-z8-d8', 'adose-z8', 'adose', 'Luz de los Olivos', null, 3),
 ('adose-z8-d8-c4', 'adose-z8-d8', 'adose-z8', 'adose', 'Luz del Santuario', null, 4),
 ('adose-z8-d8-c5', 'adose-z8-d8', 'adose-z8', 'adose', 'Paraíso Divino', null, 5),
 ('adose-z8-d8-c6', 'adose-z8-d8', 'adose-z8', 'adose', 'Puerta de Sion', null, 6),
 ('adose-z8-d8-c7', 'adose-z8-d8', 'adose-z8', 'adose', 'Valiente', null, 7),
 ('adose-z8-d9-c1', 'adose-z8-d9', 'adose-z8', 'adose', 'La Ureña I', null, 1),
 ('adose-z8-d9-c2', 'adose-z8-d9', 'adose-z8', 'adose', 'La Ureña II', null, 2),
 ('adose-z8-d9-c3', 'adose-z8-d9', 'adose-z8', 'adose', 'La Ureña III', null, 3),
 ('adose-z8-d9-c4', 'adose-z8-d9', 'adose-z8', 'adose', 'La Ureña IV', null, 4),
 ('adose-z8-d9-c5', 'adose-z8-d9', 'adose-z8', 'adose', 'Ureña V', null, 5),
 ('adose-z9-d1-c1', 'adose-z9-d1', 'adose-z9', 'adose', 'Bayaguana', null, 1),
 ('adose-z9-d1-c2', 'adose-z9-d1', 'adose-z9', 'adose', 'Copey', null, 2),
 ('adose-z9-d1-c3', 'adose-z9-d1', 'adose-z9', 'adose', 'Corozal', null, 3),
 ('adose-z9-d1-c4', 'adose-z9-d1', 'adose-z9', 'adose', 'Luz en el Desierto', null, 4),
 ('adose-z9-d1-c5', 'adose-z9-d1', 'adose-z9', 'adose', 'Maranatha', null, 5),
 ('adose-z9-d1-c6', 'adose-z9-d1', 'adose-z9', 'adose', 'Mi Nuevo Hogar', null, 6),
 ('adose-z9-d1-c7', 'adose-z9-d1', 'adose-z9', 'adose', 'Paz en la Tormenta', null, 7),
 ('adose-z9-d1-c8', 'adose-z9-d1', 'adose-z9', 'adose', 'Pilancón', null, 8),
 ('adose-z9-d1-c9', 'adose-z9-d1', 'adose-z9', 'adose', 'Sabana al Medio', null, 9),
 ('adose-z9-d1-c10', 'adose-z9-d1', 'adose-z9', 'adose', 'SIERRA DE AGUA', null, 10),
 ('adose-z9-d1-c11', 'adose-z9-d1', 'adose-z9', 'adose', 'Vida en Cristo', null, 11),
 ('adose-z9-d1-c12', 'adose-z9-d1', 'adose-z9', 'adose', 'Vida Nueva', null, 12),
 ('adose-z9-d2-c1', 'adose-z9-d2', 'adose-z9', 'adose', 'Bethsada', null, 1),
 ('adose-z9-d2-c2', 'adose-z9-d2', 'adose-z9', 'adose', 'Corona de Cristo', null, 2),
 ('adose-z9-d2-c3', 'adose-z9-d2', 'adose-z9', 'adose', 'Don Juan', null, 3),
 ('adose-z9-d2-c4', 'adose-z9-d2', 'adose-z9', 'adose', 'El Cacique', null, 4),
 ('adose-z9-d2-c5', 'adose-z9-d2', 'adose-z9', 'adose', 'El Hatillo', null, 5),
 ('adose-z9-d2-c6', 'adose-z9-d2', 'adose-z9', 'adose', 'Fuente de Salvacion - Monte Plata', null, 6),
 ('adose-z9-d2-c7', 'adose-z9-d2', 'adose-z9', 'adose', 'La Cárcel', null, 7),
 ('adose-z9-d2-c8', 'adose-z9-d2', 'adose-z9', 'adose', 'Luisa Blanca', null, 8),
 ('adose-z9-d2-c9', 'adose-z9-d2', 'adose-z9', 'adose', 'Luz y Vida', null, 9),
 ('adose-z9-d2-c10', 'adose-z9-d2', 'adose-z9', 'adose', 'Nueva Esperanza', null, 10),
 ('adose-z9-d2-c11', 'adose-z9-d2', 'adose-z9', 'adose', 'Nuevo Amanecer - Monte Plata', null, 11),
 ('adose-z9-d2-c12', 'adose-z9-d2', 'adose-z9', 'adose', 'Sendero de Paz', null, 12),
 ('adose-z9-d2-c13', 'adose-z9-d2', 'adose-z9', 'adose', 'Vislumbre de Sión', null, 13),
 ('adose-z9-d3-c1', 'adose-z9-d3', 'adose-z9', 'adose', 'Caminando con Jesús', null, 1),
 ('adose-z9-d3-c2', 'adose-z9-d3', 'adose-z9', 'adose', 'El Remanente - Monte Plata', null, 2),
 ('adose-z9-d3-c3', 'adose-z9-d3', 'adose-z9', 'adose', 'Hato de San Pedro', null, 3),
 ('adose-z9-d3-c4', 'adose-z9-d3', 'adose-z9', 'adose', 'Las Piñas', null, 4),
 ('adose-z9-d3-c5', 'adose-z9-d3', 'adose-z9', 'adose', 'Pueblo Nuevo, Sabana Grande de Boyá', null, 5),
 ('adose-z9-d3-c6', 'adose-z9-d3', 'adose-z9', 'adose', 'Renacer de Gonzalo', null, 6),
 ('adose-z9-d3-c7', 'adose-z9-d3', 'adose-z9', 'adose', 'Rincón Claro', null, 7),
 ('adose-z9-d3-c8', 'adose-z9-d3', 'adose-z9', 'adose', 'Sabana Grande de Boya', null, 8),
 ('adose-z9-d4-c1', 'adose-z9-d4', 'adose-z9', 'adose', 'Chirino', null, 1),
 ('adose-z9-d4-c2', 'adose-z9-d4', 'adose-z9', 'adose', 'El Coco', null, 2),
 ('adose-z9-d4-c3', 'adose-z9-d4', 'adose-z9', 'adose', 'La Oración', null, 3),
 ('adose-z9-d4-c4', 'adose-z9-d4', 'adose-z9', 'adose', 'La Reforma', null, 4),
 ('adose-z9-d4-c5', 'adose-z9-d4', 'adose-z9', 'adose', 'Rio Boyá', null, 5),
 ('adose-z9-d4-c6', 'adose-z9-d4', 'adose-z9', 'adose', 'Yabacoa', null, 6),
 ('adose-z9-d5-c1', 'adose-z9-d5', 'adose-z9', 'adose', 'El Paraiso - Yamasa', null, 1),
 ('adose-z9-d5-c2', 'adose-z9-d5', 'adose-z9', 'adose', 'El Remanente - La Cuaba', null, 2),
 ('adose-z9-d5-c3', 'adose-z9-d5', 'adose-z9', 'adose', 'La Palmita - Luz del Paraiso', null, 3),
 ('adose-z9-d5-c4', 'adose-z9-d5', 'adose-z9', 'adose', 'Leon de Juda', null, 4),
 ('adose-z9-d5-c5', 'adose-z9-d5', 'adose-z9', 'adose', 'Luz y Paz', null, 5),
 ('adose-z9-d5-c6', 'adose-z9-d5', 'adose-z9', 'adose', 'Peralvillo', null, 6),
 ('adose-z9-d5-c7', 'adose-z9-d5', 'adose-z9', 'adose', 'Principe de Paz- Jaguey', null, 7),
 ('adose-z9-d5-c8', 'adose-z9-d5', 'adose-z9', 'adose', 'Sol de Justicia', null, 8),
 ('adn-z1-d1-c1', 'adn-z1-d1', 'adn-z1', 'adn', 'Iglesia Central', 'IGL', 1),
 ('adn-z1-d1-c2', 'adn-z1-d1', 'adn-z1', 'adn', 'Canaan', null, 2),
 ('adn-z1-d2-c1', 'adn-z1-d2', 'adn-z1', 'adn', 'Orión Central', 'IGL', 1),
 ('adn-z1-d2-c2', 'adn-z1-d2', 'adn-z1', 'adn', 'Los Castillos', null, 2),
 ('adn-z1-d2-c3', 'adn-z1-d2', 'adn-z1', 'adn', 'Luz Celestial', null, 3),
 ('adn-z1-d2-c4', 'adn-z1-d2', 'adn-z1', 'adn', 'Yabanal', null, 4),
 ('adn-z1-d2-c5', 'adn-z1-d2', 'adn-z1', 'adn', 'Hato Mayor/Luz de Esperanza', null, 5),
 ('adn-z1-d2-c6', 'adn-z1-d2', 'adn-z1', 'adn', 'Sinaí', null, 6),
 ('adn-z1-d3-c1', 'adn-z1-d3', 'adn-z1', 'adn', 'Galilea Barranquita', 'IGL', 1),
 ('adn-z1-d3-c2', 'adn-z1-d3', 'adn-z1', 'adn', 'Bethesda', null, 2),
 ('adn-z1-d3-c3', 'adn-z1-d3', 'adn-z1', 'adn', 'Villa Liberación', null, 3),
 ('adn-z1-d4-c1', 'adn-z1-d4', 'adn-z1', 'adn', 'Bethania Central', 'IGL', 1),
 ('adn-z1-d4-c2', 'adn-z1-d4', 'adn-z1', 'adn', 'Vista Linda', null, 2),
 ('adn-z1-d4-c3', 'adn-z1-d4', 'adn-z1', 'adn', 'Horeb', null, 3),
 ('adn-z1-d4-c4', 'adn-z1-d4', 'adn-z1', 'adn', 'Filadelfia', null, 4),
 ('adn-z1-d4-c5', 'adn-z1-d4', 'adn-z1', 'adn', 'Manantial de Luz', null, 5),
 ('adn-z1-d4-c6', 'adn-z1-d4', 'adn-z1', 'adn', 'Los Prados', null, 6),
 ('adn-z1-d5-c1', 'adn-z1-d5', 'adn-z1', 'adn', 'Arrollo Hondo/Bello Atardecer', 'IGL', 1),
 ('adn-z1-d5-c2', 'adn-z1-d5', 'adn-z1', 'adn', 'Luz del valla (la charca)', null, 2),
 ('adn-z1-d5-c3', 'adn-z1-d5', 'adn-z1', 'adn', 'Arroyo Hondo Abajo', null, 3),
 ('adn-z1-d5-c4', 'adn-z1-d5', 'adn-z1', 'adn', 'Avanzada Arroyo Hondo - Pr Gerson Hernández', null, 4),
 ('adn-z1-d5-c5', 'adn-z1-d5', 'adn-z1', 'adn', 'Ágape Central', 'IGL', 5),
 ('adn-z1-d5-c6', 'adn-z1-d5', 'adn-z1', 'adn', 'Maranatha 1', null, 6),
 ('adn-z1-d5-c7', 'adn-z1-d5', 'adn-z1', 'adn', 'Maranatha 2', null, 7),
 ('adn-z1-d5-c8', 'adn-z1-d5', 'adn-z1', 'adn', 'Rosa de Saron', null, 8),
 ('adn-z1-d5-c9', 'adn-z1-d5', 'adn-z1', 'adn', 'Emmanuel', null, 9),
 ('adn-z1-d5-c10', 'adn-z1-d5', 'adn-z1', 'adn', 'El camino', null, 10),
 ('adn-z1-d5-c11', 'adn-z1-d5', 'adn-z1', 'adn', 'La felicidad', null, 11),
 ('adn-z1-d5-c12', 'adn-z1-d5', 'adn-z1', 'adn', 'La Odisea', null, 12),
 ('adn-z1-d6-c1', 'adn-z1-d6', 'adn-z1', 'adn', 'Haitiana Central', 'IGL', 1),
 ('adn-z1-d6-c2', 'adn-z1-d6', 'adn-z1', 'adn', 'Yapur Dumit I /La Fuente', null, 2),
 ('adn-z1-d6-c3', 'adn-z1-d6', 'adn-z1', 'adn', 'Yapur Dumit II', null, 3),
 ('adn-z1-d6-c4', 'adn-z1-d6', 'adn-z1', 'adn', 'Botoncillo', null, 4),
 ('adn-z1-d6-c5', 'adn-z1-d6', 'adn-z1', 'adn', 'Platanal', null, 5),
 ('adn-z1-d6-c6', 'adn-z1-d6', 'adn-z1', 'adn', 'Cuesta Abajo', null, 6),
 ('adn-z1-d6-c7', 'adn-z1-d6', 'adn-z1', 'adn', 'Barrio Lindo', null, 7),
 ('adn-z1-d6-c8', 'adn-z1-d6', 'adn-z1', 'adn', 'Estancia del Yaque', null, 8),
 ('adn-z1-d6-c9', 'adn-z1-d6', 'adn-z1', 'adn', 'Almacigos', null, 9),
 ('adn-z1-d6-c10', 'adn-z1-d6', 'adn-z1', 'adn', 'Pontezuela', null, 10),
 ('adn-z1-d7-c1', 'adn-z1-d7', 'adn-z1', 'adn', 'Los Salados Central', 'IGL', 1),
 ('adn-z1-d7-c2', 'adn-z1-d7', 'adn-z1', 'adn', 'Villa Gonzalez', null, 2),
 ('adn-z1-d7-c3', 'adn-z1-d7', 'adn-z1', 'adn', 'Gurabo', null, 3),
 ('adn-z1-d7-c4', 'adn-z1-d7', 'adn-z1', 'adn', 'Los Molinos', null, 4),
 ('adn-z1-d7-c5', 'adn-z1-d7', 'adn-z1', 'adn', 'Cecara', null, 5),
 ('adn-z1-d7-c6', 'adn-z1-d7', 'adn-z1', 'adn', 'Jacagua', null, 6),
 ('adn-z1-d8-c1', 'adn-z1-d8', 'adn-z1', 'adn', 'Galaad central', 'IGL', 1),
 ('adn-z1-d8-c2', 'adn-z1-d8', 'adn-z1', 'adn', 'Galaad II', null, 2),
 ('adn-z1-d8-c3', 'adn-z1-d8', 'adn-z1', 'adn', 'El Rubio', null, 3),
 ('adn-z1-d8-c4', 'adn-z1-d8', 'adn-z1', 'adn', 'El camino, Janico', null, 4),
 ('adn-z1-d8-c5', 'adn-z1-d8', 'adn-z1', 'adn', 'Sabana Iglesia', null, 5),
 ('adn-z1-d8-c6', 'adn-z1-d8', 'adn-z1', 'adn', 'La Manacla', null, 6),
 ('adn-z2-d1-c1', 'adn-z2-d1', 'adn-z2', 'adn', 'Fuente de Vida Central', 'IGL', 1),
 ('adn-z2-d1-c2', 'adn-z2-d1', 'adn-z2', 'adn', 'Fuente de Salvación', null, 2),
 ('adn-z2-d1-c3', 'adn-z2-d1', 'adn-z2', 'adn', 'Fuente De Esperanza Don Pedro', null, 3),
 ('adn-z2-d1-c4', 'adn-z2-d1', 'adn-z2', 'adn', 'Jerusalén', null, 4),
 ('adn-z2-d1-c5', 'adn-z2-d1', 'adn-z2', 'adn', 'Rayo de Luz', null, 5),
 ('adn-z2-d1-c6', 'adn-z2-d1', 'adn-z2', 'adn', 'Capernaum Las Palomas', null, 6),
 ('adn-z2-d1-c7', 'adn-z2-d1', 'adn-z2', 'adn', 'Paraíso Licey', null, 7),
 ('adn-z2-d2-c1', 'adn-z2-d2', 'adn-z2', 'adn', 'Sión Central', 'IGL', 1),
 ('adn-z2-d2-c2', 'adn-z2-d2', 'adn-z2', 'adn', 'Jardines de Sión', null, 2),
 ('adn-z2-d3-c1', 'adn-z2-d3', 'adn-z2', 'adn', 'La Redención Central', 'IGL', 1),
 ('adn-z2-d4-c1', 'adn-z2-d4', 'adn-z2', 'adn', 'Los Rieles Central', 'IGL', 1),
 ('adn-z2-d4-c2', 'adn-z2-d4', 'adn-z2', 'adn', 'Evenezer', null, 2),
 ('adn-z2-d4-c3', 'adn-z2-d4', 'adn-z2', 'adn', 'Cecara', null, 3),
 ('adn-z2-d4-c4', 'adn-z2-d4', 'adn-z2', 'adn', 'Cordero de Dios', null, 4),
 ('adn-z2-d4-c5', 'adn-z2-d4', 'adn-z2', 'adn', 'Maranatha', null, 5),
 ('adn-z2-d4-c6', 'adn-z2-d4', 'adn-z2', 'adn', 'El edén', null, 6),
 ('adn-z2-d4-c7', 'adn-z2-d4', 'adn-z2', 'adn', 'Nuevo Amanecer', null, 7),
 ('adn-z2-d4-c8', 'adn-z2-d4', 'adn-z2', 'adn', 'Moca central', 'IGL', 8),
 ('adn-z2-d4-c9', 'adn-z2-d4', 'adn-z2', 'adn', 'Rosa de Saron', null, 9),
 ('adn-z2-d4-c10', 'adn-z2-d4', 'adn-z2', 'adn', 'La Fe', null, 10),
 ('adn-z2-d4-c11', 'adn-z2-d4', 'adn-z2', 'adn', 'Reconciliación', null, 11),
 ('adn-z2-d4-c12', 'adn-z2-d4', 'adn-z2', 'adn', 'Monte de la Jagua', null, 12),
 ('adn-z2-d4-c13', 'adn-z2-d4', 'adn-z2', 'adn', 'Shekina', null, 13),
 ('adn-z2-d5-c1', 'adn-z2-d5', 'adn-z2', 'adn', 'Jababa Central', 'IGL', 1),
 ('adn-z2-d5-c2', 'adn-z2-d5', 'adn-z2', 'adn', 'La Sabana', null, 2),
 ('adn-z2-d5-c3', 'adn-z2-d5', 'adn-z2', 'adn', 'Cacique', null, 3),
 ('adn-z2-d5-c4', 'adn-z2-d5', 'adn-z2', 'adn', 'La manzana', null, 4),
 ('adn-z2-d5-c5', 'adn-z2-d5', 'adn-z2', 'adn', 'Pioneros de Cristo', null, 5),
 ('adn-z2-d5-c6', 'adn-z2-d5', 'adn-z2', 'adn', 'Renacer', null, 6),
 ('adn-z2-d6-c1', 'adn-z2-d6', 'adn-z2', 'adn', 'Los Tres Angeles Central', 'IGL', 1),
 ('adn-z2-d6-c2', 'adn-z2-d6', 'adn-z2', 'adn', 'San Víctor', null, 2),
 ('adn-z2-d6-c3', 'adn-z2-d6', 'adn-z2', 'adn', 'Villa Cafetalera', null, 3),
 ('adn-z2-d6-c4', 'adn-z2-d6', 'adn-z2', 'adn', 'La Puente', null, 4),
 ('adn-z2-d6-c5', 'adn-z2-d6', 'adn-z2', 'adn', 'El Catey', null, 5),
 ('adn-z2-d6-c6', 'adn-z2-d6', 'adn-z2', 'adn', 'Palma Herrada', null, 6),
 ('adn-z2-d6-c7', 'adn-z2-d6', 'adn-z2', 'adn', 'Villa Trina', null, 7),
 ('adn-z3-d1-c1', 'adn-z3-d1', 'adn-z3', 'adn', 'Belén Central', 'IGL', 1),
 ('adn-z3-d1-c2', 'adn-z3-d1', 'adn-z3', 'adn', 'Emanuel Rafey', null, 2),
 ('adn-z3-d1-c3', 'adn-z3-d1', 'adn-z3', 'adn', 'Quinigua', null, 3),
 ('adn-z3-d1-c4', 'adn-z3-d1', 'adn-z3', 'adn', 'Faro I', null, 4),
 ('adn-z3-d1-c5', 'adn-z3-d1', 'adn-z3', 'adn', 'Faro II', null, 5),
 ('adn-z3-d1-c6', 'adn-z3-d1', 'adn-z3', 'adn', 'Banegas', null, 6),
 ('adn-z3-d1-c7', 'adn-z3-d1', 'adn-z3', 'adn', 'Bethesda', null, 7),
 ('adn-z3-d1-c8', 'adn-z3-d1', 'adn-z3', 'adn', 'Jerusalén', null, 8),
 ('adn-z3-d2-c1', 'adn-z3-d2', 'adn-z3', 'adn', 'Libertad central', 'IGL', 1),
 ('adn-z3-d2-c2', 'adn-z3-d2', 'adn-z3', 'adn', 'Monte de Sión', null, 2),
 ('adn-z3-d2-c3', 'adn-z3-d2', 'adn-z3', 'adn', 'La Cienega', null, 3),
 ('adn-z3-d3-c1', 'adn-z3-d3', 'adn-z3', 'adn', 'Caridad Central', 'IGL', 1),
 ('adn-z3-d3-c2', 'adn-z3-d3', 'adn-z3', 'adn', 'Esperanza', null, 2),
 ('adn-z3-d3-c3', 'adn-z3-d3', 'adn-z3', 'adn', 'Israel', null, 3),
 ('adn-z3-d3-c4', 'adn-z3-d3', 'adn-z3', 'adn', 'Omega', null, 4),
 ('adn-z3-d3-c5', 'adn-z3-d3', 'adn-z3', 'adn', 'Remanente', null, 5),
 ('adn-z3-d3-c6', 'adn-z3-d3', 'adn-z3', 'adn', 'Getsemani', null, 6),
 ('adn-z3-d4-c1', 'adn-z3-d4', 'adn-z3', 'adn', 'Bethel Central', 'IGL', 1),
 ('adn-z3-d4-c2', 'adn-z3-d4', 'adn-z3', 'adn', 'Renacer', null, 2),
 ('adn-z3-d4-c3', 'adn-z3-d4', 'adn-z3', 'adn', 'Esmirna', null, 3),
 ('adn-z3-d4-c4', 'adn-z3-d4', 'adn-z3', 'adn', 'La Fe', null, 4),
 ('adn-z3-d5-c1', 'adn-z3-d5', 'adn-z3', 'adn', 'La Hermosa Central', 'IGL', 1),
 ('adn-z3-d5-c2', 'adn-z3-d5', 'adn-z3', 'adn', 'La Piña', null, 2),
 ('adn-z3-d5-c3', 'adn-z3-d5', 'adn-z3', 'adn', 'Satelite, Manantial de Luz', null, 3),
 ('adn-z3-d5-c4', 'adn-z3-d5', 'adn-z3', 'adn', 'Alfa I', null, 4),
 ('adn-z3-d5-c5', 'adn-z3-d5', 'adn-z3', 'adn', 'Alfa II', null, 5),
 ('adn-z3-d5-c6', 'adn-z3-d5', 'adn-z3', 'adn', 'Amanecer', null, 6),
 ('adn-z3-d5-c7', 'adn-z3-d5', 'adn-z3', 'adn', 'Hermosa II', null, 7),
 ('adn-z3-d5-c8', 'adn-z3-d5', 'adn-z3', 'adn', 'Hermosa III', null, 8),
 ('adn-z3-d5-c9', 'adn-z3-d5', 'adn-z3', 'adn', 'Monte de Sión', null, 9),
 ('adn-z3-d6-c1', 'adn-z3-d6', 'adn-z3', 'adn', 'Navarrete Central', 'IGL', 1),
 ('adn-z3-d6-c2', 'adn-z3-d6', 'adn-z3', 'adn', 'Palmar Arriba', null, 2),
 ('adn-z3-d6-c3', 'adn-z3-d6', 'adn-z3', 'adn', 'La Tinaja', null, 3),
 ('adn-z3-d6-c4', 'adn-z3-d6', 'adn-z3', 'adn', 'Villa González', null, 4),
 ('adn-z3-d6-c5', 'adn-z3-d6', 'adn-z3', 'adn', 'Mizpa', null, 5),
 ('adn-z3-d6-c6', 'adn-z3-d6', 'adn-z3', 'adn', 'Capilla', null, 6),
 ('adn-z4-d1-c1', 'adn-z4-d1', 'adn-z4', 'adn', 'Puerto Plata Central', 'IGL', 1),
 ('adn-z4-d1-c2', 'adn-z4-d1', 'adn-z4', 'adn', 'Cafemba', null, 2),
 ('adn-z4-d1-c3', 'adn-z4-d1', 'adn-z4', 'adn', 'El Javillar/Getsemani', null, 3),
 ('adn-z4-d1-c4', 'adn-z4-d1', 'adn-z4', 'adn', 'Rayo De Luz', null, 4),
 ('adn-z4-d1-c5', 'adn-z4-d1', 'adn-z4', 'adn', 'La Misericordia', null, 5),
 ('adn-z4-d1-c6', 'adn-z4-d1', 'adn-z4', 'adn', 'Principe de Paz', null, 6),
 ('adn-z4-d1-c7', 'adn-z4-d1', 'adn-z4', 'adn', 'Antorcha de Cristo', null, 7),
 ('adn-z4-d2-c1', 'adn-z4-d2', 'adn-z4', 'adn', 'Buen Pastor', 'IGL', 1),
 ('adn-z4-d2-c2', 'adn-z4-d2', 'adn-z4', 'adn', 'Monte de Sion', null, 2),
 ('adn-z4-d2-c3', 'adn-z4-d2', 'adn-z4', 'adn', 'Israel', null, 3),
 ('adn-z4-d2-c4', 'adn-z4-d2', 'adn-z4', 'adn', 'Bethel', null, 4),
 ('adn-z4-d2-c5', 'adn-z4-d2', 'adn-z4', 'adn', 'Manada Pequeña', null, 5),
 ('adn-z4-d2-c6', 'adn-z4-d2', 'adn-z4', 'adn', 'Emmanuel, San Marcos', null, 6),
 ('adn-z4-d2-c7', 'adn-z4-d2', 'adn-z4', 'adn', 'Getsemani', null, 7),
 ('adn-z4-d2-c8', 'adn-z4-d2', 'adn-z4', 'adn', 'Hija de Sion', null, 8),
 ('adn-z4-d2-c9', 'adn-z4-d2', 'adn-z4', 'adn', 'Lirios de los Valles', null, 9),
 ('adn-z4-d2-c10', 'adn-z4-d2', 'adn-z4', 'adn', 'Mensajera d Luz', null, 10),
 ('adn-z4-d3-c1', 'adn-z4-d3', 'adn-z4', 'adn', 'Rey de Reyes', 'IGL', 1),
 ('adn-z4-d3-c2', 'adn-z4-d3', 'adn-z4', 'adn', 'Hija del Rey', null, 2),
 ('adn-z4-d3-c3', 'adn-z4-d3', 'adn-z4', 'adn', 'Valle de Paz', null, 3),
 ('adn-z4-d3-c4', 'adn-z4-d3', 'adn-z4', 'adn', 'Juan Pio', null, 4),
 ('adn-z4-d3-c5', 'adn-z4-d3', 'adn-z4', 'adn', 'La Union de Sosua', null, 5),
 ('adn-z4-d3-c6', 'adn-z4-d3', 'adn-z4', 'adn', 'Peniel', null, 6),
 ('adn-z4-d3-c7', 'adn-z4-d3', 'adn-z4', 'adn', 'Yasica', null, 7),
 ('adn-z4-d4-c1', 'adn-z4-d4', 'adn-z4', 'adn', 'Los Algodones', null, 1),
 ('adn-z4-d4-c2', 'adn-z4-d4', 'adn-z4', 'adn', 'Montellano', null, 2),
 ('adn-z4-d4-c3', 'adn-z4-d4', 'adn-z4', 'adn', 'Sinaí (Muñoz)', null, 3),
 ('adn-z4-d4-c4', 'adn-z4-d4', 'adn-z4', 'adn', 'Sinaí 2', null, 4),
 ('adn-z4-d4-c5', 'adn-z4-d4', 'adn-z4', 'adn', 'Renacer, Rey de Reyes', null, 5),
 ('adn-z4-d4-c6', 'adn-z4-d4', 'adn-z4', 'adn', 'Bethel Sosua Haitiano)', null, 6),
 ('adn-z4-d5-c1', 'adn-z4-d5', 'adn-z4', 'adn', 'Central Luperón', 'IGL', 1),
 ('adn-z4-d5-c2', 'adn-z4-d5', 'adn-z4', 'adn', 'Las Maras', null, 2),
 ('adn-z4-d5-c3', 'adn-z4-d5', 'adn-z4', 'adn', 'Candelon', null, 3),
 ('adn-z4-d5-c4', 'adn-z4-d5', 'adn-z4', 'adn', 'El Castillo', null, 4),
 ('adn-z4-d5-c5', 'adn-z4-d5', 'adn-z4', 'adn', 'Las Landras', null, 5),
 ('adn-z4-d5-c6', 'adn-z4-d5', 'adn-z4', 'adn', 'El Jamo', null, 6),
 ('adn-z4-d5-c7', 'adn-z4-d5', 'adn-z4', 'adn', 'Las Cruces', null, 7),
 ('adn-z4-d5-c8', 'adn-z4-d5', 'adn-z4', 'adn', 'Novillero', null, 8),
 ('adn-z4-d5-c9', 'adn-z4-d5', 'adn-z4', 'adn', 'Angostura', null, 9),
 ('adn-z4-d5-c10', 'adn-z4-d5', 'adn-z4', 'adn', 'Vuelta Larga', null, 10),
 ('adn-z4-d5-c11', 'adn-z4-d5', 'adn-z4', 'adn', 'Filadelfia', null, 11),
 ('adn-z4-d5-c12', 'adn-z4-d5', 'adn-z4', 'adn', 'Sendero de Esperanza', null, 12),
 ('adn-z4-d6-c1', 'adn-z4-d6', 'adn-z4', 'adn', 'Ágape Central', 'IGL', 1),
 ('adn-z4-d6-c2', 'adn-z4-d6', 'adn-z4', 'adn', 'Colorada Abajo - Paraiso', null, 2),
 ('adn-z4-d6-c3', 'adn-z4-d6', 'adn-z4', 'adn', 'Saballo/Pilares de Fe', null, 3),
 ('adn-z4-d6-c4', 'adn-z4-d6', 'adn-z4', 'adn', 'Maimón/Las Tejadas/Herederos del Rey', null, 4),
 ('adn-z4-d6-c5', 'adn-z4-d6', 'adn-z4', 'adn', 'Galilea Colorada Arriba', null, 5),
 ('adn-z4-d6-c6', 'adn-z4-d6', 'adn-z4', 'adn', 'Altamira/Faro de Luz', null, 6),
 ('adn-z4-d6-c7', 'adn-z4-d6', 'adn-z4', 'adn', 'Quebrada Hobda / Roca Eterna', null, 7),
 ('adn-z4-d6-c8', 'adn-z4-d6', 'adn-z4', 'adn', 'Los Caños - Rio de Vida', null, 8),
 ('adn-z4-d6-c9', 'adn-z4-d6', 'adn-z4', 'adn', 'Barrabas (Bethel 2)', null, 9),
 ('adn-z4-d6-c10', 'adn-z4-d6', 'adn-z4', 'adn', 'Los Bonillas, ( Bethel )', null, 10),
 ('adn-z4-d7-c1', 'adn-z4-d7', 'adn-z4', 'adn', 'Gaspar Hernandez', 'IGL', 1),
 ('adn-z4-d7-c2', 'adn-z4-d7', 'adn-z4', 'adn', 'Batey Ginebra', null, 2),
 ('adn-z4-d7-c3', 'adn-z4-d7', 'adn-z4', 'adn', 'Villa Progreso', null, 3),
 ('adn-z4-d7-c4', 'adn-z4-d7', 'adn-z4', 'adn', 'Cabarete', null, 4),
 ('adn-z4-d7-c5', 'adn-z4-d7', 'adn-z4', 'adn', 'Los Brazos', null, 5),
 ('adn-z4-d7-c6', 'adn-z4-d7', 'adn-z4', 'adn', 'Grupo Haitiano/Sabaneta', null, 6),
 ('adn-z4-d8-c1', 'adn-z4-d8', 'adn-z4', 'adn', 'Central Isabela', 'IGL', 1),
 ('adn-z4-d8-c2', 'adn-z4-d8', 'adn-z4', 'adn', 'Esmirna', null, 2),
 ('adn-z4-d8-c3', 'adn-z4-d8', 'adn-z4', 'adn', 'Belloso/La Paz', null, 3),
 ('adn-z4-d8-c4', 'adn-z4-d8', 'adn-z4', 'adn', 'Ranchito', null, 4),
 ('adn-z4-d8-c5', 'adn-z4-d8', 'adn-z4', 'adn', 'Cerro de Nava', null, 5),
 ('adn-z4-d8-c6', 'adn-z4-d8', 'adn-z4', 'adn', 'Proyecto Ama/Nuevo Esperanza', null, 6),
 ('adn-z4-d8-c7', 'adn-z4-d8', 'adn-z4', 'adn', 'Laguna Grande', null, 7),
 ('adn-z4-d8-c8', 'adn-z4-d8', 'adn-z4', 'adn', 'Estero Hondo', null, 8),
 ('adn-z4-d8-c9', 'adn-z4-d8', 'adn-z4', 'adn', 'Las Eneas', null, 9),
 ('adn-z4-d8-c10', 'adn-z4-d8', 'adn-z4', 'adn', 'La jaiba/Judà', null, 10),
 ('adn-z4-d8-c11', 'adn-z4-d8', 'adn-z4', 'adn', 'Dieguito/Ebenezer', null, 11),
 ('adn-z4-d9-c1', 'adn-z4-d9', 'adn-z4', 'adn', 'Guananico Plantación', 'IGL', 1),
 ('adn-z4-d9-c2', 'adn-z4-d9', 'adn-z4', 'adn', 'Unigica', null, 2),
 ('adn-z4-d9-c3', 'adn-z4-d9', 'adn-z4', 'adn', 'Guananico Peniel', null, 3),
 ('adn-z4-d9-c4', 'adn-z4-d9', 'adn-z4', 'adn', 'Vista Alegre', null, 4),
 ('adn-z4-d9-c5', 'adn-z4-d9', 'adn-z4', 'adn', 'Navas', null, 5),
 ('adn-z4-d9-c6', 'adn-z4-d9', 'adn-z4', 'adn', 'Maranatha', null, 6),
 ('adn-z4-d9-c7', 'adn-z4-d9', 'adn-z4', 'adn', 'Gualete', null, 7),
 ('adn-z4-d9-c8', 'adn-z4-d9', 'adn-z4', 'adn', 'El Eden Hoya Grande', null, 8),
 ('adn-z5-d1-c1', 'adn-z5-d1', 'adn-z5', 'adn', 'Central Montecristi', 'IGL', 1),
 ('adn-z5-d1-c2', 'adn-z5-d1', 'adn-z5', 'adn', 'El vigiador', null, 2),
 ('adn-z5-d1-c3', 'adn-z5-d1', 'adn-z5', 'adn', 'Nuevo Amanecer', null, 3),
 ('adn-z5-d1-c4', 'adn-z5-d1', 'adn-z5', 'adn', 'Horeb', null, 4),
 ('adn-z5-d1-c5', 'adn-z5-d1', 'adn-z5', 'adn', 'Baitoal', null, 5),
 ('adn-z5-d1-c6', 'adn-z5-d1', 'adn-z5', 'adn', 'Villa García', null, 6),
 ('adn-z5-d1-c7', 'adn-z5-d1', 'adn-z5', 'adn', 'Palo Verde', null, 7),
 ('adn-z5-d1-c8', 'adn-z5-d1', 'adn-z5', 'adn', 'Agape', null, 8),
 ('adn-z5-d1-c9', 'adn-z5-d1', 'adn-z5', 'adn', 'Manzanillo', null, 9),
 ('adn-z5-d2-c1', 'adn-z5-d2', 'adn-z5', 'adn', 'Villa Vasquez', 'IGL', 1),
 ('adn-z5-d2-c2', 'adn-z5-d2', 'adn-z5', 'adn', 'La Esperanza', null, 2),
 ('adn-z5-d2-c3', 'adn-z5-d2', 'adn-z5', 'adn', 'Buen Hombre', null, 3),
 ('adn-z5-d2-c4', 'adn-z5-d2', 'adn-z5', 'adn', 'Castañuelas', null, 4),
 ('adn-z5-d2-c5', 'adn-z5-d2', 'adn-z5', 'adn', 'Los Limones', null, 5),
 ('adn-z5-d2-c6', 'adn-z5-d2', 'adn-z5', 'adn', 'La Felicidad', null, 6),
 ('adn-z5-d2-c7', 'adn-z5-d2', 'adn-z5', 'adn', 'N.J (haitiana)', null, 7),
 ('adn-z5-d2-c8', 'adn-z5-d2', 'adn-z5', 'adn', 'Las Matas de Sta Cruz', null, 8),
 ('adn-z5-d2-c9', 'adn-z5-d2', 'adn-z5', 'adn', 'Villa Vasquez -', null, 9),
 ('adn-z5-d2-c10', 'adn-z5-d2', 'adn-z5', 'adn', 'Pr.', null, 10),
 ('adn-z5-d2-c11', 'adn-z5-d2', 'adn-z5', 'adn', 'Romny Peñaló', null, 11),
 ('adn-z5-d2-c12', 'adn-z5-d2', 'adn-z5', 'adn', 'Guayubín', 'IGL', 12),
 ('adn-z5-d2-c13', 'adn-z5-d2', 'adn-z5', 'adn', 'Paz y Amor', null, 13),
 ('adn-z5-d2-c14', 'adn-z5-d2', 'adn-z5', 'adn', 'Luz y vida', null, 14),
 ('adn-z5-d2-c15', 'adn-z5-d2', 'adn-z5', 'adn', 'Santa Cruz', null, 15),
 ('adn-z5-d2-c16', 'adn-z5-d2', 'adn-z5', 'adn', 'Galilea', null, 16),
 ('adn-z5-d2-c17', 'adn-z5-d2', 'adn-z5', 'adn', 'Juan Gomez', null, 17),
 ('adn-z5-d3-c1', 'adn-z5-d3', 'adn-z5', 'adn', 'Dajabon', 'IGL', 1),
 ('adn-z5-d3-c2', 'adn-z5-d3', 'adn-z5', 'adn', 'Cañongo', null, 2),
 ('adn-z5-d3-c3', 'adn-z5-d3', 'adn-z5', 'adn', 'La Vigia', null, 3),
 ('adn-z5-d3-c4', 'adn-z5-d3', 'adn-z5', 'adn', 'El abanico', null, 4),
 ('adn-z5-d3-c5', 'adn-z5-d3', 'adn-z5', 'adn', 'Partido', null, 5),
 ('adn-z5-d3-c6', 'adn-z5-d3', 'adn-z5', 'adn', 'El pino', null, 6),
 ('adn-z5-d3-c7', 'adn-z5-d3', 'adn-z5', 'adn', 'Plan I', null, 7),
 ('adn-z5-d3-c8', 'adn-z5-d3', 'adn-z5', 'adn', 'Plan II', null, 8),
 ('adn-z5-d3-c9', 'adn-z5-d3', 'adn-z5', 'adn', 'La Avanzada', null, 9),
 ('adn-z5-d3-c10', 'adn-z5-d3', 'adn-z5', 'adn', 'El limón', null, 10),
 ('adn-z5-d3-c11', 'adn-z5-d3', 'adn-z5', 'adn', 'Loma de Cabrera', null, 11),
 ('adn-z5-d3-c12', 'adn-z5-d3', 'adn-z5', 'adn', 'Restauración', null, 12),
 ('adn-z5-d3-c13', 'adn-z5-d3', 'adn-z5', 'adn', 'Carrizal', null, 13),
 ('adn-z5-d3-c14', 'adn-z5-d3', 'adn-z5', 'adn', 'Josué (Grupo Haitiano)', null, 14),
 ('adn-z5-d3-c15', 'adn-z5-d3', 'adn-z5', 'adn', 'El Cajuil', null, 15),
 ('adn-z5-d4-c1', 'adn-z5-d4', 'adn-z5', 'adn', 'Luz del Camino', null, 1),
 ('adn-z5-d4-c2', 'adn-z5-d4', 'adn-z5', 'adn', 'Los Quemados', null, 2),
 ('adn-z5-d4-c3', 'adn-z5-d4', 'adn-z5', 'adn', 'Monción', 'IGL', 3),
 ('adn-z5-d4-c4', 'adn-z5-d4', 'adn-z5', 'adn', 'Buena Fe (La Paz)', null, 4),
 ('adn-z5-d4-c5', 'adn-z5-d4', 'adn-z5', 'adn', 'El higuero', null, 5),
 ('adn-z5-d4-c6', 'adn-z5-d4', 'adn-z5', 'adn', 'Villa Los Almácigos', null, 6),
 ('adn-z5-d4-c7', 'adn-z5-d4', 'adn-z5', 'adn', 'La Lana', null, 7),
 ('adn-z5-d4-c8', 'adn-z5-d4', 'adn-z5', 'adn', 'La Leonor', null, 8),
 ('adn-z5-d5-c1', 'adn-z5-d5', 'adn-z5', 'adn', 'Esperanza Central', 'IGL', 1),
 ('adn-z5-d5-c2', 'adn-z5-d5', 'adn-z5', 'adn', 'Luz de Esperanza II', null, 2),
 ('adn-z5-d5-c3', 'adn-z5-d5', 'adn-z5', 'adn', 'Batey II', null, 3),
 ('adn-z5-d5-c4', 'adn-z5-d5', 'adn-z5', 'adn', 'Damajagua', null, 4),
 ('adn-z5-d5-c5', 'adn-z5-d5', 'adn-z5', 'adn', 'La Fe', null, 5),
 ('adn-z5-d5-c6', 'adn-z5-d5', 'adn-z5', 'adn', 'El amor /Laguna Salada', null, 6),
 ('adn-z5-d5-c7', 'adn-z5-d5', 'adn-z5', 'adn', 'Monte de los Olivos', null, 7),
 ('adn-z5-d5-c8', 'adn-z5-d5', 'adn-z5', 'adn', 'Jaibon I', null, 8),
 ('adn-z5-d5-c9', 'adn-z5-d5', 'adn-z5', 'adn', 'Jaibon II (Cielos Abiertos)', null, 9),
 ('adn-z5-d5-c10', 'adn-z5-d5', 'adn-z5', 'adn', 'Jaibon III (Clamor Final)', null, 10),
 ('adn-z5-d5-c11', 'adn-z5-d5', 'adn-z5', 'adn', 'Remanente/Cruce de Guayacanes', null, 11),
 ('adn-z5-d5-c12', 'adn-z5-d5', 'adn-z5', 'adn', 'Hatillo Palma', null, 12),
 ('adn-z5-d5-c13', 'adn-z5-d5', 'adn-z5', 'adn', 'La Guajaca', null, 13),
 ('adn-z5-d5-c14', 'adn-z5-d5', 'adn-z5', 'adn', 'Arroyo Caña', null, 14),
 ('adn-z5-d5-c15', 'adn-z5-d5', 'adn-z5', 'adn', 'Villa Elisa', null, 15),
 ('adn-z5-d5-c16', 'adn-z5-d5', 'adn-z5', 'adn', 'Derramadero', null, 16),
 ('adn-z5-d5-c17', 'adn-z5-d5', 'adn-z5', 'adn', 'Jicomé', null, 17),
 ('adn-z5-d6-c1', 'adn-z5-d6', 'adn-z5', 'adn', 'Mao Central', 'IGL', 1),
 ('adn-z5-d6-c2', 'adn-z5-d6', 'adn-z5', 'adn', 'La Unión', null, 2),
 ('adn-z5-d6-c3', 'adn-z5-d6', 'adn-z5', 'adn', 'Pueblo Nuevo', null, 3),
 ('adn-z5-d6-c4', 'adn-z5-d6', 'adn-z5', 'adn', 'Guatapanal', null, 4),
 ('adn-z5-d6-c5', 'adn-z5-d6', 'adn-z5', 'adn', 'Boruco', null, 5),
 ('adn-z5-d6-c6', 'adn-z5-d6', 'adn-z5', 'adn', 'Barrio Davíd', null, 6),
 ('adn-z5-d6-c7', 'adn-z5-d6', 'adn-z5', 'adn', 'Los Dos Olivos', null, 7),
 ('adn-z5-d6-c8', 'adn-z5-d6', 'adn-z5', 'adn', 'El Amor CC', null, 8),
 ('adn-z5-d6-c9', 'adn-z5-d6', 'adn-z5', 'adn', 'Luz en el Camino', null, 9),
 ('adn-z5-d6-c10', 'adn-z5-d6', 'adn-z5', 'adn', 'Nuevo Amanecer', null, 10),
 ('adn-z5-d6-c11', 'adn-z5-d6', 'adn-z5', 'adn', 'La Gloria de Dios', null, 11),
 ('adn-z5-d6-c12', 'adn-z5-d6', 'adn-z5', 'adn', 'Amina', null, 12),
 ('adn-z5-d6-c13', 'adn-z5-d6', 'adn-z5', 'adn', 'La Reforma', null, 13),
 ('adne-z1-d1-c1', 'adne-z1-d1', 'adne-z1', 'adne', 'San Francisco Central', null, 1),
 ('adne-z1-d2-c1', 'adne-z1-d2', 'adne-z1', 'adne', 'Esmirna', null, 1),
 ('adne-z1-d2-c2', 'adne-z1-d2', 'adne-z1', 'adne', 'Fari de Cristo', null, 2),
 ('adne-z1-d2-c3', 'adne-z1-d2', 'adne-z1', 'adne', 'Faro de Luz', null, 3),
 ('adne-z1-d2-c4', 'adne-z1-d2', 'adne-z1', 'adne', 'La Peña de Oreb', null, 4),
 ('adne-z1-d2-c5', 'adne-z1-d2', 'adne-z1', 'adne', 'Manantial de Fe', null, 5),
 ('adne-z1-d3-c1', 'adne-z1-d3', 'adne-z1', 'adne', 'Maranatha', null, 1),
 ('adne-z1-d3-c2', 'adne-z1-d3', 'adne-z1', 'adne', 'Luz de Esperanza', null, 2),
 ('adne-z1-d3-c3', 'adne-z1-d3', 'adne-z1', 'adne', 'La Esperanza', null, 3),
 ('adne-z1-d3-c4', 'adne-z1-d3', 'adne-z1', 'adne', 'Mensajero de Paz', null, 4),
 ('adne-z1-d3-c5', 'adne-z1-d3', 'adne-z1', 'adne', 'Faro de Salvación', null, 5),
 ('adne-z1-d4-c1', 'adne-z1-d4', 'adne-z1', 'adne', 'Manantial de Vida (La Piña)', null, 1),
 ('adne-z1-d4-c2', 'adne-z1-d4', 'adne-z1', 'adne', 'Espinola', null, 2),
 ('adne-z1-d4-c3', 'adne-z1-d4', 'adne-z1', 'adne', 'Nueva Jerusalen', null, 3),
 ('adne-z1-d4-c4', 'adne-z1-d4', 'adne-z1', 'adne', 'Los Jardines', null, 4),
 ('adne-z1-d4-c5', 'adne-z1-d4', 'adne-z1', 'adne', 'Valle de Sarón (Atabalero)', null, 5),
 ('adne-z1-d5-c1', 'adne-z1-d5', 'adne-z1', 'adne', 'Jesús Salvador', null, 1),
 ('adne-z1-d5-c2', 'adne-z1-d5', 'adne-z1', 'adne', 'Bethania Yaiba', null, 2),
 ('adne-z1-d5-c3', 'adne-z1-d5', 'adne-z1', 'adne', 'La Fe de Jesús', null, 3),
 ('adne-z1-d5-c4', 'adne-z1-d5', 'adne-z1', 'adne', 'La Hermosa', null, 4),
 ('adne-z1-d5-c5', 'adne-z1-d5', 'adne-z1', 'adne', 'La Verdad Presente', null, 5),
 ('adne-z1-d5-c6', 'adne-z1-d5', 'adne-z1', 'adne', 'Nazaret', null, 6),
 ('adne-z1-d5-c7', 'adne-z1-d5', 'adne-z1', 'adne', 'Heroes de la Fe', null, 7),
 ('adne-z1-d6-c1', 'adne-z1-d6', 'adne-z1', 'adne', 'Salcedo', null, 1),
 ('adne-z1-d6-c2', 'adne-z1-d6', 'adne-z1', 'adne', 'Villa Tapia', null, 2),
 ('adne-z1-d6-c3', 'adne-z1-d6', 'adne-z1', 'adne', 'Tenares', null, 3),
 ('adne-z1-d6-c4', 'adne-z1-d6', 'adne-z1', 'adne', 'San José de Conuco', null, 4),
 ('adne-z1-d6-c5', 'adne-z1-d6', 'adne-z1', 'adne', 'Los Aracenes', null, 5),
 ('adne-z1-d6-c6', 'adne-z1-d6', 'adne-z1', 'adne', 'La Yaguisa', null, 6),
 ('adne-z2-d1-c1', 'adne-z2-d1', 'adne-z2', 'adne', 'Sonador', null, 1),
 ('adne-z2-d1-c2', 'adne-z2-d1', 'adne-z2', 'adne', 'La Colonia 1', null, 2),
 ('adne-z2-d1-c3', 'adne-z2-d1', 'adne-z2', 'adne', 'La Colonia 2', null, 3),
 ('adne-z2-d1-c4', 'adne-z2-d1', 'adne-z2', 'adne', 'Nueva Jerusalén 1', null, 4),
 ('adne-z2-d1-c5', 'adne-z2-d1', 'adne-z2', 'adne', 'Nueva Jerusalén 2', null, 5),
 ('adne-z2-d1-c6', 'adne-z2-d1', 'adne-z2', 'adne', 'La Matita', null, 6),
 ('adne-z2-d1-c7', 'adne-z2-d1', 'adne-z2', 'adne', 'Las Palmas', null, 7),
 ('adne-z2-d1-c8', 'adne-z2-d1', 'adne-z2', 'adne', 'Los Dies Mandamientos', null, 8),
 ('adne-z2-d1-c9', 'adne-z2-d1', 'adne-z2', 'adne', 'Rincon de Yuboa', null, 9),
 ('adne-z2-d1-c10', 'adne-z2-d1', 'adne-z2', 'adne', 'Ingenio', null, 10),
 ('adne-z2-d1-c11', 'adne-z2-d1', 'adne-z2', 'adne', 'La Ceibita', null, 11),
 ('adne-z2-d1-c12', 'adne-z2-d1', 'adne-z2', 'adne', 'Franco Creole', null, 12),
 ('adne-z2-d2-c1', 'adne-z2-d2', 'adne-z2', 'adne', 'Central Bonao', null, 1),
 ('adne-z2-d2-c2', 'adne-z2-d2', 'adne-z2', 'adne', 'Jayaco 1', null, 2),
 ('adne-z2-d2-c3', 'adne-z2-d2', 'adne-z2', 'adne', 'Jayaco 2', null, 3),
 ('adne-z2-d2-c4', 'adne-z2-d2', 'adne-z2', 'adne', 'Juma Bejucal', null, 4),
 ('adne-z2-d2-c5', 'adne-z2-d2', 'adne-z2', 'adne', 'Los Arroces', null, 5),
 ('adne-z2-d2-c6', 'adne-z2-d2', 'adne-z2', 'adne', 'Los Transformadores', null, 6),
 ('adne-z2-d2-c7', 'adne-z2-d2', 'adne-z2', 'adne', 'Cruce del Blanco', null, 7),
 ('adne-z2-d2-c8', 'adne-z2-d2', 'adne-z2', 'adne', 'Iglesia del 8', null, 8),
 ('adne-z2-d3-c1', 'adne-z2-d3', 'adne-z2', 'adne', 'Alfa', null, 1),
 ('adne-z2-d3-c2', 'adne-z2-d3', 'adne-z2', 'adne', 'Omega', null, 2),
 ('adne-z2-d3-c3', 'adne-z2-d3', 'adne-z2', 'adne', 'Nuevo Edén', null, 3),
 ('adne-z2-d3-c4', 'adne-z2-d3', 'adne-z2', 'adne', 'Renacer', null, 4),
 ('adne-z2-d3-c5', 'adne-z2-d3', 'adne-z2', 'adne', 'Sinaí Haitiano', null, 5),
 ('adne-z2-d3-c6', 'adne-z2-d3', 'adne-z2', 'adne', 'Juma', null, 6),
 ('adne-z2-d4-c1', 'adne-z2-d4', 'adne-z2', 'adne', 'Getsemaní', null, 1),
 ('adne-z2-d4-c2', 'adne-z2-d4', 'adne-z2', 'adne', 'Los Tres Ángeles', null, 2),
 ('adne-z2-d4-c3', 'adne-z2-d4', 'adne-z2', 'adne', 'Faro de Cristo', null, 3),
 ('adne-z2-d4-c4', 'adne-z2-d4', 'adne-z2', 'adne', 'Juan Adrián', null, 4),
 ('adne-z2-d4-c5', 'adne-z2-d4', 'adne-z2', 'adne', 'Luz de Esperanza', null, 5),
 ('adne-z2-d5-c1', 'adne-z2-d5', 'adne-z2', 'adne', 'Jardín del Edén', null, 1),
 ('adne-z2-d5-c2', 'adne-z2-d5', 'adne-z2', 'adne', 'La Fe de Jesús', null, 2),
 ('adne-z2-d5-c3', 'adne-z2-d5', 'adne-z2', 'adne', 'Jardín Celestial', null, 3),
 ('adne-z2-d5-c4', 'adne-z2-d5', 'adne-z2', 'adne', 'El Nuevo Edén', null, 4),
 ('adne-z2-d5-c5', 'adne-z2-d5', 'adne-z2', 'adne', 'Caballero', null, 5),
 ('adne-z2-d5-c6', 'adne-z2-d5', 'adne-z2', 'adne', 'Huerto del Edén', null, 6),
 ('adne-z2-d6-c1', 'adne-z2-d6', 'adne-z2', 'adne', 'Iglesia Universitaria', null, 1),
 ('adne-z3-d1-c1', 'adne-z3-d1', 'adne-z3', 'adne', 'David', null, 1),
 ('adne-z3-d1-c2', 'adne-z3-d1', 'adne-z3', 'adne', 'Arenoso', null, 2),
 ('adne-z3-d1-c3', 'adne-z3-d1', 'adne-z3', 'adne', 'La Felicidad', null, 3),
 ('adne-z3-d1-c4', 'adne-z3-d1', 'adne-z3', 'adne', 'La Reforma', null, 4),
 ('adne-z3-d1-c5', 'adne-z3-d1', 'adne-z3', 'adne', 'Paraguay', null, 5),
 ('adne-z3-d1-c6', 'adne-z3-d1', 'adne-z3', 'adne', 'Perseverancia', null, 6),
 ('adne-z3-d1-c7', 'adne-z3-d1', 'adne-z3', 'adne', 'Villa Riva', null, 7),
 ('adne-z3-d1-c8', 'adne-z3-d1', 'adne-z3', 'adne', 'El Aguacate', null, 8),
 ('adne-z3-d1-c9', 'adne-z3-d1', 'adne-z3', 'adne', 'Yabacoa', null, 9),
 ('adne-z3-d1-c10', 'adne-z3-d1', 'adne-z3', 'adne', 'Emmanuel', null, 10),
 ('adne-z3-d1-c11', 'adne-z3-d1', 'adne-z3', 'adne', 'EL Amor', null, 11),
 ('adne-z3-d2-c1', 'adne-z3-d2', 'adne-z3', 'adne', 'Cabrera', null, 1),
 ('adne-z3-d2-c2', 'adne-z3-d2', 'adne-z3', 'adne', 'Cabrera Haitiano', null, 2),
 ('adne-z3-d2-c3', 'adne-z3-d2', 'adne-z3', 'adne', 'La Entrada', null, 3),
 ('adne-z3-d2-c4', 'adne-z3-d2', 'adne-z3', 'adne', 'La Llamada', null, 4),
 ('adne-z3-d2-c5', 'adne-z3-d2', 'adne-z3', 'adne', 'Las Abejas', null, 5),
 ('adne-z3-d2-c6', 'adne-z3-d2', 'adne-z3', 'adne', 'Rio San Juan', null, 6),
 ('adne-z3-d2-c7', 'adne-z3-d2', 'adne-z3', 'adne', 'Romerillo', null, 7),
 ('adne-z3-d2-c8', 'adne-z3-d2', 'adne-z3', 'adne', 'Nuevo Amanecer', null, 8),
 ('adne-z3-d2-c9', 'adne-z3-d2', 'adne-z3', 'adne', 'Nueva Luz', null, 9),
 ('adne-z3-d2-c10', 'adne-z3-d2', 'adne-z3', 'adne', 'La Jagua', null, 10),
 ('adne-z3-d2-c11', 'adne-z3-d2', 'adne-z3', 'adne', 'Abreu', null, 11),
 ('adne-z3-d2-c12', 'adne-z3-d2', 'adne-z3', 'adne', 'Bobita', null, 12),
 ('adne-z3-d3-c1', 'adne-z3-d3', 'adne-z3', 'adne', 'Ebenezer', null, 1),
 ('adne-z3-d3-c2', 'adne-z3-d3', 'adne-z3', 'adne', 'Jesús el Rey', null, 2),
 ('adne-z3-d3-c3', 'adne-z3-d3', 'adne-z3', 'adne', 'Vislumbre de Esperanza', null, 3),
 ('adne-z3-d3-c4', 'adne-z3-d3', 'adne-z3', 'adne', 'Bebedero (La Jagua)', null, 4),
 ('adne-z3-d3-c5', 'adne-z3-d3', 'adne-z3', 'adne', 'Arca de Salvación', null, 5),
 ('adne-z3-d3-c6', 'adne-z3-d3', 'adne-z3', 'adne', 'Arca de Noé (El Jobo)', null, 6),
 ('adne-z3-d4-c1', 'adne-z3-d4', 'adne-z3', 'adne', 'Nagua Central', null, 1),
 ('adne-z3-d4-c2', 'adne-z3-d4', 'adne-z3', 'adne', 'El Factor', null, 2),
 ('adne-z3-d4-c3', 'adne-z3-d4', 'adne-z3', 'adne', 'Esmirna K3', null, 3),
 ('adne-z3-d4-c4', 'adne-z3-d4', 'adne-z3', 'adne', 'Las Cuarentas', null, 4),
 ('adne-z3-d4-c5', 'adne-z3-d4', 'adne-z3', 'adne', 'Las Quinientas', null, 5),
 ('adne-z3-d4-c6', 'adne-z3-d4', 'adne-z3', 'adne', 'Los Limones', null, 6),
 ('adne-z3-d4-c7', 'adne-z3-d4', 'adne-z3', 'adne', 'Pueblo Nuevo', null, 7),
 ('adne-z3-d4-c8', 'adne-z3-d4', 'adne-z3', 'adne', 'Radio Amanecer', null, 8),
 ('adne-z3-d5-c1', 'adne-z3-d5', 'adne-z3', 'adne', 'Confraternidad', null, 1),
 ('adne-z3-d5-c2', 'adne-z3-d5', 'adne-z3', 'adne', 'Baoba del Piñal', null, 2),
 ('adne-z3-d5-c3', 'adne-z3-d5', 'adne-z3', 'adne', 'Jardín del Edén', null, 3),
 ('adne-z3-d5-c4', 'adne-z3-d5', 'adne-z3', 'adne', 'Laguna del Caimán', null, 4),
 ('adne-z3-d5-c5', 'adne-z3-d5', 'adne-z3', 'adne', 'Payita', null, 5),
 ('adne-z4-d1-c1', 'adne-z4-d1', 'adne-z4', 'adne', 'Cotui', null, 1),
 ('adne-z4-d1-c2', 'adne-z4-d1', 'adne-z4', 'adne', 'El Amor', null, 2),
 ('adne-z4-d1-c3', 'adne-z4-d1', 'adne-z4', 'adne', 'La Cruz', null, 3),
 ('adne-z4-d1-c4', 'adne-z4-d1', 'adne-z4', 'adne', 'La Estancia', null, 4),
 ('adne-z4-d1-c5', 'adne-z4-d1', 'adne-z4', 'adne', 'Sambrana', null, 5),
 ('adne-z4-d1-c6', 'adne-z4-d1', 'adne-z4', 'adne', 'Las Tres Bocas', null, 6),
 ('adne-z4-d2-c1', 'adne-z4-d2', 'adne-z4', 'adne', 'Angelina', null, 1),
 ('adne-z4-d2-c2', 'adne-z4-d2', 'adne-z4', 'adne', 'Hernando Alonzo 1', null, 2),
 ('adne-z4-d2-c3', 'adne-z4-d2', 'adne-z4', 'adne', 'Hernando Alonzo 2', null, 3),
 ('adne-z4-d2-c4', 'adne-z4-d2', 'adne-z4', 'adne', 'Jima Arriba', null, 4),
 ('adne-z4-d2-c5', 'adne-z4-d2', 'adne-z4', 'adne', 'Las Guaranas', null, 5),
 ('adne-z4-d2-c6', 'adne-z4-d2', 'adne-z4', 'adne', 'Luz Angelical', null, 6),
 ('adne-z4-d2-c7', 'adne-z4-d2', 'adne-z4', 'adne', 'Luz Para nuestros Tiempos', null, 7),
 ('adne-z4-d2-c8', 'adne-z4-d2', 'adne-z4', 'adne', 'Nueva Luz', null, 8),
 ('adne-z4-d2-c9', 'adne-z4-d2', 'adne-z4', 'adne', 'Renacer', null, 9),
 ('adne-z4-d2-c10', 'adne-z4-d2', 'adne-z4', 'adne', 'Fantino Haitiano', null, 10),
 ('adne-z4-d2-c11', 'adne-z4-d2', 'adne-z4', 'adne', 'Jima Haitiano', null, 11),
 ('adne-z4-d2-c12', 'adne-z4-d2', 'adne-z4', 'adne', 'Las Guanas Haitiano', null, 12),
 ('adne-z4-d3-c1', 'adne-z4-d3', 'adne-z4', 'adne', 'Esmirna', null, 1),
 ('adne-z4-d3-c2', 'adne-z4-d3', 'adne-z4', 'adne', 'Cevico', null, 2),
 ('adne-z4-d3-c3', 'adne-z4-d3', 'adne-z4', 'adne', 'Libertad en Cristo', null, 3),
 ('adne-z4-d3-c4', 'adne-z4-d3', 'adne-z4', 'adne', 'Maguaca', null, 4),
 ('adne-z4-d3-c5', 'adne-z4-d3', 'adne-z4', 'adne', 'Paralelos', null, 5),
 ('adne-z4-d3-c6', 'adne-z4-d3', 'adne-z4', 'adne', 'Plan Piloto', null, 6),
 ('adne-z4-d3-c7', 'adne-z4-d3', 'adne-z4', 'adne', 'Vista del Valle', null, 7),
 ('adne-z4-d4-c1', 'adne-z4-d4', 'adne-z4', 'adne', 'Soledad 1', null, 1),
 ('adne-z4-d4-c2', 'adne-z4-d4', 'adne-z4', 'adne', 'Soledad 2', null, 2),
 ('adne-z4-d4-c3', 'adne-z4-d4', 'adne-z4', 'adne', 'El higuero', null, 3),
 ('adne-z4-d4-c4', 'adne-z4-d4', 'adne-z4', 'adne', 'Caridad', null, 4),
 ('adne-z4-d4-c5', 'adne-z4-d4', 'adne-z4', 'adne', 'Caridad 2', null, 5),
 ('adne-z5-d1-c1', 'adne-z5-d1', 'adne-z5', 'adne', 'Samana', null, 1),
 ('adne-z5-d1-c2', 'adne-z5-d1', 'adne-z5', 'adne', 'Renecer', null, 2),
 ('adne-z5-d1-c3', 'adne-z5-d1', 'adne-z5', 'adne', 'Remanente', null, 3),
 ('adne-z5-d1-c4', 'adne-z5-d1', 'adne-z5', 'adne', 'El Valle', null, 4),
 ('adne-z5-d1-c5', 'adne-z5-d1', 'adne-z5', 'adne', 'Tezon', null, 5),
 ('adne-z5-d1-c6', 'adne-z5-d1', 'adne-z5', 'adne', 'Bethania', null, 6),
 ('adne-z5-d2-c1', 'adne-z5-d2', 'adne-z5', 'adne', 'Redención', null, 1),
 ('adne-z5-d2-c2', 'adne-z5-d2', 'adne-z5', 'adne', 'Rancho Español', null, 2),
 ('adne-z5-d2-c3', 'adne-z5-d2', 'adne-z5', 'adne', 'Paraiso', null, 3),
 ('adne-z5-d2-c4', 'adne-z5-d2', 'adne-z5', 'adne', 'Los Algarrobos', null, 4),
 ('adne-z5-d2-c5', 'adne-z5-d2', 'adne-z5', 'adne', 'La Pascuala', null, 5),
 ('adne-z5-d2-c6', 'adne-z5-d2', 'adne-z5', 'adne', 'La Guazara', null, 6),
 ('adne-z5-d2-c7', 'adne-z5-d2', 'adne-z5', 'adne', 'Honduras', null, 7),
 ('adne-z5-d3-c1', 'adne-z5-d3', 'adne-z5', 'adne', 'Alfa y Omega', null, 1),
 ('adne-z5-d3-c2', 'adne-z5-d3', 'adne-z5', 'adne', 'Las Terrenas', null, 2),
 ('adne-z5-d3-c3', 'adne-z5-d3', 'adne-z5', 'adne', 'Luz y Esperanza', null, 3),
 ('adne-z5-d4-c1', 'adne-z5-d4', 'adne-z5', 'adne', 'Las Galeras', null, 1),
 ('adne-z5-d4-c2', 'adne-z5-d4', 'adne-z5', 'adne', 'Los Cacaos', null, 2),
 ('adne-z5-d4-c3', 'adne-z5-d4', 'adne-z5', 'adne', 'Loma Atravesada 1', null, 3),
 ('adne-z5-d4-c4', 'adne-z5-d4', 'adne-z5', 'adne', 'Loma Atravesada 2', null, 4),
 ('adne-z5-d4-c5', 'adne-z5-d4', 'adne-z5', 'adne', 'El Frances', null, 5),
 ('adne-z5-d4-c6', 'adne-z5-d4', 'adne-z5', 'adne', 'Carenero', null, 6),
 ('adne-z5-d4-c7', 'adne-z5-d4', 'adne-z5', 'adne', 'La Fe', null, 7),
 ('adne-z5-d5-c1', 'adne-z5-d5', 'adne-z5', 'adne', 'Sanchez', null, 1),
 ('adne-z5-d5-c2', 'adne-z5-d5', 'adne-z5', 'adne', 'Luz del Mundo', null, 2),
 ('adne-z5-d5-c3', 'adne-z5-d5', 'adne-z5', 'adne', 'La Majagua', null, 3),
 ('adne-z5-d5-c4', 'adne-z5-d5', 'adne-z5', 'adne', 'Majagual', null, 4),
 ('adne-z6-d1-c1', 'adne-z6-d1', 'adne-z6', 'adne', 'La Vega', null, 1),
 ('adne-z6-d1-c2', 'adne-z6-d1', 'adne-z6', 'adne', 'Ebenezer', null, 2),
 ('adne-z6-d1-c3', 'adne-z6-d1', 'adne-z6', 'adne', 'La Guama', null, 3),
 ('adne-z6-d1-c4', 'adne-z6-d1', 'adne-z6', 'adne', 'Maranatha', null, 4),
 ('adne-z6-d1-c5', 'adne-z6-d1', 'adne-z6', 'adne', 'Monte de los Olivos', null, 5),
 ('adne-z6-d1-c6', 'adne-z6-d1', 'adne-z6', 'adne', 'Villa Rosa', null, 6),
 ('adne-z6-d1-c7', 'adne-z6-d1', 'adne-z6', 'adne', 'La Carcel', null, 7),
 ('adne-z6-d1-c8', 'adne-z6-d1', 'adne-z6', 'adne', 'Arca del Pacto', null, 8),
 ('adne-z6-d1-c9', 'adne-z6-d1', 'adne-z6', 'adne', 'Ranchito', null, 9),
 ('adne-z6-d2-c1', 'adne-z6-d2', 'adne-z6', 'adne', 'El Cerro', null, 1),
 ('adne-z6-d2-c2', 'adne-z6-d2', 'adne-z6', 'adne', 'El Naranjal', null, 2),
 ('adne-z6-d2-c3', 'adne-z6-d2', 'adne-z6', 'adne', 'QUemado', null, 3),
 ('adne-z6-d2-c4', 'adne-z6-d2', 'adne-z6', 'adne', 'Guaco', null, 4),
 ('adne-z6-d2-c5', 'adne-z6-d2', 'adne-z6', 'adne', 'Guaco Haitiano', null, 5),
 ('adne-z6-d2-c6', 'adne-z6-d2', 'adne-z6', 'adne', 'Ranchito', null, 6),
 ('adne-z6-d2-c7', 'adne-z6-d2', 'adne-z6', 'adne', 'Rio Verde', null, 7),
 ('adne-z6-d2-c8', 'adne-z6-d2', 'adne-z6', 'adne', 'Sinaí', null, 8),
 ('adne-z6-d2-c9', 'adne-z6-d2', 'adne-z6', 'adne', 'Verdad y Vida', null, 9),
 ('adne-z6-d2-c10', 'adne-z6-d2', 'adne-z6', 'adne', 'Burende', null, 10),
 ('adne-z6-d3-c1', 'adne-z6-d3', 'adne-z6', 'adne', 'Peniel', null, 1),
 ('adne-z6-d3-c2', 'adne-z6-d3', 'adne-z6', 'adne', 'Bethel', null, 2),
 ('adne-z6-d3-c3', 'adne-z6-d3', 'adne-z6', 'adne', 'Cabullón', null, 3),
 ('adne-z6-d3-c4', 'adne-z6-d3', 'adne-z6', 'adne', 'Cabirmota', null, 4),
 ('adne-z6-d3-c5', 'adne-z6-d3', 'adne-z6', 'adne', 'Ebenezer 2', null, 5),
 ('adne-z6-d3-c6', 'adne-z6-d3', 'adne-z6', 'adne', 'Jerusalén', null, 6),
 ('adne-z6-d3-c7', 'adne-z6-d3', 'adne-z6', 'adne', 'Maranatha', null, 7),
 ('adne-z6-d3-c8', 'adne-z6-d3', 'adne-z6', 'adne', 'Maribel', null, 8),
 ('adne-z6-d3-c9', 'adne-z6-d3', 'adne-z6', 'adne', 'San Francisco Haitiano', null, 9),
 ('adne-z6-d3-c10', 'adne-z6-d3', 'adne-z6', 'adne', 'La Guama 2', null, 10),
 ('adne-z6-d4-c1', 'adne-z6-d4', 'adne-z6', 'adne', 'Los Vereanos', null, 1),
 ('adne-z6-d4-c2', 'adne-z6-d4', 'adne-z6', 'adne', 'Arca de Salvación', null, 2),
 ('adne-z6-d4-c3', 'adne-z6-d4', 'adne-z6', 'adne', 'Bethesda', null, 3),
 ('adne-z6-d4-c4', 'adne-z6-d4', 'adne-z6', 'adne', 'La Descubierta', null, 4),
 ('adne-z6-d4-c5', 'adne-z6-d4', 'adne-z6', 'adne', 'La Pita', null, 5),
 ('adne-z6-d4-c6', 'adne-z6-d4', 'adne-z6', 'adne', 'Luz de Salvación', null, 6),
 ('adne-z6-d4-c7', 'adne-z6-d4', 'adne-z6', 'adne', 'Remanente', null, 7),
 ('adne-z6-d4-c8', 'adne-z6-d4', 'adne-z6', 'adne', 'Tireo', null, 8),
 ('adne-z6-d5-c1', 'adne-z6-d5', 'adne-z6', 'adne', 'Edén 1', null, 1),
 ('adne-z6-d5-c2', 'adne-z6-d5', 'adne-z6', 'adne', 'Edén 2', null, 2),
 ('adne-z6-d5-c3', 'adne-z6-d5', 'adne-z6', 'adne', 'Edén 3', null, 3),
 ('adne-z6-d5-c4', 'adne-z6-d5', 'adne-z6', 'adne', 'Los Dajaos', null, 4),
 ('adne-z6-d5-c5', 'adne-z6-d5', 'adne-z6', 'adne', 'Piedra Blanca', null, 5),
 ('adne-z6-d5-c6', 'adne-z6-d5', 'adne-z6', 'adne', 'Edén 4', null, 6)
on conflict (id) do update set district_id = excluded.district_id, zone_id = excluded.zone_id, association_id = excluded.association_id, name = excluded.name, kind = excluded.kind, sort = excluded.sort;

insert into public.camporees (id, association_id, title, theme, club_type, scope, start_date, end_date, date_precision, venue, city, campers, campers_note, clubs, baptisms, highlights, album_url, album_kind, source_url, source_name, cover_url, gallery) values
 ('adose-2026-gm', 'adose', 'Camporee de Guías Mayores ADOSE 2026', 'Blindados', 'Guías Mayores', 'Asociación', '2026-11-13', '2026-11-15', 'day', 'Campamento Palmira Davis', null, 2000, 'unas 2,000 personas entre acampantes y visitantes', null, 8, 'Capellán: pastor Mario Rondón.', 'https://www.flickr.com/photos/adventistasdelsureste/albums/72177720336994128', 'event', 'https://adventistassureste.org/posts/camporee-guias-mayores-blindados-2026', 'Adventistas del Sureste', 'https://zbqx0vzq7oqsshhz.public.blob.vercel-storage.com/camporee-guias-mayores-biblias-2026-1200x630.jpg', '["https://zbqx0vzq7oqsshhz.public.blob.vercel-storage.com/camporee-guias-mayores-biblias-2026-1200x630.jpg", "https://live.staticflickr.com/65535/55661833633_69b94e4183_b.jpg", "https://live.staticflickr.com/65535/55661894119_046254e46d_b.jpg", "https://live.staticflickr.com/65535/55662129140_729081c9a9_b.jpg", "https://live.staticflickr.com/65535/55661893869_045280a0c8_b.jpg", "https://live.staticflickr.com/65535/55661893674_0346e23785_b.jpg", "https://live.staticflickr.com/65535/55661892769_497a326f3b_b.jpg", "https://live.staticflickr.com/65535/55661705711_72f9db3a0c_b.jpg", "https://live.staticflickr.com/65535/55661892299_b6b059d610_b.jpg", "https://live.staticflickr.com/65535/55661892229_e6aa1dd254_b.jpg", "https://live.staticflickr.com/65535/55662127360_fdf163e19f_b.jpg", "https://live.staticflickr.com/65535/55661831908_8c4a84b4bf_b.jpg", "https://live.staticflickr.com/65535/55661893944_84e9be8499_b.jpg", "https://live.staticflickr.com/65535/55668271611_bcaa21f497_b.jpg", "https://live.staticflickr.com/65535/55667621110_c914f903c7_b.jpg", "https://live.staticflickr.com/65535/55666214137_ac5b2c5576_b.jpg", "https://live.staticflickr.com/65535/55666214002_d277f55a24_b.jpg", "https://live.staticflickr.com/65535/55667619435_1a0a645f34_b.jpg", "https://live.staticflickr.com/65535/55667619205_21a8956578_b.jpg", "https://live.staticflickr.com/65535/55667210141_60606200de_b.jpg", "https://live.staticflickr.com/65535/55667210101_bb97397c41_b.jpg", "https://live.staticflickr.com/65535/55666212632_279b4d91f6_b.jpg", "https://live.staticflickr.com/65535/55667617660_ae021567e4_b.jpg", "https://live.staticflickr.com/65535/55667317303_7ceef973ef_b.jpg", "https://live.staticflickr.com/65535/55667317158_058082a5ca_b.jpg", "https://live.staticflickr.com/65535/55673486996_2e1a28515f_b.jpg", "https://live.staticflickr.com/65535/55673869720_f58209593f_b.jpg", "https://live.staticflickr.com/65535/55673568273_7f354ce858_b.jpg", "https://live.staticflickr.com/65535/55673628669_4d8e79093e_b.jpg", "https://live.staticflickr.com/65535/55673871790_b33d5ff29e_b.jpg", "https://live.staticflickr.com/65535/55673628794_6493bd3344_b.jpg", "https://live.staticflickr.com/65535/55673564243_8064c3f27c_b.jpg", "https://live.staticflickr.com/65535/55672460512_8cbf2d3fc8_b.jpg", "https://live.staticflickr.com/65535/55673872250_90604cc05a_b.jpg", "https://live.staticflickr.com/65535/55673462786_cc00d1c46e_b.jpg", "https://live.staticflickr.com/65535/55673462941_00780127ec_b.jpg", "https://live.staticflickr.com/65535/55673629609_48d00d8bb8_b.jpg", "https://live.staticflickr.com/65535/55675411550_f0ca56f536_b.jpg", "https://live.staticflickr.com/65535/55674590190_3ea3f8cc11_b.jpg"]'::jsonb),
 ('adn-2026-bicamporee', 'adn', 'II Bi-camporee Conqui-Guía ADN', 'Legado', 'Conquistadores y Guías Mayores', 'Asociación', '2026-11-06', '2026-11-09', 'day', 'Campamento Adventista de la Asociación Dominicana del Norte', 'Santiago de los Caballeros', null, null, null, null, null, null, null, 'https://adventistasnorte.org.do/', 'Adventistas del Norte', 'https://i.ytimg.com/vi/ONSE9wQDInQ/hqdefault.jpg', '[]'::jsonb),
 ('adose-2026-bicamporee', 'adose', 'II Bicamporee de Aventureros y Conquistadores', 'Lealtad: David y Jonatán', 'Aventureros y Conquistadores', 'Asociación', '2026-08-20', '2026-08-23', 'day', 'Campamento Brisas del Mar', 'Najayo, San Cristóbal', null, null, null, null, null, 'https://www.flickr.com/photos/adventistasdelsureste/albums', 'general', 'https://adventistassureste.org/posts/ii-bicamporee-lealtad-david-y-jonatan', 'Adventistas del Sureste', 'https://zbqx0vzq7oqsshhz.public.blob.vercel-storage.com/noticia-1.jpg', '["https://zbqx0vzq7oqsshhz.public.blob.vercel-storage.com/noticia-1.jpg"]'::jsonb),
 ('acd-2026-cq', 'acd', 'Camporee de Conquistadores ACD 2026', 'La Última Conquista', 'Conquistadores', 'Asociación', '2026-01-01', null, 'year', null, null, null, null, null, null, null, null, null, 'https://www.youtube.com/watch?v=y23G3-EfX4M', 'Jóvenes ACD (YouTube)', 'https://i.ytimg.com/vi/y23G3-EfX4M/hqdefault.jpg', '[]'::jsonb),
 ('acd-2026-gm', 'acd', 'Camporee de Guías Mayores ACD 2026', 'Vencedores', 'Guías Mayores', 'Asociación', '2026-01-01', null, 'year', null, null, null, null, null, null, null, null, null, 'https://www.youtube.com/watch?v=NllXaIcfYQ0', 'Jóvenes ACD (YouTube)', 'https://i.ytimg.com/vi/NllXaIcfYQ0/hqdefault.jpg', '[]'::jsonb),
 ('adn-2026-av', 'adn', 'Camporee de Aventureros ADN 2026', 'Aventuras con Daniel', 'Aventureros', 'Asociación', '2026-01-01', null, 'year', null, null, null, null, null, null, null, null, null, 'https://www.youtube.com/watch?v=J1LC7Ozf_Xc', 'YouTube', 'https://i.ytimg.com/vi/J1LC7Ozf_Xc/hqdefault.jpg', '[]'::jsonb),
 ('adne-2026-av', 'adne', 'Camporee de Aventureros Nordeste 2026', 'Aventura de Oración', 'Aventureros', 'Asociación', '2026-01-01', null, 'year', null, null, null, null, null, null, null, null, null, 'https://www.youtube.com/watch?v=Tz5qGtHocdo', 'YouTube', 'https://i.ytimg.com/vi/Tz5qGtHocdo/hqdefault.jpg', '[]'::jsonb),
 ('nac-2025', null, 'III Camporee Nacional de Conquistadores', 'Nehemías: Tiempo de Reforma', 'Conquistadores', 'Nacional', '2025-04-15', '2025-04-20', 'day', 'Campamento Brisas del Mar', 'Najayo, San Cristóbal', 10000, 'más de 10,000 acampantes de todo el país', null, null, 'Participaron todas las asociaciones y misiones de la Unión Dominicana.', null, null, 'https://www.diariolibre.com/actualidad/nacional/2025/04/20/mas-de-10-mil-adolescentes-van-a-camporee-del-club-de-conquistadores/3080385', 'Diario Libre', 'https://resources.diariolibre.com/images/2025/04/20/crop-w2936-h1958-dsc4963-dfb5cced-focus-0.03-0.45-608-342_wam.jpg', '["https://resources.diariolibre.com/images/2025/04/20/crop-w2936-h1958-dsc4963-dfb5cced-focus-0.03-0.45-608-342_wam.jpg", "https://resources.diariolibre.com/images/2025/04/20/dsc4923-27594755.jpg", "https://resources.diariolibre.com/images/2025/04/20/dsc4915-843fc6a1.jpg", "https://resources.diariolibre.com/images/2025/04/20/dsc09972-3c48da88.jpg"]'::jsonb),
 ('adne-2025-av', 'adne', 'Camporee de Aventureros Nordeste 2025', 'Embajadores de Jesús', 'Aventureros', 'Asociación', '2025-01-01', null, 'year', null, null, null, null, null, null, null, null, null, 'https://www.youtube.com/watch?v=8LUEkuZH3pw', 'YouTube', 'https://i.ytimg.com/vi/8LUEkuZH3pw/hqdefault.jpg', '[]'::jsonb),
 ('ade-2025-av', 'ade', 'Camporee de Aventureros ADE 2025', 'Un viaje de fe', 'Aventureros', 'Asociación', '2025-01-01', null, 'year', null, null, null, null, null, null, null, null, null, 'https://www.youtube.com/watch?v=PppZb1iHvwQ', 'Jóvenes ADE (YouTube)', 'https://i.ytimg.com/vi/PppZb1iHvwQ/hqdefault.jpg', '[]'::jsonb),
 ('adne-2024-av', 'adne', 'I Camporee de Aventureros Nordeste', 'Héroes de la Biblia', 'Aventureros', 'Asociación', '2024-06-01', null, 'month', 'Campamento Adventista Los Arroyos', 'San Francisco de Macorís', 900, 'más de 900 acampantes', null, 8, 'Primer camporee de Aventureros de la asociación. Predicador: pastor Joel Regalado.', 'https://adventistasnordeste.do/heroes-de-la-biblia-camporee-de-aventureros/', 'event', 'https://adventistasnordeste.do/heroes-de-la-biblia-camporee-de-aventureros/', 'Adventistas Nordeste', 'https://adventistasnordeste.do/wp-content/uploads/2024/06/441899985_491746703420333_1123781519683822071_n.jpg', '["https://adventistasnordeste.do/wp-content/uploads/2024/06/441899985_491746703420333_1123781519683822071_n.jpg", "https://adventistasnordeste.do/wp-content/uploads/2024/06/441901584_491824300079240_8581606957388565471_n-1024x678.jpg", "https://adventistasnordeste.do/wp-content/uploads/2024/06/441902167_491728403422163_4857735488726668135_n-1024x678.jpg", "https://adventistasnordeste.do/wp-content/uploads/2024/06/447276889_491216690140001_4228733361370896866_n-1024x678.jpg", "https://adventistasnordeste.do/wp-content/uploads/2024/06/447292135_491745670087103_8313770950165721631_n-1024x683.jpg", "https://adventistasnordeste.do/wp-content/uploads/2024/06/447664009_491745403420463_1244536112325670009_n-1024x683.jpg", "https://adventistasnordeste.do/wp-content/uploads/2024/06/447881430_491395680122102_3800299951771413912_n-1024x678.jpg", "https://adventistasnordeste.do/wp-content/uploads/2024/06/447886560_491396073455396_1792872465041510468_n-1024x678.jpg", "https://adventistasnordeste.do/wp-content/uploads/2024/06/447898486_491394973455506_4221282882087189398_n-1024x678.jpg", "https://adventistasnordeste.do/wp-content/uploads/2024/06/448049851_491218936806443_5002749296173253104_n-1024x683.jpg", "https://adventistasnordeste.do/wp-content/uploads/2024/06/448147808_491727153422288_785928904468172067_n-1024x678.jpg"]'::jsonb),
 ('acd-2024-av', 'acd', 'Camporee de Aventureros ACD 2024', 'Una Aventura x3', 'Aventureros', 'Asociación', '2024-01-01', null, 'year', null, null, null, null, null, null, null, null, null, 'https://www.youtube.com/watch?v=gktMdsV5PeA', 'YouTube', 'https://i.ytimg.com/vi/gktMdsV5PeA/hqdefault.jpg', '[]'::jsonb),
 ('adose-2024-av', 'adose', 'XVIII Camporee de Aventureros ADOSE', 'Puros de Corazón', 'Aventureros', 'Asociación', '2024-01-01', null, 'year', null, null, null, null, null, null, null, null, null, 'https://www.youtube.com/watch?v=4EBXHWIVV4M', 'YouTube', 'https://i.ytimg.com/vi/4EBXHWIVV4M/hqdefault.jpg', '[]'::jsonb),
 ('adose-2024-cq', 'adose', 'Camporee de Conquistadores ADOSE 2024', 'Domadores de Bestias', 'Conquistadores', 'Asociación', '2024-01-01', null, 'year', null, null, null, null, null, null, null, null, null, 'https://www.youtube.com/watch?v=0mnsCfNIxlQ', 'YouTube', 'https://i.ytimg.com/vi/0mnsCfNIxlQ/hqdefault.jpg', '[]'::jsonb),
 ('adose-2023-cq', 'adose', 'XXI Camporee de Conquistadores del Sureste', 'Josías: Restauración Siglo XXI', 'Conquistadores', 'Asociación', '2023-08-03', '2023-08-06', 'day', 'Campamento Brisas del Mar', 'Najayo, San Cristóbal', 5000, 'cerca de 5,000 niños, adolescentes y dirigentes, y más de 2,500 visitantes', 154, 75, 'El camporee más grande de la historia de la asociación: 154 clubes, cerca del 35 % nuevos.', 'https://www.flickr.com/photos/adventistasdelsureste/albums', 'general', 'https://www.diariolibre.com/actualidad/nacional/2023/08/09/adventistas-realizan-campamento-de-formacion-integral/2427914', 'Diario Libre', 'https://resources.diariolibre.com/images/2023/08/10/whatsapp-image-2023-08-09-at-101853-pm-016796ac-focus-0-0-608-342_wam.jpg', '["https://resources.diariolibre.com/images/2023/08/10/whatsapp-image-2023-08-09-at-101853-pm-016796ac-focus-0-0-608-342_wam.jpg"]'::jsonb),
 ('acd-2023', 'acd', 'Camporee de Conquistadores ACD 2023', 'Conquistando el santuario', 'Conquistadores', 'Asociación', '2023-08-01', null, 'month', 'Campamento Brisas del Mar', 'Najayo, San Cristóbal', 5000, 'más de 5,000 niños, adolescentes y líderes', null, 70, 'Unos 700 niños y adolescentes tocaron el himno con flauta dulce.', 'https://www.flickr.com/photos/adventistasacd', 'general', 'https://www.diariolibre.com/actualidad/nacional/2023/08/14/iglesia-adventista-reune-mas-de-5000-jovenes-en-el-camporee/2432090', 'Diario Libre', 'https://resources.diariolibre.com/images/2023/08/15/camporee-flauta-49fc8e90-focus-0-0-608-342_wam.jpg', '["https://resources.diariolibre.com/images/2023/08/15/camporee-flauta-49fc8e90-focus-0-0-608-342_wam.jpg", "https://resources.diariolibre.com/images/2023/08/15/camporee-3-4e9f1ea3.jpg", "https://resources.diariolibre.com/images/2023/08/15/camporee-4-edd9d593.jpg", "https://resources.diariolibre.com/images/2023/08/15/camporee-777d67dc.jpg"]'::jsonb),
 ('acd-2023-gm', 'acd', 'Camporee de Guías Mayores ACD × ADN 2023', 'Yom Kippur', 'Guías Mayores', 'Asociación', '2023-01-01', null, 'year', null, null, null, null, null, null, 'Camporee conjunto de la Asociación Central Dominicana y la Asociación Dominicana del Norte.', null, null, 'https://www.youtube.com/watch?v=fz1GkXVvBdI', 'YouTube', 'https://i.ytimg.com/vi/fz1GkXVvBdI/hqdefault.jpg', '[]'::jsonb),
 ('adose-2023-gm', 'adose', 'Camporee de Guías Mayores ADOSE 2023', 'Inalterable', 'Guías Mayores', 'Asociación', '2023-01-01', null, 'year', null, null, null, null, null, null, null, null, null, 'https://www.youtube.com/watch?v=PvlmSW8LLEk', 'YouTube', 'https://i.ytimg.com/vi/PvlmSW8LLEk/hqdefault.jpg', '[]'::jsonb),
 ('adn-2023-cq', 'adn', 'Camporee de Conquistadores ADN 2023', 'Josías: Restauración Siglo XXI', 'Conquistadores', 'Asociación', '2023-01-01', null, 'year', null, null, null, null, null, null, 'Mismo tema que el camporee del Sureste ese año.', null, null, 'https://www.youtube.com/watch?v=ymkH9JMUE6c', 'YouTube', 'https://i.ytimg.com/vi/ymkH9JMUE6c/hqdefault.jpg', '[]'::jsonb),
 ('adn-2023-gm', 'adn', 'Camporee de Guías Mayores ACD × ADN 2023', 'Yom Kippur', 'Guías Mayores', 'Asociación', '2023-01-01', null, 'year', null, null, null, null, null, null, 'Camporee conjunto de la Asociación Central Dominicana y la Asociación Dominicana del Norte.', null, null, 'https://www.youtube.com/watch?v=fz1GkXVvBdI', 'YouTube', 'https://i.ytimg.com/vi/fz1GkXVvBdI/hqdefault.jpg', '[]'::jsonb),
 ('ade-2023-cq', 'ade', 'XXVIII Camporee de Conquistadores ADE', 'Llenos de su Espíritu', 'Conquistadores', 'Asociación', '2023-01-01', null, 'year', null, null, null, null, null, null, null, null, null, 'https://www.youtube.com/watch?v=3Ae5DLn7Jmw', 'Jóvenes ADE (YouTube)', 'https://i.ytimg.com/vi/3Ae5DLn7Jmw/hqdefault.jpg', '[]'::jsonb),
 ('adose-2022-gm', 'adose', 'Camporee de Guías Mayores ADOSE 2022', 'Éxodo', 'Guías Mayores', 'Asociación', '2022-11-01', null, 'month', 'Campamento Palmira Davis', null, 2500, 'dos mil quinientos jóvenes', null, null, 'Programa basado en la historia bíblica del Éxodo. Hubo bautismos.', 'https://www.flickr.com/photos/adventistasdelsureste/albums', 'general', 'https://www.diariolibre.com/actualidad/nacional/2022/11/17/jovenes-adventistas-en-camporee-de-guias-mayores/2143461', 'Diario Libre', 'https://resources.diariolibre.com/images/2022/11/17/whatsapp-image-2022-11-17-at-7.31.34-am-focus-0-0-608-342.jpg', '["https://resources.diariolibre.com/images/2022/11/17/whatsapp-image-2022-11-17-at-7.31.34-am-focus-0-0-608-342.jpg"]'::jsonb),
 ('adose-2022-cq', 'adose', 'Camporee de Conquistadores ADOSE 2022', 'Sueños Conquistados', 'Conquistadores', 'Asociación', '2022-08-04', '2022-08-07', 'day', 'Campamento Brisas del Mar', 'Najayo, San Cristóbal', 4000, 'más de cuatro mil niños, adolescentes y dirigentes, y más de dos mil visitantes', 110, 70, 'Más de 110 clubes de Conquistadores participaron.', 'https://www.flickr.com/photos/adventistasdelsureste/albums', 'general', 'https://elnuevodiario.com.do/adventistas-del-sureste-realizan-su-camporee-mas-grande-de-la-historia/', 'El Nuevo Diario', 'https://i0.wp.com/nuevodiario-assets.s3.us-east-2.amazonaws.com/wp-content/uploads/2022/08/10110011/WhatsApp-Image-2022-08-10-at-9.45.15-AM-1-1024x531.jpeg', '["https://i0.wp.com/nuevodiario-assets.s3.us-east-2.amazonaws.com/wp-content/uploads/2022/08/10110011/WhatsApp-Image-2022-08-10-at-9.45.15-AM-1-1024x531.jpeg"]'::jsonb),
 ('acd-2022', 'acd', 'Camporee de Conquistadores ACD n.º 44', 'Generación Z', 'Conquistadores', 'Asociación', '2022-08-01', null, 'month', 'Campamento Brisas del Mar', 'Najayo, San Cristóbal', 4000, 'más de 4,000 acampantes (unos 2,500 niños y adolescentes y 1,500 colaboradores)', null, null, 'Primer camporee tras dos años sin realizarse. Hubo bautismos de adolescentes.', 'https://www.flickr.com/photos/adventistasacd', 'general', 'https://www.diariolibre.com/revista/cultura/2022/08/21/club-de-conquistadores-reune-mas-de-4000-acampantes/2020382', 'Diario Libre', 'https://resources.diariolibre.com/images/2022/08/21/club-de-conquistadores-camporee-53bc6655-focus-0-0-608-342_wam.jpg', '["https://resources.diariolibre.com/images/2022/08/21/club-de-conquistadores-camporee-53bc6655-focus-0-0-608-342_wam.jpg", "https://resources.diariolibre.com/images/2022/08/21/grupo-de-personas-en-una-cancha-a10c2b80.jpg", "https://resources.diariolibre.com/images/2022/08/21/un-grupo-de-personas-en-uniforme-5d3b34d0.jpg"]'::jsonb),
 ('adose-2022-av', 'adose', 'Camporee de Aventureros ADOSE 2022', 'Por Amor a Jesús', 'Aventureros', 'Asociación', '2022-06-03', '2022-06-05', 'day', 'Campamento Brisas del Mar', 'Najayo, San Cristóbal', 2000, 'más de dos mil niños, adolescentes y dirigentes', null, null, null, 'https://www.flickr.com/photos/adventistasdelsureste/albums', 'general', 'https://hoy.com.do/vivir/adventistas-del-sureste-realizan-campamento-de-aventureros_917672.html', 'Hoy', 'https://i.ytimg.com/vi/DBIkaGt-cUY/hqdefault.jpg', '[]'::jsonb),
 ('ade-2022-av', 'ade', 'Camporee de Aventureros ADE 2022', 'Escogidos, Pequeñas Luces', 'Aventureros', 'Asociación', '2022-01-01', null, 'year', null, null, null, null, null, null, null, null, null, 'https://www.youtube.com/watch?v=ftW3y4owE98', 'Jóvenes ADE (YouTube)', 'https://i.ytimg.com/vi/ftW3y4owE98/hqdefault.jpg', '[]'::jsonb),
 ('nac-2020', null, 'Camporee Virtual de Conquistadores 2020', 'Protegidos', 'Conquistadores', 'Nacional', '2020-01-01', null, 'year', null, null, null, null, null, null, 'Camporee realizado de forma virtual durante la pandemia.', null, null, 'https://www.youtube.com/watch?v=PGkAergt0Ws', 'Jóvenes UD (YouTube)', 'https://i.ytimg.com/vi/PGkAergt0Ws/hqdefault.jpg', '[]'::jsonb),
 ('adn-2019', 'adn', 'Camporee ADN 2019', 'Explorando nuestras raíces', 'Conquistadores', 'Asociación', '2019-01-01', null, 'year', null, null, null, null, null, null, null, null, null, 'https://www.youtube.com/watch?v=T_XfCFPhaZg', 'YouTube', 'https://i.ytimg.com/vi/T_XfCFPhaZg/hqdefault.jpg', '[]'::jsonb),
 ('adose-2019-bi', 'adose', 'I Bicamporee de Aventureros y Conquistadores ADOSE', 'Aventuras y Conquistas', 'Aventureros y Conquistadores', 'Asociación', '2019-01-01', null, 'year', null, null, null, null, null, null, null, null, null, 'https://www.youtube.com/watch?v=zu8cBn44v6Q', 'YouTube', 'https://i.ytimg.com/vi/qFggCYheM6c/hqdefault.jpg', '[]'::jsonb),
 ('adn-2018', 'adn', 'XIX Camporee de Conquistadores ADN', null, 'Conquistadores', 'Asociación', '2018-01-01', null, 'year', null, null, null, null, null, null, 'Para Conquistadores de 10 a 15 años de los clubes de la asociación.', null, null, 'https://www.studocu.com/latam/document/universidad-abierta-para-adultos/ministerios-juveniles/1-inst-camporee-de-conquistadores-2018/101958782', 'Instructivo del camporee (Studocu)', null, '[]'::jsonb),
 ('adose-2018-cq', 'adose', 'XVI Camporee de Conquistadores ADOSE', 'Coraje de Conquistador', 'Conquistadores', 'Asociación', '2018-01-01', null, 'year', null, null, null, null, null, null, null, null, null, 'https://www.youtube.com/watch?v=g0JC8AG_ncU', 'YouTube', 'https://i.ytimg.com/vi/g0JC8AG_ncU/hqdefault.jpg', '[]'::jsonb),
 ('dia-2017', null, 'IV Camporee de Conquistadores de la División Interamericana', 'Linaje de Campeones', 'Conquistadores', 'Interamericano', '2017-04-11', '2017-04-15', 'day', 'Parque Mirador del Este', 'Santo Domingo Este', 13000, 'casi 13 mil campistas de toda Interamérica (cifra previa al evento)', null, null, 'Dedicado a la historia de Rut. República Dominicana fue la sede.', 'https://www.flickr.com/photos/interamerica/', 'general', 'https://interamerica.org/es/2017/04/miles-comienzan-a-acampar-en-santo-domingo-para-el-camporee-de-la-division-interamericana/', 'División Interamericana', 'https://interamerica.org/wp-content/uploads/2017/04/33859558771_acb4db4518_k.jpg', '["https://interamerica.org/wp-content/uploads/2017/04/33859558771_acb4db4518_k.jpg", "https://interamerica.org/wp-content/uploads/2017/06/Camporee-PURUflags.jpg"]'::jsonb),
 ('nac-2008', null, 'II Camporee Nacional de Conquistadores', 'Mirando al Invisible', 'Conquistadores', 'Nacional', '2008-07-24', '2008-07-27', 'day', 'Parque Nacional Mirador del Este', 'Santo Domingo Este', 8000, 'unos ocho mil niños y adolescentes', null, null, 'País invitado: Curazao. Asistió Jonatán Tejel, director mundial de Conquistadores.', null, null, 'https://www.diariolibre.com/actualidad/adventistas-inician-campamento-en-el-parque-del-este-CWDL26150', 'Diario Libre', 'https://resources.diariolibre.com/images/imagenes/2008/25/19425-17-focus-0-0-608-342.jpg', '["https://resources.diariolibre.com/images/imagenes/2008/25/19425-17-focus-0-0-608-342.jpg", "https://resources.diariolibre.com/images/imagenes/2008/25/19425-focus-0-0-546-350.jpg", "https://resources.diariolibre.com/images/imagenes/2008/25/19426-focus-0-0-546-350.jpg"]'::jsonb),
 ('nac-1998', null, 'I Camporee Nacional de Conquistadores', null, 'Conquistadores', 'Nacional', '1998-01-01', null, 'year', 'Campamento Adventista Najayo', 'Najayo, San Cristóbal', 2162, 'unos 2,162 niños y adolescentes', null, null, 'Primer camporee nacional de Conquistadores de la Unión Dominicana.', null, null, 'https://www.diariolibre.com/actualidad/adventistas-inician-campamento-en-el-parque-del-este-CWDL26150', 'Diario Libre', null, '[]'::jsonb)
on conflict (id) do update set association_id = excluded.association_id, title = excluded.title, theme = excluded.theme, club_type = excluded.club_type, scope = excluded.scope, start_date = excluded.start_date, end_date = excluded.end_date, date_precision = excluded.date_precision, venue = excluded.venue, city = excluded.city, campers = excluded.campers, campers_note = excluded.campers_note, clubs = excluded.clubs, baptisms = excluded.baptisms, highlights = excluded.highlights, album_url = excluded.album_url, album_kind = excluded.album_kind, source_url = excluded.source_url, source_name = excluded.source_name, cover_url = excluded.cover_url, gallery = excluded.gallery;

insert into public.camporee_songs (id, camporee_id, kind, zone_label, association_id, title, artists, youtube_id, channel, duration, sort) values
 ('nac-2025-s1', 'nac-2025', 'oficial', null, null, 'Himno Oficial · Nehemías: Tiempo de Reformas', null, 'xP1BOYPCxvw', 'Jóvenes UD', '3:01', 0),
 ('nac-2025-s2', 'nac-2025', 'asociacion', null, 'acd', 'Canción oficial de la ACD', null, 'OxmcVkmxZFA', 'Jóvenes ACD', '3:21', 1),
 ('nac-2025-s3', 'nac-2025', 'asociacion', null, 'acd', 'Construye el muro', 'Wenner Bello', 'vmeUjB15EJQ', 'Wenner Bello Music', '3:11', 2),
 ('nac-2025-s4', 'nac-2025', 'asociacion', null, 'adose', 'Canción oficial ADOSE', null, 'LNBbEXIJHDg', 'Jóvenes Sureste', '4:38', 3),
 ('nac-2025-s5', 'nac-2025', 'asociacion', null, 'adne', 'Levanta', 'Gabriel González', '6D20Ttf8hEs', 'Gabriel González', '3:15', 4),
 ('nac-2025-s6', 'nac-2025', 'asociacion', null, 'mds', 'Canción ADS (en vivo)', null, 'MqrIYj1v4Wc', 'Robinson Ortiz - Conéctate y Predica', '9:46', 5),
 ('nac-2025-s7', 'nac-2025', 'otra', null, null, 'Como Nehemías vamos a construir', 'Wenner Bello, Gabriel Peguero y Jhoan Sosa', 'iuZCwiKkJTc', 'Wenner Bello Music', '3:17', 6),
 ('nac-2020-s8', 'nac-2020', 'oficial', null, null, 'Protegidos', null, 'PGkAergt0Ws', 'Jóvenes UD', '3:15', 7),
 ('dia-2017-s9', 'dia-2017', 'oficial', null, null, 'Linaje de Campeones', null, 'WpNUQo-nLVU', 'VoiceOver Works', '4:19', 8),
 ('dia-2017-s10', 'dia-2017', 'otra', null, null, 'Linaje de Campeón', 'Jhoan Sosa y Noelia Medrano', 'cllv9TXmcWc', 'Addiel Peña Rodríguez', '3:36', 9),
 ('acd-2022-s11', 'acd-2022', 'oficial', null, null, 'Generación Z', null, 'cpGWhX7HrvM', 'Jóvenes ACD', '2:53', 10),
 ('acd-2022-s12', 'acd-2022', 'zona', 'Zona 5', null, 'Generación Z (Z5)', null, '3Oced1QRMUQ', 'Conqui Music', '3:31', 11),
 ('acd-2022-s13', 'acd-2022', 'zona', 'Zona 9', null, 'Generación Z (Z9)', null, 'Rfh9gh80J0U', 'Iglesia Adventista Central Satélite', '3:25', 12),
 ('acd-2023-s14', 'acd-2023', 'oficial', null, null, 'Conquistando el Santuario', 'Wenner Bello', '5t-3td11-oA', 'Wenner Bello Music', '3:27', 13),
 ('acd-2023-s15', 'acd-2023', 'zona', 'Todas las zonas', null, 'Canciones de zona (recopilación)', null, 'WLhAujaZbP4', 'Charlie Almánzar', '33:12', 14),
 ('acd-2023-gm-s16', 'acd-2023-gm', 'oficial', null, null, 'Yom Kippur', null, 'fz1GkXVvBdI', 'YMA studio', '3:16', 15),
 ('adn-2023-gm-s17', 'adn-2023-gm', 'oficial', null, null, 'Yom Kippur', null, 'fz1GkXVvBdI', 'YMA studio', '3:16', 16),
 ('acd-2024-av-s18', 'acd-2024-av', 'oficial', null, null, 'Una Aventura x3', null, 'gktMdsV5PeA', 'YMA studio', '2:26', 17),
 ('acd-2026-cq-s19', 'acd-2026-cq', 'oficial', null, null, 'La Última Conquista', null, 'y23G3-EfX4M', 'Jóvenes ACD', '3:29', 18),
 ('acd-2026-cq-s20', 'acd-2026-cq', 'otra', null, null, 'La Última Conquista (video oficial)', 'Wenner Bello', 'bT5SuCELx-M', 'Wenner Bello Music', '3:45', 19),
 ('acd-2026-gm-s21', 'acd-2026-gm', 'oficial', null, null, 'Vencedores', null, 'NllXaIcfYQ0', 'Jóvenes ACD', '3:03', 20),
 ('adose-2018-cq-s22', 'adose-2018-cq', 'oficial', null, null, 'Coraje de Conquistador', null, 'g0JC8AG_ncU', null, null, 21),
 ('adose-2018-cq-s23', 'adose-2018-cq', 'zona', 'Zona 1', null, 'Coraje de Conquistador (Z1)', null, 'hNT1_-oxbAc', null, null, 22),
 ('adose-2018-cq-s24', 'adose-2018-cq', 'zona', 'Zona 2', null, 'Coraje de Conquistador (Z2)', null, 'NdzxnRY6muU', null, null, 23),
 ('adose-2018-cq-s25', 'adose-2018-cq', 'zona', 'Zona 3', null, 'Heme aquí', null, 'FCUjQc3FvH0', 'Heber', '4:24', 24),
 ('adose-2018-cq-s26', 'adose-2018-cq', 'zona', 'Zona 5', null, 'Coraje de Conquistador (Z5)', null, 'pTpmDsCu56M', null, null, 25),
 ('adose-2018-cq-s27', 'adose-2018-cq', 'zona', 'Zona 6', null, 'Coraje de Conquistador (Z6)', null, 'P6Hjm1tO7qM', null, null, 26),
 ('adose-2019-bi-s28', 'adose-2019-bi', 'oficial', null, null, 'Aventuras y Conquistas', 'Nelson Curet', 'qFggCYheM6c', 'Nelson Curet', '2:45', 27),
 ('adose-2022-av-s29', 'adose-2022-av', 'oficial', null, null, 'Por Amor a Jesús', 'Nelson Curet', 'DBIkaGt-cUY', 'Nelson Curet', '3:07', 28),
 ('adose-2022-av-s30', 'adose-2022-av', 'zona', 'Zona 2', null, 'Por Amor a Jesús (Z2)', 'Anghilda', 'vk-gEsyj-vI', 'Anghilda', '3:09', 29),
 ('adose-2022-av-s31', 'adose-2022-av', 'zona', 'Zona 3', null, 'Por Amor a Jesús (Z3)', null, 'vbdVK8ejFwc', 'YMA studio', '3:25', 30),
 ('adose-2022-av-s32', 'adose-2022-av', 'zona', 'Zona 5', null, 'Canción Z5', null, 'HYzAJwDiBnY', 'VAMO'' HABLA''', '3:51', 31),
 ('adose-2022-av-s33', 'adose-2022-av', 'zona', 'Zona 6 Caleta', null, 'Evento de canto Z6 Caleta (en vivo)', null, 'zWryi23c5Fo', 'Robinson Ortiz - Conéctate y Predica', '3:29', 32),
 ('adose-2022-cq-s34', 'adose-2022-cq', 'oficial', null, null, 'Sueños Conquistados', null, 'r53GhKGSLm8', 'Robinson Ortiz - Conéctate y Predica', '3:26', 33),
 ('adose-2022-cq-s35', 'adose-2022-cq', 'otra', null, null, 'Sueños Conquistados', 'Wenner Bello', 'AORaItkJk5Y', 'Wenner Bello Music', '3:10', 34),
 ('adose-2022-cq-s36', 'adose-2022-cq', 'zona', 'Zona 5', null, 'Sueños Conquistados (Z5)', null, 'LBGDwU7eATw', 'VAMO'' HABLA''', '4:11', 35),
 ('adose-2022-gm-s37', 'adose-2022-gm', 'zona', 'Zona 7', null, 'La Perfección', null, 'M94SwWO54QE', 'ADOSE Zona 7', '3:38', 36),
 ('adose-2023-cq-s38', 'adose-2023-cq', 'oficial', null, null, 'Josías: Restauración Siglo XXI', null, 'ymkH9JMUE6c', 'Conquistadores JA', '3:07', 37),
 ('adose-2023-cq-s39', 'adose-2023-cq', 'zona', 'Zona 1', null, 'Josías (Z1)', null, 'fWUPT-50Y0g', 'Clubes Jeday', '3:18', 38),
 ('adose-2023-cq-s40', 'adose-2023-cq', 'zona', 'Zona 2', null, 'Josías (Z2)', null, 'GNF74isPtDc', 'Robinson Ortiz - Conéctate y Predica', '3:51', 39),
 ('adose-2023-cq-s41', 'adose-2023-cq', 'zona', 'Zona 3', null, 'Josías (Z3)', null, 'pZLnLnHM6SM', 'Robinson Ortiz - Conéctate y Predica', '3:49', 40),
 ('adose-2023-cq-s42', 'adose-2023-cq', 'zona', 'Zona 5', null, 'Soy un embajador', null, 'BxxKnflKGDw', 'VAMO'' HABLA''', '3:30', 41),
 ('adose-2023-gm-s43', 'adose-2023-gm', 'oficial', null, null, 'Inalterable', null, 'PvlmSW8LLEk', 'VAMO'' HABLA''', '3:50', 42),
 ('adose-2023-gm-s44', 'adose-2023-gm', 'zona', 'Zona Central', null, 'Inalterable (Z Central)', null, 'uI0wSjVde2U', 'Soris García', '4:35', 43),
 ('adose-2023-gm-s45', 'adose-2023-gm', 'zona', 'Zona 7', null, 'Inalterable (Z7)', null, 'gNQVRReqfK0', 'VAMO'' HABLA''', '3:55', 44),
 ('adose-2024-av-s46', 'adose-2024-av', 'oficial', null, null, 'Puros de Corazón', null, '4EBXHWIVV4M', 'SG Media Highlights', '2:51', 45),
 ('adose-2024-cq-s47', 'adose-2024-cq', 'oficial', null, null, 'Domadores de Bestias', null, '0mnsCfNIxlQ', 'SG Media Highlights', '3:26', 46),
 ('adose-2024-cq-s48', 'adose-2024-cq', 'zona', 'Zona Central', null, 'Domadores de Bestias (Z Central)', null, 'TUqll6vaCIc', 'Soris García', '4:52', 47),
 ('adose-2026-bicamporee-s49', 'adose-2026-bicamporee', 'oficial', null, null, 'Lealtad', 'Nelson Curet', 'tbO9uM1r4Uo', 'Nelson Curet', '3:07', 48),
 ('adose-2026-bicamporee-s50', 'adose-2026-bicamporee', 'zona', 'Zona 1', null, 'Lealtad (Z1)', null, 'kA4mSJWwRKs', 'Prototipo ADOSE', '4:51', 49),
 ('adose-2026-bicamporee-s51', 'adose-2026-bicamporee', 'zona', 'Zona 2 Central', null, 'Lealtad (Z2 Central)', 'Anghilda', 'f6B0_-346kw', 'Anghilda', '3:05', 50),
 ('adose-2026-bicamporee-s52', 'adose-2026-bicamporee', 'zona', 'Zona IV Sabana Perdida', null, 'Evento de canto Z4 SP (en vivo)', null, 'oWTw-kTZh0Y', 'Robinson Ortiz - Conéctate y Predica', '4:16', 51),
 ('adose-2026-bicamporee-s53', 'adose-2026-bicamporee', 'zona', 'Zona 5', null, 'Mi Voltaje', null, '2fJPbDYFTDQ', 'Zona 5 Coalición', '4:44', 52),
 ('adose-2026-bicamporee-s54', 'adose-2026-bicamporee', 'zona', 'Zona 6 Imperial', null, 'Lealtad (Z6 Imperial)', null, 'l01PC5eqlgA', 'Z6 Imperial', '4:33', 53),
 ('adose-2026-bicamporee-s55', 'adose-2026-bicamporee', 'zona', 'Zona 6 Frailes', null, 'Lealtad (Z6 Frailes)', null, 'j6gFrClaj2s', 'La Excelencia Zona 6 Frailes', '4:01', 54),
 ('adose-2026-bicamporee-s56', 'adose-2026-bicamporee', 'zona', 'Zona 7', null, 'Lealtad (Z7)', null, '9UhbYUVmcmk', 'Zona 7 La Perfección', '4:15', 55),
 ('adose-2026-gm-s57', 'adose-2026-gm', 'oficial', null, null, 'Blindados', null, 'eyurTedeawE', 'Jóvenes Sureste', '4:14', 56),
 ('adose-2026-gm-s58', 'adose-2026-gm', 'zona', 'Zona 3', null, 'Canción Zona 3', null, '9ftB8XDBYXM', 'Yo Mismo The Show', '3:33', 57),
 ('adose-2026-gm-s59', 'adose-2026-gm', 'zona', 'Zona 5', null, 'Clama', null, '31bJcaiUVLc', 'Zona 5 Coalición', '4:07', 58),
 ('adose-2026-gm-s60', 'adose-2026-gm', 'zona', 'Zona 6 Imperial', null, 'Canción Zona 6 Imperial', null, 'TKlWGYyhSL0', 'Z6 Imperial', '4:38', 59),
 ('adn-2019-s61', 'adn-2019', 'oficial', null, null, 'Explorando nuestras raíces', null, 'T_XfCFPhaZg', 'Conquistadores JA', '3:41', 60),
 ('adn-2023-cq-s62', 'adn-2023-cq', 'oficial', null, null, 'Josías: Restauración Siglo XXI', null, 'ymkH9JMUE6c', 'Conquistadores JA', '3:07', 61),
 ('adn-2023-cq-s63', 'adn-2023-cq', 'zona', 'Zona 3', null, 'Restauración', null, 'r5KX8NQq2oM', 'Addiel Peña Rodríguez', '4:21', 62),
 ('adn-2026-bicamporee-s64', 'adn-2026-bicamporee', 'oficial', null, null, 'Legado', 'Jhoan Sosa ft. Alondra Arthur y Nathali Vargas', 'ONSE9wQDInQ', 'Jhoan Sosa y Jóvenes ADN', '3:37', 63),
 ('adn-2026-av-s65', 'adn-2026-av', 'oficial', null, null, 'Aventuras con Daniel', 'Addiel Peña Rodríguez y Jhoan Sosa', 'J1LC7Ozf_Xc', 'Addiel Peña Rodríguez', '4:14', 64),
 ('adne-2024-av-s66', 'adne-2024-av', 'oficial', null, null, 'Mi Superhéroe', 'Yoel Rodríguez', 'Akaema6XUVk', 'Yoel Rodríguez', '2:56', 65),
 ('adne-2024-av-s67', 'adne-2024-av', 'zona', 'Zona 1', null, 'Canción oficial Zona 1', null, 'yuwhYT5Xb4c', 'Salvados', '2:52', 66),
 ('adne-2025-av-s68', 'adne-2025-av', 'oficial', null, null, 'Embajadores de Jesús', 'Gabriel González', '8LUEkuZH3pw', 'Gabriel González', '3:38', 67),
 ('adne-2026-av-s69', 'adne-2026-av', 'oficial', null, null, 'Aventura de Oración', null, 'Tz5qGtHocdo', 'Team Camporee', '2:58', 68),
 ('ade-2022-av-s70', 'ade-2022-av', 'oficial', null, null, 'Escogidos, Pequeñas Luces', null, 'ftW3y4owE98', 'Jóvenes ADE', '2:39', 69),
 ('ade-2023-cq-s71', 'ade-2023-cq', 'oficial', null, null, 'Llenos de su Espíritu', null, '3Ae5DLn7Jmw', 'Jóvenes ADE', '3:13', 70),
 ('ade-2025-av-s72', 'ade-2025-av', 'oficial', null, null, 'Un viaje de fe', null, 'PppZb1iHvwQ', 'Jóvenes ADE', '2:44', 71)
on conflict (id) do update set camporee_id = excluded.camporee_id, kind = excluded.kind, zone_label = excluded.zone_label, association_id = excluded.association_id, title = excluded.title, artists = excluded.artists, youtube_id = excluded.youtube_id, channel = excluded.channel, duration = excluded.duration, sort = excluded.sort;

insert into public.honor_masters (id, name, english, category, required_count, rule, mandatory, groups, sort) values
 ('m-acuatica', 'Maestría Acuática', 'Aquatic Master Award', 'Recreación', 7, 'Obtener 7 de las especialidades de la lista (actividades acuáticas). Seguridad básica en el agua, Natación I y Natación I - Avanzado no cuentan.', '[]'::jsonb, '[{"label": null, "min": 7, "honor_ids": ["recreacion-buceo", "recreacion-buceo-con-escafandra-i", "recreacion-buceo-con-escafandra-ii", "recreacion-canotaje-i", "recreacion-salto-desde-trampolin", "recreacion-esqui-acuatico-i", "recreacion-kayak", "recreacion-botes-a-motor", "recreacion-natacion-ii", "recreacion-natacion-iii", "recreacion-natacion-iii-avanzado", "recreacion-navegacion", "recreacion-navegacion-a-vela", "recreacion-remo", "recreacion-surf-a-vela"]}]'::jsonb, 0),
 ('m-en-adra', 'Maestría en ADRA', 'ADRA Master Award', 'ADRA', 7, 'Obtener al menos 6 especialidades de la categoría ADRA y al menos 1 de la lista complementaria. No disponible en la División Norteamericana.', '[]'::jsonb, '[{"label": null, "min": 6, "honor_ids": ["adra-alfabetizacion", "adra-alivio-del-hambre", "adra-asistencia-comunitaria", "adra-desarrollo-comunitario", "adra-reasentamiento-de-refugiados", "adra-resolucion-de-conflictos", "adra-respuesta-a-desastres-i", "adra-respuesta-a-desastres-ii", "adra-servicio-comunitario"]}, {"label": null, "min": 1, "honor_ids": ["crecimiento--apreciacion-de-la-diversidad-cultural", "artes-manual-herencia-cultural", "crecimiento--estudio-de-lenguas-idiomas", "crecimiento--temperancia", "crecimiento--testificacion-de-menores"]}]'::jsonb, 1),
 ('m-en-agricultura', 'Maestría en Agricultura', 'Farming Master Award', 'Industrias al aire libre', 7, 'Obtener 7 especialidades cualesquiera de la categoría Industrias al aire libre (Actividades agropecuarias).', '[]'::jsonb, '[{"label": null, "min": 7, "honor_ids": ["industrias-a-agricultura", "industrias-a-agricultura-de-subsistencia", "industrias-a-apicultura", "industrias-a-cria-de-aves-de-corral", "industrias-a-cria-de-caballos", "industrias-a-cria-de-cabras", "industrias-a-cria-de-ovejas", "industrias-a-cria-de-palomas", "industrias-a-cultivo-de-frutas", "industrias-a-cultivo-de-frutas-pequenas", "industrias-a-cultura-floral", "industrias-a-ganaderia", "industrias-a-ganaderia-lechera", "industrias-a-hidroponia-y-acuaponia", "industrias-a-hidroponia-y-acuaponia-avanzado", "industrias-a-jardineria", "industrias-a-paisajismo", "industrias-a-pesca"]}]'::jsonb, 2),
 ('m-en-artes-domesticas', 'Maestría en Artes domésticas', 'Homemaking Master Award', 'Artes domésticas', 7, 'Obtener 7 especialidades cualesquiera de la categoría Artes domésticas.', '[]'::jsonb, '[{"label": null, "min": 7, "honor_ids": ["artes-domest-acolchado", "artes-domest-alimentos-congelados", "artes-domest-arte-culinario-i", "artes-domest-arte-culinario-ii", "artes-domest-chocolate", "artes-domest-conservacion-de-alimentos", "artes-domest-corte-y-confeccion-i", "artes-domest-corte-y-confeccion-ii", "artes-domest-costura-basica", "artes-domest-deshidratacion-de-alimentos", "artes-domest-economia-domestica", "artes-domest-elaboracion-de-pizzas", "artes-domest-elaboracion-de-pizzas-dsa", "artes-domest-fabricacion-de-tapetes", "artes-domest-lavanderia", "artes-domest-mantenimiento-del-hogar", "artes-domest-nutricion-i", "artes-domest-nutricion-ii", "artes-domest-panaderia", "artes-domest-preparacion-de-comidas-culturales", "artes-domest-presupuesto-familiar", "artes-domest-presupuesto-familiar-dsa", "artes-domest-sastreria", "artes-domest-vestidos-de-tapa"]}]'::jsonb, 3),
 ('m-en-artesania', 'Maestría en Artesanía', 'Artisan Master Award', 'Artes, manualidades y pasatiempos', 7, 'Obtener 7 especialidades cualesquiera de la categoría Artes, manualidades y pasatiempos.', '[]'::jsonb, '[{"label": null, "min": 7, "honor_ids": ["artes-manual-adinkra", "artes-manual-aeromodelismo", "artes-manual-alfareria", "artes-manual-amigurumi", "artes-manual-arte-callejero", "artes-manual-arte-de-envolver-regalos", "artes-manual-arte-digital", "artes-manual-arte-en-bambu", "artes-manual-arte-en-cuero-i-marroquineria-i", "artes-manual-arte-en-cuero-ii-marroquineria-ii", "artes-manual-arte-en-fieltro-trabajos-en-fieltro", "artes-manual-arte-en-hilo", "artes-manual-arte-en-jabon-i-trabajos-en-jabon-i", "artes-manual-arte-en-jabon-ii-trabajos-en-jabon-ii", "artes-manual-arte-en-masa-de-pan", "artes-manual-arte-en-metal-trabajos-en-metal", "artes-manual-arte-en-plastico", "artes-manual-arte-en-telar-trabajos-en-telar", "artes-manual-arte-en-vidrio-trabajos-en-vidrio", "artes-manual-artesania", "artes-manual-automodelismo", "artes-manual-azulejos-de-mosaico", "artes-manual-album-de-recortes-i", "artes-manual-album-de-recortes-ii", "artes-manual-bordado-en-punto-de-cruz", "artes-manual-bordados", "artes-manual-carrera-de-carritos-de-madera-i", "artes-manual-carrera-de-carritos-de-madera-ii", "artes-manual-ceramica", "artes-manual-cesteria", "artes-manual-cinta-americana", "artes-manual-construcciones-con-legos", "artes-manual-construcciones-nativas", "artes-manual-crochet-i", "artes-manual-crochet-ii", "artes-manual-cultura-taina", "artes-manual-decoracion", "artes-manual-decoracion-con-flores-ornamentacion-floral", "artes-manual-decoracion-de-pasteles", "artes-manual-decoupage", "artes-manual-derbi-de-automodelos-de-pino", "artes-manual-derbi-de-automodelos-de-pino-avanzado", "artes-manual-dibujo-i", "artes-manual-dibujo-ii", "artes-manual-diseno-vectorial", "artes-manual-e-v-a-etilvinilacetato", "artes-manual-escultura", "artes-manual-esmaltado-en-cobre-i", "artes-manual-esmaltado-en-cobre-ii", "artes-manual-estampado-con-molde", "artes-manual-fabricacion-de-tarjetas", "artes-manual-fabricacion-de-velas", "artes-manual-falda-escocesa-i", "artes-manual-falda-escocesa-ii", "artes-manual-faros-i", "artes-manual-faros-ii", "artes-manual-filatelia-i", "artes-manual-filatelia-ii", "artes-manual-filigrana-en-papel-i", "artes-manual-filigrana-en-papel-ii", "artes-manual-flores-fuxico", "artes-manual-fotografia", "artes-manual-fotografia-digital", "artes-manual-gaita-i", "artes-manual-gaita-ii", "artes-manual-genealogia-i", "artes-manual-genealogia-ii", "artes-manual-globoflexia", "artes-manual-globos-aerostaticos", "artes-manual-grabado-en-vidrio", "artes-manual-guitarra-dsa", "artes-manual-guitarras-i", "artes-manual-guitarras-ii", "artes-manual-herencia-cultural", "artes-manual-hilado", "artes-manual-historietas-animadas", "artes-manual-indumentaria-de-cuello", "artes-manual-intercambio-de-pines-i", "artes-manual-intercambio-de-pines-ii", "artes-manual-kanzashi", "artes-manual-laminado", "artes-manual-letreros-y-carteles", "artes-manual-lettering-rotulacion-artistica", "artes-manual-macrame", "artes-manual-maquina-de-bolas-great-ball-contraption", "artes-manual-maquina-de-bolas-great-ball-contraption-avanzado", "artes-manual-modelado-de-papel", "artes-manual-modelado-en-yeso", "artes-manual-modelismo-de-cohetes-i", "artes-manual-modelismo-de-cohetes-ii", "artes-manual-modelismo-ferroviario", "artes-manual-modelismo-nautico", "artes-manual-musica-principiantes", "artes-manual-musica-i", "artes-manual-musica-ii", "artes-manual-numismatica-i", "artes-manual-numismatica-ii", "artes-manual-origami-i", "artes-manual-origami-ii", "artes-manual-papel-mache", "artes-manual-pintura-decorativa", "artes-manual-pintura-en-tela", "artes-manual-pintura-en-vidrio", "artes-manual-pintura-i", "artes-manual-pintura-ii", "artes-manual-pirograbado", "artes-manual-plastic-canvas", "artes-manual-plastic-canvas-ii", "artes-manual-plastimodelismo", "artes-manual-poesia-y-composicion", "artes-manual-presas-y-diques", "artes-manual-puentes", "artes-manual-raku", "artes-manual-regata-de-botes-de-juguete-i", "artes-manual-regata-de-botes-de-juguete-ii", "artes-manual-serigrafia-i", "artes-manual-serigrafia-ii", "artes-manual-tallado-en-madera", "artes-manual-tallado-en-piedra", "artes-manual-tapiceria", "artes-manual-tarjetas-postales-i", "artes-manual-tarjetas-postales-ii", "artes-manual-tejados", "artes-manual-tejido-i", "artes-manual-tejido-ii", "artes-manual-tie-dye", "artes-manual-tie-dye-ii", "artes-manual-trabajos-en-madera", "artes-manual-tradicion-aborigen", "artes-manual-tradicion-africana", "artes-manual-tradicion-maori", "artes-manual-tradicion-nativo-americana-i", "artes-manual-tradicion-nativo-americana-ii", "artes-manual-trenzado-i", "artes-manual-trenzado-ii", "artes-manual-zamponas-i", "artes-manual-zamponas-ii"]}]'::jsonb, 4),
 ('m-en-conservacion', 'Maestría en Conservación', 'Conservation Master Award', 'Naturaleza', 7, 'Obtener 7 especialidades de la lista (flora, biomas y medio ambiente).', '[]'::jsonb, '[{"label": null, "min": 7, "honor_ids": ["naturaleza-arena", "naturaleza-combustibles-alternativos-i", "naturaleza-combustibles-alternativos-ii", "naturaleza-conservacion-ambiental", "naturaleza-dunas-i", "naturaleza-dunas-ii", "naturaleza-ecologia-i", "naturaleza-ecologia-ii", "naturaleza-energia-renovable", "naturaleza-animales-en-peligro-de-extincion", "naturaleza-fosiles", "naturaleza-geologia-i", "naturaleza-geologia-ii", "naturaleza-rocas-y-minerales-i", "naturaleza-rocas-y-minerales-ii", "naturaleza-montanas", "naturaleza-cienagas-y-pantanos-i", "naturaleza-cienagas-y-pantanos-ii", "naturaleza-reciclaje", "naturaleza-reciclaje-ii", "naturaleza-rios-y-arroyos-i", "naturaleza-rios-y-arroyos-ii", "vocacionales-silvicultura-i", "vocacionales-silvicultura-ii", "naturaleza-taiga-i", "naturaleza-taiga-ii"]}]'::jsonb, 5),
 ('m-en-crecimiento-espiritual-y-ministerios', 'Maestría en Crecimiento espiritual y ministerios', 'Spiritual Growth and Ministries Master Award', 'Crecimiento espiritual, superación y herencia', 7, 'Obtener 3 especialidades del grupo Crecimiento espiritual y 4 del grupo Ministerios (7 en total).', '[]'::jsonb, '[{"label": "Crecimiento espiritual", "min": 3, "honor_ids": ["crecimiento--aventurero-para-cristo-i", "crecimiento--aventurero-para-cristo-avanzado", "crecimiento--biblia-viva-memorizar-la-biblia", "crecimiento--marcar-biblias-i", "crecimiento--marcar-biblias-ii", "crecimiento--pacificador-i", "crecimiento--pacificador-ii", "crecimiento--vida-de-oracion-i", "crecimiento--santuario", "vocacionales-administracion"]}, {"label": "Ministerios", "min": 4, "honor_ids": ["vocacionales-arte-cristiano-de-vender", "crecimiento--arte-cristiano-de-predicar-i", "crecimiento--arte-cristiano-de-predicar-ii", "crecimiento--colportaje", "crecimiento--drama-cristiano", "salud-y-cien-enfermeria-casera", "vocacionales-ensenanza", "vocacionales-evangelismo-biblico", "crecimiento--evangelismo-personal", "crecimiento--lengua-de-senas-i", "crecimiento--lengua-de-senas-ii", "crecimiento--narracion-de-historias-cristianas", "crecimiento--predicador-i", "crecimiento--testificacion-de-menores", "crecimiento--titeres-i"]}]'::jsonb, 6),
 ('m-en-deportes', 'Maestría en Deportes', 'Sportsman Master Award', 'Recreación', 7, 'Obtener 7 especialidades de la lista (deportes de competencia).', '[]'::jsonb, '[{"label": null, "min": 7, "honor_ids": ["recreacion-baloncesto", "recreacion-ciclismo-i", "recreacion-ciclismo-ii", "recreacion-aptitud-fisica", "recreacion-esqui-alpino", "recreacion-futbol", "recreacion-futbol-bandera", "recreacion-acrobacia-y-equilibrio-i", "recreacion-golf", "recreacion-atletismo-pista-y-campo", "recreacion-softbol", "recreacion-tenis", "recreacion-tiro-con-arco-i", "recreacion-triatlon-i", "recreacion-ultimate-i", "recreacion-voleibol"]}]'::jsonb, 7),
 ('m-en-familia-origenes-y-herencia', 'Maestría en Familia, orígenes y herencia', 'Family, Origins and Heritage Master Award', 'Crecimiento espiritual, superación y herencia', 7, 'Obtener las 2 especialidades obligatorias y al menos 5 de la lista (7 en total). Cada División puede sustituir una especialidad de herencia propia.', '["crecimiento--herencia-de-los-pioneros-adventistas", "crecimiento--mensajera-del-senor"]'::jsonb, '[{"label": null, "min": 2, "honor_ids": ["crecimiento--herencia-de-los-pioneros-adventistas", "crecimiento--mensajera-del-senor"]}, {"label": null, "min": 5, "honor_ids": ["crecimiento--arqueologia-biblica", "crecimiento--banderas", "crecimiento--banderas-ii", "crecimiento--ciudadania-cristiana-civismo-cristiano", "crecimiento--creacionismo-i", "crecimiento--creacionismo-ii", "crecimiento--escatologia", "artes-manual-genealogia-i", "crecimiento--estudio-de-lenguas-idiomas", "crecimiento--mejoramiento-de-la-comunidad", "crecimiento--apreciacion-de-la-diversidad-cultural", "crecimiento--vida-familiar"]}]'::jsonb, 8),
 ('m-en-naturaleza', 'Maestría en Naturaleza', 'Naturalist Master Award', 'Naturaleza', 7, 'Obtener al menos 4 especialidades de flora, al menos 2 de fauna y al menos 1 de fauna doméstica (7 en total).', '[]'::jsonb, '[{"label": "Flora", "min": 4, "honor_ids": ["naturaleza-arboles-i", "naturaleza-arbustos", "naturaleza-cactus-i", "naturaleza-cactus-ii", "naturaleza-cascadas", "naturaleza-climatologia-i", "naturaleza-estrellas-i-cosmografia", "naturaleza-helechos", "naturaleza-hongos", "naturaleza-meteoritos", "naturaleza-conchas-i-moluscos", "naturaleza-orquideas-i", "naturaleza-palmeras", "naturaleza-plantas-caseras", "naturaleza-semillas-i", "naturaleza-semillas-ii", "naturaleza-sol-de-medianoche", "naturaleza-acacias"]}, {"label": "Fauna", "min": 2, "honor_ids": ["naturaleza-anfibios", "naturaleza-antilopes-i", "naturaleza-aranas-aracnidos", "naturaleza-aves-i", "naturaleza-aves-ii", "naturaleza-dinosaurios", "naturaleza-insectos-i", "naturaleza-insectos-ii", "naturaleza-lombrices-i", "naturaleza-mariposas-y-polillas", "naturaleza-marsupiales", "naturaleza-murcielagos-i", "naturaleza-murcielagos-ii", "naturaleza-libelulas-i", "naturaleza-libelulas-ii", "naturaleza-tiburones", "naturaleza-vida-microscopica"]}, {"label": "Fauna doméstica", "min": 1, "honor_ids": ["naturaleza-aves-como-mascotas", "naturaleza-aves-domesticas", "naturaleza-gatos-i", "naturaleza-mamiferos-pequenos-como-mascotas", "naturaleza-peces", "naturaleza-perros"]}]'::jsonb, 9),
 ('m-en-recreacion', 'Maestría en Recreación', 'Recreation Master Award', 'Recreación', 7, 'Obtener 7 especialidades de la lista (actividades al aire libre no competitivas, no acuáticas ni de campamento).', '[]'::jsonb, '[{"label": null, "min": 7, "honor_ids": ["recreacion-papalotes", "recreacion-aptitud-fisica", "recreacion-ejercicios-y-marchas-i", "recreacion-equitacion-i", "recreacion-escalada-i", "recreacion-espeleologia-i", "recreacion-esqui-de-fondo", "recreacion-caminata-con-mochila-excursionismo", "recreacion-geocaching-i", "recreacion-geocaching-geologico-i", "recreacion-letterboxing-i", "recreacion-liderazgo-al-aire-libre-i", "recreacion-monociclo", "recreacion-nudos-i", "recreacion-orientacion", "recreacion-prospeccion-de-oro-i", "recreacion-paseo-a-pie-i", "recreacion-paseo-a-pie-ii", "recreacion-raquetas-de-nieve-i", "recreacion-raquetas-de-nieve-ii", "recreacion-tambores-y-percusion-i"]}]'::jsonb, 10),
 ('m-en-salud-y-ciencia', 'Maestría en Salud y ciencia', 'Health Master Award', 'Salud y ciencias', 7, 'Obtener 3 especialidades del primer grupo (salud), 2 del segundo (primeros auxilios/rescate) y 2 del tercero (ciencia): 7 en total.', '[]'::jsonb, '[{"label": "Salud", "min": 3, "honor_ids": ["salud-y-cien-cerebro-y-conducta", "salud-y-cien-cuidado-de-ninos", "salud-y-cien-digestion", "salud-y-cien-enfermeria-casera", "salud-y-cien-huesos-musculos-y-articulaciones", "salud-y-cien-salud-y-curacion", "salud-y-cien-sangre-y-defensas-del-cuerpo"]}, {"label": "Primeros auxilios y rescate", "min": 2, "honor_ids": ["salud-y-cien-alerta-roja", "salud-y-cien-primeros-auxilios-i", "salud-y-cien-primeros-auxilios-ii", "salud-y-cien-primeros-auxilios-iii", "salud-y-cien-rcp-reanimacion-cardiopulmonar", "salud-y-cien-rescate-basico"]}, {"label": "Ciencia", "min": 2, "honor_ids": ["salud-y-cien-fisica", "salud-y-cien-quimica", "naturaleza-vida-microscopica", "salud-y-cien-virus", "salud-y-cien-optica"]}]'::jsonb, 11),
 ('m-en-tecnologia-moderna', 'Maestría en Tecnología moderna', 'Modern Technology Master Award', 'Vocacionales', 7, 'Obtener 7 especialidades de la lista (tecnología).', '[]'::jsonb, '[{"label": null, "min": 7, "honor_ids": ["vocacionales-inteligencia-artificial", "vocacionales-computadoras-i", "vocacionales-computadoras-ii", "vocacionales-ingenieria", "vocacionales-internet-i", "vocacionales-internet-ii", "vocacionales-redes-sociales", "vocacionales-procesar-texto", "vocacionales-video"]}]'::jsonb, 12),
 ('m-en-testificacion', 'Maestría en Testificación', 'Witnessing Master Award', 'Crecimiento espiritual, superación y herencia', 7, 'Obtener 7 especialidades cualesquiera de la categoría Crecimiento espiritual, superación y herencia. (Retirada en la DNA, reemplazada por Crecimiento espiritual y ministerios + Familia, orígenes y herencia; sigue publicada en el manual de Mundo J.A para la DIA.)', '[]'::jsonb, '[{"label": null, "min": 7, "honor_ids": ["crecimiento--01-las-sagradas-escrituras", "crecimiento--02-la-trinidad", "crecimiento--03-dios-el-padre", "crecimiento--04-dios-el-hijo-jesucristo", "crecimiento--05-dios-el-espiritu-santo", "crecimiento--06-la-creacion", "crecimiento--07-la-naturaleza-humana", "crecimiento--08-el-gran-conflicto", "crecimiento--09-vida-muerte-y-resurreccion-de-cristo", "crecimiento--10-la-experiencia-de-la-salvacion", "crecimiento--11-crecer-en-cristo", "crecimiento--12-la-iglesia", "crecimiento--13-el-remanente-y-su-mision", "crecimiento--14-la-unidad-en-el-cuerpo-de-cristo", "crecimiento--15-el-bautismo", "crecimiento--16-la-cena-del-senor-santa-cena", "crecimiento--17-dones-y-ministerios-espirituales", "crecimiento--18-el-don-de-profecia", "crecimiento--19-la-ley-de-dios", "crecimiento--20-el-sabado", "crecimiento--21-la-mayordomia", "crecimiento--22-la-conducta-cristiana", "crecimiento--23-el-matrimonio-y-la-familia", "crecimiento--24-el-ministerio-de-cristo-en-el-santuario-celestial", "crecimiento--25-la-segunda-venida-de-cristo", "crecimiento--26-la-muerte-y-la-resurreccion", "crecimiento--27-el-milenio-y-el-fin-del-pecado", "crecimiento--28-la-tierra-nueva", "crecimiento--adoracion-cristiana", "crecimiento--alabanza-y-adoracion", "crecimiento--apocalipsis", "crecimiento--apreciacion-de-la-diversidad-cultural", "crecimiento--aprecio-del-sabado", "crecimiento--arqueologia-biblica", "crecimiento--arte-cristiano-de-predicar-i", "crecimiento--arte-cristiano-de-predicar-ii", "crecimiento--asistencia-a-los-refugiados", "crecimiento--audio-y-sonido-i", "crecimiento--audio-y-sonido-ii", "crecimiento--aventurero-para-cristo-avanzado", "crecimiento--aventurero-para-cristo-i", "crecimiento--banderas", "crecimiento--banderas-ii", "crecimiento--biblia-viva-memorizar-la-biblia", "crecimiento--braile", "crecimiento--buena-conducta-escolar", "crecimiento--ceremonias", "crecimiento--ciudadania-cristiana-civismo-cristiano", "crecimiento--colportaje", "crecimiento--creacionismo-i", "crecimiento--creacionismo-ii", "crecimiento--critica-de-medios", "crecimiento--cultura-sudamericana", "crecimiento--desarrollo-rural", "crecimiento--descubrimiento-biblico-i", "crecimiento--descubrimiento-biblico-i-avanzado", "crecimiento--descubrimiento-biblico-ii", "crecimiento--descubrimiento-biblico-ii-avanzado", "crecimiento--descubrimiento-biblico-iii", "crecimiento--descubrimiento-biblico-iii-avanzado", "crecimiento--descubrimiento-biblico-iv", "crecimiento--descubrimiento-biblico-iv-avanzado", "crecimiento--descubrimiento-biblico-v", "crecimiento--descubrimiento-biblico-v-avanzado", "crecimiento--descubrimiento-biblico-vi", "crecimiento--descubrimiento-biblico-vi-avanzado", "crecimiento--desfile-con-carros-alegoricos-i", "crecimiento--desfile-con-carros-alegoricos-ii", "crecimiento--discipulos-y-apostoles", "crecimiento--drama-cristiano", "crecimiento--educacion-inclusiva", "crecimiento--el-diluvio-de-noe", "crecimiento--escatologia", "crecimiento--espiritu-de-profecia", "crecimiento--estudio-biblico-en-grupo-pequeno-i", "crecimiento--estudio-biblico-en-grupo-pequeno-ii", "crecimiento--estudio-de-lenguas-idiomas", "crecimiento--evaluacion-comunitaria", "crecimiento--evangelismo-personal", "crecimiento--evangelismo-web-i", "crecimiento--evangelismo-web-ii", "crecimiento--formacion-de-equipos-cristianos", "crecimiento--herencia-adventista-afroamericana-en-la-dna", "crecimiento--herencia-adventista-afroamericana-en-la-dna-avanzado", "crecimiento--herencia-de-la-iglesia-adventista-i", "crecimiento--herencia-de-la-iglesia-adventista-ii", "crecimiento--herencia-de-los-pioneros-adventistas", "crecimiento--himnos", "crecimiento--historia-de-la-iasd", "crecimiento--historiador-eclesiastico", "crecimiento--idiomas-avanzado", "crecimiento--inteligencia-emocional", "crecimiento--intercesor", "crecimiento--interpretacion-biblica", "crecimiento--intervencion-en-crisis", "crecimiento--introduccion-a-la-herencia-de-los-pioneros-adventistas", "crecimiento--investigador-biblico", "crecimiento--jesus-i-su-vida", "crecimiento--jesus-ii-mi-salvador", "crecimiento--jesus-iii-sus-milagros", "crecimiento--jesus-iv-metodo-de-mision", "crecimiento--jesus-v-sus-ensenanzas", "crecimiento--jesus-vi-en-la-profecia", "crecimiento--jueces-de-israel", "crecimiento--lengua-de-senas-i", "crecimiento--lengua-de-senas-ii", "crecimiento--libro-de-daniel", "crecimiento--liderazgo-de-menores-direccion-de-menores", "crecimiento--marcar-biblias-i", "crecimiento--marcar-biblias-ii", "crecimiento--mayordomia", "crecimiento--mejoramiento-de-la-comunidad", "crecimiento--mensajera-del-senor", "crecimiento--mensajes-de-los-tres-angeles", "crecimiento--ministerio-ante-el-desastre", "crecimiento--ministerio-de-alimentacion", "crecimiento--ministerio-de-transmision-de-medios", "crecimiento--modales-cristianos", "crecimiento--mujeres-en-la-historia-adventista", "crecimiento--narracion-de-historias-cristianas", "crecimiento--pacificador-i", "crecimiento--pacificador-ii", "crecimiento--parabolas-de-jesus", "crecimiento--patriarcas-de-la-biblia", "crecimiento--patriotismo", "crecimiento--pioneros-adventistas", "crecimiento--predicador-i", "crecimiento--predicador-ii", "crecimiento--prevencion-del-acoso-i", "crecimiento--prevencion-del-acoso-ii", "crecimiento--primeros-misioneros-adventistas", "crecimiento--profetas-y-profecia-i", "crecimiento--profetas-y-profecia-ii", "crecimiento--relaciones-saludables", "crecimiento--reyes-de-israel", "crecimiento--santuario", "crecimiento--santuario-ii", "crecimiento--servicio-a-la-comunidad", "crecimiento--temperancia", "crecimiento--testificacion-de-menores", "crecimiento--titeres-i", "crecimiento--titeres-ii", "crecimiento--transformador-del-mundo-world-changer", "crecimiento--transmision-de-cultos-en-linea", "crecimiento--tutoria", "crecimiento--viajes-misioneros-al-extranjero", "crecimiento--vida-de-oracion-i", "crecimiento--vida-de-oracion-ii", "crecimiento--vida-familiar", "crecimiento--vida-misionera", "crecimiento--visitacion-cristiana"]}]'::jsonb, 13),
 ('m-en-vida-en-la-naturaleza', 'Maestría en Vida en la naturaleza', 'Wilderness Master Award', 'Recreación', 7, 'Obtener 7 especialidades de la lista (campamento y vida al aire libre).', '[]'::jsonb, '[{"label": null, "min": 7, "honor_ids": ["recreacion-arte-de-acampar-campismo", "recreacion-campamento-en-invierno", "recreacion-habilidades-de-campamento-iv-arte-de-acampar-iv", "recreacion-cocina-en-horno-holandes", "recreacion-caminata-con-mochila-excursionismo", "recreacion-fogatas-y-cocina-al-aire-libre", "recreacion-liderazgo-al-aire-libre-i", "recreacion-liderazgo-en-la-naturaleza-i", "recreacion-nudos-i", "recreacion-orientacion", "recreacion-pionerismo", "naturaleza-plantas-silvestres-comestibles", "recreacion-seguridad-en-el-campamento-i", "recreacion-paseo-a-pie-i", "recreacion-paseo-a-pie-ii", "recreacion-supervivencia-en-climas-templados", "recreacion-tiendas-de-campana", "recreacion-vida-silvestre"]}]'::jsonb, 14),
 ('m-en-zoologia', 'Maestría en Zoología', 'Zoology Master Award', 'Naturaleza', 7, 'Obtener 1 especialidad del primer grupo, 4 de fauna silvestre y 2 de fauna doméstica (7 en total).', '[]'::jsonb, '[{"label": null, "min": 1, "honor_ids": ["naturaleza-cetaceos", "naturaleza-animales-en-peligro-de-extincion", "naturaleza-mamiferos-i", "naturaleza-mamiferos-marinos"]}, {"label": "Fauna silvestre", "min": 4, "honor_ids": ["naturaleza-anfibios", "naturaleza-antilopes-i", "naturaleza-aranas-aracnidos", "naturaleza-aves-i", "naturaleza-aves-ii", "naturaleza-dinosaurios", "naturaleza-insectos-i", "naturaleza-insectos-ii", "naturaleza-lombrices-i", "naturaleza-mariposas-y-polillas", "naturaleza-marsupiales", "naturaleza-murcielagos-i", "naturaleza-murcielagos-ii", "naturaleza-libelulas-i", "naturaleza-libelulas-ii", "naturaleza-tiburones", "naturaleza-vida-microscopica"]}, {"label": "Fauna doméstica", "min": 2, "honor_ids": ["naturaleza-animales-domesticos", "naturaleza-aves-como-mascotas", "naturaleza-aves-domesticas", "naturaleza-cuidado-y-adiestramiento-de-perros", "naturaleza-gatos-i", "naturaleza-loros-y-cacatuas", "naturaleza-mamiferos-pequenos-como-mascotas", "naturaleza-peces", "naturaleza-perros", "naturaleza-reptiles-i", "naturaleza-reptiles-ii"]}]'::jsonb, 15),
 ('m-tecnica', 'Maestría Técnica', 'Technician Master Award', 'Vocacionales', 7, 'Obtener 7 especialidades cualesquiera de la categoría Vocacionales (en la DNA solo de una lista de 34).', '[]'::jsonb, '[{"label": null, "min": 7, "honor_ids": ["vocacionales-administracion", "vocacionales-agrimensura", "vocacionales-albanileria", "vocacionales-arboricultura", "vocacionales-arte-cristiano-de-vender", "vocacionales-aviadores", "vocacionales-banderas-nauticas", "vocacionales-blogs", "vocacionales-carpinteria", "vocacionales-computacion-i-basico", "vocacionales-computacion-ii-intermedio", "vocacionales-computacion-iii-regular", "vocacionales-computacion-iv-avanzado", "vocacionales-computacion-v-especializado", "vocacionales-computadoras-i", "vocacionales-computadoras-ii", "vocacionales-computadoras-y-dispositivos-moviles", "vocacionales-computadoras-y-dispositivos-moviles-avanzado", "vocacionales-comunicaciones-i", "vocacionales-comunicaciones-ii", "vocacionales-contabilidad-i", "vocacionales-contabilidad-ii", "vocacionales-codigo-de-semaforo", "vocacionales-codigo-morse", "vocacionales-criptografia", "vocacionales-criptografia-ii", "vocacionales-critica-de-medios-visuales", "vocacionales-cuidado-y-mantenimiento-de-guitarras", "vocacionales-derechos-fundamentales", "vocacionales-desarrollo-de-software", "vocacionales-detectar-el-peligro-spy-danger", "vocacionales-disenador-web-i", "vocacionales-disenador-web-ii", "vocacionales-drones", "vocacionales-ebanisteria-trabajos-en-madera", "vocacionales-electricidad", "vocacionales-electronica", "vocacionales-empapelado-de-pared", "vocacionales-encuadernacion", "vocacionales-ensamblaje-y-mantenimiento-de-computadoras", "vocacionales-ensenanza", "vocacionales-evangelismo-biblico", "vocacionales-fabricacion-de-jabon-i", "vocacionales-fabricacion-de-jabon-ii", "vocacionales-fundicion-de-peltre", "vocacionales-herreria", "vocacionales-imprenta", "vocacionales-impresion-3d", "vocacionales-informacion-programable", "vocacionales-ingenieria", "vocacionales-instalacion-de-azulejos", "vocacionales-inteligencia-artificial", "vocacionales-internet-i", "vocacionales-internet-ii", "vocacionales-interprete-de-lenguaje-gestual", "vocacionales-logistica", "vocacionales-manejo-y-mantenimiento-de-impresoras", "vocacionales-mantenimiento-de-bicicletas", "vocacionales-mecanografia", "vocacionales-mecanica-de-automoviles-i", "vocacionales-mecanica-de-automoviles-ii", "vocacionales-mercadotecnia-i", "vocacionales-mercadotecnia-ii", "vocacionales-modelado-textil", "vocacionales-motores-pequenos", "vocacionales-negocios", "vocacionales-nociones-de-economia", "vocacionales-peluqueria", "vocacionales-periodismo", "vocacionales-pintura-exterior-de-casas", "vocacionales-pintura-interior-de-casas", "vocacionales-plomeria-fontaneria", "vocacionales-preparacion-y-prevencion-de-incendios-forestales", "vocacionales-procesar-texto", "vocacionales-produccion-de-video", "vocacionales-radio-de-banda-ciudadana", "vocacionales-radioaficion-i", "vocacionales-radioaficion-ii", "vocacionales-radioelectronica", "vocacionales-redes-sociales", "vocacionales-reparacion-de-calzado-zapateria", "vocacionales-restauracion-y-conservacion-de-documentos", "vocacionales-robotica-i", "vocacionales-robotica-ii", "vocacionales-salud-y-curacion", "vocacionales-secretariado", "vocacionales-seguridad-ante-incendios", "vocacionales-seguridad-en-redes-sociales", "vocacionales-signos-senales-y-simbolos", "vocacionales-silvicultura-i", "vocacionales-silvicultura-ii", "vocacionales-soldadura", "vocacionales-soldadura-division-norteamericana", "vocacionales-taquigrafia", "vocacionales-tecnologia-movil", "vocacionales-tenedor-de-libros-bibliotecologia", "vocacionales-tecnico-de-audio", "vocacionales-torno-mecanico", "vocacionales-video", "vocacionales-video-avanzado"]}]'::jsonb, 16)
on conflict (id) do update set name = excluded.name, english = excluded.english, category = excluded.category, required_count = excluded.required_count, rule = excluded.rule, mandatory = excluded.mandatory, groups = excluded.groups, sort = excluded.sort;

insert into public.legal_documents (slug, title, version, content) values
 ('terminos', 'Términos y Condiciones', '1.0', 'Última actualización: 30 de noviembre de 2026 · Versión 1.0

Estos Términos y Condiciones regulan el uso de la aplicación CampoDex (en adelante, "la App"), una herramienta digital de apoyo para la participación en camporees y actividades de los clubes de Aventureros, Conquistadores y Guías Mayores de la Iglesia Adventista del Séptimo Día en la República Dominicana. Al crear una cuenta o usar la App, aceptas estos términos. Si no estás de acuerdo, no utilices la App.

## 1. Naturaleza del servicio
La App es un proyecto independiente en etapa inicial (versión de prueba). No es un canal oficial de la Unión Dominicana ni de ninguna asociación o misión, salvo que se indique expresamente lo contrario. La información oficial de cada evento (fechas, reglamentos, inscripciones y pagos) la publica la asociación o misión correspondiente.

## 2. Registro y cuenta
- Debes proporcionar datos reales y mantenerlos actualizados: nombre completo, correo electrónico, fecha de nacimiento, asociación, zona y club.
- Eres responsable de mantener la confidencialidad de tu contraseña y de toda actividad realizada desde tu cuenta.
- Cada persona puede tener una sola cuenta. No está permitido registrarse en nombre de otra persona sin su autorización.
- Los clubes que se agregan desde la App quedan pendientes de verificación por los líderes autorizados. Podremos corregir, unificar o eliminar clubes duplicados o incorrectos.

## 3. Menores de edad
- Los menores de 18 años solo pueden registrarse con el consentimiento de su padre, madre o tutor legal, conforme a la Ley 136-03 (Código para la Protección de los Derechos de Niños, Niñas y Adolescentes).
- Al marcar la casilla de consentimiento, el adulto responsable declara que autoriza el uso de la App y el tratamiento de los datos del menor según la Política de Privacidad.
- La App no ofrece mensajería privada entre adultos y menores.

## 4. Uso aceptable
Al usar la App te comprometes a:
- Tratar a los demás con respeto, conforme a los principios del Club y de la Iglesia.
- No publicar contenido ofensivo, violento, discriminatorio, sexual o que vulnere derechos de terceros.
- No suplantar identidades, manipular la asistencia, los códigos QR ni las puntuaciones.
- No intentar acceder sin autorización a sistemas, cuentas o datos de otros usuarios.

## 5. Credencial digital y códigos QR
La credencial y los códigos QR de la App sirven para identificarte y registrar asistencia dentro de las actividades. No sustituyen la inscripción oficial del evento ni los documentos de identidad que exija la organización.

## 6. Contenido y propiedad intelectual
El diseño, el código y los textos de la App pertenecen a sus desarrolladores. Los nombres, logotipos y marcas de la Iglesia Adventista del Séptimo Día, sus asociaciones y sus clubes pertenecen a sus respectivos titulares y se usan solo con fines de identificación. El contenido que publiques sigue siendo tuyo, pero nos autorizas a mostrarlo dentro de la App.

## 7. Disponibilidad
La App se ofrece "tal como está", sin garantía de funcionamiento ininterrumpido. Puede haber fallos, mantenimientos o cambios de funciones, sobre todo en esta etapa inicial. No somos responsables de daños derivados de interrupciones del servicio o de información publicada por terceros.

## 8. Eliminación de la cuenta
Puedes eliminar tu cuenta en cualquier momento desde Configuración → Eliminar cuenta. Tus datos personales se borran de forma permanente de nuestra base de datos. Los clubes que hayas agregado se conservan sin vincularse a tu identidad. También podremos suspender o eliminar cuentas que incumplan estos términos.

## 9. Cambios en los términos
Podremos actualizar estos términos. Cuando el cambio sea importante, te lo avisaremos dentro de la App. Si sigues usándola después del aviso, aceptas la nueva versión.

## 10. Ley aplicable
Estos términos se rigen por las leyes de la República Dominicana, incluida la Ley 172-13 sobre Protección de Datos de Carácter Personal. Cualquier controversia se someterá a los tribunales competentes de Santo Domingo.

## 11. Contacto
Para dudas sobre estos términos, escríbenos desde Configuración → Acerca de → Contacto.'),
 ('privacidad', 'Política de Privacidad', '1.0', 'Última actualización: 30 de noviembre de 2026 · Versión 1.0

En esta Política de Privacidad explicamos qué datos recoge CampoDex, para qué los usamos y qué derechos tienes. La redactamos conforme a la Ley 172-13 de la República Dominicana sobre Protección de Datos de Carácter Personal.

## 1. Datos que recogemos
- Datos de cuenta: nombre completo, correo electrónico, contraseña (guardada cifrada; nunca la vemos) y fecha de nacimiento.
- Datos organizacionales: asociación, zona, club, iglesia del club, categoría (Aventurero, Conquistador o Guía Mayor) y cargo.
- Datos de consentimiento: versión de los términos aceptados, fecha de aceptación y, si eres menor, el consentimiento de tu padre, madre o tutor.
- Datos de uso dentro de la App: asistencia, especialidades, favoritos y preferencias. En esta versión, la mayoría se guarda solo en tu dispositivo.

## 2. Para qué los usamos
- Crear y proteger tu cuenta e iniciar sesión.
- Identificarte ante tu club y ante la organización del camporee (credencial y QR).
- Mostrar información según tu asociación, zona y club.
- Calcular la categoría que te corresponde según tu edad.
- Cumplir obligaciones legales y atender tus solicitudes.

No vendemos tus datos ni los usamos para publicidad.

## 3. Con quién los compartimos
- Con los líderes autorizados de tu club o de la organización del evento, solo en lo necesario para la actividad.
- Con nuestro proveedor de base de datos y autenticación (Supabase), que procesa los datos por nuestra cuenta con medidas de seguridad estándar de la industria.
- Con las autoridades, cuando una ley lo exija.

## 4. Menores de edad
Si tienes menos de 18 años, necesitas el consentimiento de tu padre, madre o tutor para registrarte. Ese adulto puede pedir en cualquier momento acceder a tus datos, corregirlos o eliminarlos.

## 5. Conservación
Guardamos tus datos mientras tu cuenta esté activa. Si eliminas tu cuenta, tus datos personales se borran de forma permanente de la base de datos. Las copias de seguridad del proveedor pueden tardar un tiempo limitado en renovarse.

## 6. Tus derechos
Puedes acceder a tus datos, corregirlos, oponerte a su uso y pedir que los eliminemos. Puedes ejercer el derecho de eliminación tú mismo desde Configuración → Eliminar cuenta. Para lo demás, contáctanos.

## 7. Seguridad
Usamos conexiones cifradas (HTTPS) y reglas de acceso para que cada persona solo pueda ver y editar su propio perfil. Ningún sistema es 100 % seguro, así que protege tu contraseña y no la compartas.

## 8. Cambios
Si cambiamos esta política, publicaremos la nueva versión en la App con su fecha de actualización.

## 9. Contacto
Para cualquier consulta sobre privacidad, escríbenos desde Configuración → Acerca de → Contacto.')
on conflict (slug) do update set title = excluded.title, version = excluded.version, content = excluded.content;

commit;
