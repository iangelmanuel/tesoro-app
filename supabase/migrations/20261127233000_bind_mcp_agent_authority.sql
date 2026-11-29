-- Autoridad de los agentes MCP en la base de datos (SPEC 58).
--
-- El token de un agente (servidor OAuth 2.1 de Supabase) es un JWT normal del
-- usuario con el claim client_id. Hasta ahora el acceso de solo lectura
-- (mcp_connections.access) y la revocación solo se aplicaban en /api/mcp: con
-- el mismo token y la clave publicable, PostgREST daba al agente toda la
-- autoridad del usuario, incluso para subirse el permiso a 'write' o para
-- seguir leyendo después de revocarlo, hasta que el token expirara.
--
-- Ahora la base de datos aplica la misma regla que el endpoint:
--   - mcp_agent_allowed(p_write): un token sin client_id (la app) pasa. El
--     de un agente necesita su sesión viva en auth.sessions (revocar borra la
--     sesión) y, para escribir, una conexión con access = 'write'.
--   - Políticas RESTRICTIVE en cada tabla de public con RLS: se suman (AND) a
--     las permisivas que ya existen, así que la app no cambia.
--   - mcp_connections: un agente no la borra ni se cambia el acceso; solo
--     puede crear su propia fila en solo lectura y tocar last_used_at.
--   - is_workspace_writable también lo pide: cubre las RPC SECURITY DEFINER
--     (importar, deshacer) que no pasan por RLS.
--   - Borrar o restaurar la cuenta o una empresa nunca se hace con un token de
--     agente.
--   - Avatares en Storage: un agente no sube ni borra archivos.
--
-- Una tabla nueva de public con RLS debe recibir las mismas cuatro políticas
-- (ver docs/arquitectura.md).

-- Helpers ---------------------------------------------------------------------

-- client_id del token actual, o null si no es de un agente
create function public.mcp_agent_client_id()
returns text
language sql
stable
set search_path = ''
as $$
  select nullif((select auth.jwt()) ->> 'client_id', '');
$$;

revoke execute on function public.mcp_agent_client_id() from public, anon;
grant execute on function public.mcp_agent_client_id() to authenticated;

-- Definer: lee auth.sessions y mcp_connections sin depender de su RLS (y sin
-- recursión cuando lo usa la política de mcp_connections)
create function public.mcp_agent_allowed(p_write boolean)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_client_id text := nullif((select auth.jwt()) ->> 'client_id', '');
  v_session_id text := (select auth.jwt()) ->> 'session_id';
begin
  if v_client_id is null then
    return true;
  end if;

  if v_session_id is not null and not exists (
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

revoke execute on function public.mcp_agent_allowed(boolean) from public, anon;
grant execute on function public.mcp_agent_allowed(boolean) to authenticated;

-- Políticas restrictivas --------------------------------------------------------

do $$
declare
  v_table text;
begin
  for v_table in
    select tablename from pg_tables
    where schemaname = 'public' and rowsecurity
      and tablename not in ('mcp_rate_limits', 'mcp_connections')
    order by 1
  loop
    execute format(
      'create policy %I on public.%I as restrictive for select to authenticated
         using ((select public.mcp_agent_allowed(false)))',
      v_table || '_agent_select', v_table
    );
    execute format(
      'create policy %I on public.%I as restrictive for insert to authenticated
         with check ((select public.mcp_agent_allowed(true)))',
      v_table || '_agent_insert', v_table
    );
    execute format(
      'create policy %I on public.%I as restrictive for update to authenticated
         using ((select public.mcp_agent_allowed(true)))
         with check ((select public.mcp_agent_allowed(true)))',
      v_table || '_agent_update', v_table
    );
    execute format(
      'create policy %I on public.%I as restrictive for delete to authenticated
         using ((select public.mcp_agent_allowed(true)))',
      v_table || '_agent_delete', v_table
    );
  end loop;
end;
$$;

-- mcp_connections -------------------------------------------------------------

create policy "mcp_connections_agent_select"
  on public.mcp_connections as restrictive for select
  to authenticated
  using ((select public.mcp_agent_allowed(false)));

create policy "mcp_connections_agent_delete"
  on public.mcp_connections as restrictive for delete
  to authenticated
  using ((select public.mcp_agent_client_id()) is null);

-- Un agente solo crea su propia fila en solo lectura (respaldo de
-- loadMcpContext) y solo actualiza last_used_at
create function public.check_mcp_connection_agent()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_client_id text := public.mcp_agent_client_id();
begin
  if v_client_id is null then
    return new;
  end if;

  if not public.mcp_agent_allowed(false) then
    raise exception 'La conexión del agente no está activa'
      using errcode = 'insufficient_privilege';
  end if;

  if tg_op = 'INSERT' then
    if new.client_id <> v_client_id or new.access <> 'read' then
      raise exception 'Un agente solo crea su conexión en solo lectura'
        using errcode = 'insufficient_privilege';
    end if;
  elsif new.client_id <> old.client_id
    or new.user_id <> old.user_id
    or new.access <> old.access
    or new.client_name is distinct from old.client_name
    or old.client_id <> v_client_id
  then
    raise exception 'Un agente no cambia su conexión'
      using errcode = 'insufficient_privilege';
  end if;

  return new;
end;
$$;

revoke execute on function public.check_mcp_connection_agent() from public, anon, authenticated;

create trigger mcp_connections_check_agent
  before insert or update on public.mcp_connections
  for each row execute function public.check_mcp_connection_agent();

-- Escrituras por RPC ----------------------------------------------------------

-- Lo usan las RPC de escritura, también las SECURITY DEFINER (importar,
-- deshacer) que no pasan por RLS
create or replace function public.is_workspace_writable(p_workspace_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select public.mcp_agent_allowed(true) and exists (
    select 1 from public.workspaces
    where id = p_workspace_id
      and owner_id = (select auth.uid())
      and deletion_requested_at is null
  );
$$;

-- Borrar o restaurar la cuenta o una empresa: nunca con un token de agente

create or replace function public.request_account_deletion()
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_requested_at timestamptz;
begin
  if (select auth.uid()) is null or public.mcp_agent_client_id() is not null then
    raise exception 'No hay sesión'
      using errcode = 'insufficient_privilege';
  end if;

  select (u.raw_app_meta_data ->> 'deletion_requested_at')::timestamptz
  into v_requested_at
  from auth.users u
  where u.id = (select auth.uid())
  for update;

  if v_requested_at is not null then
    return v_requested_at;
  end if;

  v_requested_at := now();

  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
    || jsonb_build_object('deletion_requested_at', v_requested_at)
  where id = (select auth.uid());

  return v_requested_at;
end;
$$;

create or replace function public.cancel_account_deletion()
returns void
language sql
security definer
set search_path = ''
as $$
  update auth.users
  set raw_app_meta_data = raw_app_meta_data - 'deletion_requested_at'
  where id = (select auth.uid())
    and public.mcp_agent_client_id() is null;
$$;

create or replace function public.request_workspace_deletion(p_workspace_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_requested_at timestamptz;
begin
  if public.mcp_agent_client_id() is not null then
    raise exception 'La empresa no existe'
      using errcode = 'no_data_found';
  end if;

  select w.deletion_requested_at
  into v_requested_at
  from public.workspaces w
  where w.id = p_workspace_id
    and w.owner_id = (select auth.uid())
    and w.type = 'business'
  for update;

  if not found then
    raise exception 'La empresa no existe'
      using errcode = 'no_data_found';
  end if;

  if v_requested_at is not null then
    return v_requested_at;
  end if;

  v_requested_at := now();

  update public.workspaces
  set deletion_requested_at = v_requested_at
  where id = p_workspace_id;

  return v_requested_at;
end;
$$;

create or replace function public.cancel_workspace_deletion(p_workspace_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.workspaces
  set deletion_requested_at = null
  where id = p_workspace_id
    and owner_id = (select auth.uid())
    and type = 'business'
    and public.mcp_agent_client_id() is null;
$$;

-- Storage: un agente no sube, cambia ni borra avatares -------------------------

create policy "avatars_agent_insert"
  on storage.objects as restrictive for insert
  to authenticated
  with check (bucket_id <> 'avatars' or (select public.mcp_agent_client_id()) is null);

create policy "avatars_agent_update"
  on storage.objects as restrictive for update
  to authenticated
  using (bucket_id <> 'avatars' or (select public.mcp_agent_client_id()) is null);

create policy "avatars_agent_delete"
  on storage.objects as restrictive for delete
  to authenticated
  using (bucket_id <> 'avatars' or (select public.mcp_agent_client_id()) is null);
