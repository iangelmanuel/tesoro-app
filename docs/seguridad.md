# Seguridad

Cómo se protege Tesoro y qué falta por aplicar en el panel de Supabase. Nace
de [SPEC 58](../specs/58-security-audit-and-hardening.md). La arquitectura
está en [`arquitectura.md`](arquitectura.md); el rendimiento, en
[`rendimiento.md`](rendimiento.md).

> Este documento solo trae conteos, categorías y arreglos. El detalle de cada
> hallazgo y sus pasos de reproducción viven fuera del repo
> (`~/security-audit-skill/tesoro-app/run-N/`), porque el repo es público.

## Supabase remoto

### Advisors de seguridad

Leídos con el MCP de Supabase (`get_advisors`, solo lectura) el 2026-11-28,
antes de aplicar las migraciones de SPEC 58, y otra vez el 2026-11-28 después
de aplicarlas (`supabase db push`). Sin avisos de nivel `ERROR`.

**`authenticated_security_definer_function_executable` (WARN, 12).** Son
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
| Protección de contraseñas filtradas (HaveIBeenPwned)                     | Authentication → Providers → Email           | Activada                                                                                           | Pendiente               |
| Largo mínimo de contraseña                                               | Authentication → Providers → Email           | 8 o más (como `config.toml`)                                                                       | Pendiente               |
| Secure password change                                                   | Authentication → Providers → Email           | Activado (SPEC 58: un token solo no cambia la contraseña)                                          | Pendiente               |
| Require current password al cambiarla, si el proyecto la ofrece          | Authentication → Providers → Email           | Activado (`changePassword` ya envía `current_password`)                                            | Pendiente               |
| Secure email change                                                      | Authentication → Providers → Email           | Activado                                                                                           | Pendiente               |
| Confirm email                                                            | Authentication → Providers → Email           | Apagado mientras Tesoro no envíe correos (ver riesgos conocidos)                                   | Pendiente               |
| Rate limits de Auth (sign-in, sign-up, refresh de token, verificaciones) | Authentication → Rate Limits                 | Al menos los de `config.toml` (`sign_in_sign_ups = 30`, `token_refresh = 150` por 5 min por IP)    | Pendiente               |
| Expiración del JWT                                                       | Authentication → Sessions / JWT              | 3600 s o menos                                                                                     | Pendiente               |
| Rotación del refresh token                                               | Authentication → Sessions                    | Activada, intervalo de reuso 10 s                                                                  | Pendiente               |
| URLs de redirección permitidas                                           | Authentication → URL Configuration           | Solo el dominio de producción (`/auth/callback`) y `http://localhost:3000/auth/callback`           | Pendiente               |
| OAuth Server: registro dinámico                                          | Authentication → OAuth Server                | Activado (lo usan los agentes MCP)                                                                 | Pendiente               |
| OAuth Server: vida del access token de los agentes                       | Authentication → OAuth Server                | La más corta que acepten los clientes; la revocación corta en la base de datos al borrar la sesión | Pendiente               |
| OAuth Server: forma del token                                            | Decodificar un token de una cuenta de prueba | `role: authenticated`, `client_id` y `session_id` (lo que asume `mcp_agent_allowed`)               | Confirmado (2026-11-28) |
| Bucket `avatars`                                                         | Storage → Buckets                            | Público, 1 MB, solo `image/webp`                                                                   | Pendiente               |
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
