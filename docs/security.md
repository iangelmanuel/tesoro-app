# Seguridad

Cómo se protege Tesoro y qué falta por aplicar en el panel de Supabase. Nace
de [SPEC 58](../specs/58-security-audit-and-hardening.md). La arquitectura
está en [`architecture.md`](architecture.md); el rendimiento, en
[`performance.md`](performance.md).

> Este documento solo trae conteos, categorías y arreglos. El detalle de cada
> hallazgo y sus pasos de reproducción viven fuera del repo
> (`~/security-audit-skill/tesoro-app/run-N/`), porque el repo es público.

## Modelo de amenazas

Qué se protege: las finanzas de cada usuario (sus espacios Personal y
Empresa y todo lo que cuelga de ellos), su cuenta (credenciales y marca de
borrado), sus avatares y los permisos de sus agentes de IA.

| Quién                                 | Qué puede por diseño                                                  | Qué lo frena                                                                                               |
| ------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Visitante sin sesión                  | Páginas públicas, registro, login, descubrimiento OAuth               | Las RPC no se dan a `anon`; Supabase Auth limita el login y el registro                                    |
| Otro usuario                          | Sus propios datos                                                     | RLS con funciones de conjunto, llaves foráneas compuestas y triggers de mismo espacio                      |
| El propio usuario por PostgREST       | Lo mismo que la app, sin pasar por Zod ni por el rate limit de la app | RLS, `check` y triggers en la base; los jobs compartidos aíslan cada fila                                  |
| Agente MCP de solo lectura            | Leer los datos del usuario                                            | Políticas `RESTRICTIVE` `_agent_*`, `is_workspace_writable`, respuesta de solo lectura de `/api/mcp`       |
| Agente MCP con escritura              | Escribir datos del usuario y deshacer sus operaciones                 | No borra la cuenta ni la empresa, no sube avatares, no se sube el permiso, no reescribe el log de deshacer |
| Agente revocado o token sin sesión    | Nada                                                                  | `mcp_agent_allowed` exige la sesión viva; `/api/mcp` responde 401                                          |
| Token de agente puesto en una cookie  | Nada en las rutas de la app                                           | `proxy.ts` responde 401 a toda cookie cuyo JWT trae `client_id`                                            |
| Dueño de una empresa marcada a borrar | Leer y exportar; cancelar el borrado                                  | `writable_workspace_ids` en todas las políticas de escritura y en las RPC                                  |

Fuera de alcance por ahora: MFA, flujos de correo, pentest del despliegue,
cifrado por columna, CSP con nonce y WAF (ver SPEC 58).

## Cabeceras

`src/libs/security-headers.ts` las arma y `next.config.ts` las aplica a
todas las rutas (`headers()`); `security-headers.test.ts` fija sus valores.

- **Content-Security-Policy** estática: `default-src 'self'`, `script-src
'self' 'unsafe-inline'`, `style-src 'self' 'unsafe-inline'`, `img-src`
  con `data:`, `blob:`, Supabase y los avatares de Google y GitHub,
  `connect-src` con Supabase (HTTPS y WSS), `frame-ancestors 'none'`,
  `object-src 'none'`, `base-uri 'self'` y `form-action` con Supabase y los
  logins de Google y GitHub. Los orígenes de Supabase salen de
  `NEXT_PUBLIC_SUPABASE_URL`.
- **Sin nonce, a propósito.** Un nonce por petición vuelve dinámicas todas
  las páginas y rompe `cacheComponents` y `partialPrefetching` (SPEC 56c y
  57). Sin nonce, Next necesita sus scripts en línea (el payload RSC) y
  `next-themes` el suyo, por eso `script-src` lleva `'unsafe-inline'`. Las
  demás directivas van estrictas.
- `Strict-Transport-Security: max-age=63072000; includeSubDomains;
preload`, `X-Content-Type-Options: nosniff`, `Referrer-Policy:
strict-origin-when-cross-origin`, `Permissions-Policy` sin cámara,
  micrófono, geolocalización ni pagos, y `X-Frame-Options: DENY` como
  respaldo de `frame-ancestors`.
- Al agregar un origen externo (script, imagen, API), se agrega en
  `security-headers.ts` y en su test.

## Rate limiting

Por usuario, en Postgres, sin servicio externo.

- Tabla `public.rate_limits` (ventanas fijas, sin políticas ni permisos) y
  función `public.consume_rate_limit(scope, limit, window)` (`security
definer`). La clave es `auth.uid()` dentro de la función, nunca un
  parámetro. Un token de agente solo usa el ámbito `mcp`, cuenta en su
  propio cupo (`mcp:<client_id>`) y solo mientras siga autorizado.
- Los límites viven en `src/config/rate-limits.ts`; el helper de servidor es
  `consumeRateLimit` (`src/features/rate-limits/service.ts`).

| Ámbito               | Dónde                                      | Límite       |
| -------------------- | ------------------------------------------ | ------------ |
| `mcp`                | `app/api/mcp/route.ts`, por petición       | 120 / minuto |
| `export`             | `app/api/export/[workspaceId]/route.ts`    | 20 / 10 min  |
| `import`             | Las cuatro actions de importar             | 10 / 10 min  |
| `quick-actions-data` | `app/api/quick-actions/form-data/route.ts` | 60 / minuto  |

- Al pasarse: los Route Handlers responden `429` con `Retry-After`, el MCP
  responde el error de la tool y las actions el error del formulario.
- Si la RPC falla por algo pasajero, se deja pasar (el rate limit protege,
  no autoriza). Un rechazo de permiso (`42501`) no abre el cupo.
- `pg_cron` corre `purge-rate-limits` a diario y borra las ventanas de más
  de un día.
- Lo previo a la sesión (sign-in, sign-up) usa los límites de Supabase Auth
  (ver el checklist): una función para `anon` con la IP como parámetro
  dejaría a cualquiera gastar el cupo de otra IP.

## Cómo correr una ronda de auditoría

1. Instalar la skill en el proyecto (queda git-ignorada en
   `.claude/skills/security-audit/`):
   `npx skills add https://github.com/cloudflare/security-audit-skill --skill security-audit`.
2. Pedir la auditoría completa con la salida en
   `~/security-audit-skill/tesoro-app/run-N/`, fuera del repo, y las rondas
   anteriores como contexto (la skill es aditiva).
3. En esta máquina no hay sandbox de SO: la auditoría es solo de fuente y lo
   que necesite ejecución queda en `needs_validation`.
4. Cada `needs_validation` que se pueda probar se resuelve con un test
   (pgTAP en `supabase/tests/` o Vitest junto al módulo) que falla sin el
   arreglo. Si falla, el hallazgo pasa a confirmado y se arregla.
5. El repo, el PR y el CHANGELOG describen la corrección, nunca el ataque.

## Supabase remoto

### Advisors de seguridad

Leídos con el MCP de Supabase (`get_advisors`, solo lectura) el 2026-11-28,
antes de aplicar las migraciones de SPEC 58 y otra vez después de aplicar
las tres rondas (`supabase db push`, hasta
`20261128030000_round_3_hardening`). Sin avisos de nivel `ERROR`. Ese día,
consultas de solo lectura no encontraron filas con categorías de otro
espacio, cursores de cuotas hacia atrás ni corridas fallidas de los jobs.

**`authenticated_security_definer_function_executable` (WARN, 13).** Son
RPC del producto que `authenticated` debe poder llamar. Cada una amarra su
objetivo al usuario dentro de la función, así que se quedan como
`SECURITY DEFINER`:

| Función                                                                                                | Por qué es definer                                  | Qué la acota                                                                                                                  |
| ------------------------------------------------------------------------------------------------------ | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `import_transactions`, `import_recurring_expenses`, `import_debt_entries`, `import_goal_contributions` | Inserta en bloque, todo o nada, en varias tablas    | `is_workspace_writable` (dueño, sin marca de borrado y, con token de agente, acceso de escritura) y triggers de mismo espacio |
| `undo_import`                                                                                          | Borra las filas de una importación en varias tablas | `is_workspace_writable` del espacio de la importación                                                                         |
| `request_account_deletion`, `cancel_account_deletion`                                                  | Escribe `auth.users.raw_app_meta_data`              | Solo `auth.uid()`; nunca con token de agente                                                                                  |
| `request_workspace_deletion`, `cancel_workspace_deletion`                                              | Escribe la marca, que no es columna editable        | Dueño y tipo `business`; nunca con token de agente                                                                            |
| `has_password`                                                                                         | Lee `auth.users.encrypted_password`                 | Solo `auth.uid()`, solo devuelve un booleano                                                                                  |
| `consume_rate_limit` (reemplaza a `mcp_hit_rate_limit`)                                                | Escribe `rate_limits`, que no tiene permisos        | Clave `auth.uid()`; ámbitos de una lista fija                                                                                 |
| `mcp_agent_allowed`                                                                                    | Lee `auth.sessions` y `mcp_connections`             | Solo el token actual; devuelve un booleano                                                                                    |
| `mcp_operation_open_for_agent`                                                                         | Lee el log del MCP sin la RLS de sus filas          | Solo el token actual y sus operaciones; devuelve un booleano                                                                  |

**`auth_leaked_password_protection` (WARN, 1).** Configuración del panel:
ver el checklist.

**`rls_enabled_no_policy` (INFO, 1).** `mcp_rate_limits` (y desde SPEC 58
`rate_limits`, que la reemplaza): RLS activo sin políticas ni permisos, a
propósito. Solo la toca su función.

### Checklist del panel

`supabase/config.toml` solo configura el stack local. Esto se aplica a mano
en el panel del proyecto. Estado: **pendiente** hasta que el dueño lo marque.

| Ajuste                                                                   | Dónde                                        | Valor esperado                                                                                     | Estado                  |
| ------------------------------------------------------------------------ | -------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------- |
| Protección de contraseñas filtradas (HaveIBeenPwned)                     | Authentication → Providers → Email           | Activada                                                                                           | Pendiente (plan Pro)    |
| Largo mínimo de contraseña                                               | Authentication → Providers → Email           | 8 o más (como `config.toml`)                                                                       | Aplicado (2026-11-29)   |
| Secure password change                                                   | Authentication → Providers → Email           | Activado (SPEC 58: un token solo no cambia la contraseña)                                          | Aplicado (2026-11-29)   |
| Require current password al cambiarla, si el proyecto la ofrece          | Authentication → Providers → Email           | Activado (`changePassword` ya envía `current_password`)                                            | Aplicado (2026-11-29)   |
| Secure email change                                                      | Authentication → Providers → Email           | Activado                                                                                           | Aplicado (2026-11-29)   |
| Confirm email                                                            | Authentication → Providers → Email           | Apagado mientras Tesoro no envíe correos (ver riesgos conocidos)                                   | Aplicado (2026-11-29)   |
| Rate limits de Auth (sign-in, sign-up, refresh de token, verificaciones) | Authentication → Rate Limits                 | Al menos los de `config.toml` (`sign_in_sign_ups = 30`, `token_refresh = 150` por 5 min por IP)    | Aplicado (2026-11-29)   |
| Expiración del JWT                                                       | `exp - iat` del access token de una sesión   | 3600 s o menos                                                                                     | Confirmado (2026-11-29) |
| Rotación del refresh token                                               | Authentication → Sessions                    | Activada, intervalo de reuso 10 s                                                                  | Aplicado (2026-11-29)   |
| URLs de redirección permitidas                                           | Authentication → URL Configuration           | Solo el dominio de producción (`/auth/callback`) y `http://localhost:3000/auth/callback`           | Aplicado (2026-11-29)   |
| OAuth Server: registro dinámico                                          | Authentication → OAuth Server                | Activado (lo usan los agentes MCP)                                                                 | Aplicado (2026-11-29)   |
| OAuth Server: vida del access token de los agentes                       | Authentication → OAuth Server                | La más corta que acepten los clientes; la revocación corta en la base de datos al borrar la sesión | Aplicado (2026-11-29)   |
| OAuth Server: forma del token                                            | Decodificar un token de una cuenta de prueba | `role: authenticated`, `client_id` y `session_id` (lo que asume `mcp_agent_allowed`)               | Confirmado (2026-11-28) |
| Bucket `avatars`                                                         | Storage → Buckets                            | Público, 1 MB, solo `image/webp`                                                                   | Confirmado (2026-11-28) |
| `statement_timeout` de `authenticated` y `authenticator`                 | SQL de solo lectura sobre `pg_roles`         | 8 s o menos (acota cada RPC de reportes)                                                           | Confirmado (2026-11-28) |
| Tamaño máximo del cuerpo en la API y tope de gasto                       | Settings → API / Billing                     | Los valores por defecto, con el tope de gasto activo                                               | Pendiente               |

### Riesgos conocidos

- **Registro sin confirmar el email.** Con "Confirm email" apagado, alguien
  puede crear una cuenta con un email ajeno. Si Supabase vincula después el
  login de Google o GitHub con ese email a esa cuenta, quien la creó
  conservaría su contraseña. El dueño lo valida con cuentas de prueba
  propias; se cierra al volver a confirmar el email, cuando Tesoro tenga un
  servicio de correo (fuera de SPEC 58).
- **Cambio de contraseña o de email con un token suelto.** La app protege
  sus propias actions, pero cualquier token del usuario (también el de un
  agente MCP) puede llamar directo a Supabase Auth. Secure password change
  pide reautenticar solo con sesiones de más de 24 h, y con "Confirm email"
  apagado un cambio de email puede aplicarse sin confirmación. Se cierra con
  "Require current password" y "Secure email change" en el panel (ver el
  checklist); el dueño lo valida con cuentas de prueba.
- **Registro dinámico de clientes OAuth.** Cualquiera puede registrar un
  agente con el nombre que quiera. La pantalla de consentimiento muestra a
  qué destino va el permiso y propone solo lectura; el riesgo que queda es
  que el usuario apruebe un destino que no reconoce.
- **RPC de reportes con periodos largos.** `monthly_totals`,
  `score_monthly_inputs`, `recurring_occurrences` y
  `account_balances_by_month` aceptan cualquier rango de fechas, porque las
  fechas del usuario no tienen tope y un límite rompería exportaciones
  legítimas. Cada llamada la corta `statement_timeout` (ver el checklist).

## Auditorías

Rondas de la skill `security-audit` de Cloudflare en modo completo, solo de
fuente (ver SPEC 58). Los hallazgos que necesitaban ejecución se
resolvieron con un test (pgTAP o Vitest) que falla sin el arreglo.

### Ronda 1

- 6 hallazgos `needs_validation`, ningún `confirmed` en la auditoría.
- Resueltos con test y arreglados: 4 (redirección tras el login, RPC de
  importar en una empresa marcada, autoridad de los agentes MCP en la base de
  datos, lotes JSON-RPC en el MCP).
- Arreglado en parte: 1 (cambio de contraseña sin reautenticar; el resto es
  configuración del panel).
- Pendiente del dueño: 1 (vinculación de identidades sin confirmar el email).

### Ronda 2

- 10 registros: 4 de la ronda 1 rechazados (arreglados), 6
  `needs_validation`; ningún `confirmed` en la auditoría.
- Resueltos con test y arreglados: 2 (normalización de la redirección tras el
  login; cupos del rate limit gastados con un token de agente).
- Siguen pendientes del dueño: 4 (los 2 de la ronda 1 y 2 de recursos:
  periodos de las RPC de reportes y volumen de escrituras directas; ver
  riesgos conocidos y el checklist).
- Endurecimiento sin hallazgo propio:
  - un token de agente sin `session_id` ya no pasa `mcp_agent_allowed`;
  - `undo_import` solo toca filas del espacio de la importación;
  - budgets, deudas, entradas de deuda, metas, aportes y gastos fijos ya no
    reciben escrituras en una empresa marcada para borrar;
  - tope de 2.000 categorías nuevas en `import_recurring_expenses`;
  - tope de 1 MB al cuerpo de `/api/mcp` (413);
  - un test de catálogo exige las cuatro políticas de agente en toda tabla
    con RLS;
  - runner de CI fijo (`ubuntu-24.04`) y espera de 7 días en Dependabot
    para npm.
- Quedan como notas, sin cambio: `'unsafe-inline'` en `script-src` (la CSP
  no lleva nonce a propósito), el limitador deja pasar si la RPC falla y las
  ventanas fijas permiten hasta el doble en el borde.

### Ronda 3

- 13 registros: 2 de la ronda 2 rechazados (arreglados), 11
  `needs_validation`; ningún `confirmed` en la auditoría.
- Resueltos con test y arreglados: 7.
  - Cuotas de manejo: el job diario ya no cobra desde una fecha que el
    usuario puso hacia atrás.
  - Purga de empresas: una referencia de otro espacio ya no la frena para
    todos, y una categoría ya no cambia de espacio.
  - Log de deshacer del MCP: un agente ya no puede reescribirlo.
  - Cupo del MCP: cada agente tiene el suyo.
  - Rate limit: un rechazo de permiso ya no abre el cupo, y las rutas con
    cookie rechazan el token de un agente.
  - Consentimiento OAuth: con un token de agente en la cookie ya no se
    aprueban ni revocan permisos.
- Mitigado en la app, con validación pendiente del dueño: 1 (la pantalla de
  consentimiento muestra el destino del permiso y propone solo lectura).
- Siguen pendientes del dueño: 4.
  - Cambio de contraseña o de email directo en Supabase Auth.
  - Vinculación de identidades sin confirmar el email.
  - Periodos de las RPC de reportes.
  - Volumen de escrituras directas.
- Quedan como notas, sin cambio:
  - el cuerpo del MCP sin `Content-Length` se lee completo antes del tope;
  - `profiles` no tiene permisos por columna (solo afecta la fila propia);
  - las purgas de cuentas y del MCP no aíslan fila por fila (no se encontró
    una fila que un usuario pueda envenenar);
  - `has_password` no pasa por `mcp_agent_allowed`.
