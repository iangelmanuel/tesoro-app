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
antes de aplicar las migraciones de SPEC 58. Sin avisos de nivel `ERROR`.

**`authenticated_security_definer_function_executable` (WARN, 11).** Son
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

### Riesgos conocidos

- **Registro sin confirmar el email.** Con "Confirm email" apagado, alguien
  puede crear una cuenta con un email ajeno. Si Supabase vincula después el
  login de Google o GitHub con ese email a esa cuenta, quien la creó
  conservaría su contraseña. El dueño lo valida con cuentas de prueba
  propias; se cierra al volver a confirmar el email, cuando Tesoro tenga un
  servicio de correo (fuera de SPEC 58).
- **Cambio de contraseña en las primeras 24 h de una sesión.** Secure
  password change pide reautenticar solo con sesiones de más de 24 h. Si el
  proyecto ofrece "Require current password", queda cerrado del todo.
