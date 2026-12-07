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
