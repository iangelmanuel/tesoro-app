-- Endurecimiento de la ronda 2 (SPEC 58):
--   - un token de agente sin session_id no pasa mcp_agent_allowed;
--   - un agente no gasta los cupos de exportar o importar del dueño y,
--     revocado, no cuenta en el MCP; la ventana del rate limit es de un día
--     como máximo;
--   - undo_import solo borra filas del espacio de la importación;
--   - import_recurring_expenses limita las categorías nuevas;
--   - toda tabla de public con RLS lleva las cuatro políticas de agente.
-- Las escrituras en una empresa marcada las fija rls_workspace_access.
--
-- Correr: supabase start && supabase test db
begin;

create extension if not exists pgtap with schema extensions;

select plan(12);

-- Permisos de producción (ver rls_workspace_access.test.sql)
grant select, insert, update, delete on public.accounts to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;
grant select on public.workspaces, public.imports to authenticated;

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('a4000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'round2-a@rls.test', '', '{}', '{}', now(), now()),
  ('b4000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'round2-b@rls.test', '', '{}', '{}', now(), now());

insert into auth.sessions (id, user_id, created_at, updated_at) values
  ('c4000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001', now(), now());

insert into public.mcp_connections (user_id, client_id, client_name, access) values
  ('a4000000-0000-4000-8000-000000000001', 'agent-r2', 'Agente', 'write');

create temp table ctx (label text primary key, id uuid not null);
grant select on ctx to authenticated;

insert into ctx
select 'a_personal', id from public.workspaces
where owner_id = 'a4000000-0000-4000-8000-000000000001' and type = 'personal';
insert into ctx
select 'b_personal', id from public.workspaces
where owner_id = 'b4000000-0000-4000-8000-000000000002' and type = 'personal';

insert into public.accounts (workspace_id, name, kind, icon, color)
select id, 'Cuenta semilla', 'cash', 'wallet', 'slate'
from ctx where label = 'a_personal';

-- Importación de A con una fila suya, y una fila de B que apunta al mismo id
with created as (
  insert into public.imports (workspace_id, target, filename, sheets, stats)
  select id, 'transactions', 'a.csv', '{}', '{}' from ctx where label = 'a_personal'
  returning id
)
insert into ctx select 'a_import', id from created;

insert into public.transactions (workspace_id, type, amount, category_id, occurred_on, description, import_id)
select w.id, 'expense', 1,
  (select c.id from public.categories c where (c.workspace_id = w.id or c.workspace_id is null) and c.type = 'expense' limit 1),
  date '2026-11-01', label, (select id from ctx where label = 'a_import')
from ctx w where w.label in ('a_personal', 'b_personal');

create function pg_temp.as_token(p_client text, p_session text)
returns void
language sql
as $$
  select set_config('request.jwt.claims', jsonb_strip_nulls(jsonb_build_object(
    'sub', 'a4000000-0000-4000-8000-000000000001',
    'role', 'authenticated',
    'client_id', p_client,
    'session_id', p_session
  ))::text, true);
$$;

set local role authenticated;

-- Agente sin session_id ---------------------------------------------------------

select pg_temp.as_token('agent-r2', null);

select is(public.mcp_agent_allowed(false), false,
  'un token de agente sin session_id no pasa');

select is_empty('select 1 from public.accounts',
  'un token de agente sin session_id no lee');

-- Rate limit con token de agente -------------------------------------------------

select pg_temp.as_token('agent-r2', 'c4000000-0000-4000-8000-000000000001');

select throws_ok(
  $$select public.consume_rate_limit('export', 20, 600)$$,
  '42501',
  null,
  'un agente no gasta el cupo de exportar del dueño'
);

select is(public.consume_rate_limit('mcp', 120, 60), true,
  'un agente vivo cuenta en el ámbito mcp');

select pg_temp.as_token('agent-r2', 'c9000000-0000-4000-8000-000000000009');

select is(public.consume_rate_limit('mcp', 120, 60), false,
  'un agente revocado no pasa el rate limit');

reset role;

select is(
  (select sum(hits)::int from public.rate_limits
   where user_id = 'a4000000-0000-4000-8000-000000000001' and scope = 'mcp:agent-r2'),
  1,
  'la llamada del agente revocado no suma al cupo'
);

set local role authenticated;
select pg_temp.as_token(null, null);

select throws_ok(
  $$select public.consume_rate_limit('export', 20, 172800)$$,
  '22023',
  null,
  'la ventana no pasa de un día'
);

-- undo_import ---------------------------------------------------------------------

select is(
  public.undo_import((select id from ctx where label = 'a_import')),
  1,
  'deshacer borra solo la fila del espacio de la importación'
);

reset role;

select is(
  (select count(*)::int from public.transactions
   where import_id = (select id from ctx where label = 'a_import')
     and workspace_id = (select id from ctx where label = 'b_personal')),
  1,
  'la fila de otro espacio con el mismo import_id sigue ahí'
);

select is(
  (select count(*)::int from public.transactions
   where import_id = (select id from ctx where label = 'a_import')
     and workspace_id = (select id from ctx where label = 'a_personal')),
  0,
  'la fila de la importación se borró'
);

-- import_recurring_expenses -------------------------------------------------------

set local role authenticated;

select throws_ok(
  format(
    $sql$select public.import_recurring_expenses(%L, 'x.csv', '{}', '{}'::jsonb,
      (select jsonb_agg(jsonb_build_object('key', g::text, 'name', 'c' || g))
       from generate_series(1, 2001) g),
      '[{"name":"Arriendo","amount":1,"frequency":"monthly","day_of_month":1,"starts_on":"2026-11-01"}]'::jsonb)$sql$,
    (select id from ctx where label = 'a_personal')
  ),
  '23514',
  'Máximo 2.000 categorías nuevas por importación',
  'import_recurring_expenses limita las categorías nuevas a 2.000'
);

-- Políticas de agente en el catálogo -------------------------------------------

reset role;

-- Una tabla nueva con RLS que olvide las políticas *_agent_* deja a un agente
-- de solo lectura o revocado con la autoridad del usuario. Excepciones:
-- mcp_connections (políticas propias) y rate_limits (sin permisos de tabla).
select is_empty(
  $$select t.tablename || ' · ' || op
    from pg_tables t
    cross join unnest(array['select', 'insert', 'update', 'delete']) op
    where t.schemaname = 'public' and t.rowsecurity
      and t.tablename not in ('mcp_connections', 'rate_limits')
      and not exists (
        select 1 from pg_policies p
        where p.schemaname = 'public' and p.tablename = t.tablename
          and p.policyname = t.tablename || '_agent_' || op
          and p.permissive = 'RESTRICTIVE'
      )$$,
  'toda tabla de public con RLS lleva las cuatro políticas de agente'
);

select * from finish();

rollback;
