-- Fichuela: tablas y reglas de seguridad.
-- Dónde se pega: Supabase > SQL Editor > New query > pegar todo > Run.
-- Se puede ejecutar más de una vez sin perder datos.

-- 1) Las fichas de cada maestro
create table if not exists public.fichas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tema text not null check (char_length(btrim(tema)) between 1 and 200),
  curso smallint not null default 2 check (curso between 1 and 3),
  asignatura text not null default 'lengua' check (asignatura in ('lengua', 'medio')),
  nivel text not null default 'normal' check (nivel in ('sencillo', 'normal', 'avanzado')),
  tipos text[] not null default array['lectura', 'elegir', 'completar', 'clasificar', 'dictado'],
  nota text not null default '' check (char_length(nota) <= 300),
  estado text not null default 'preparando' check (estado in ('preparando', 'lista', 'sin_ejercicios')),
  motivo text check (motivo in ('ia', 'limite', 'sin_clave')),
  contenido jsonb check (char_length(contenido::text) <= 60000),
  preparando_desde timestamptz not null default now(),
  creada_en timestamptz not null default now()
);
create index if not exists fichas_por_usuario on public.fichas (user_id, creada_en desc);

alter table public.fichas enable row level security;

drop policy if exists "Cada usuario ve sus fichas" on public.fichas;
create policy "Cada usuario ve sus fichas" on public.fichas
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Cada usuario crea sus fichas" on public.fichas;
create policy "Cada usuario crea sus fichas" on public.fichas
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Cada usuario cambia sus fichas" on public.fichas;
create policy "Cada usuario cambia sus fichas" on public.fichas
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Cada usuario borra sus fichas" on public.fichas;
create policy "Cada usuario borra sus fichas" on public.fichas
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.fichas from anon, authenticated;
grant select, insert, update, delete on public.fichas to authenticated;

-- 2) Cuántas veces usa la IA cada persona (para no gastar todo el saldo)
create table if not exists public.usos_ia (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  dia date not null default (now() at time zone 'Europe/Madrid')::date
);
create index if not exists usos_ia_por_dia on public.usos_ia (dia, user_id);

alter table public.usos_ia enable row level security;

drop policy if exists "Cada usuario ve sus usos" on public.usos_ia;
create policy "Cada usuario ve sus usos" on public.usos_ia
  for select to authenticated using ((select auth.uid()) = user_id);

revoke all on public.usos_ia from anon, authenticated;
grant select on public.usos_ia to authenticated;

-- Cambiar un ejercicio cuesta bastante menos que una ficha: se cuenta aparte.
alter table public.usos_ia add column if not exists clase text not null default 'ficha' check (clase in ('ficha', 'ejercicio'));

-- Apunta un uso y dice si se puede llamar a la IA:
-- 12 fichas por persona y día, y 30 al día entre todos.
create or replace function public.reservar_uso_ia()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  yo uuid := auth.uid();
  hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  if yo is null then
    return false;
  end if;
  perform pg_advisory_xact_lock(712026);
  if (select count(*) from public.usos_ia where dia = hoy and clase = 'ficha' and user_id = yo) >= 12
     or (select count(*) from public.usos_ia where dia = hoy and clase = 'ficha') >= 30 then
    return false;
  end if;
  insert into public.usos_ia (user_id, dia) values (yo, hoy);
  return true;
end;
$$;
revoke all on function public.reservar_uso_ia() from public, anon;
grant execute on function public.reservar_uso_ia() to authenticated;

-- Lo mismo para cambiar un ejercicio: 30 por persona y día, y 50 al día entre todos.
create or replace function public.reservar_ejercicio_ia()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  yo uuid := auth.uid();
  hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  if yo is null then
    return false;
  end if;
  perform pg_advisory_xact_lock(712026);
  if (select count(*) from public.usos_ia where dia = hoy and clase = 'ejercicio' and user_id = yo) >= 30
     or (select count(*) from public.usos_ia where dia = hoy and clase = 'ejercicio') >= 50 then
    return false;
  end if;
  insert into public.usos_ia (user_id, dia, clase) values (yo, hoy, 'ejercicio');
  return true;
end;
$$;
revoke all on function public.reservar_ejercicio_ia() from public, anon;
grant execute on function public.reservar_ejercicio_ia() to authenticated;

-- 3) Opiniones de los maestros sobre la app. Se leen en Supabase > Table Editor > opiniones.
create table if not exists public.opiniones (
  id bigint generated always as identity primary key,
  creada_en timestamptz not null default now(),
  correo text not null default coalesce(auth.jwt() ->> 'email', ''),
  texto text not null check (char_length(btrim(texto)) between 1 and 1500),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade
);
create index if not exists opiniones_por_usuario on public.opiniones (user_id, creada_en);

alter table public.opiniones enable row level security;

drop policy if exists "Cada usuario ve sus opiniones" on public.opiniones;
create policy "Cada usuario ve sus opiniones" on public.opiniones
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Cada usuario envía sus opiniones" on public.opiniones;
create policy "Cada usuario envía sus opiniones" on public.opiniones
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- Solo se puede escribir el texto: la fecha, el correo y el usuario los pone la base de datos.
revoke all on public.opiniones from anon, authenticated;
grant select, insert (texto) on public.opiniones to authenticated;

-- Tope: 10 opiniones por persona y día.
create or replace function public.limitar_opiniones()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.opiniones where user_id = new.user_id and creada_en > now() - interval '1 day') >= 10 then
    raise exception 'limite_opiniones';
  end if;
  return new;
end;
$$;
revoke all on function public.limitar_opiniones() from public, anon, authenticated;

drop trigger if exists limitar_opiniones on public.opiniones;
create trigger limitar_opiniones before insert on public.opiniones
  for each row execute function public.limitar_opiniones();

-- 4) Latido: devuelve solo la hora, no lee ninguna tabla.
-- La app lo llama varias veces al día para que Supabase no pause el proyecto.
create or replace function public.latido()
returns timestamptz
language sql
stable
security invoker
set search_path = ''
as $$ select now() $$;
revoke all on function public.latido() from public;
grant execute on function public.latido() to anon, authenticated;

-- Avisa a la API de que hay tablas nuevas
notify pgrst, 'reload schema';
