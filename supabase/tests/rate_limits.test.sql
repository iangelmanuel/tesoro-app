-- Rate limiting por usuario (SPEC 58): public.rate_limits y
-- public.consume_rate_limit. Nadie toca la tabla directo, anon no ejecuta la
-- función, el cupo de un usuario no afecta al de otro, al pasarse devuelve
-- false y un ámbito desconocido se rechaza. El job de limpieza existe.
--
-- Correr: supabase start && supabase test db
begin;

create extension if not exists pgtap with schema extensions;

select plan(11);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('a3000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'rate-a@rls.test', '', '{}', '{}', now(), now()),
  ('b3000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'rate-b@rls.test', '', '{}', '{}', now(), now());

create function pg_temp.as_user(p_user text)
returns void
language sql
as $$
  select set_config('request.jwt.claims',
    jsonb_build_object('sub', p_user, 'role', 'authenticated')::text, true);
$$;

-- Como A
set local role authenticated;
select pg_temp.as_user('a3000000-0000-4000-8000-000000000001');

select throws_ok(
  'select * from public.rate_limits',
  '42501',
  null,
  'un usuario no lee rate_limits directo'
);

select throws_ok(
  $$insert into public.rate_limits (user_id, scope, window_start)
    values ('a3000000-0000-4000-8000-000000000001', 'mcp', now())$$,
  '42501',
  null,
  'un usuario no escribe rate_limits directo'
);

select is(public.consume_rate_limit('export', 2, 600), true, 'primera petición entra');
select is(public.consume_rate_limit('export', 2, 600), true, 'segunda petición entra');
select is(public.consume_rate_limit('export', 2, 600), false, 'al pasar el límite devuelve false');

select throws_ok(
  $$select public.consume_rate_limit('otro', 2, 600)$$,
  '22023',
  null,
  'un ámbito desconocido se rechaza'
);

select throws_ok(
  $$select public.consume_rate_limit('export', 0, 600)$$,
  '22023',
  null,
  'el límite debe ser positivo'
);

-- Como B: su cupo es aparte
select pg_temp.as_user('b3000000-0000-4000-8000-000000000002');

select is(
  public.consume_rate_limit('export', 2, 600),
  true,
  'el cupo de un usuario no afecta al de otro'
);

-- Sin sesión
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select is(public.consume_rate_limit('export', 2, 600), false, 'sin usuario no entra');

-- anon
reset role;
set local role anon;
select throws_ok(
  $$select public.consume_rate_limit('export', 2, 600)$$,
  '42501',
  null,
  'anon no ejecuta consume_rate_limit'
);

reset role;
select isnt_empty(
  $$select 1 from cron.job where jobname = 'purge-rate-limits'$$,
  'el job purge-rate-limits existe'
);

select * from finish();

rollback;
