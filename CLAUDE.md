# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

**Tesoro** is an open-source personal and business finance manager and
recommender (MIT, author Angel De La Torre / Angel DM). The app doesn't start
from scratch or connect to banks: it is fed by the records the user enters
(income, expenses, debts, goals) and from them it builds clear charts,
recommendations and a financial health score.

Status: **v1.0.0**. The app is built (see `README.md#roadmap`,
`docs/product.md` and `specs/`):

1. Landing (`/`), legal pages (`/legal/*`) and the MCP guide (`/mcp`)
2. Supabase auth (`/sign-in`, `/sign-up`, Google and GitHub) and Account
3. Dashboard (`/dashboard`) with an aside. At the top of the aside there is a
   tab-style **Personal / Empresa** switcher:
   - **Personal** is the default workspace. Every user has it from sign-up,
     with its full structure: summary, movements, budgets, goals, debts,
     reports and recommendations.
   - **Empresa** (Business) is optional. If the user has none, the dashboard
     shows an empty state inviting them to create one. Its structure: cash
     flow, sales, operating costs/expenses, reports and recommendations.
4. Movements, charts, score and recommendations in both workspaces, plus
   import, export and the MCP server for AI agents

`docs/product.md` is the product specification. Update it when details are
defined, for example the score's factors and weights.

## Commands

Use pnpm **12.18.0** (`packageManager`) with Node ≥ 26.13.0. If the machine's
global pnpm is older, prefix `npx -y pnpm@12.18.0`.

```bash
pnpm dev              # development server (localhost:3000)
pnpm build            # production build
pnpm check            # tsc --noEmit
pnpm eslint           # lint (eslint:fix to fix)
pnpm prettier         # format (prettier:check only checks)
pnpm next typegen     # regenerates the typedRoutes types (before `check`)
pnpm test             # Vitest: pure-logic tests (test:watch for watch mode)
pnpm e2e              # Playwright end-to-end tests (e2e:ui for UI mode)
pnpm brand:assets     # regenerates PNGs, favicon and the exports' logo/fonts (assets/)
```

Supabase (global CLI; the remote project is linked with `supabase link`):

```bash
supabase migration new <name>     # new migration in supabase/migrations/
supabase db push                  # applies the migrations to the linked project
supabase gen types typescript --linked --schema public > src/types/database.ts
supabase start / stop             # local stack (needs Docker, heavy on RAM)
supabase db reset                 # reapplies the migrations locally
```

After changing the schema, regenerate `src/types/database.ts` and run
Prettier on it.

Landing videos (SPEC 24). Local only: `video/` (Hyperframes project) and the
scripts `scripts/seed-demo.mjs`, `record-demo.mjs`, `prepare-demo-video.mjs`
and `scripts/demo/` are git-ignored, as are the Hyperframes skills. Only the
result reaches the repo, in `public/videos/` (MP4 + WebM + poster, ≤ 20 MB in
total; the hero, ≤ 3 MB; SPEC 56c). Requires FFmpeg and Docker.

```bash
supabase start                         # local Supabase (the seed refuses any other URL)
node scripts/seed-demo.mjs             # demo user with Personal and Empresa
pnpm build && pnpm start               # the app being recorded (no dev overlay)
node scripts/record-demo.mjs [shots]   # Playwright: .webm + cursor .json in video/raw/
node scripts/prepare-demo-video.mjs    # H.264 shots and cursor-data.js for Hyperframes
cd video && npx hyperframes render     # main video (clips: -c clips/<slug>.html)
```

Renders land in `video/renders/<name>-master.mp4` and are encoded with
FFmpeg, without audio (SPEC 56c):

- **Demo:** 1920 × 1080, H.264 `-preset slow -tune animation` CRF 32 with
  `+faststart` and VP9 CRF 53 (`-b:v 0`). VP9 keeps the UI's thin separators
  better than H.264 at the same size.
- **Feature clips** (`registros`, `score`, `espacios`, `graficas`,
  `recomendaciones`): scaled to 1280 × 720 (lanczos), H.264 CRF 26 (same
  settings) and VP9 CRF 36. WebP poster (quality 80) at 1280 × 720 from frame
  45 (1.5 s).

The agents clip (SPEC 34) doesn't record the app: it's HTML in
`video/clips/agentes.html`. It's rendered with
`npx hyperframes render -c clips/agentes.html -q delivery` and encoded at
864 × 960 (H.264 `-tune animation` CRF 27 and VP9 CRF 40, no audio) plus the
WebP poster at second 12.9.

The hero video (SPEC 40) doesn't record the app either: it's a separate
project in `video/hero/` with stock footage (Pexels, credits in
`docs/media-credits.md`) in natural color, with a soft `adjust` from
`hyperframes media-treatment` (no wash, LUT or vignette).

```bash
cd video/hero
npx hyperframes render -q delivery --video-frame-format png -o renders/hero-master.mp4
npx hyperframes render -c clips/mobile.html -q delivery --video-frame-format png -o renders/hero-mobile-master.mp4
```

It's encoded without audio: H.264 `-preset slow -tune film` CRF 36 (desktop)
and 34 (mobile) with `+faststart`, VP9 CRF 45, and the WebP poster from each
one's first frame, to `public/videos/hero*` (SPEC 56c).

The variables (`DEMO_EMAIL`, `DEMO_PASSWORD`, local
`SUPABASE_SERVICE_ROLE_KEY`) go in the environment or in `.env.local`, never
in the repo. When re-rendering, update `SITE.landing.demo.durationSeconds`.

Tests (SPEC 54): Vitest, pure logic only, in `*.test.ts` next to the module
(`vitest.config.mts`, `node` environment; `server-only` is swapped for a
stub). Before moving or changing a calculation, a characterization test pins
what it does today. CI (`.github/workflows/ci.yml`) runs `check`, `eslint`,
`prettier:check` and `test`, the `audit` job, and then `build` and `e2e`
with `pnpm install --frozen-lockfile`.

End-to-end tests (SPEC 60): Playwright in `e2e/` (`playwright.config.ts`,
projects `desktop` and `mobile`), against the production build and a
**local** Supabase, never the remote one. Each test signs up its own user
(`e2e/helpers/session.ts`) and fails on console errors, CSP violations or
error monitoring requests (`e2e/fixtures.ts`). Locators by role and
accessible name. `supabase/seed.sql` replicates production's table grants
locally (a new user table joins it). The `e2e` CI job runs `supabase start`
on the runner and builds with its local URL and publishable key. Locally:

````bash
supabase start
eval "$(supabase status -o env | grep -E '^(API_URL|PUBLISHABLE_KEY)=')"
NEXT_PUBLIC_SUPABASE_URL="$API_URL" NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="$PUBLISHABLE_KEY" pnpm build
pnpm e2e
``` That's why the lockfile must always be in
sync with `package.json`.

## Architecture

The full guide (layers, anatomy of a feature, data flow, naming, tests and
PR checklist) is in [`docs/architecture.md`](docs/architecture.md). ESLint
enforces the layer and package boundaries (`no-restricted-imports` in
`eslint.config.mjs`), kebab-case file names and warns from 400 lines per
file. Queries and services carry `import "server-only"`.

- **`src/config/site.ts` (`SITE`)** is the single source of truth for brand,
  author, repo, routes (`SITE.routes`), workspaces (`SITE.workspaces`),
  landing features, navigation, legal pages, support links (`SITE.support`)
  and every SEO value. Brand texts, URLs and metadata are read from here, not
  duplicated in components. The object is `as const`: when passing arrays to
  Next's mutable types, spread them (`[...SITE.seo.manifestCategories]`).
  `SITE.social` feeds the JSON-LD `sameAs`, so donation links go in
  `SITE.support`, not there.
- **`src/libs/seo.ts`**:
  - `buildMetadata(options)` generates each page's metadata: canonical,
    robots, Open Graph and Twitter. Every `page.tsx` must use it.
  - JSON-LD builders: `buildApplicationSchema` (`WebApplication`),
    `buildWebsiteSchema` and `buildAuthorSchema` (`Person`), linked by `@id`
    (`#application`, `#website`, `#author`), plus `buildBreadcrumbSchema`.
  - `app/layout.tsx` injects the first three via `<JsonLd />`
    (`src/components/seo/json-ld.tsx`).
- **Metadata routes** in `app/`: `robots.ts`, `sitemap.ts` and `manifest.ts`,
  all derived from `SITE`:
  - `robots.ts` blocks `/dashboard/`, `/api/`, `/auth/` and `/oauth/`.
  - New public routes are added to `STATIC_ROUTES` in `sitemap.ts`.
- **Export** (SPEC 32 and 33): `app/api/export/[workspaceId]/route.ts`
  returns the `.xlsx`, the `.csv` or the `.pdf`. `exceljs` is only imported
  from `src/features/exports/workbook/`, and `pdfmake`, `html-to-pdfmake` and
  `jsdom` only from `src/features/exports/pdf/`; never from a client
  component. `pdfmake` is in `serverExternalPackages` (`next.config.ts`).
  Reads come in through `exports/queries.ts` (`loadExportData`) and live per
  section: `movement-export-queries.ts` (the shared part),
  `personal-export-queries.ts`, `debt-export-queries.ts` and
  `business-export-queries.ts`, with the pure calculations in
  `export-calculations.ts`. Route Handlers resolve the workspace with
  `findWorkspace` (null → 404 as JSON), not with `getWorkspace` (`notFound()`
  answers HTML). If `--accent`, `--income`, `--expense`, `--muted`,
  `--balance` or `--chart-*` change, update `workbook/theme.ts` (which
  `pdf/theme.ts` also reads). The user's notes and descriptions never go
  through HTML in the PDF.
- **Import** (SPEC 08 and 08b): the wizard lives in
  `src/features/imports/components/` (`use-import-wizard.ts`, reducer in
  `wizard-state.ts`, types in `wizard-types.ts` and derived data in
  `wizard-selectors.ts`). Normalization is pure: `normalize-values.ts`
  (dates, amounts, table rows), `normalize-transactions.ts` and one
  `normalize-*.ts` per target. One action per target
  (`transaction-import-actions.ts`, `recurring-import-actions.ts`,
  `debt-entry-import-actions.ts`, `goal-contribution-import-actions.ts`) on
  top of `import-service.ts`; duplicates and undo in `actions.ts`.
- **MCP for AI agents** (SPEC 34, guide in `docs/mcp.md`):
  `app/api/mcp/route.ts` (stateless Streamable HTTP,
  `@modelcontextprotocol/sdk`) with OAuth 2.1 from Supabase's server (consent
  in `app/oauth/consent/`, discovery in `app/.well-known/*`). The Bearer is
  validated in `src/features/mcp/auth.ts` (`getClaims` + `getUser`) and used
  with the publishable key: everything goes through RLS, never
  `service_role`. The route runs inside `runWithSupabaseClient`, so
  `createClient()` returns the agent's client and the tools reuse the UI's
  queries; functions that read the session without a token
  (`getPersonalWorkspace`) don't work there. Tools live in
  `src/features/mcp/tools/`, one file per tool (`tools/write/create-debt.ts`,
  `record-debt-payment.ts`…), and are registered in `catalog.ts`;
  `catalog.test.ts` pins their name, description and schema (the `/mcp` page
  comes from there too). Writes use the services shared with the actions
  (`transactions/service.ts`, with its messages in
  `transactions/transaction-errors.ts`, `accounts/transfer-service.ts`,
  `debts/entry-payment-service.ts`, `debts/entry-service.ts`,
  `debts/receivable-service.ts`, `goals/contribution-service.ts`,
  `categories/service.ts`) and the movement dialog's prefills
  (`recurring-expenses/payment.ts`, `incomeReceiptValues` in
  `recurring-incomes/receipt.ts`), validate everything before writing and log
  to `mcp_operations` so `undo_mcp_operation` can revert. The exception is
  `import_statement` (SPEC 43): it validates with the UI schemas and then
  inserts in bulk. If a value is missing or ambiguous, the tool doesn't write
  and answers `needs_input` (`needsInput` in `tools/shared.ts`; account and
  category by id or name in `tools/write/references.ts`). A new table in the
  log goes in `SNAPSHOT_TABLES` and in the `check` of
  `mcp_operation_rows.table_name`; allocations (`debt_entry_allocations`,
  `recurring_income_allocations`) are restored by undo at the end, per
  parent. An agent only records operations with its own `client_id`, doesn't
  edit the log rows and can only change an operation's status to reverted or
  failed (SPEC 58). `/api/mcp` and `/.well-known/*` skip `updateSession`
  (`proxy.ts` matcher).
- **Security** (SPEC 58, guide in `docs/security.md`: threat model, Supabase
  dashboard checklist and audit summary, without finding details):
  - Headers in `src/libs/security-headers.ts` (applied by `next.config.ts`):
    static CSP **without nonce** (it would break `cacheComponents`), HSTS,
    `nosniff`, `Referrer-Policy`, `Permissions-Policy` and
    `X-Frame-Options`. A new external origin is added there and in its test.
  - Per-user rate limiting in Postgres: `consume_rate_limit` (keyed on
    `auth.uid()`, fixed scopes; an agent counts against its own `mcp` quota)
    with the limits in `src/config/rate-limits.ts` and the `consumeRateLimit`
    helper (`src/features/rate-limits/service.ts`) in `/api/mcp`,
    `/api/export`, `/api/quick-actions/form-data` and the import actions. A
    new expensive route or action gets its own.
  - `proxy.ts` answers 401 if the cookie carries an agent token
    (`client_id`): that token is only valid on `/api/mcp`.
  - The details of each audit round live outside the repo
    (`~/security-audit-skill/tesoro-app/run-N/`); the repo is public.
  - Sentry (SPEC 60), errors only and only in Vercel's production with
    `NEXT_PUBLIC_SENTRY_DSN` (`src/libs/sentry/options.ts`,
    `instrumentation.ts`, `instrumentation-client.ts`,
    `app/global-error.tsx`): no tracing, Replay or session pings, minimal
    `dataCollection`, and `scrubSentryEvent` / `scrubSentryBreadcrumb`
    (`src/libs/sentry/scrub.ts`, with tests) strip user data before sending.
    Events go through the same-origin tunnel `/monitoring` (skipped by
    `proxy.ts`, blocked in `robots.ts`). Vercel Web Analytics only in
    `app/(public)/layout.tsx`, with `normalizeVitalsUrl`. Data attached to an
    error goes through the scrubber's key list.
- `app/` only holds routes. The rest of the code lives in `src/` (alias
  `@/*` → `./src/*`). Global styles in `src/styles/globals.css` (Tailwind 4,
  loaded via `@tailwindcss/turbopack` in `next.config.ts`).

## UI and theme

- **Design context**: `PRODUCT.md` (users, purpose, voice, principles and
  visual constraints) is Impeccable's context (`.claude/skills/impeccable/`).
  Read it before designing or reviewing UI.
- **`docs/ui.md`** is the interface guide: tokens, verified contrast, our own
  components, where each screen lives and how to use Impeccable's commands
  (`teach`, `audit`, `critique`, `polish`, `distill`, `animate`).
- **Theme**: public pages (`/`, `/legal/*`, `/mcp`) are always light:
  `app/(public)/layout.tsx` mounts `ThemeProvider` with
  `forcedTheme="light"` and every other route group mounts its own (never in
  the root layout, SPEC 40). Everywhere else, Atkinson Hyperlegible Next
  (local with `next/font/local`, `--font-sans`; also in the PDFs) and dark by
  default (`defaultTheme="dark"`; the theme is changed in the account menu).
  Near-black background and dark gray cards **without border**; large radii
  on cards and pill shape on buttons, tabs and selects. Amounts with
  `tabular-nums`.
- **One title per screen**: the header sets it (`DashboardTitle`); pages
  don't repeat `<h1>`. Primary actions go in the header's quick actions, not
  in the page.
- KPIs with `StatCard`, card headings with `CardHeading`, help with
  `HelpHint` (texts in `src/config/help.ts`), empty states with `EmptyState`
  / `CardEmpty`. States with `tone.ts`, never with Tailwind's raw palette.
  The dashboard's shared pieces live in `src/components/dashboard/` by role:
  `shell/`, `quick-actions/`, `hide-amounts/`, `feedback/`, `data/`,
  `overlays/`, plus `command/`, `mobile/`, `shortcuts/` and `sidebar/`.
- **Skeletons** (SPEC 51): every component that loads data exports its
  `…Skeleton` in the same file and with the same container (same rows,
  heights and radii). One `Suspense` per card and one `loading.tsx` per route
  that composes them inside `LoadingRegion` (`aria-busy`). Screens build
  their skeleton in a `…-screen-skeleton.tsx` file (or next to the
  component) to reuse it in the `Suspense` and in `loading.tsx`.
- **Lazy loading and React Compiler** (SPEC 56b): `reactCompiler: true`
  memoizes the client; no new `memo` / `useMemo` / `useCallback` are added,
  `react-hooks` rules are not suppressed (`useEffectEvent` instead) and
  `"use no memo"` always carries a comment. What isn't used on entry is
  loaded with `lazyWithPreload` (`src/libs/lazy-with-preload.ts`) inside a
  `Suspense` with its skeleton and preloaded on the trigger's
  `onPointerEnter` / `onFocus` (`onTriggerIntent` in `FormDialog`, `preload`
  from `useQuickActions`): charts from their `…-lazy.tsx`, dialog forms, the
  palette, the `DatePickerField` calendar, Movements' `@dnd-kit` (on idle)
  and the body of detail Sheets (`…-sheet-body.tsx`). Skeletons and
  constants are not imported from the lazy module. See
  `docs/ui.md#lazy-loading-spec-56b`.
- **Mount only what's visible** (SPEC 57): controlled dialogs mount when
  opened (`useOpenedOnce`) and what belongs to one screen only mounts there
  (`useViewport` + `tesoro-viewport` cookie, without effects that change what
  is painted). Goals, debts, receivables, recurring expenses and incomes for
  the quick actions don't travel in the layout: they're requested with
  `GET /api/quick-actions/form-data`. See
  `docs/ui.md#mount-only-whats-visible-spec-57`.
- Lists and grid cards with the classes in
  `src/components/dashboard/data/surface.ts`, without `rounded-xl border` or
  `border-dashed`. Form fields use a soft fill and no border (`--field-*`
  tokens in `globals.css`).
- Transfers are recorded from the movement dialog (the "Traspaso" option);
  pages don't carry a separate transfer button.
- **shadcn + Base UI** (SPEC 51, `components.json` with
  `style: "base-maia"`): primitives live in **`src/components/ui/`** and are
  our own code (customized there, not wrapped). They're added with
  `pnpm exec shadcn add <name>` and then `from "cn"` is rewritten to
  `@/libs/cn` and `bg-accent` / `bg-muted` to `bg-highlight` / `bg-subtle`.
  `cn` comes from `@/libs/cn` (`clsx` + `tailwind-merge`). Buttons with
  `onClick` and `disabled`; 44 px touch target (`touch-hitbox` for anything
  drawn smaller); focus with `outline-2 outline-offset-2 outline-ring`. The
  whole app (dashboard, account, auth, OAuth and public pages) uses only
  shadcn + Base UI (SPEC 53). State props are the native ones (`disabled`,
  `onClick`); `RowAction` also uses `disabled`. The mobile aside, detail
  Sheets (`DetailSheet`) and the public mobile menu are modal.
- Forms (SPEC 52a): `useActionState` + Zod, with the pieces in
  `src/components/forms/`:
  - `TextInputField` (`FieldLabel` + `Input` + `FieldError`), `SelectField`
    (short Select; options with optional `description`), `SegmentedField`
    (2 or 3 options as tabs; `SEGMENT_TRACK_CLASS` / `SEGMENT_ITEM_CLASS` for
    inline ones) and `CreatableSelect` (Combobox with search and
    "+ Crear …", the base of `AccountSelectField` and `CategorySelectField`);
  - `amount-format.ts`: `amountInput` / `rateInput` give the initial text of
    an amount or a rate in a field (es-CO);
  - `FormDialog` (shadcn Dialog with title, description and the form;
    controlled or with a `trigger`, which is a `ReactElement`);
  - the server error goes through `error` and is announced with
    `aria-invalid` + `aria-describedby` pointing to `FieldError`
    (`role="alert"`); the client doesn't validate first.
    `FieldLabel` is the `ui/` `Label` with an asterisk (`isRequired`), red
    (`isInvalid`) and dimmed (`disabled`), plus `FieldHelp`'s (?).
- Dates: `DatePickerField` (`src/components/forms/date-picker-field.tsx`):
  button + `Calendar` (react-day-picker) in a `Popover`, week starting on
  Monday, with `YYYY-MM-DD` (turned into a local `Date` at noon only for
  painting). An event's optional time: `TimePickerField`, native
  `<input type="time">` with "Quitar hora" (`HH:MM` or `""`) and
  `timeSchema`; displayed with `formatTime`. Toasts: `toast` from
  `@/components/ui/sonner` (errors with `toast.error`, in `role="alert"`).
  The `Toaster` lives in the dashboard layout; outside it only
  `app/account-deleted/layout.tsx` mounts it. `FormDialog` is always modal.
- Charts: Recharts with `src/components/charts/*`: `ChartCard` (heading with
  legend and figure), `ChartContainer`, the props in `chart-style.ts` and the
  abbreviated amounts in `chart-format.ts`. Colors always from tokens.
  Functions that call server components don't go in `"use client"` files.
- Tokens in `globals.css` with shadcn's names (`--background`, `--card`,
  `--popover`, `--primary`, `--secondary`, `--muted-foreground`,
  `--destructive`, `--border`, `--input`, `--ring`, `--sidebar-*`,
  `--chart-*`, `--radius`), with two renames: `--highlight` (shadcn's
  `--accent`) and `--subtle` (its `--muted`); dimmed text is
  `text-muted-foreground`. Plus our own `--brand`, `--income` (turquoise),
  `--expense` (coral), `--balance` (ink), `--category-*`, `--field-*`, the
  states' `*-soft` and the shadows.
- Primary per workspace: `WorkspaceThemeRoot` + `getWorkspaceTheme(pathname)`
  set `data-workspace` and `globals.css` changes `--primary`, `--ring` and
  `--sidebar-primary` with `:has()`. Neutral outside the dashboard, emerald
  in Personal, orange in Empresa. The color is never passed through props;
  `data-workspace` only appears in those two files. Base UI overlays mount in
  that container (`PortalContainerProvider`).
- **Aside** (SPEC 31): `SITE.navigation.personal` / `.business` are groups
  (`{ label, items }`): "Día a día", "Tu plan" / "Tu operación" (where things
  are configured) and "Entiende tu dinero" / "Entiende tu negocio". Flat
  consumers use `flattenNav` (`shell/nav.ts`). On desktop the width is
  adjustable (240–360 px) and saved in the `tesoro-sidebar-width` cookie
  (`sidebar/width.ts`). Each item carries its shortcut letter (`shortcut`),
  which the aside shows as a station on the workspace's line. See
  `docs/ui.md`.
- **Quick menus** (SPEC 51): a single list of actions in
  `quick-actions/quick-actions-context.tsx` (`actions` + `run(key)`) for the
  header, the mobile sheet and the palette. Command palette in
  `dashboard/command/` (⌘K / Ctrl+K; "Tus datos" with `loadCommandEntities`
  and `requireWorkspace`). Shortcuts in `src/config/shortcuts.ts` +
  `dashboard/shortcuts/` (N, T, ?, G + letter), switchable off with the
  `tesoro-shortcuts` cookie. Row context menu with `RowContextMenu`.
- **Mobile (`< 768 px`)**: quick actions sheet (Base UI Drawer, with
  "Buscar o ejecutar" and the list of actions) and bottom bar
  (`src/components/dashboard/mobile/`) instead of the aside; the Personal /
  Empresa switcher only lives in the aside (Sheet). Tables in `ScrollTable`
  (they scroll horizontally), Movements filters in a sheet and controls of
  44 px or more. See `docs/ui.md#mobile`.
- Every new text/background pair must pass AA (4.5:1 text, 3:1 graphics and
  focus) in light and dark.
- `next.config.ts` enables `cacheComponents`, `partialPrefetching` and
  `typedRoutes`, among other options. Before using Next APIs, read
  `node_modules/next/dist/docs/`.
- `NEXT_PUBLIC_SITE_URL` sets the base URL (canonical/OG/sitemap). Variables
  in `.env.example`. Supabase uses `NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Sentry uses `NEXT_PUBLIC_SENTRY_DSN` and,
  at build time, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` and `SENTRY_PROJECT`:
  values only in Vercel, never in the repo.

## Supabase

- Every table with user data has RLS with explicit policies.
- Data is separated by workspace (Personal/Empresa) and checked against the
  authenticated user on the server.
- The client only uses the publishable key. `service_role` never reaches the
  browser.
- Schema changes go in versioned migrations.
- Storage: public `avatars` bucket (1 MB, WebP only), writes only in the
  `<user_id>/` folder. Postgres doesn't delete Storage files: they're deleted
  from the actions with the user's session.
- `pg_cron` runs five daily jobs:
  - `purge-deleted-accounts` deletes accounts marked for deletion more than
    30 days ago (`raw_app_meta_data.deletion_requested_at`);
  - `purge-deleted-workspaces` deletes businesses marked more than 30 days
    ago (`workspaces.deletion_requested_at`);
  - `purge-mcp-operations` deletes MCP operations older than 30 days (the
    undo window);
  - `charge-card-fees` creates the cards' overdue maintenance fees (the
    `fee_charged_through` cursor only moves forward);
  - `purge-rate-limits` deletes rate-limit windows older than one day.
    Jobs that go through rows of every user isolate each one with an
    `exception` block: a failing row doesn't stop the rest.
- Supabase's OAuth 2.1 server is on (Authentication → OAuth Server, route
  `/oauth/consent`, dynamic registration; `[auth.oauth_server]` in
  `config.toml`). JWT signing keys are asymmetric (ES256).
- `business_workspace_limit()` is the only place that sets how many
  businesses a user has (1 today). `SITE.businessLimit` only mirrors it in
  the UI.
- Policies on workspace tables use set functions (SPEC 56a):
  `workspace_id = any (array(select public.owned_workspace_ids()))` for
  `select` and `... writable_workspace_ids()` (owner and not marked for
  deletion) for writes. The `array(select …)` is evaluated once per query
  (InitPlan); `is_workspace_owner(workspace_id)` and
  `is_workspace_writable(workspace_id)` are not called in a policy (they're
  per row; they stay for RPCs and triggers). Every foreign key has an index.
  Access is pinned by `supabase/tests/rls_workspace_access.test.sql` (pgTAP,
  `supabase start` + `supabase test db`): a new table with `workspace_id`
  joins its matrix. New local Supabase images don't grant table permissions
  by default; the test replicates production's.
- In actions, the workspace is resolved with `requireWritableWorkspace(id)`
  and, after writing, revalidated with `revalidateWorkspacePages`
  (`src/features/workspaces/revalidate.ts`). Services return `ServiceResult`
  (`workspaces/service-result.ts`).
- Tesoro doesn't send email for now: no email confirmation, password reset
  or email change. In Supabase, _Confirm email_ is off. Those flows come back
  when an email service of our own is integrated.

## Conventions

- **Exact versions, no `^` or `~`**, for security. `saveExact: true` in
  `pnpm-workspace.yaml` applies it to `pnpm add`. Native builds allowed in
  `allowBuilds` (`sharp: true` there).
- Prettier: no semicolons, double quotes, no trailing commas, one JSX
  attribute per line, automatically sorted imports (react → next → third
  party → `@/` → relative → CSS) and sorted Tailwind classes.
- Naming: kebab-case files, PascalCase components, UPPER_SNAKE_CASE
  constants, kebab-case routes, snake_case SQL.
- Commits: Conventional Commits (`feat(scope): ...`).
- **Language** (SPEC 59):
  - **English**: repo documentation (`README.md`, `CONTRIBUTING.md`,
    `SECURITY.md`, `ROADMAP.md` (local, git-ignored), `PRODUCT.md`, `DESIGN.md`, `docs/`), this
    file, new specs (SPEC 61 onward), `CHANGELOG.md`, commits, PRs, issues
    and code comments.
  - **Spanish** (locale `es-CO`, default currency COP): the UI and every
    text the user sees (`SITE` texts, `help.ts`, legal pages, emails), until
    an i18n spec arrives.
  - Spanish code comments are translated when the file is touched; there is
    no sweep. Specs 01–60 stay in Spanish as history.
- `CHANGELOG.md` follows Keep a Changelog + SemVer. Every relevant change is
  noted under `[Unreleased]`.
- When bumping the version, update `package.json`, `SITE.info.version`,
  `CHANGELOG.md` and the table in `SECURITY.md`.
- The documentation style follows the sibling project `../angel-website`.
````
