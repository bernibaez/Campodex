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
