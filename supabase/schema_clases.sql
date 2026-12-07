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
