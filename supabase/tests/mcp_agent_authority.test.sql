-- La base de datos aplica la autoridad de un agente MCP (SPEC 58). El token
-- de un agente es un JWT del usuario con client_id: con solo lectura no
-- escribe ni se sube el permiso, con escritura no borra la cuenta y, revocado
-- (sesión borrada), ya no lee. Un token de la app (sin client_id) no cambia.
--
-- Correr: supabase start && supabase test db
begin;

create extension if not exists pgtap with schema extensions;

select plan(14);

-- Permisos de producción (ver rls_workspace_access.test.sql)
grant select, insert, update, delete on public.accounts to authenticated;
grant select on public.workspaces to authenticated;

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  'a2000000-0000-4000-8000-000000000001',
  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  'agent-a@rls.test', '', '{}', '{}', now(), now()
);

insert into auth.sessions (id, user_id, created_at, updated_at) values
  ('c1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001', now(), now()),
  ('c2000000-0000-4000-8000-000000000002', 'a2000000-0000-4000-8000-000000000001', now(), now());

insert into public.mcp_connections (user_id, client_id, client_name, access) values
  ('a2000000-0000-4000-8000-000000000001', 'agent-read', 'Lector', 'read'),
  ('a2000000-0000-4000-8000-000000000001', 'agent-write', 'Escritor', 'write');

create temp table ctx (label text primary key, id uuid not null);
grant select on ctx to authenticated;
insert into ctx
select 'personal', id from public.workspaces
where owner_id = 'a2000000-0000-4000-8000-000000000001' and type = 'personal';

insert into public.accounts (workspace_id, name, kind, icon, color)
select id, 'Cuenta semilla', 'cash', 'wallet', 'slate' from ctx;

create function pg_temp.as_token(p_client text, p_session text)
returns void
language sql
as $$
  select set_config('request.jwt.claims', jsonb_strip_nulls(jsonb_build_object(
    'sub', 'a2000000-0000-4000-8000-000000000001',
    'role', 'authenticated',
    'client_id', p_client,
    'session_id', p_session
  ))::text, true);
$$;

-- Filas afectadas por una escritura
create function pg_temp.affected(p_sql text)
returns int
language plpgsql
as $$
declare
  v_rows int;
begin
  execute p_sql;
  get diagnostics v_rows = row_count;
  return v_rows;
end;
$$;

set local role authenticated;

-- Agente de solo lectura ------------------------------------------------------

select pg_temp.as_token('agent-read', 'c1000000-0000-4000-8000-000000000001');

select isnt_empty(
  'select 1 from public.accounts',
  'el agente de solo lectura lee sus datos'
);

select throws_ok(
  $$insert into public.accounts (workspace_id, name, kind, icon, color)
    select id, 'Del agente', 'cash', 'wallet', 'slate' from ctx$$,
  '42501',
  null,
  'el agente de solo lectura no inserta'
);

select is(
  pg_temp.affected($$update public.accounts set name = 'Cambiada'$$),
  0,
  'el agente de solo lectura no actualiza'
);

select throws_ok(
  $$update public.mcp_connections set access = 'write'
    where client_id = 'agent-read'$$,
  '42501',
  null,
  'el agente de solo lectura no se sube el permiso'
);

select throws_ok(
  $$insert into public.mcp_connections (user_id, client_id, client_name, access)
    values ('a2000000-0000-4000-8000-000000000001', 'agent-read-2', 'Otro', 'write')$$,
  '42501',
  null,
  'el agente no crea conexiones con escritura'
);

select is(
  pg_temp.affected('delete from public.mcp_connections'),
  0,
  'el agente no borra conexiones'
);

select lives_ok(
  $$update public.mcp_connections set last_used_at = now()
    where client_id = 'agent-read'$$,
  'el agente sigue marcando su último uso'
);

-- Agente con escritura ----------------------------------------------------------

select pg_temp.as_token('agent-write', 'c2000000-0000-4000-8000-000000000002');

select lives_ok(
  $$insert into public.accounts (workspace_id, name, kind, icon, color)
    select id, 'Del agente con escritura', 'cash', 'wallet', 'slate' from ctx$$,
  'el agente con escritura inserta'
);

select throws_ok(
  'select public.request_account_deletion()',
  '42501',
  null,
  'un agente no pide borrar la cuenta'
);

select is(
  public.is_workspace_writable((select id from ctx)),
  true,
  'el espacio es escribible para el agente con escritura'
);

-- Agente revocado (sesión borrada) ------------------------------------------------

reset role;
delete from auth.sessions where id = 'c2000000-0000-4000-8000-000000000002';
set local role authenticated;
select pg_temp.as_token('agent-write', 'c2000000-0000-4000-8000-000000000002');

select is_empty(
  'select 1 from public.accounts',
  'un agente revocado ya no lee'
);

select throws_ok(
  $$insert into public.accounts (workspace_id, name, kind, icon, color)
    select id, 'Revocado', 'cash', 'wallet', 'slate' from ctx$$,
  '42501',
  null,
  'un agente revocado ya no inserta'
);

-- Token de la app (sin client_id) ---------------------------------------------------

select pg_temp.as_token(null, null);

select lives_ok(
  $$insert into public.accounts (workspace_id, name, kind, icon, color)
    select id, 'Desde la app', 'cash', 'wallet', 'slate' from ctx$$,
  'la app sigue insertando'
);

select lives_ok(
  $$update public.mcp_connections set access = 'write'
    where client_id = 'agent-read'$$,
  'la app sigue cambiando el acceso de un agente'
);

select * from finish();

rollback;
