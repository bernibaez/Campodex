-- ⚠️ ARCHIVO HISTÓRICO — NO EJECUTAR.
-- Este diseño se integró en supabase/schema_operacion.sql, adaptado a la base de datos
-- en uso (camporees, clubes y perfiles reales). Para instalar o actualizar la base de
-- datos usa SOLO supabase/setup.sql (ver docs/04-configurar-base-de-datos.md).

-- =============================================================================
-- CampConeX — Migración no destructiva de Arquitectura RBAC (3 Roles) + RLS
-- Roles principales: organizer | club_director | camper
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. Roles y permisos granulares
create table if not exists public.roles (
  code text primary key check (code in ('organizer', 'club_director', 'camper')),
  name text not null,
  description text
);

insert into public.roles (code, name, description) values
  ('organizer', 'Organizador', 'Equipo administrativo del camporee dentro de su alcance asignado'),
  ('club_director', 'Director de club', 'Dirección y supervisión exclusiva de su club y miembros autorizados'),
  ('camper', 'Acampante', 'Participante de Guías Mayores, Conquistadores o Aventureros')
on conflict (code) do nothing;

create table if not exists public.permissions (
  code text primary key,
  description text not null
);

create table if not exists public.role_permissions (
  role_code text not null references public.roles(code) on delete cascade,
  permission_code text not null references public.permissions(code) on delete cascade,
  primary key (role_code, permission_code)
);

-- 2. Jerarquía organizacional adventista
create table if not exists public.unions (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  country text not null
);

create table if not exists public.associations (
  id uuid primary key default gen_random_uuid(),
  union_id uuid not null references public.unions(id) on delete restrict,
  name text not null,
  short_name text not null
);

create table if not exists public.districts (
  id uuid primary key default gen_random_uuid(),
  association_id uuid not null references public.associations(id) on delete restrict,
  name text not null
);

create table if not exists public.churches (
  id uuid primary key default gen_random_uuid(),
  district_id uuid not null references public.districts(id) on delete restrict,
  name text not null
);

create table if not exists public.clubs (
  id uuid primary key default gen_random_uuid(),
  church_id uuid not null references public.churches(id) on delete restrict,
  district_id uuid not null references public.districts(id) on delete restrict,
  association_id uuid not null references public.associations(id) on delete restrict,
  name text not null,
  motto text,
  category text not null check (category in ('Aventurero', 'Conquistador', 'Guía Mayor', 'Mixto')),
  parcel_code text,
  created_at timestamptz not null default now()
);

-- 3. Perfiles de usuario (vinculados a auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  unique_code text not null unique,
  full_name text not null,
  photo_url text,
  email text not null unique,
  role text not null default 'camper' references public.roles(code),
  union_id uuid references public.unions(id),
  association_id uuid references public.associations(id),
  zone_name text,
  district_id uuid references public.districts(id),
  church_id uuid references public.churches(id),
  club_id uuid references public.clubs(id),
  club_category text,
  can_view_medical_data boolean not null default false,
  account_status text not null default 'active' check (account_status in ('active', 'suspended', 'pending')),
  verification_status text not null default 'pending' check (verification_status in ('verified', 'pending', 'unverified')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.club_members (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  unit_name text,
  position text not null default 'Miembro',
  is_minor boolean not null default false,
  membership_status text not null default 'pending' check (membership_status in ('pending', 'approved', 'rejected')),
  unique (club_id, profile_id)
);

-- 4. Camporees, staff autorizado e inscripciones
create table if not exists public.camporees (
  id uuid primary key default gen_random_uuid(),
  association_id uuid not null references public.associations(id),
  name text not null,
  motto text,
  location text not null,
  start_date date not null,
  end_date date not null,
  max_capacity integer,
  registrations_open boolean not null default true,
  regulations_url text,
  status text not null default 'upcoming' check (status in ('upcoming', 'active', 'finished')),
  created_at timestamptz not null default now()
);

create table if not exists public.camporee_staff (
  camporee_id uuid not null references public.camporees(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  can_view_medical boolean not null default false,
  assigned_at timestamptz not null default now(),
  primary key (camporee_id, profile_id)
);

create table if not exists public.camporee_registrations (
  id uuid primary key default gen_random_uuid(),
  camporee_id uuid not null references public.camporees(id) on delete cascade,
  club_id uuid not null references public.clubs(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  submitted_by uuid not null references public.profiles(id),
  reviewed_by uuid references public.profiles(id),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  payment_status text not null default 'pending',
  created_at timestamptz not null default now(),
  unique (camporee_id, profile_id)
);

-- 5. Eventos, asistencia y credenciales digitales
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  camporee_id uuid not null references public.camporees(id) on delete cascade,
  title text not null,
  description text,
  category text not null,
  location_label text not null,
  leader_name text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  capacity integer,
  cancelled boolean not null default false
);

create table if not exists public.event_registrations (
  event_id uuid not null references public.events(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  reminder_enabled boolean not null default false,
  primary key (event_id, profile_id)
);

create table if not exists public.digital_credentials (
  id uuid primary key default gen_random_uuid(),
  camporee_id uuid not null references public.camporees(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  token_secret text not null,
  status text not null default 'pending' check (status in ('active', 'pending', 'expired', 'unregistered')),
  expires_at timestamptz not null,
  unique (camporee_id, profile_id)
);

create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  camporee_id uuid not null references public.camporees(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  club_id uuid references public.clubs(id),
  scanned_by uuid not null references public.profiles(id),
  record_scope text not null default 'official' check (record_scope in ('official', 'club_internal')),
  direction text not null default 'entry' check (direction in ('entry', 'exit')),
  scanned_at timestamptz not null default now(),
  -- Prevención de registros duplicados en BD
  unique (event_id, profile_id, record_scope, direction)
);

-- 6. Especialidades y Carpeta Digital de Guía Mayor
create table if not exists public.specialties (
  id uuid primary key default gen_random_uuid(),
  camporee_id uuid not null references public.camporees(id) on delete cascade,
  name text not null,
  category text not null,
  difficulty text not null,
  instructor_name text not null,
  schedule_label text,
  location_label text,
  total_spots integer not null default 30
);

create table if not exists public.specialty_requirements (
  id uuid primary key default gen_random_uuid(),
  specialty_id uuid not null references public.specialties(id) on delete cascade,
  description text not null,
  sort_order integer not null default 0
);

create table if not exists public.specialty_enrollments (
  id uuid primary key default gen_random_uuid(),
  specialty_id uuid not null references public.specialties(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  validation_status text not null default 'not_submitted' check (validation_status in ('not_submitted', 'pending', 'validated')),
  validated_by uuid references public.profiles(id),
  unique (specialty_id, profile_id)
);

create table if not exists public.specialty_evidence (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.specialty_enrollments(id) on delete cascade,
  requirement_id uuid not null references public.specialty_requirements(id) on delete cascade,
  notes text,
  attachment_url text,
  approved boolean not null default false,
  reviewed_by uuid references public.profiles(id),
  unique (enrollment_id, requirement_id)
);

create table if not exists public.master_guide_requirements (
  id uuid primary key default gen_random_uuid(),
  curriculum_version text not null default '2027',
  section text not null,
  title text not null,
  description text not null
);

create table if not exists public.master_guide_progress (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  requirement_id uuid not null references public.master_guide_requirements(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'submitted', 'approved', 'changes_requested')),
  evidence_text text,
  evidence_url text,
  reviewer_id uuid references public.profiles(id),
  reviewer_feedback text,
  updated_at timestamptz not null default now(),
  unique (profile_id, requirement_id),
  -- Impide auto-aprobación a nivel de base de datos
  check (reviewer_id is null or reviewer_id <> profile_id)
);

-- 7. Competencias, evaluaciones, inspecciones, mapa, comunicaciones, logros y emergencias
create table if not exists public.competitions (
  id uuid primary key default gen_random_uuid(),
  camporee_id uuid not null references public.camporees(id) on delete cascade,
  name text not null,
  category text not null,
  max_score integer not null default 100
);

create table if not exists public.evaluation_criteria (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  label text not null,
  max_score integer not null
);

create table if not exists public.competition_scores (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  club_id uuid not null references public.clubs(id) on delete cascade,
  evaluator_id uuid not null references public.profiles(id),
  total_score integer not null,
  penalty integer not null default 0,
  penalty_reason text,
  observations text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  unique (competition_id, club_id)
);

create table if not exists public.inspections (
  id uuid primary key default gen_random_uuid(),
  camporee_id uuid not null references public.camporees(id) on delete cascade,
  club_id uuid not null references public.clubs(id) on delete cascade,
  inspector_id uuid not null references public.profiles(id),
  score integer not null,
  notes text,
  inspected_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  camporee_id uuid references public.camporees(id) on delete cascade,
  club_id uuid references public.clubs(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  title text not null,
  body text not null,
  audience text not null default 'all' check (audience in ('all', 'association', 'club')),
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  category text not null,
  title text not null,
  body text not null,
  target_screen text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.map_locations (
  id uuid primary key default gen_random_uuid(),
  camporee_id uuid not null references public.camporees(id) on delete cascade,
  club_id uuid references public.clubs(id),
  name text not null,
  short_label text not null,
  category text not null,
  coord_x numeric not null,
  coord_y numeric not null,
  is_restricted boolean not null default false,
  is_emergency boolean not null default false
);

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  camporee_id uuid references public.camporees(id),
  badge_code text not null,
  unlocked_at timestamptz not null default now(),
  unique (profile_id, badge_code)
);

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  camporee_id uuid not null references public.camporees(id),
  title text not null,
  cert_type text not null,
  verification_code text not null unique,
  issued_by uuid not null references public.profiles(id),
  issued_at timestamptz not null default now()
);

create table if not exists public.emergency_reports (
  id uuid primary key default gen_random_uuid(),
  camporee_id uuid not null references public.camporees(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id),
  club_id uuid references public.clubs(id),
  report_type text not null,
  severity text not null,
  summary text not null,
  location_label text,
  location_consent boolean not null default false,
  medical_notes text,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  assigned_to uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.profiles(id),
  actor_role text not null,
  action text not null,
  resource text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- Protección contra escalación de privilegios (Trigger en profiles)
-- =============================================================================
create or replace function public.prevent_self_role_escalation()
returns trigger
language plpgsql
security definer
as $$
begin
  if new.role is distinct from old.role or new.can_view_medical_data is distinct from old.can_view_medical_data then
    if current_setting('request.jwt.claim.role', true) <> 'service_role' then
      raise exception 'Los cambios de rol y permisos privilegiados requieren autorización del servidor.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_escalation on public.profiles;
create trigger trg_prevent_role_escalation
before update on public.profiles
for each row execute function public.prevent_self_role_escalation();

-- =============================================================================
-- Row Level Security (Aislamiento por rol, club y camporee asignado)
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.club_members enable row level security;
alter table public.camporee_registrations enable row level security;
alter table public.attendance_records enable row level security;
alter table public.master_guide_progress enable row level security;
alter table public.competition_scores enable row level security;
alter table public.emergency_reports enable row level security;
alter table public.audit_logs enable row level security;

-- Helper para verificar si el usuario es staff asignado al camporee
create or replace function public.is_camporee_organizer(target_camporee uuid)
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1
    from public.profiles p
    join public.camporee_staff s on s.profile_id = p.id
    where p.id = auth.uid()
      and p.role = 'organizer'
      and p.account_status = 'active'
      and s.camporee_id = target_camporee
  );
$$;

-- Helper para verificar si el usuario es director del club indicado
create or replace function public.is_director_of_club(target_club uuid)
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'club_director'
      and p.account_status = 'active'
      and p.club_id = target_club
  );
$$;

-- Políticas de ejemplo (denegación por defecto cuando RLS está habilitado)
create policy "profiles_select_self_or_authorized" on public.profiles
for select using (
  id = auth.uid()
  or public.is_director_of_club(club_id)
  or exists (select 1 from public.profiles me where me.id = auth.uid() and me.role = 'organizer')
);

create policy "club_members_director_own_club" on public.club_members
for all using (public.is_director_of_club(club_id))
with check (public.is_director_of_club(club_id));

create policy "registrations_submit_director" on public.camporee_registrations
for insert with check (public.is_director_of_club(club_id) and status = 'pending');

create policy "registrations_review_organizer" on public.camporee_registrations
for update using (public.is_camporee_organizer(camporee_id));

create policy "scores_write_organizer_only" on public.competition_scores
for all using (
  exists (
    select 1 from public.competitions c
    where c.id = competition_id and public.is_camporee_organizer(c.camporee_id)
  )
);

create policy "mg_camper_submit_no_self_approve" on public.master_guide_progress
for update using (profile_id = auth.uid())
with check (profile_id = auth.uid() and status in ('pending', 'submitted') and reviewer_id is null);

create policy "audit_logs_organizer_read" on public.audit_logs
for select using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'organizer')
);
