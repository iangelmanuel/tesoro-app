-- Rate limiting por usuario en Postgres (SPEC 58).
--
-- Una tabla de ventanas fijas y una función SECURITY DEFINER que cuenta la
-- petición y dice si entra en el cupo. La clave es auth.uid() dentro de la
-- función, nunca un parámetro: un usuario no puede gastar el cupo de otro.
-- Los límites viven en src/config/rate-limits.ts; aquí solo se valida que el
-- ámbito exista y que límite y ventana sean positivos.
--
-- Reemplaza al limitador propio del MCP (mcp_rate_limits y
-- mcp_hit_rate_limit), que pasa a ser el ámbito 'mcp'.

create table public.rate_limits (
  user_id uuid not null references auth.users (id) on delete cascade,
  scope text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (user_id, scope, window_start)
);

alter table public.rate_limits enable row level security;
-- Sin políticas ni permisos: nadie la lee ni escribe directo; solo la función
revoke all on public.rate_limits from anon, authenticated;

-- Devuelve true si la petición entra en el cupo, false si lo excede
create function public.consume_rate_limit(
  p_scope text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_window timestamptz;
  v_hits integer;
begin
  if v_user is null then
    return false;
  end if;

  if p_scope is null
    or p_scope not in ('mcp', 'export', 'import', 'quick-actions-data')
  then
    raise exception 'Ámbito de rate limit desconocido'
      using errcode = 'invalid_parameter_value';
  end if;

  if p_limit is null or p_limit <= 0
    or p_window_seconds is null or p_window_seconds <= 0
  then
    raise exception 'Límite y ventana deben ser positivos'
      using errcode = 'invalid_parameter_value';
  end if;

  v_window := date_bin(
    p_window_seconds * interval '1 second',
    now(),
    timestamptz 'epoch'
  );

  insert into public.rate_limits as r (user_id, scope, window_start, hits)
  values (v_user, p_scope, v_window, 1)
  on conflict (user_id, scope, window_start)
    do update set hits = r.hits + 1
  returning r.hits into v_hits;

  return v_hits <= p_limit;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon;
grant execute on function public.consume_rate_limit(text, integer, integer) to authenticated;

-- Limpieza diaria ---------------------------------------------------------------

create function public.purge_rate_limits()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer;
begin
  delete from public.rate_limits
  where window_start < now() - interval '1 day';

  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

-- Solo pg_cron la ejecuta; no se expone como RPC
revoke execute on function public.purge_rate_limits() from public, anon, authenticated;

-- 08:45 UTC, después de purge-mcp-operations
select cron.schedule(
  'purge-rate-limits',
  '45 8 * * *',
  $$select public.purge_rate_limits()$$
);

-- El limitador anterior del MCP -----------------------------------------------

drop function public.mcp_hit_rate_limit();
drop table public.mcp_rate_limits;
