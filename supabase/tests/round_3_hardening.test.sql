-- Endurecimiento de la ronda 3 (SPEC 58):
--   - el cursor de cuotas de manejo (debts.fee_charged_through) no retrocede
--     por una escritura directa, y charge_card_fees no cobra meses anteriores
--     a la tarjeta;
--   - una categoría no cambia de espacio, y purge_deleted_workspaces aísla
--     cada empresa: una fila inconsistente no frena la purga de las demás;
--   - un agente no reescribe el log de deshacer del MCP ni registra
--     operaciones a nombre de otro agente;
--   - cada agente tiene su propio cupo en el ámbito 'mcp'.
--
-- Correr: supabase start && supabase test db
begin;

create extension if not exists pgtap with schema extensions;

select plan(14);

-- Permisos de producción (ver rls_workspace_access.test.sql)
grant select, insert, update, delete on public.debts, public.categories,
  public.transactions to authenticated;
grant select on public.workspaces to authenticated;

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('a5000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'round3-a@rls.test', '', '{}', '{}', now(), now()),
  ('b5000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'round3-b@rls.test', '', '{}', '{}', now(), now());

insert into auth.sessions (id, user_id, created_at, updated_at) values
  ('c5000000-0000-4000-8000-000000000001', 'a5000000-0000-4000-8000-000000000001', now(), now()),
  ('c5000000-0000-4000-8000-000000000002', 'a5000000-0000-4000-8000-000000000001', now(), now());

insert into public.mcp_connections (user_id, client_id, client_name, access) values
  ('a5000000-0000-4000-8000-000000000001', 'agent-r3a', 'Agente A', 'write'),
  ('a5000000-0000-4000-8000-000000000001', 'agent-r3b', 'Agente B', 'write');

create temp table ctx (label text primary key, id uuid not null);
grant select on ctx to authenticated;

insert into ctx
select 'a_personal', id from public.workspaces
where owner_id = 'a5000000-0000-4000-8000-000000000001' and type = 'personal';

with created as (
  insert into public.workspaces (owner_id, type, name) values
    ('a5000000-0000-4000-8000-000000000001', 'business', 'Empresa A'),
    ('b5000000-0000-4000-8000-000000000002', 'business', 'Empresa B')
  returning id, owner_id
)
insert into ctx
select case when owner_id = 'a5000000-0000-4000-8000-000000000001'
  then 'a_business' else 'b_business' end, id
from created;

-- Tarjeta de A con cuota de manejo
with created as (
  insert into public.debts (workspace_id, kind, name, opening_balance,
    credit_limit, due_day, fee_amount, fee_day)
  select id, 'credit_card', 'Tarjeta', 0, 1000, 5, 10, 1
  from ctx where label = 'a_personal'
  returning id
)
insert into ctx select 'card', id from created;

-- Categoría de A en Personal, usada por un movimiento de Personal
with created as (
  insert into public.categories (workspace_id, type, name, icon, color)
  select id, 'expense', 'Categoría R3', 'tag', 'slate'
  from ctx where label = 'a_personal'
  returning id
)
insert into ctx select 'category', id from created;

insert into public.transactions (workspace_id, type, amount, category_id, occurred_on, description)
select (select id from ctx where label = 'a_personal'), 'expense', 1,
  (select id from ctx where label = 'category'), date '2026-11-01', 'usa la categoría';

create function pg_temp.as_token(p_client text, p_session text)
returns void
language sql
as $$
  select set_config('request.jwt.claims', jsonb_strip_nulls(jsonb_build_object(
    'sub', 'a5000000-0000-4000-8000-000000000001',
    'role', 'authenticated',
    'client_id', p_client,
    'session_id', p_session
  ))::text, true);
$$;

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
select pg_temp.as_token(null, null);

-- Cursor de cuotas ---------------------------------------------------------------

update public.debts set fee_charged_through = date '0001-01-01'
where id = (select id from ctx where label = 'card');

select isnt(
  (select fee_charged_through from public.debts where id = (select id from ctx where label = 'card')),
  date '0001-01-01',
  'el cursor de cuotas no retrocede por una escritura directa'
);

-- Categoría que cambia de espacio ------------------------------------------------

select throws_ok(
  format(
    'update public.categories set workspace_id = %L where id = %L',
    (select id from ctx where label = 'a_business'),
    (select id from ctx where label = 'category')
  ),
  '23514',
  null,
  'una categoría no cambia de espacio'
);

-- Log de deshacer del MCP --------------------------------------------------------

select pg_temp.as_token('agent-r3a', 'c5000000-0000-4000-8000-000000000001');

select throws_ok(
  format(
    $sql$insert into public.mcp_operations (user_id, workspace_id, client_id, tool, summary, row_count, status)
      values ('a5000000-0000-4000-8000-000000000001', %L, 'agent-r3b', 'x', 'falsa', 1, 'applied')$sql$,
    (select id from ctx where label = 'a_personal')
  ),
  '42501',
  null,
  'un agente no registra operaciones a nombre de otro agente'
);

with created as (
  insert into public.mcp_operations (user_id, workspace_id, client_id, tool, summary, row_count, status)
  select 'a5000000-0000-4000-8000-000000000001', id, 'agent-r3a', 'create_transactions', 'propia', 1, 'applied'
  from ctx where label = 'a_personal'
  returning id
)
select ok((select count(*) from created) = 1, 'un agente registra sus propias operaciones');

reset role;
insert into ctx
select 'op', id from public.mcp_operations where client_id = 'agent-r3a' and summary = 'propia';
insert into public.mcp_operation_rows (operation_id, position, table_name, row_id, before, after)
select (select id from ctx where label = 'op'), 0, 'transactions', gen_random_uuid(), null, '{}'::jsonb;
set local role authenticated;
select pg_temp.as_token('agent-r3a', 'c5000000-0000-4000-8000-000000000001');

select is(
  pg_temp.affected(format(
    $sql$update public.mcp_operation_rows set before = '{"amount": 999}'::jsonb where operation_id = %L$sql$,
    (select id from ctx where label = 'op')
  )),
  0,
  'un agente no reescribe los snapshots del log'
);

select is(
  pg_temp.affected(format(
    'delete from public.mcp_operation_rows where operation_id = %L',
    (select id from ctx where label = 'op')
  )),
  0,
  'un agente no borra filas del log'
);

select throws_ok(
  format(
    $sql$update public.mcp_operations set summary = 'otra cosa' where id = %L$sql$,
    (select id from ctx where label = 'op')
  ),
  '42501',
  null,
  'un agente no cambia el resumen de una operación'
);

select throws_ok(
  format(
    $sql$insert into public.mcp_operation_rows (operation_id, position, table_name, row_id, before, after)
      values (%L, 1, 'transactions', gen_random_uuid(), null, '{}'::jsonb)$sql$,
    (select id from ctx where label = 'op')
  ),
  '42501',
  null,
  'un agente no agrega filas a una operación ya registrada'
);

select is(
  pg_temp.affected(format(
    $sql$update public.mcp_operations set status = 'undone', undone_at = now() where id = %L$sql$,
    (select id from ctx where label = 'op')
  )),
  1,
  'un agente sí marca una operación como revertida'
);

select throws_ok(
  format(
    $sql$update public.mcp_operations set status = 'applied', undone_at = null where id = %L$sql$,
    (select id from ctx where label = 'op')
  ),
  '42501',
  null,
  'un agente no reactiva una operación revertida'
);

-- Cupo del MCP por agente ---------------------------------------------------------

select is(public.consume_rate_limit('mcp', 1, 60), true, 'el agente A usa su cupo');
select is(public.consume_rate_limit('mcp', 1, 60), false, 'el agente A se pasa de su cupo');

select pg_temp.as_token('agent-r3b', 'c5000000-0000-4000-8000-000000000002');

select is(public.consume_rate_limit('mcp', 1, 60), true,
  'el agente B no pierde su cupo porque A se pasó');

-- Purga de empresas aislada -------------------------------------------------------

reset role;

-- Una fila inconsistente heredada (sin triggers ni FK al escribirla) en la
-- empresa de A, y las dos empresas marcadas hace más de 30 días
set local session_replication_role = replica;
update public.categories set workspace_id = (select id from ctx where label = 'a_business')
where id = (select id from ctx where label = 'category');
set local session_replication_role = origin;

update public.workspaces set deletion_requested_at = now() - interval '31 days'
where id in (select id from ctx where label in ('a_business', 'b_business'));

select public.purge_deleted_workspaces();

select ok(
  not exists (select 1 from public.workspaces where id = (select id from ctx where label = 'b_business')),
  'una empresa inconsistente no frena la purga de las demás'
);

select * from finish();

rollback;
