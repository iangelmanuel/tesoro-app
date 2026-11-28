-- Las RPC de importación (SECURITY DEFINER) respetan la marca de borrado de
-- una empresa (SPEC 58). Como definer no pasan por las políticas de RLS de
-- escritura, así que la función misma debe pedir un espacio escribible.
--
-- Fixtures (como postgres): usuario A con su Personal y una Empresa marcada
-- para borrar, más una importación previa en cada espacio.
--
-- Correr: supabase start && supabase test db
begin;

create extension if not exists pgtap with schema extensions;

select plan(5);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  'a1000000-0000-4000-8000-000000000001',
  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  'import-a@rls.test', '', '{}', '{}', now(), now()
);

create temp table ctx (label text primary key, id uuid not null);
grant select on ctx to authenticated;

insert into ctx
select 'personal', id from public.workspaces
where owner_id = 'a1000000-0000-4000-8000-000000000001' and type = 'personal';

with created as (
  insert into public.workspaces (owner_id, type, name)
  values ('a1000000-0000-4000-8000-000000000001', 'business', 'Empresa marcada')
  returning id
)
insert into ctx select 'marked', id from created;

with created as (
  insert into public.imports (workspace_id, target, filename, sheets, stats)
  select id, 'recurring_expenses', 'antes.csv', '{}', '{}'
  from ctx where label = 'marked'
  returning id
)
insert into ctx select 'marked_import', id from created;

with created as (
  insert into public.imports (workspace_id, target, filename, sheets, stats)
  select id, 'recurring_expenses', 'personal.csv', '{}', '{}'
  from ctx where label = 'personal'
  returning id
)
insert into ctx select 'personal_import', id from created;

update public.workspaces set deletion_requested_at = now()
where id = (select id from ctx where label = 'marked');

-- Como A
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"a1000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);

select throws_ok(
  format(
    $sql$select public.import_transactions(%L, 'x.csv', '{}', '{}'::jsonb,
      '[]'::jsonb,
      '[{"type":"expense","amount":1,"occurred_on":"2026-11-01"}]'::jsonb)$sql$,
    (select id from ctx where label = 'marked')
  ),
  '42501',
  null,
  'import_transactions rechaza una empresa marcada para borrar'
);

select throws_ok(
  format(
    $sql$select public.import_recurring_expenses(%L, 'x.csv', '{}', '{}'::jsonb,
      '[]'::jsonb,
      '[{"name":"Arriendo","amount":1,"frequency":"monthly","day_of_month":1,"starts_on":"2026-11-01"}]'::jsonb)$sql$,
    (select id from ctx where label = 'marked')
  ),
  '42501',
  null,
  'create_import (gastos fijos, deudas, metas) rechaza una empresa marcada'
);

select throws_ok(
  format(
    'select public.undo_import(%L)',
    (select id from ctx where label = 'marked_import')
  ),
  'P0002',
  null,
  'undo_import rechaza una importación de una empresa marcada'
);

select lives_ok(
  format(
    'select public.undo_import(%L)',
    (select id from ctx where label = 'personal_import')
  ),
  'undo_import sigue funcionando en un espacio escribible'
);

reset role;

select is(
  (select status::text from public.imports
   where id = (select id from ctx where label = 'marked_import')),
  'completed',
  'la importación de la empresa marcada sigue sin deshacer'
);

select * from finish();

rollback;
