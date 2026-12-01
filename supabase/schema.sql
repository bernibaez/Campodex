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
