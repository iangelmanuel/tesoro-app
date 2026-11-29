-- Local only (SPEC 60): `supabase start` runs this on a new database and
-- `supabase db reset` on every reset. It never reaches production (`db push`
-- only applies migrations).
--
-- Production's table permissions come from the default privileges the
-- project was created with, not from the migrations. New local Supabase
-- images no longer grant them, so without this file the app (and the e2e
-- tests) can't read their own rows locally even with RLS allowing it. These
-- are the grants production has today, read from
-- `information_schema.role_table_grants` and `role_routine_grants`:
--
-- - anon and authenticated: select, insert, update and delete on every user
--   table. RLS is what limits each row.
-- - workspaces: authenticated only updates `name` (the rest of the row is
--   owned by triggers and RPCs).
-- - Revoked on purpose in the migrations, so not here: rate_limits,
--   mcp_rate_limits and ledger_entries (select only, granted by its migration).
--
-- A new table with user data joins this list (and the matrix of
-- supabase/tests/rls_workspace_access.test.sql).

do $$
declare
  v_table text;
begin
  foreach v_table in array array[
    'account_adjustments',
    'accounts',
    'budgets',
    'business_profiles',
    'categories',
    'debt_entries',
    'debt_entry_allocations',
    'debts',
    'dismissed_recommendations',
    'goal_contributions',
    'imports',
    'mcp_connections',
    'mcp_operation_rows',
    'mcp_operations',
    'profiles',
    'receivable_installment_history',
    'recurring_expenses',
    'recurring_income_allocations',
    'recurring_incomes',
    'savings_goals',
    'transactions',
    'transfers',
    'tutorial_progress'
  ]
  loop
    execute format(
      'grant select, insert, update, delete on public.%I to anon, authenticated',
      v_table
    );
  end loop;
end;
$$;

grant select, insert, update, delete on public.workspaces to anon;
grant select, insert, delete on public.workspaces to authenticated;
grant update (name) on public.workspaces to authenticated;

grant execute on function public.check_receivable_installment_history()
  to anon, authenticated;
grant execute on function public.debts_reset_fee_cursor() to anon, authenticated;
grant execute on function public.is_workspace_owner(uuid) to anon, authenticated;
