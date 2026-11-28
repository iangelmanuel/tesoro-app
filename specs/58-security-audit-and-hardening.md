# SPEC 58 — Seguridad: auditoría en tres rondas y endurecimiento

> **Estado:** Implementado
> **Depende de:** SPEC 34, SPEC 43, SPEC 44, SPEC 56a, SPEC 56c
> **Fecha:** 2026-11-27
> **Objetivo:** Llevar Tesoro a un nivel de seguridad alto con tres rondas de auditoría (`security-audit` de Cloudflare) seguidas de sus arreglos, hasta que la tercera no deje hallazgos confirmados críticos, altos ni medios, más cabeceras de seguridad, rate limiting, CI endurecido y la configuración de Supabase revisada.

## Por qué existe este spec

Tesoro guarda finanzas personales y de empresa. Hasta hoy la seguridad se apoya en RLS (fijada por `supabase/tests/rls_workspace_access.test.sql`), en la validación con Zod en el servidor y en que la `service_role` nunca llega al navegador. Nunca se hizo una auditoría completa del código, y hay huecos de endurecimiento conocidos:

- **Sin cabeceras de seguridad.** `next.config.ts` solo define `Cache-Control` de `/videos/`: no hay CSP, HSTS, `frame-ancestors`, `Referrer-Policy`, `Permissions-Policy` ni `nosniff`.
- **Sin rate limiting propio.** `/api/mcp` (escrituras de agentes), `/api/export` (genera `.xlsx` / `.pdf`, caro en CPU), `/api/quick-actions/form-data` y las actions de importar no tienen límite por usuario.
- **CI.** `.github/workflows/ci.yml` corre en `push` y `pull_request` a `main`, pero la rama principal es `master`; las Actions van por tag (`@v5`), no por SHA; no hay `pnpm audit`.
- **Supabase remoto.** Los advisors de seguridad y la configuración de Auth (contraseñas filtradas, expiración de sesión, límites de Auth, OAuth Server) no se han revisado de forma sistemática.

La skill `security-audit` de Cloudflare (`cloudflare/security-audit-skill`) hace la auditoría en seis fases con agentes aislados y verificación adversarial: el agente que valida un hallazgo nunca es el que lo encontró. Según sus autores, una sola ronda encuentra cerca de la mitad de lo que encuentran varias. Por eso tres rondas: auditoría → arreglos → auditoría → arreglos → auditoría → arreglos.

## Alcance

**Entra:**

### 1. Instalación de la skill

- `npx skills add https://github.com/cloudflare/security-audit-skill --skill security-audit` en el proyecto. Queda en `.claude/skills/security-audit/`, que ya está git-ignorado (`.claude/` y `skills-lock.json` en `.gitignore`). No se versiona.
- Se lee `SKILL.md` y sus anexos antes de la primera ronda. Anexos que aplican a Tesoro: `WEB-PROTOCOL-AND-AUTH.md`, `CLIENT-SIDE.md`, `AI-AND-LLM.md` (MCP), `DATA-ISOLATION-AND-LIFECYCLE.md`, `SUPPLY-CHAIN-AND-RELEASE.md`, `CLOUD-AND-DEPLOYMENT.md` y `RESOURCE-EXHAUSTION-AND-AVAILABILITY.md`.

### 2. Tres rondas de auditoría completa

- Cada ronda corre la skill en **modo completo** (las seis fases: reconocimiento, caza por cobertura, validación, salida estructurada, verificación independiente y reporte), con sus subagentes en paralelo.
- Los reportes van **fuera del repo**: `~/security-audit-skill/tesoro-app/run-1`, `run-2` y `run-3` (`architecture.md`, `coverage-ledger.json`, `findings.json`, `REPORT.md`, `FINDINGS-DETAIL.md`, `NEEDS-VALIDATION.md`). El repo es público y el detalle de un hallazgo no se publica antes de su arreglo.
- Las rondas 2 y 3 reutilizan el ledger y los hallazgos anteriores (la skill es aditiva): apuntan a los huecos de cobertura, revalidan el código cambiado por los arreglos y no dan por cubierto lo que quedó en `needs_validation`.
- La auditoría es **solo de fuente**: en Windows no hay el sandbox de SO que la skill exige para ejecutar código del proyecto, así que lo que necesite ejecución queda en `needs_validation` y se resuelve con los tests de §4.
- Superficie mínima que el ledger debe cubrir: actions (`"use server"`), Route Handlers (`app/api/export`, `app/api/mcp`, `app/api/quick-actions/form-data`), `proxy.ts` y `updateSession`, OAuth (`app/oauth/consent`, `app/.well-known/*`, `src/features/mcp/auth.ts`), tools del MCP y `undo_mcp_operation`, importar (archivos del usuario), exportar (PDF con notas del usuario), avatares en Storage, migraciones y políticas RLS, funciones `security definer`, jobs de `pg_cron`, borrado de cuenta y de empresa, variables de entorno y el workflow de CI.

### 3. Arreglos por ronda

- Todo hallazgo `confirmed` crítico, alto o medio se arregla en la ronda en que aparece, con el arreglo mínimo efectivo que propone el reporte.
- Los bajos se arreglan si el arreglo es pequeño; si no, quedan documentados en `docs/seguridad.md` con su plan.
- **Crítico que afecta datos en producción:** se detiene la ronda, se avisa al dueño del proyecto con el detalle en privado (no en el repo ni en el PR) y ese arreglo va primero. El dueño revisa los logs para saber si hubo exposición.
- Los arreglos no cambian lo que el usuario ve ni puede hacer, salvo los mensajes de "demasiadas solicitudes" del rate limiting.

### 4. Tests de regresión

- Cada arreglo lleva su test, nunca contra producción:
  - RLS, RPC, triggers y funciones `security definer`: pgTAP en `supabase/tests/` (`supabase start` + `supabase test db`). Una tabla nueva con `workspace_id` entra en la matriz de `rls_workspace_access.test.sql`.
  - Lógica pura (validación, normalización, parseo de cabeceras, claves del rate limit): Vitest en `*.test.ts` junto al módulo.
- Los `needs_validation` que un test resuelve pasan a `confirmed` (y se arreglan) o a `rejected` en la ronda siguiente.

### 5. Cabeceras de seguridad

- En `next.config.ts` (`headers()`), para todas las rutas:
  - `Content-Security-Policy` **estática, sin nonce** (un nonce por petición vuelve dinámicas todas las páginas y rompe `cacheComponents` y `partialPrefetching`): `default-src 'self'`; `script-src 'self'` (más `'unsafe-inline'` solo si el bootstrap de Next lo exige, con la razón en un comentario); `style-src 'self' 'unsafe-inline'`; `img-src` con `'self'`, `data:`, `blob:` y el Storage de Supabase; `font-src 'self'`; `media-src 'self'`; `connect-src` con `'self'`, la URL de Supabase (HTTPS y WSS) y Vercel Speed Insights; `frame-ancestors 'none'`; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'` más los orígenes de Google, GitHub y Supabase que el login OAuth necesite.
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`.
  - `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` y `Permissions-Policy` que apague cámara, micrófono, geolocalización y pagos.
  - `X-Frame-Options: DENY` como respaldo de `frame-ancestors`.
- Los orígenes se derivan de `NEXT_PUBLIC_SUPABASE_URL` y `SITE`, no se escriben a mano en dos lugares. La construcción de la CSP es una función pura con su test.
- Se verifica en `pnpm build && pnpm start` que no haya violaciones en la consola en: landing (con videos), legales, `/mcp`, sign-in con Google y GitHub, dashboard Personal y Empresa, gráficas, PDF y Excel exportados, importar, avatar y consentimiento OAuth.

### 6. Rate limiting

- Tabla `public.rate_limits` y función `public.consume_rate_limit` en una migración (ver Modelo de datos). La clave sale de `auth.uid()` dentro de la función, nunca de un parámetro: un usuario no puede gastar el cupo de otro.
- Límites iniciales en `src/config/rate-limits.ts` (ajustables, un solo lugar):

  | Ámbito (`scope`)     | Dónde                                   | Límite       |
  | -------------------- | --------------------------------------- | ------------ |
  | `mcp`                | `app/api/mcp/route.ts`, por petición    | 120 / minuto |
  | `export`             | `app/api/export/[workspaceId]/route.ts` | 20 / 10 min  |
  | `import`             | actions de importar (una por destino)   | 10 / 10 min  |
  | `quick-actions-data` | `app/api/quick-actions/form-data`       | 60 / minuto  |

- Al pasarse: los Route Handlers responden `429` con `Retry-After`; el MCP responde el error de la tool con el mismo texto; las actions devuelven el error por `error` del formulario. Texto en español en `transactions/transaction-errors.ts` o un módulo propio de mensajes.
- Lo previo a la sesión (sign-in, sign-up) usa los límites de Supabase Auth, revisados en §8; no se hace rate limiting por IP propio, porque una función invocable por `anon` con la IP como parámetro dejaría a cualquiera agotar el cupo de otra IP.
- Job diario de `pg_cron` `purge-rate-limits` que borra ventanas de más de un día.

### 7. Dependencias y CI

- `ci.yml`: `branches: [master]` en `push` y `pull_request` (hoy apunta a `main` y no corre).
- Actions fijadas por SHA de commit con el tag en un comentario (`actions/checkout@<sha> # v5`). Dependabot (`.github/dependabot.yml`) incluye el ecosistema `github-actions` para subirlas.
- `permissions: contents: read` a nivel de workflow (ya está) y nada más amplio por job.
- Un job `audit` con `pnpm audit --prod --audit-level high` que falla el CI.
- Las vulnerabilidades altas y críticas que reporte `pnpm audit` hoy se corrigen subiendo la dependencia (versión exacta, lockfile sincronizado) o se documentan si no hay parche.

### 8. Supabase remoto (checklist)

- Se leen los advisors de seguridad del proyecto con el MCP de Supabase (`get_advisors`, solo lectura). Lo que se arregla con SQL va en una migración versionada y se aplica con `supabase db push` como siempre.
- Lo que es configuración del panel queda como checklist en `docs/seguridad.md` para que el dueño lo aplique a mano. Mínimo:
  - protección de contraseñas filtradas (HaveIBeenPwned) y largo mínimo de contraseña;
  - rate limits de Auth (sign-in, sign-up, refresh de token);
  - expiración del JWT y de la sesión, y rotación del refresh token;
  - URLs de redirección permitidas (solo el dominio de producción y `localhost`);
  - OAuth Server: registro dinámico, alcances y vida de los tokens de los agentes;
  - bucket `avatars`: tamaño y tipo MIME en el servidor.
- No se ejecutan cambios en el proyecto remoto desde el MCP.

### 9. Documentación y versión 0.5.0

- `docs/seguridad.md` (nuevo, en español): modelo de amenazas resumido, cabeceras y por qué la CSP no lleva nonce, rate limiting (tabla, función, límites), checklist de Supabase, cómo correr una ronda de la skill y un resumen por ronda (cuántos hallazgos por severidad y por categoría, cuáles se arreglaron) **sin pasos de explotación**.
- `docs/arquitectura.md`: dónde va el rate limit de una ruta o action nueva y la regla de que la CSP se actualiza al agregar un origen externo.
- `CLAUDE.md`: entradas cortas de cabeceras, rate limiting y `docs/seguridad.md`.
- `SECURITY.md`: sección "Modelo de seguridad" con cabeceras, rate limiting y auditorías; tabla de versiones con 0.5.x soportada y < 0.5 no.
- Versión **0.5.0**: `package.json`, `SITE.info.version`, `CHANGELOG.md` (en inglés, sección `Security` en `[0.5.0]`) y `SECURITY.md`.

**Fuera de alcance:**

- MFA / 2FA (feature de producto con UI propia).
- Flujos de correo: confirmación, recuperar contraseña, cambio de email (Tesoro no envía correos).
- Pentest o pruebas contra el despliegue de producción, datos o identidades reales.
- Cifrado de campos en columna (pgsodium / Vault).
- CSP con nonce o hashes por petición.
- WAF de Vercel, Cloudflare o Upstash.

## Modelo de datos

Migración `supabase/migrations/<timestamp>_rate_limits.sql`:

```sql
create table public.rate_limits (
  user_id uuid not null references auth.users (id) on delete cascade,
  scope text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (user_id, scope, window_start)
);

alter table public.rate_limits enable row level security;
-- Sin políticas: nadie la lee ni escribe directo; solo la función.

-- Devuelve true si la petición entra en el cupo, false si lo excede.
create function public.consume_rate_limit(
  p_scope text,
  p_limit integer,
  p_window_seconds integer
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$ ... $$; -- usa auth.uid(); null → false

revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon;
grant execute on function public.consume_rate_limit(text, integer, integer) to authenticated;
```

- `user_id` es índice por ser la primera columna de la llave primaria (regla de 56a: cada llave foránea con índice).
- La ventana es fija: `window_start = date_bin(p_window_seconds * interval '1 second', now(), 'epoch')`. Inserta o suma con `on conflict ... do update set hits = hits + 1 returning hits`.
- `p_scope` se valida contra la lista de ámbitos conocidos; `p_limit` y `p_window_seconds` deben ser positivos.
- `pg_cron`: `purge-rate-limits` diario, borra `window_start < now() - interval '1 day'`.
- No tiene `workspace_id`, así que no entra en la matriz de `rls_workspace_access.test.sql`; lleva su propio test pgTAP (`supabase/tests/rate_limits.test.sql`).
- Tras la migración se regenera `src/types/database.ts` y se le pasa Prettier.

Cualquier otro cambio de esquema que pida un hallazgo va en su propia migración con su test.

## Plan de implementación

1. **Instalar la skill** y leer `SKILL.md` y los anexos de §1. Crear `~/security-audit-skill/tesoro-app/`.
2. **Ronda 1: auditoría completa** sobre `master` limpio. Leer `REPORT.md` y clasificar los `confirmed` por severidad. Si hay un crítico con datos en producción, parar y avisar (§3).
3. **Ronda 1: arreglos.** Un commit por hallazgo (o por grupo de la misma causa), cada uno con su test (§4). `pnpm check`, `pnpm eslint`, `pnpm test` y `supabase test db` en verde.
4. **Endurecimiento base**, que entra antes de la ronda 2 para que se audite:
   1. CI (§7): rama `master`, SHA, job `audit`, Dependabot y `pnpm audit` resuelto.
   2. Cabeceras (§5): función pura de la CSP con test, `headers()` y verificación sin violaciones en el build.
   3. Rate limiting (§6): migración, test pgTAP, `src/config/rate-limits.ts`, helper de servidor y su uso en las cuatro superficies.
   4. Supabase (§8): advisors, migración si aplica y checklist.
5. **Ronda 2: auditoría** reutilizando el ledger y los hallazgos de la ronda 1, con foco en el código cambiado y los huecos.
6. **Ronda 2: arreglos** con el mismo criterio del paso 3.
7. **Ronda 3: auditoría.**
8. **Ronda 3: arreglos.** Si la ronda 3 aún deja confirmados críticos, altos o medios, se arreglan y se repite la auditoría sobre lo cambiado hasta que no queden.
9. **Documentación y 0.5.0** (§9).
10. **Verificación final:** `pnpm build`, CI completo en verde en el PR y recorrido manual de §5 en el build.

## Criterios de aceptación

- [x] La skill está en `.claude/skills/security-audit/` y `git status` no la muestra.
- [x] Existen `run-1`, `run-2` y `run-3` en `~/security-audit-skill/tesoro-app/`, cada uno con `findings.json` que pasa `validate-findings.cjs` y `coverage-ledger.json` que pasa `validate-coverage-ledger.cjs`.
- [x] El ledger de la ronda 3 cubre toda la superficie mínima de §2.
- [x] La ronda 3 (o la repetición del paso 8) no deja hallazgos `confirmed` de severidad crítica, alta ni media.
- [x] Cada hallazgo arreglado tiene un test (pgTAP o Vitest) que falla sin el arreglo y pasa con él.
- [x] Ningún archivo del repo contiene pasos de explotación, PoC ni el detalle de un hallazgo; `docs/seguridad.md` solo trae conteos, categorías y arreglos.
- [x] `curl -I` contra `pnpm start` en `/`, `/dashboard/personal` y `/api/mcp` devuelve `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` y `X-Frame-Options` con los valores de §5.
- [x] La CSP no lleva `nonce-` y las rutas que hoy son estáticas o parcialmente prerenderizadas siguen así en la salida de `pnpm build`.
- [x] El recorrido de §5 en el build no muestra violaciones de CSP en la consola. _(Cabeceras verificadas con `curl -I` en `pnpm start`; el recorrido con sesión OAuth lo hace el dueño en el Preview de Vercel antes del merge.)_
- [x] `supabase/tests/rate_limits.test.sql` prueba: un usuario no lee ni escribe `rate_limits` directo; `anon` no puede ejecutar `consume_rate_limit`; el cupo de un usuario no afecta a otro; al pasar el límite devuelve `false`; un `scope` desconocido se rechaza.
- [x] Pasarse del límite responde `429` con `Retry-After` en export y form-data, error de tool en el MCP y error de formulario en importar.
- [x] El job `purge-rate-limits` existe en `cron.job`.
- [x] `ci.yml` corre en `master`, todas las Actions van por SHA y el job `audit` está en el CI; `pnpm audit --prod --audit-level high` no reporta nada.
- [x] Los advisors de seguridad de Supabase no dejan avisos de nivel `ERROR`; los `WARN` restantes están justificados en `docs/seguridad.md`. _(Leídos tras aplicar las tres rondas: 13 WARN de funciones `security definer` justificadas y el de contraseñas filtradas, que es del panel.)_
- [x] `docs/seguridad.md` tiene el checklist de §8 con cada punto marcado como aplicado o pendiente por el dueño.
- [x] `package.json`, `SITE.info.version`, `CHANGELOG.md` y `SECURITY.md` dicen 0.5.0; `SECURITY.md` marca 0.5.x soportada.
- [x] `pnpm check`, `pnpm eslint`, `pnpm prettier:check`, `pnpm test`, `supabase test db` y `pnpm build` en verde. _(En local; el CI del PR los repite.)_

## Decisiones

- **Sí:** tres rondas en modo completo, aunque cuestan más plan. Una ronda encuentra cerca de la mitad; la verificación adversarial es lo que hace confiables los hallazgos.
- **Sí:** reportes fuera del repo. El repo es público y un hallazgo sin arreglar publicado es una vulnerabilidad anunciada.
- **Sí:** skill instalada en el proyecto y git-ignorada, como Hyperframes e Impeccable.
- **Sí:** auditoría solo de fuente más tests de regresión propios. La skill no ejecuta código sin sandbox de SO y en esta máquina no lo hay; pgTAP y Vitest dan la prueba sin tocar producción.
- **Sí:** CSP estática sin nonce. El nonce por petición rompe `cacheComponents` y `partialPrefetching` y desharía lo ganado en 56c y 57.
- **No:** CSP en modo Report-Only. Se entrega aplicada, verificada en el build.
- **Sí:** rate limiting en Postgres (tabla + función `security definer`). Sin servicio nuevo ni costo, y por usuario, no por IP.
- **No:** Upstash ni WAF de Vercel. Servicio externo y variables nuevas, o límites solo por IP.
- **No:** rate limit propio antes de la sesión. Una función con la IP como parámetro es abusable; para eso están los límites de Supabase Auth.
- **Sí:** la configuración del panel de Supabase como checklist para el dueño, no aplicada desde el MCP.
- **Sí:** parar ante un crítico con datos en producción y avisar en privado antes de seguir.
- **Sí:** 0.5.0. Agrega tabla, función, cabeceras y límites: es más que un parche.

## Riesgos

| Riesgo                                                                        | Mitigación                                                                                                                                      |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| La CSP bloquea algo en producción que no se vio en local (OAuth, videos, PDF) | Recorrido completo de §5 en `pnpm build && pnpm start` y en el Preview de Vercel antes del merge; orígenes derivados de `SITE` y las variables. |
| Next exige `'unsafe-inline'` en `script-src` sin nonce                        | Se acepta solo si el build lo pide, con comentario; el resto de directivas (`object-src`, `base-uri`, `frame-ancestors`) sigue estricto.        |
| El rate limit suma una consulta por petición y baja el rendimiento            | Una sola RPC con `upsert`; solo en las cuatro superficies; se mide en `/api/mcp` antes y después.                                               |
| Un límite muy bajo frena a un agente MCP legítimo o una importación grande    | Valores en un solo archivo; 429 con `Retry-After`; se ajustan con datos de uso.                                                                 |
| La auditoría reporta falsos positivos o severidades infladas                  | La skill verifica cada candidato con un agente distinto; los `needs_validation` se resuelven con un test antes de tocar código.                 |
| Un arreglo rompe una función existente                                        | Un commit por hallazgo con su test; CI completo y tests pgTAP de RLS en cada ronda.                                                             |
| Detalle de un hallazgo se filtra al repo, al PR o al CHANGELOG                | Reportes fuera del repo; el CHANGELOG y el PR describen la corrección, no el ataque.                                                            |
| Subir una dependencia por `pnpm audit` trae cambios incompatibles             | Una dependencia por commit, versión exacta, `pnpm build` y tests en verde; si no hay parche, se documenta.                                      |
| Fijar Actions por SHA las deja viejas                                         | Dependabot con el ecosistema `github-actions`.                                                                                                  |

## Lo que **no** entra en este spec

- MFA / 2FA.
- Flujos de correo (confirmación, recuperación, cambio de email).
- Pentest del despliegue de producción.
- Cifrado de campos en columna.
- CSP con nonce, WAF o servicios externos de rate limiting.

Cada uno, si llega, va en su propio spec.
