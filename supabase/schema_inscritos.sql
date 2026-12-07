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
