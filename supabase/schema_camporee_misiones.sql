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
