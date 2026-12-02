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
