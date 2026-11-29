# SPEC 60 — Pruebas e2e en CI, monitoreo de errores y analítica

> **Estado:** Implementado
> **Depende de:** SPEC 56c, SPEC 58, SPEC 59
> **Fecha:** 2026-11-29
> **Objetivo:** Cerrar lo que quedó del lanzamiento 1.0 (SPEC 18 de `ROADMAP.md`): pruebas e2e con Playwright en cada PR contra Supabase local, errores de producción en Sentry sin datos financieros y Vercel Web Analytics en las páginas públicas, con la política de privacidad al día.

## Por qué existe este spec

- SPEC 59 publicó la 1.0.0 y dejó fuera el resto del plan de lanzamiento: e2e, monitoreo y analítica.
- Hoy el CI (`check`, `eslint`, `prettier:check`, `test`, `audit`, `build`) no prueba ningún flujo de punta a punta. Un cambio puede romper el registro o crear un movimiento y el CI sigue en verde.
- En producción un error del servidor o del cliente solo queda en los logs de Vercel. Nadie se entera si no lo busca.
- Solo existe Speed Insights (SPEC 56c), que mide rendimiento, no visitas.
- `src/content/legal/privacy.tsx` dice hoy "No usamos analítica de comportamiento…" y lista solo Supabase, el hosting y Speed Insights. Al sumar Sentry y Web Analytics ese texto deja de ser cierto, así que cambia en el mismo PR.
- Va en un solo spec por decisión del dueño, aunque son tres temas. Comparten el CI, la CSP, la limpieza de datos y el texto legal.

## Alcance

**Entra:**

### 1. e2e con Playwright

- `@playwright/test` con versión exacta igual a la de `playwright` (hoy 1.65.0), en `devDependencies`. Solo Chromium.
- `playwright.config.ts` en la raíz y las pruebas en `e2e/` (`*.spec.ts`). Vitest no las toma, porque su `include` es `src/**/*.test.ts`. ESLint y Prettier sí las cubren.
- Dos proyectos: escritorio (1280 × 800) y móvil (390 × 844), para que entre la barra inferior y la hoja de acciones de SPEC 15 y SPEC 20.
- La app que se prueba es el build de producción: `webServer` corre `pnpm start` (o reusa el server en local), `baseURL` `http://localhost:3000`.
- Scripts: `pnpm e2e` (`playwright test`) y `pnpm e2e:ui`.
- Cada prueba registra su propio usuario con un email único (`e2e+<timestamp>-<n>@example.com`) y una contraseña de prueba. No hay seed ni usuarios compartidos. Las pruebas no dependen entre sí.
- Flujos:
  1. **Públicas**: `/`, `/legal/privacy` (y las demás de `SITE.legal`) y `/mcp` responden 200, muestran su título y no tienen errores de consola ni violaciones de CSP (`page.on("console")` y `securitypolicyviolation`).
  2. **Registro e inicio de sesión**: sign-up con email y contraseña → llega a `/dashboard` en Personal; cerrar sesión; sign-in con el mismo usuario → vuelve al dashboard. Contraseña mal → muestra el error. OAuth no se prueba.
  3. **Crear un movimiento y verlo**: desde los accesos rápidos, registrar un gasto y un ingreso con cuenta y categoría (creadas desde `CreatableSelect` si no existen) → aparecen en Movimientos y el resumen refleja los montos.
  4. **Crear un espacio de Empresa**: desde el selector Personal / Empresa, el estado vacío invita a crearla → se crea → el aside muestra la navegación de Empresa y el primario cambia a naranja (`data-workspace`).
- Selectores por rol y texto accesible (`getByRole`, `getByLabel`), sin `data-testid` nuevos salvo donde no haya otra forma, y con un comentario que lo explique.

### 2. Job `e2e` en el CI

- `.github/workflows/ci.yml`, job `e2e` con `needs: build`, en cada `push` y `pull_request` a `master` y en `workflow_dispatch`.
- Pasos:
  - `supabase/setup-cli` fijada por SHA con el tag en el comentario.
  - `supabase start` sin lo que las pruebas no usan (`-x studio,imgproxy,edge-runtime,logflare,vector,supavisor` o lo que el CLI acepte; se comprueba con `supabase start --help`).
  - Build de la app con las variables que imprime `supabase status -o env`: URL `http://127.0.0.1:54321` y clave publicable local, más `NEXT_PUBLIC_SITE_URL=http://localhost:3000`.
  - `pnpm exec playwright install --with-deps chromium` con caché de `~/.cache/ms-playwright` por versión.
  - `pnpm e2e`.
- No hay secrets. Todo es local al runner, y la `service_role` local no se usa.
- Si falla, se sube el reporte HTML y las trazas (`trace: "retain-on-failure"`) como artefacto (`actions/upload-artifact` por SHA, 7 días).
- `retries: 2` solo en CI y `workers: 1` (una sola base de datos).
- El build del job `e2e` es propio (otras variables). El job `build` de SPEC 59 sigue igual.

### 3. Sentry (solo errores)

- `@sentry/nextjs` con versión exacta. Antes de instalarlo se confirma que soporta Next 16 con `cacheComponents` y Turbopack. Si no, este bloque se para y se avisa.
- Se arma según `node_modules/next/dist/docs/` (instrumentation) y la guía de Sentry para Next:
  - `instrumentation.ts`: `register()` inicia Sentry en Node y Edge, y `onRequestError` = `Sentry.captureRequestError`.
  - `instrumentation-client.ts`: Sentry en el navegador.
  - `app/global-error.tsx`: captura el error y muestra la pantalla de error actual (o una mínima con el estilo de la app si no existe).
  - `next.config.ts` envuelto con `withSentryConfig`.
- Configuración (`src/libs/sentry/options.ts`, compartida por los tres entornos):
  - Activo solo si existe `NEXT_PUBLIC_SENTRY_DSN` y `VERCEL_ENV === "production"` (o su equivalente en el cliente). En local, en preview y en CI no envía nada.
  - `tracesSampleRate: 0`, sin Session Replay, sin `sendDefaultPii`, sin breadcrumbs de consola ni de `fetch` con cuerpo.
  - `beforeSend` / `beforeBreadcrumb` con una función pura, `scrubSentryEvent` (`src/libs/sentry/scrub.ts`, con test), que:
    - quita `request.cookies`, `request.headers` (salvo `user-agent`), `request.data`, `request.query_string` y `user`, menos un `id` opcional;
    - normaliza las URL con `normalizeVitalsUrl` (sin query ni hash, id de empresa → `[id]`);
    - borra de `extra` y `contexts` toda clave que parezca dato del usuario (`amount`, `monto`, `note`, `description`, `email`, `name`…);
    - cambia emails y números largos del mensaje y de las excepciones por `[redacted]`.
  - `tunnelRoute: "/monitoring"`: los eventos salen por la propia app y no hace falta un origen nuevo en `connect-src`. `/monitoring` se excluye del matcher de `proxy.ts`, no lleva cookies de sesión y entra en `robots.ts` (bloqueada).
- Source maps: se suben en el build de Vercel con `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` y `SENTRY_PROJECT` (variables de Vercel, nunca en el repo) y no se publican (`sourcemaps.deleteSourcemapsAfterUpload`). Sin esas variables, el build pasa igual y no sube nada (CI, local).
- `.env.example` suma `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` y `SENTRY_PROJECT`, con un comentario.
- **Paso manual del dueño:** crear la organización y el proyecto en Sentry (plan gratis, plataforma Next.js), copiar el DSN y crear el token de subida. Cargar las cuatro variables en Vercel (Production). En Sentry, activar _Data Scrubber_ y _Use Default Scrubbers_, y apagar _Store IP addresses_.

### 4. Vercel Web Analytics (solo públicas)

- `@vercel/analytics` con versión exacta. `<Analytics />` se monta en `app/(public)/layout.tsx`, no en el layout raíz: el dashboard, la cuenta, auth y OAuth no se miden.
- `beforeSend` usa `normalizeVitalsUrl` igual que Speed Insights.
- Sin eventos propios (`track`).
- La CSP no cambia si el script y el envío van por `/_vercel/insights/*` (mismo origen). Si `@vercel/analytics` pide otro origen, se agrega en `src/libs/security-headers.ts` y en su test.
- **Paso manual del dueño:** activar Web Analytics en el proyecto de Vercel.

### 5. Privacidad y documentación

- `src/content/legal/privacy.tsx`:
  - en **Encargados**, Sentry (errores técnicos de la app: mensaje del error, ruta sin datos, navegador; sin montos, notas ni emails) y Vercel Web Analytics (visitas a las páginas públicas, sin cookies ni identificadores);
  - en **Cookies**, se cambia "No usamos analítica de comportamiento…" por una frase cierta: analítica de visitas solo en las páginas públicas, sin cookies ni seguimiento entre sitios, y nada en el dashboard;
  - la fecha de actualización de la política, si la tiene.
- `docs/seguridad.md`: Sentry y Analytics en el modelo de amenazas (qué sale de la app y cómo se limpia) y la checklist del panel de Sentry.
- `docs/arquitectura.md` (o `docs/instalacion.md` de SPEC 59): cómo correr las e2e en local (`supabase start`, `pnpm build`, `pnpm e2e`) y las variables de Sentry.
- `README.md`: comandos `pnpm e2e` / `pnpm e2e:ui` en la tabla, la línea de CI con el job `e2e`, y la hoja de ruta con e2e, monitoreo y analítica marcados.
- `CLAUDE.md`: comandos de e2e, el job `e2e` en la línea del CI y una línea en Seguridad sobre Sentry (`scrubSentryEvent`, tunnel, solo producción).
- `ROADMAP.md`: SPEC 18 completo.

### 6. Versión 1.1.0

- `package.json`, `SITE.info.version`, `CHANGELOG.md` (`[1.1.0]`, en inglés), `SECURITY.md` (soporta `1.1.x`, `1.0.x` con :x: o según la política del archivo) y `CLAUDE.md`. Es minor porque agrega funciones sin romper nada.

**Fuera de alcance (para specs futuros):**

- e2e de OAuth (Google, GitHub), importar, exportar, MCP y Storage (avatares).
- Firefox, WebKit y pruebas visuales (screenshots comparadas).
- Tracing, Session Replay y alertas configuradas en Sentry más allá de las de por defecto.
- Analítica en el dashboard y eventos propios.
- e2e contra producción o contra un preview de Vercel.

## Modelo de datos

Este spec no agrega tablas ni migraciones. Agrega configuración y una función pura:

```ts
// src/libs/sentry/scrub.ts
import type { Breadcrumb, ErrorEvent } from "@sentry/nextjs"

/** Quita del evento todo dato del usuario antes de enviarlo (SPEC 60). */
export function scrubSentryEvent(event: ErrorEvent): ErrorEvent

/** Igual para breadcrumbs: URL normalizadas, sin cuerpos ni query. */
export function scrubSentryBreadcrumb(crumb: Breadcrumb): Breadcrumb | null
```

```ts
// playwright.config.ts (forma)
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  use: { baseURL: "http://localhost:3000", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } }
  ],
  webServer: {
    command: "pnpm start",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI
  }
})
```

Variables nuevas (`.env.example`, valores solo en Vercel):

| Variable                 | Dónde              | Para qué                        |
| ------------------------ | ------------------ | ------------------------------- |
| `NEXT_PUBLIC_SENTRY_DSN` | Vercel, Production | A qué proyecto de Sentry enviar |
| `SENTRY_AUTH_TOKEN`      | Vercel (build)     | Subir source maps               |
| `SENTRY_ORG`             | Vercel (build)     | Organización de Sentry          |
| `SENTRY_PROJECT`         | Vercel (build)     | Proyecto de Sentry              |

## Plan de implementación

1. **Base de Playwright.** `@playwright/test`, `playwright.config.ts`, scripts y la prueba de páginas públicas. Correrla en local contra `pnpm build && pnpm start`.
2. **Flujos con sesión.** Registro e inicio de sesión, movimiento y Empresa contra `supabase start`, en escritorio y en móvil.
3. **Job `e2e` en el CI.** `supabase/setup-cli` por SHA, `supabase start` reducido, build con las variables locales, caché de navegadores, artefacto si falla. El PR muestra el job en verde.
4. **Sentry.** Confirmar compatibilidad, `scrubSentryEvent` con su test primero, `instrumentation.ts`, `instrumentation-client.ts`, `global-error.tsx`, `withSentryConfig` con tunnel y la exclusión en `proxy.ts` y `robots.ts`. Comprobar que el build sin variables de Sentry pasa y no envía nada.
5. **Web Analytics.** `<Analytics />` en `app/(public)/layout.tsx` con `beforeSend`. Revisar la CSP con `pnpm build && pnpm start`.
6. **Privacidad y docs.** `privacy.tsx`, `docs/seguridad.md`, docs de e2e, README, `CLAUDE.md` y `ROADMAP.md`.
7. **Versión 1.1.0.**
8. **Paso manual del dueño:** proyecto de Sentry, las variables en Vercel, los scrubbers del panel y Web Analytics activado. Después del deploy, lanzar un error de prueba y confirmar en Sentry que llega sin datos del usuario. Luego se quita el disparador de prueba.

## Criterios de aceptación

- [x] `pnpm e2e` pasa en local con `supabase start` y `pnpm build && pnpm start`, en los proyectos `desktop` y `mobile`.
- [x] Hay pruebas de los cuatro flujos (públicas, registro e inicio de sesión, movimiento, Empresa) y cada una crea su propio usuario.
- [x] La prueba de públicas falla si aparece un error de consola o una violación de CSP (comprobado a mano metiendo uno a propósito y quitándolo).
- [ ] El job `e2e` corre en cada PR y push a `main` (antes `master`), después de `build`, sin secrets, y sale en verde. _Pendiente: se confirma en el PR._
- [x] Si una e2e falla en CI, el reporte HTML y las trazas quedan como artefacto.
- [x] Toda action nueva va por SHA de 40 caracteres con su tag.
- [x] `scrubSentryEvent` tiene tests que prueban que quita cookies, headers (salvo `user-agent`), cuerpo, query, emails, montos y el id de empresa de la URL.
- [x] Con `NEXT_PUBLIC_SENTRY_DSN` vacío, o fuera de producción, la app no hace ninguna petición a `/monitoring` ni a Sentry.
- [ ] En producción, un error de prueba del servidor y uno del cliente llegan a Sentry con la ruta normalizada y sin cookies, montos, notas ni emails. _Pendiente: paso manual del dueño después del deploy._
- [x] Sentry no tiene tracing ni Replay activos (`tracesSampleRate: 0`, sin integración de Replay en el bundle).
- [x] `/monitoring` no pasa por `updateSession` y está bloqueada en `robots.txt`.
- [x] `<Analytics />` solo se monta en `app/(public)/layout.tsx`: en `/dashboard/*` no hay peticiones a `/_vercel/insights`.
- [ ] Ni Analytics ni Sentry producen violaciones de CSP en landing, legales, `/mcp`, sign-in y dashboard. _En local: ninguna en las públicas (e2e). En producción ambos van por el mismo origen (`/_vercel/insights`, `/monitoring`); se confirma después del deploy._
- [x] La política de privacidad nombra a Sentry y a Vercel Web Analytics y ya no dice que no hay analítica.
- [x] `pnpm check`, `pnpm eslint`, `pnpm prettier:check`, `pnpm test` y `pnpm build` pasan. El build pasa sin las variables de Sentry.
- [x] La versión es `1.1.0` en `package.json`, `SITE.info.version`, `CHANGELOG.md`, `SECURITY.md` y `CLAUDE.md`.

## Decisiones

> **Notas de implementación (2026-11-29):**
>
> - `@sentry/nextjs` 11.20.0. `tunnelRoute` está deprecado en esa versión: el tunnel usa `tunnel: { path: "/monitoring" }` en el navegador y `serveTunnelIntegration({ path: "/monitoring" })` en el servidor (misma ruta y mismo efecto). En el build de Vercel el SDK genera `app/sentry-tunnel/route.js` y una rewrite hacia él.
> - `sendDefaultPii` ya no existe en v11: lo reemplaza `dataCollection`, configurado al mínimo. También se quitó `browserSessionIntegration` (pings de sesión en cada carga), para que Sentry solo envíe errores.
> - `NEXT_PUBLIC_VERCEL_ENV` se inyecta en `next.config.ts` (`env`) para que el navegador sepa si está en producción.
> - La fixture e2e también falla si hay peticiones a `/monitoring` o a Sentry.
> - `supabase/seed.sql` replica los permisos de tabla de producción, que las imágenes locales nuevas ya no dan.

- **Sí:** un solo spec para e2e, Sentry y Analytics, por decisión del dueño. Comparten el CI, la CSP, la limpieza de datos y el texto legal.
- **Sí:** Supabase local en el runner, no un proyecto remoto de pruebas. Sin secrets, sin datos que limpiar, con las mismas migraciones que producción.
- **Sí:** un usuario nuevo por prueba, sin seed. Las pruebas no se pisan y ejercitan el registro real.
- **Sí:** probar el build de producción (`pnpm start`), no `pnpm dev`. Es lo que se despliega, y el overlay de dev cambia el DOM.
- **Sí:** solo Chromium, en escritorio y móvil. Cubre la barra inferior sin triplicar el tiempo del CI.
- **No:** probar OAuth en CI. Necesita cuentas reales de Google o GitHub.
- **Sí:** Sentry solo para errores, solo en producción y con `scrubSentryEvent` propio además de los scrubbers del panel. Tesoro guarda finanzas: nada del usuario debe salir en un error.
- **Sí:** `tunnelRoute` de Sentry, para no abrir un origen nuevo en la CSP (SPEC 58) y para que los bloqueadores no se coman los errores.
- **No:** Session Replay ni tracing. Más datos fuera de la app sin una necesidad clara hoy.
- **Sí:** Web Analytics solo en las páginas públicas, con la misma normalización de URL que Speed Insights. El dashboard no se mide.
- **No:** eventos propios de Analytics. Piden el plan Pro y hoy no hay una pregunta que respondan.
- **Sí:** 1.1.0 (minor): agrega funciones sin cambiar las que hay.

## Riesgos

| Riesgo                                                                      | Mitigación                                                                                                                        |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `@sentry/nextjs` choca con Next 16, `cacheComponents` o Turbopack           | Se comprueba antes de instalar; si no es compatible, se para el bloque 3 y se avisa. El resto del spec sigue.                     |
| `withSentryConfig` vuelve dinámicas rutas que hoy son estáticas o parciales | Comparar la salida de `pnpm build` (rutas ○ / ◐ / ƒ) antes y después. Si alguna cambia, se ajusta la config o se deja anotado.    |
| `supabase start` en el runner es lento o falla por la imagen                | Excluir servicios que no se usan. Fijar la versión del CLI. Timeout del job a 20 min.                                             |
| Las e2e son inestables (tiempos, animaciones)                               | Esperas por rol y estado, nunca `waitForTimeout`. `retries: 2` solo en CI. Trazas en el artefacto.                                |
| El rate limiting (SPEC 58) o el de Auth de Supabase local corta el registro | Un usuario por prueba con `workers: 1`. Si aun así corta, se sube el límite solo en `supabase/config.toml` local, con comentario. |
| Un dato del usuario se cuela en Sentry por un campo no previsto             | Lista de claves en el test. Scrubbers del panel como segunda capa. Revisar los primeros eventos reales a mano.                    |
| El texto legal cambia sin que el usuario lo note                            | Fecha de actualización de la política y entrada en el CHANGELOG.                                                                  |

## Lo que **no** entra en este spec

- e2e de OAuth, importar, exportar, MCP y avatares.
- Firefox, WebKit y pruebas visuales.
- Tracing, Replay y alertas de Sentry.
- Analítica en el dashboard y eventos propios.
- e2e contra producción o previews.

Cada uno, si llega, va en su propio spec.
