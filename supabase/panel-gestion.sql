-- ─────────────────────────────────────────────────────────────────────────────
-- Nunna — Panel de gestión (/es/gestion): administradores, métricas y lectura de usuarios.
-- Aplicar en el proyecto Supabase DESPUÉS de schema.sql. Idempotente.
--
-- Seguridad:
--   • `admins` y `metricas_diarias` tienen RLS sin policies y sin grants: nadie las lee por la API.
--   • Las RPC `admin_*` comprueban `es_admin()` en el servidor y fallan con 42501 si no lo es.
--     La página /gestion es pública (HTML vacío de datos); lo protegido son los datos.
--   • Un administrador se agrega solo desde el SQL Editor, nunca desde el sitio:
--       insert into public.admins (user_id) select id from auth.users where email = '<correo>'
--       on conflict do nothing;
--
-- Métricas: un contador por día · tipo · personaje. Sin usuario, IP, cookie ni identificador.
-- `registrar_evento` es pública (cualquiera puede inflar un contador): son cifras orientativas.
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  creado_en  timestamptz not null default now()
);
comment on table public.admins is 'Quién puede entrar al panel /gestion. Se edita solo desde el SQL Editor.';
alter table public.admins enable row level security;
revoke all on table public.admins from anon, authenticated;

create table if not exists public.metricas_diarias (
  dia    date   not null,
  tipo   text   not null,
  slug   text   not null default '',
  total  bigint not null default 0,
  primary key (dia, tipo, slug)
);
comment on table public.metricas_diarias is 'Conteos anónimos por día (hora de Ecuador), tipo de evento y personaje.';
alter table public.metricas_diarias enable row level security;
revoke all on table public.metricas_diarias from anon, authenticated;

-- ── Registrar un evento (público) ────────────────────────────────────────────
create or replace function public.registrar_evento(p_tipo text, p_slug text default '')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dia  date := (now() at time zone 'America/Guayaquil')::date;
  v_slug text := coalesce(p_slug, '');
begin
  if p_tipo is null
     or p_tipo not in ('ficha_vista', 'escaneo_qr', 'compra_abierta', 'pedido_whatsapp')
     or v_slug !~ '^[a-z0-9-]{0,64}$' then
    return;
  end if;

  update public.metricas_diarias
     set total = total + 1
   where dia = v_dia and tipo = p_tipo and slug = v_slug;
  if found then return; end if;

  -- Tope de filas nuevas por día: slugs inventados no pueden llenar la tabla.
  if (select count(*) from public.metricas_diarias where dia = v_dia) >= 300 then
    return;
  end if;

  insert into public.metricas_diarias as m (dia, tipo, slug, total)
  values (v_dia, p_tipo, v_slug, 1)
  on conflict (dia, tipo, slug) do update set total = m.total + 1;
end;
$$;
revoke all on function public.registrar_evento(text, text) from public;
grant execute on function public.registrar_evento(text, text) to anon, authenticated;

-- ── ¿Es administrador? ───────────────────────────────────────────────────────
create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke all on function public.es_admin() from public, anon;
grant execute on function public.es_admin() to authenticated;

-- ── Resumen: cuentas, colección y métricas ───────────────────────────────────
create or replace function public.admin_resumen()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_hoy date := (now() at time zone 'America/Guayaquil')::date;
begin
  if not public.es_admin() then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'usuarios',      (select count(*) from auth.users),
    'usuarios_7d',   (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'usuarios_30d',  (select count(*) from auth.users where created_at > now() - interval '30 days'),
    'con_coleccion', (select count(distinct user_id) from public.user_unlocks),
    'guardados',     (select count(*) from public.user_unlocks),
    'guardados_30d', (select count(*) from public.user_unlocks where unlocked_at > now() - interval '30 days'),
    'por_personaje', coalesce((
      select jsonb_object_agg(personaje_slug, n)
      from (select personaje_slug, count(*) as n from public.user_unlocks group by 1) g
    ), '{}'::jsonb),
    'metricas_desde', (select min(dia) from public.metricas_diarias),
    'metricas', coalesce((
      select jsonb_agg(jsonb_build_object('tipo', tipo, 'slug', slug, 'd7', d7, 'd30', d30, 'total', t))
      from (
        select tipo, slug,
               coalesce(sum(total) filter (where dia > v_hoy - 7), 0)  as d7,
               coalesce(sum(total) filter (where dia > v_hoy - 30), 0) as d30,
               sum(total) as t
        from public.metricas_diarias group by tipo, slug
      ) m
    ), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.admin_resumen() from public, anon;
grant execute on function public.admin_resumen() to authenticated;

-- ── Usuarios y lo que cada uno tiene guardado ────────────────────────────────
create or replace function public.admin_usuarios(
  p_buscar text default '',
  p_limite int  default 25,
  p_desde  int  default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_buscar text := lower(btrim(coalesce(p_buscar, '')));
begin
  if not public.es_admin() then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  return (
    with filtrados as (
      select u.id, u.email, u.created_at, u.last_sign_in_at,
             coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name') as nombre,
             coalesce(u.raw_app_meta_data ->> 'provider', 'email') as proveedor
      from auth.users u
      where v_buscar = ''
         or strpos(lower(coalesce(u.email, '')), v_buscar) > 0
         or strpos(lower(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', '')), v_buscar) > 0
    ), pagina as (
      select * from filtrados
      order by created_at desc, id
      limit least(greatest(coalesce(p_limite, 25), 1), 100)
      offset greatest(coalesce(p_desde, 0), 0)
    )
    select jsonb_build_object(
      'total', (select count(*) from filtrados),
      'usuarios', coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'correo', p.email, 'nombre', p.nombre, 'proveedor', p.proveedor,
        'creado', p.created_at, 'ultimo_ingreso', p.last_sign_in_at,
        'personajes', coalesce((
          select jsonb_agg(jsonb_build_object('slug', k.personaje_slug, 'fecha', k.unlocked_at) order by k.unlocked_at)
          from public.user_unlocks k where k.user_id = p.id
        ), '[]'::jsonb)
      ) order by p.created_at desc, p.id), '[]'::jsonb)
    ) from pagina p
  );
end;
$$;
revoke all on function public.admin_usuarios(text, int, int) from public, anon;
grant execute on function public.admin_usuarios(text, int, int) to authenticated;
