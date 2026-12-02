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
