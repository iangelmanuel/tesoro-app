-- Endurecimiento de la ronda 2 de la auditoría (SPEC 58).
--
-- 1. mcp_agent_allowed: un token de agente (con client_id) sin session_id ya
--    no pasa. Hoy el servidor OAuth siempre lo emite; si un día no, la
--    revocación no debe dejar de aplicar en la base de datos.
-- 2. consume_rate_limit: un token de agente solo cuenta en el ámbito 'mcp' y
--    solo si sigue autorizado (sesión viva). Así no gasta los cupos de
--    exportar o importar del dueño. La ventana queda en un día como máximo,
--    lo mismo que guarda purge-rate-limits.
-- 3. undo_import: borra y revisa solo filas del espacio de la importación.
--    import_id es una llave foránea simple a imports(id): una fila de otro
--    espacio que apunte al mismo id no se toca.
-- 4. Las políticas de escritura de budgets, debts, debt_entries,
--    goal_contributions, recurring_expenses y savings_goals pasan de
--    owned_workspace_ids a writable_workspace_ids, como el resto: una empresa
--    marcada para borrar no recibe escrituras por PostgREST.
-- 5. import_recurring_expenses limita las categorías nuevas a 2.000, como
--    import_transactions.
--
-- create or replace conserva los permisos de cada función.

-- 1. mcp_agent_allowed ---------------------------------------------------------

create or replace function public.mcp_agent_allowed(p_write boolean)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_client_id text := nullif((select auth.jwt()) ->> 'client_id', '');
  v_session_id text := nullif((select auth.jwt()) ->> 'session_id', '');
begin
  if v_client_id is null then
    return true;
  end if;

  -- Sin sesión no hay forma de saber si el agente fue revocado
  if v_session_id is null or not exists (
    select 1 from auth.sessions s
    where s.id::text = v_session_id and s.user_id = (select auth.uid())
  ) then
    return false;
  end if;

  if not p_write then
    return true;
  end if;

  return exists (
    select 1 from public.mcp_connections c
    where c.user_id = (select auth.uid())
      and c.client_id = v_client_id
      and c.access = 'write'
  );
end;
$$;

-- 2. consume_rate_limit --------------------------------------------------------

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

  -- Un agente solo cuenta sus propias peticiones al MCP, y solo si sigue
  -- autorizado: no gasta el cupo de la app ni el de otros agentes
  if public.mcp_agent_client_id() is not null then
    if p_scope <> 'mcp' then
      raise exception 'Un agente no usa este ámbito de rate limit'
        using errcode = 'insufficient_privilege';
    end if;

    if not public.mcp_agent_allowed(false) then
      return false;
    end if;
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

-- 3. undo_import ----------------------------------------------------------------

create or replace function public.undo_import(p_import_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_import public.imports;
  v_deleted integer;
  v_name text;
begin
  select * into v_import
  from public.imports
  where id = p_import_id
  for update;

  if not found or not public.is_workspace_writable(v_import.workspace_id) then
    raise exception 'La importación no existe'
      using errcode = 'no_data_found';
  end if;

  if v_import.status = 'undone' then
    raise exception 'La importación ya se deshizo'
      using errcode = 'check_violation';
  end if;

  case v_import.target
    when 'transactions' then
      delete from public.transactions
      where import_id = p_import_id
        and workspace_id = v_import.workspace_id;

    when 'recurring_expenses' then
      delete from public.recurring_expenses
      where import_id = p_import_id
        and workspace_id = v_import.workspace_id;

    when 'debt_entries' then
      select d.name into v_name
      from public.debts d
      where d.workspace_id = v_import.workspace_id
        and d.status <> 'active'
        and exists (
          select 1 from public.debt_entries e
          where e.debt_id = d.id
            and e.import_id = p_import_id
            and e.workspace_id = v_import.workspace_id
        )
      limit 1;

      if v_name is not null then
        raise exception 'Reactiva la deuda «%» para deshacer la importación', v_name
          using errcode = 'check_violation';
      end if;

      -- saldo = inicial − pagos + ajustes; sin las entradas del import
      select d.name into v_name
      from public.debts d
      join public.debt_entries e on e.debt_id = d.id
      where d.workspace_id = v_import.workspace_id
        and d.id in (
          select debt_id from public.debt_entries
          where import_id = p_import_id
            and workspace_id = v_import.workspace_id
        )
      group by d.id, d.name, d.opening_balance
      having d.opening_balance
        + sum(case when e.import_id is distinct from p_import_id then
            case e.kind when 'payment' then -e.amount else e.amount end
          else 0 end) < 0
      limit 1;

      if v_name is not null then
        raise exception 'Deshacer dejaría la deuda «%» con saldo negativo', v_name
          using errcode = 'check_violation';
      end if;

      delete from public.debt_entries
      where import_id = p_import_id
        and workspace_id = v_import.workspace_id;

    when 'goal_contributions' then
      select g.name into v_name
      from public.savings_goals g
      where g.workspace_id = v_import.workspace_id
        and g.status <> 'active'
        and exists (
          select 1 from public.goal_contributions c
          where c.goal_id = g.id
            and c.import_id = p_import_id
            and c.workspace_id = v_import.workspace_id
        )
      limit 1;

      if v_name is not null then
        raise exception 'Reactiva la meta «%» para deshacer la importación', v_name
          using errcode = 'check_violation';
      end if;

      select g.name into v_name
      from public.savings_goals g
      join public.goal_contributions c on c.goal_id = g.id
      where g.workspace_id = v_import.workspace_id
        and g.id in (
          select goal_id from public.goal_contributions
          where import_id = p_import_id
            and workspace_id = v_import.workspace_id
        )
      group by g.id, g.name
      having sum(case when c.import_id is distinct from p_import_id then c.amount else 0 end) < 0
      limit 1;

      if v_name is not null then
        raise exception 'Deshacer dejaría la meta «%» con ahorro negativo', v_name
          using errcode = 'check_violation';
      end if;

      delete from public.goal_contributions
      where import_id = p_import_id
        and workspace_id = v_import.workspace_id;
  end case;

  get diagnostics v_deleted = row_count;

  update public.imports
  set status = 'undone', undone_at = now()
  where id = p_import_id;

  return v_deleted;
end;
$function$;

-- 4. Políticas de escritura -----------------------------------------------------

alter policy budgets_insert_own on public.budgets
  with check (workspace_id = any (array(select public.writable_workspace_ids())));
alter policy budgets_update_own on public.budgets
  using (workspace_id = any (array(select public.writable_workspace_ids())))
  with check (workspace_id = any (array(select public.writable_workspace_ids())));
alter policy budgets_delete_own on public.budgets
  using (workspace_id = any (array(select public.writable_workspace_ids())));

alter policy debts_insert_own on public.debts
  with check (workspace_id = any (array(select public.writable_workspace_ids())));
alter policy debts_update_own on public.debts
  using (workspace_id = any (array(select public.writable_workspace_ids())))
  with check (workspace_id = any (array(select public.writable_workspace_ids())));

alter policy debt_entries_insert_own on public.debt_entries
  with check (workspace_id = any (array(select public.writable_workspace_ids())));
alter policy debt_entries_update_own on public.debt_entries
  using (workspace_id = any (array(select public.writable_workspace_ids())))
  with check (workspace_id = any (array(select public.writable_workspace_ids())));
alter policy debt_entries_delete_own on public.debt_entries
  using (workspace_id = any (array(select public.writable_workspace_ids())));

alter policy goal_contributions_insert_own on public.goal_contributions
  with check (workspace_id = any (array(select public.writable_workspace_ids())));
alter policy goal_contributions_update_own on public.goal_contributions
  using (workspace_id = any (array(select public.writable_workspace_ids())))
  with check (workspace_id = any (array(select public.writable_workspace_ids())));
alter policy goal_contributions_delete_own on public.goal_contributions
  using (workspace_id = any (array(select public.writable_workspace_ids())));

alter policy recurring_expenses_insert_own on public.recurring_expenses
  with check (workspace_id = any (array(select public.writable_workspace_ids())));
alter policy recurring_expenses_update_own on public.recurring_expenses
  using (workspace_id = any (array(select public.writable_workspace_ids())))
  with check (workspace_id = any (array(select public.writable_workspace_ids())));
alter policy recurring_expenses_delete_own on public.recurring_expenses
  using (workspace_id = any (array(select public.writable_workspace_ids())));

alter policy savings_goals_insert_own on public.savings_goals
  with check (workspace_id = any (array(select public.writable_workspace_ids())));
alter policy savings_goals_update_own on public.savings_goals
  using (workspace_id = any (array(select public.writable_workspace_ids())))
  with check (workspace_id = any (array(select public.writable_workspace_ids())));

-- 5. import_recurring_expenses --------------------------------------------------

create or replace function public.import_recurring_expenses(p_workspace_id uuid, p_filename text, p_sheets text[], p_stats jsonb, p_new_categories jsonb, p_rows jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_import_id uuid;
  v_category record;
  v_category_id uuid;
  v_category_ids jsonb := '{}'::jsonb; -- key → id de las categorías nuevas
begin
  v_import_id := public.create_import(
    p_workspace_id, 'recurring_expenses', p_filename, p_sheets, p_stats, p_rows
  );

  if jsonb_typeof(p_new_categories) <> 'array' then
    raise exception 'Datos de importación inválidos'
      using errcode = 'check_violation';
  end if;

  if jsonb_array_length(p_new_categories) > 2000 then
    raise exception 'Máximo 2.000 categorías nuevas por importación'
      using errcode = 'check_violation';
  end if;

  for v_category in
    select * from jsonb_to_recordset(p_new_categories) as c (key text, name text)
  loop
    insert into public.categories (workspace_id, type, name, icon, color)
    values (p_workspace_id, 'expense', v_category.name, 'receipt', 'slate')
    returning id into v_category_id;

    v_category_ids := v_category_ids || jsonb_build_object(v_category.key, v_category_id);
  end loop;

  insert into public.recurring_expenses (
    workspace_id, name, amount, category_id, frequency, day_of_month,
    month_of_year, starts_on, ends_on, is_active, import_id
  )
  select
    p_workspace_id,
    r.name,
    r.amount,
    coalesce(r.category_id, (v_category_ids ->> r.new_category_key)::uuid),
    r.frequency,
    r.day_of_month,
    r.month_of_year,
    r.starts_on,
    r.ends_on,
    true,
    v_import_id
  from jsonb_to_recordset(p_rows) as r (
    name text,
    amount numeric,
    category_id uuid,
    new_category_key text,
    frequency public.recurring_frequency,
    day_of_month smallint,
    month_of_year smallint,
    starts_on date,
    ends_on date
  );

  return v_import_id;
end;
$function$;
