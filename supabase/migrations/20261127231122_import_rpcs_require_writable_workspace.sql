-- Las RPC de importación respetan la marca de borrado de una empresa (SPEC 58).
--
-- import_transactions, create_import (puerta de import_recurring_expenses,
-- import_debt_entries e import_goal_contributions) y undo_import son
-- SECURITY DEFINER, así que no pasan por las políticas de escritura de RLS
-- (writable_workspace_ids). Antes pedían solo is_workspace_owner y dejaban
-- escribir o deshacer en una empresa marcada para borrar. Ahora piden
-- is_workspace_writable, como el resto de escrituras.
--
-- import_transactions además limita las categorías y cuentas nuevas a 2.000,
-- el mismo tope que las filas (antes solo lo ponía Zod en la action).
--
-- Cuerpo igual al vigente salvo esos cambios. create or replace conserva los
-- permisos (revoke de anon, grant a authenticated).

create or replace function public.import_transactions(p_workspace_id uuid, p_filename text, p_sheets text[], p_stats jsonb, p_new_categories jsonb, p_rows jsonb, p_new_accounts jsonb DEFAULT '[]'::jsonb)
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
  v_account record;
  v_account_id uuid;
  v_account_ids jsonb := '{}'::jsonb; -- key → id de las cuentas nuevas
begin
  if not public.is_workspace_writable(p_workspace_id) then
    raise exception 'El espacio no existe'
      using errcode = 'insufficient_privilege';
  end if;

  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then
    raise exception 'No hay movimientos para importar'
      using errcode = 'check_violation';
  end if;

  if jsonb_array_length(p_rows) > 2000 then
    raise exception 'Máximo 2.000 filas por importación'
      using errcode = 'check_violation';
  end if;

  if jsonb_typeof(p_stats) <> 'object'
    or jsonb_typeof(p_new_categories) <> 'array'
    or jsonb_typeof(p_new_accounts) <> 'array'
  then
    raise exception 'Datos de importación inválidos'
      using errcode = 'check_violation';
  end if;

  if jsonb_array_length(p_new_categories) > 2000
    or jsonb_array_length(p_new_accounts) > 2000
  then
    raise exception 'Máximo 2.000 categorías o cuentas nuevas por importación'
      using errcode = 'check_violation';
  end if;

  insert into public.imports (workspace_id, filename, sheets, stats)
  values (p_workspace_id, p_filename, coalesce(p_sheets, '{}'), p_stats)
  returning id into v_import_id;

  for v_category in
    select *
    from jsonb_to_recordset(p_new_categories)
      as c (key text, type public.transaction_type, name text)
  loop
    insert into public.categories (workspace_id, type, name, icon, color)
    values (
      p_workspace_id,
      v_category.type,
      v_category.name,
      case v_category.type when 'expense' then 'receipt' else 'coins' end,
      case v_category.type when 'expense' then 'slate' else 'lime' end
    )
    returning id into v_category_id;

    v_category_ids := v_category_ids || jsonb_build_object(v_category.key, v_category_id);
  end loop;

  for v_account in
    select *
    from jsonb_to_recordset(p_new_accounts) as a (key text, name text)
  loop
    insert into public.accounts (workspace_id, name, kind, icon, color)
    values (p_workspace_id, v_account.name, 'other', 'wallet', 'slate')
    returning id into v_account_id;

    v_account_ids := v_account_ids || jsonb_build_object(v_account.key, v_account_id);
  end loop;

  insert into public.transactions (
    workspace_id, type, amount, category_id, occurred_on, description, note,
    account_id, import_id
  )
  select
    p_workspace_id,
    r.type,
    r.amount,
    coalesce(r.category_id, (v_category_ids ->> r.new_category_key)::uuid),
    r.occurred_on,
    r.description,
    r.note,
    coalesce(r.account_id, (v_account_ids ->> r.new_account_key)::uuid),
    v_import_id
  from jsonb_to_recordset(p_rows) as r (
    type public.transaction_type,
    amount numeric,
    occurred_on date,
    category_id uuid,
    new_category_key text,
    description text,
    note text,
    account_id uuid,
    new_account_key text
  );

  return v_import_id;
end;
$function$;

create or replace function public.create_import(p_workspace_id uuid, p_target public.import_target, p_filename text, p_sheets text[], p_stats jsonb, p_rows jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_import_id uuid;
begin
  if not public.is_workspace_writable(p_workspace_id) then
    raise exception 'El espacio no existe'
      using errcode = 'insufficient_privilege';
  end if;

  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then
    raise exception 'No hay filas para importar'
      using errcode = 'check_violation';
  end if;

  if jsonb_array_length(p_rows) > 2000 then
    raise exception 'Máximo 2.000 filas por importación'
      using errcode = 'check_violation';
  end if;

  if jsonb_typeof(p_stats) <> 'object' then
    raise exception 'Datos de importación inválidos'
      using errcode = 'check_violation';
  end if;

  insert into public.imports (workspace_id, target, filename, sheets, stats)
  values (p_workspace_id, p_target, p_filename, coalesce(p_sheets, '{}'), p_stats)
  returning id into v_import_id;

  return v_import_id;
end;
$function$;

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
      where import_id = p_import_id;

    when 'recurring_expenses' then
      delete from public.recurring_expenses
      where import_id = p_import_id;

    when 'debt_entries' then
      select d.name into v_name
      from public.debts d
      where d.status <> 'active'
        and exists (
          select 1 from public.debt_entries e
          where e.debt_id = d.id and e.import_id = p_import_id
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
      where d.id in (
        select debt_id from public.debt_entries where import_id = p_import_id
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
      where import_id = p_import_id;

    when 'goal_contributions' then
      select g.name into v_name
      from public.savings_goals g
      where g.status <> 'active'
        and exists (
          select 1 from public.goal_contributions c
          where c.goal_id = g.id and c.import_id = p_import_id
        )
      limit 1;

      if v_name is not null then
        raise exception 'Reactiva la meta «%» para deshacer la importación', v_name
          using errcode = 'check_violation';
      end if;

      select g.name into v_name
      from public.savings_goals g
      join public.goal_contributions c on c.goal_id = g.id
      where g.id in (
        select goal_id from public.goal_contributions where import_id = p_import_id
      )
      group by g.id, g.name
      having sum(case when c.import_id is distinct from p_import_id then c.amount else 0 end) < 0
      limit 1;

      if v_name is not null then
        raise exception 'Deshacer dejaría la meta «%» con ahorro negativo', v_name
          using errcode = 'check_violation';
      end if;

      delete from public.goal_contributions
      where import_id = p_import_id;
  end case;

  get diagnostics v_deleted = row_count;

  update public.imports
  set status = 'undone', undone_at = now()
  where id = p_import_id;

  return v_deleted;
end;
$function$;
