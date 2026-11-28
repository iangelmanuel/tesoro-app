-- Endurecimiento de la ronda 3 de la auditoría (SPEC 58).
--
-- 1. debts.fee_charged_through es el cursor de charge_card_fees (pg_cron,
--    SECURITY DEFINER, todas las tarjetas en una sola corrida). El dueño
--    podía moverlo hacia atrás por PostgREST y el job cobraba un mes por
--    cada mes desde esa fecha. Ahora el cursor no retrocede en un update y
--    el job nunca cobra meses anteriores a la creación de la tarjeta.
-- 2. categories.workspace_id no cambia después de crear la categoría. Mover
--    una categoría usada a la Empresa y marcarla para borrar dejaba una
--    referencia de otro espacio que abortaba purge_deleted_workspaces para
--    todos. Además la purga borra empresa por empresa: una que falle se
--    reintenta mañana y no frena las demás.
-- 3. Log de deshacer del MCP: un token de agente solo registra operaciones
--    con su propio client_id, agrega filas solo al registrarlas, no edita
--    ni borra filas, y de una operación solo cambia el estado a revertida o
--    fallida (lo que hacen undo_mcp_operation y la compensación). Así no
--    puede reescribir lo que el dueño restaura después de revocarlo.
-- 4. consume_rate_limit: cada agente cuenta en su propio cupo del ámbito
--    'mcp' (mcp:<client_id>), así uno no deja sin cupo a los demás.

-- 1. Cursor de cuotas ----------------------------------------------------------

create or replace function public.debts_reset_fee_cursor()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.fee_amount is null then
    new.fee_charged_through := null;
    return new;
  end if;

  if tg_op = 'INSERT'
    or new.fee_amount is distinct from old.fee_amount
    or new.fee_day is distinct from old.fee_day
    or (old.status in ('paid', 'archived') and new.status = 'active')
  then
    new.fee_charged_through := (now() at time zone 'America/Bogota')::date;
  elsif old.fee_charged_through is not null
    and (new.fee_charged_through is null
      or new.fee_charged_through < old.fee_charged_through)
  then
    -- Solo avanza: lo mueve el job; nadie lo hace retroceder
    new.fee_charged_through := old.fee_charged_through;
  end if;

  return new;
end;
$$;

create or replace function public.charge_card_fees()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'America/Bogota')::date;
  v_card record;
  v_month date;
  v_due date;
begin
  for v_card in
    select id, workspace_id, fee_amount, fee_day,
      greatest(fee_charged_through, (created_at at time zone 'America/Bogota')::date)
        as fee_charged_through
    from public.debts
    where kind = 'credit_card'
      and status = 'active'
      and fee_amount is not null
      and fee_charged_through is not null
  loop
    begin
      for v_month in
        select m::date
        from generate_series(
          date_trunc('month', v_card.fee_charged_through::timestamp),
          date_trunc('month', v_today::timestamp),
          interval '1 month'
        ) as m
      loop
        v_due := v_month
          + least(
              v_card.fee_day::int,
              extract(day from v_month + interval '1 month' - interval '1 day')::int
            )
          - 1;

        if v_due > v_card.fee_charged_through and v_due <= v_today then
          insert into public.debt_entries (
            workspace_id, debt_id, kind, amount, occurred_on, note, generated
          ) values (
            v_card.workspace_id, v_card.id, 'fee', v_card.fee_amount, v_due,
            'Cuota de manejo', true
          );
        end if;
      end loop;

      update public.debts
      set fee_charged_through = v_today
      where id = v_card.id;
    exception when others then
      -- Una falla en una tarjeta no detiene las demás; se reintenta mañana
      raise warning 'charge_card_fees: tarjeta % falló: %', v_card.id, sqlerrm;
    end;
  end loop;
end;
$$;

-- 2. Categorías y purga de empresas ---------------------------------------------

create function public.check_category_workspace()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.workspace_id is distinct from old.workspace_id then
    raise exception 'Una categoría no cambia de espacio'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke execute on function public.check_category_workspace() from public, anon, authenticated;

create trigger categories_check_workspace
  before update of workspace_id on public.categories
  for each row execute function public.check_category_workspace();

create or replace function public.purge_deleted_workspaces()
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_workspace uuid;
  v_deleted integer := 0;
begin
  for v_workspace in
    select id from public.workspaces
    where type = 'business'
      and deletion_requested_at < now() - interval '30 days'
  loop
    begin
      delete from public.workspaces where id = v_workspace;
      v_deleted := v_deleted + 1;
    exception when others then
      -- Una empresa que no se puede borrar no frena las demás
      raise warning 'purge_deleted_workspaces: empresa % falló: %', v_workspace, sqlerrm;
    end;
  end loop;

  return v_deleted;
end;
$$;

-- 3. Log de deshacer del MCP ----------------------------------------------------

-- Definer: mira la operación sin pasar por la RLS de las filas del log (la
-- política de mcp_operation_rows no puede consultarse a sí misma)
create function public.mcp_operation_open_for_agent(p_operation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.mcp_operations o
    where o.id = p_operation_id
      and o.user_id = (select auth.uid())
      and o.client_id = public.mcp_agent_client_id()
  )
  and not exists (
    select 1 from public.mcp_operation_rows r
    where r.operation_id = p_operation_id
  );
$$;

revoke execute on function public.mcp_operation_open_for_agent(uuid) from public, anon;
grant execute on function public.mcp_operation_open_for_agent(uuid) to authenticated;

create policy mcp_operations_agent_own_client on public.mcp_operations
  as restrictive for insert to authenticated
  with check (
    public.mcp_agent_client_id() is null
    or client_id = public.mcp_agent_client_id()
  );

create policy mcp_operations_agent_delete_own_client on public.mcp_operations
  as restrictive for delete to authenticated
  using (
    public.mcp_agent_client_id() is null
    or client_id = public.mcp_agent_client_id()
  );

create policy mcp_operation_rows_agent_insert_open on public.mcp_operation_rows
  as restrictive for insert to authenticated
  with check (
    public.mcp_agent_client_id() is null
    or public.mcp_operation_open_for_agent(operation_id)
  );

create policy mcp_operation_rows_agent_no_update on public.mcp_operation_rows
  as restrictive for update to authenticated
  using (public.mcp_agent_client_id() is null);

create policy mcp_operation_rows_agent_no_delete on public.mcp_operation_rows
  as restrictive for delete to authenticated
  using (public.mcp_agent_client_id() is null);

-- Un agente solo cambia el estado a revertida o fallida
create function public.check_mcp_operation_agent_update()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if public.mcp_agent_client_id() is null then
    return new;
  end if;

  if new.id <> old.id
    or new.user_id <> old.user_id
    or new.workspace_id <> old.workspace_id
    or new.client_id <> old.client_id
    or new.tool <> old.tool
    or new.summary <> old.summary
    or new.row_count <> old.row_count
    or new.created_at <> old.created_at
    or new.status not in ('undone', 'failed')
  then
    raise exception 'Un agente solo marca una operación como revertida o fallida'
      using errcode = 'insufficient_privilege';
  end if;

  return new;
end;
$$;

revoke execute on function public.check_mcp_operation_agent_update() from public, anon, authenticated;

create trigger mcp_operations_check_agent_update
  before update on public.mcp_operations
  for each row execute function public.check_mcp_operation_agent_update();

-- 4. Cupo del MCP por agente ------------------------------------------------------

create or replace function public.consume_rate_limit(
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
  v_client_id text := public.mcp_agent_client_id();
  v_scope text := p_scope;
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
    or p_window_seconds > 86400
  then
    raise exception 'Límite y ventana deben ser positivos (ventana de un día como máximo)'
      using errcode = 'invalid_parameter_value';
  end if;

  -- Un agente solo cuenta sus propias peticiones al MCP, en su propio cupo,
  -- y solo si sigue autorizado
  if v_client_id is not null then
    if p_scope <> 'mcp' then
      raise exception 'Un agente no usa este ámbito de rate limit'
        using errcode = 'insufficient_privilege';
    end if;

    if not public.mcp_agent_allowed(false) then
      return false;
    end if;

    v_scope := 'mcp:' || v_client_id;
  end if;

  v_window := date_bin(
    p_window_seconds * interval '1 second',
    now(),
    timestamptz 'epoch'
  );

  insert into public.rate_limits as r (user_id, scope, window_start, hits)
  values (v_user, v_scope, v_window, 1)
  on conflict (user_id, scope, window_start)
    do update set hits = r.hits + 1
  returning r.hits into v_hits;

  return v_hits <= p_limit;
end;
$$;
