# Product

Tesoro's vision and scope. This document describes **what** is built; the
**how** is decided when implementing each module.

The app's interface is in Spanish (`es-CO`). UI terms, button labels and
messages are quoted in Spanish as the user sees them, with an English gloss
where it helps.

## Principles

- **Starts from your records**: Tesoro doesn't require setting anything up
  from scratch or connecting a bank. Every chart, recommendation and score is
  calculated from the movements the user records.
- **Clarity over quantity**: few metrics, well explained and well presented.
- **Private by default**: each user only sees their own data (RLS in
  Supabase).
- **Open source**: MIT license, deployable by anyone.

## Route map

| Route                            | What it is                                  | Indexable |
| -------------------------------- | ------------------------------------------- | --------- |
| `/`                              | Landing                                     | Yes       |
| `/legal/[slug]`                  | Privacy (`privacy`) and Terms (`terms`)     | Yes       |
| `/sign-in`                       | Sign in                                     | Yes       |
| `/sign-up`                       | Sign up                                     | Yes       |
| `/auth/callback`                 | OAuth callback (Google, GitHub)             | No        |
| `/account-deleted`               | Account in the deletion grace period        | No        |
| `/dashboard`                     | Redirects to `/dashboard/personal`          | No        |
| `/dashboard/account`             | Redirects to `/dashboard/account/general`   | No        |
| `/dashboard/account/general`     | Profile, avatar and email                   | No        |
| `/dashboard/account/security`    | Password and account deletion               | No        |
| `/dashboard/account/privacy`     | Hide figures                                | No        |
| `/dashboard/account/preferences` | Currency                                    | No        |
| `/dashboard/personal/...`        | Personal workspace (requires a session)     | No        |
| `/dashboard/business`            | Redirects to the business or an empty state | No        |
| `/dashboard/business/[id]/...`   | A business's workspace                      | No        |

Routes live in `SITE.routes` and the workspaces' navigation in
`SITE.navigation.personal` and `SITE.navigation.business`, grouped into "Día
a día", "Tu plan" / "Tu operación" and "Entiende tu dinero" / "Entiende tu
negocio" (SPEC 31). Empresa uses `segment`, which is appended to
`/dashboard/business/[id]`. `robots.ts` blocks `/dashboard/`, `/api/` and
`/auth/`, and `proxy.ts` requires a session on `/dashboard/*`. Slugs are in
English (`/transactions`, `/recurring`, `/recurring-income`, `/budgets`,
`/goals`, `/debts`, `/reports`, `/recommendations`); the UI, in Spanish.
Each business lives at `/dashboard/business/[id]/...`, so the URL reflects
the active workspace.

## Landing

It presents the product and leads to creating an account. It lives in the
`app/(public)/` group, whose layout sets the public header and footer on `/`
and `/legal/*` (not on auth or the dashboard).

Sections, in order (`src/features/landing/components/`), redesigned in
SPEC 24:

1. **Hero**: the slogan as `<h1>`, a short text, the "Crear cuenta" CTA and
   "Ver la demo" (anchor to `#demo`) and the list "Gratis · Sin conectar
   bancos · Código abierto (MIT)". Since SPEC 40 it's a dark band in both
   themes, in one column, over an ambient video (`public/videos/hero.*`):
   freely licensed stock shots (hands with banknotes, a notebook, receipts, a
   small business) in a 15 s loop with a brand green tint, without text or
   faces. The video sells the idea, it doesn't show the app (that's what the
   demo is for). The poster is the first paint; with reduced motion, data
   saver or no JS only the poster shows. Credits in
   [media-credits.md](media-credits.md).
2. **Demo** (`#demo`): the main video (`SITE.landing.demo`) in
   `demo-player.tsx`. Poster until the user presses play, no autoplay and
   `preload="none"`. `VideoObject` JSON-LD with `buildVideoSchema()`.
3. **Features** (`#funciones`): a tab tour (`feature-tour.tsx`) and the large
   clip of the chosen feature (`SITE.landing.clips`, joined to
   `SITE.features` by title). "Código abierto" has no clip: its section tells
   it.
4. **Score** (`#score`, redesigned in SPEC 40): on the left
   `LandingScoreVisual`, a sample score (78, "Bueno") as a large figure; on
   the right a bar that adds up to 100 and the 7 factors with their weight,
   without descriptions or ranges (that's explained in the dashboard). The
   weights are presentation constants copied from
   [Factors and weights](#factors-and-weights); if they change there, they're
   changed in `score-section.tsx`. The bands (for the sample's chip) live in
   `score-bands.ts`.
5. **Personal and Empresa**: `SITE.workspaces.types` side by side, each with
   its real color (`--workspace-personal`, `--workspace-business`) and its
   structure like the dashboard's aside: the groups of
   `SITE.navigation.personal` and `SITE.navigation.business` (SPEC 40).
6. **Open source** (`#open-source`): repository, issues and `CONTRIBUTING`
   as text links, so they don't compete with "Crear cuenta".
7. **Closing**: mark, slogan and CTA, like the end of the video.

- The videos (`public/videos/`) show the real app recorded with sample data
  and the "Datos de ejemplo" note. The score example also uses fictitious
  data and says so. The hero video is stock footage, not the app.
- In light, public pages (`app/(public)/`) sit on pure white
  (`data-surface="site"`); the `--background` gray belongs to the dashboard
  and auth.
- **Header**: `Logo`, `SITE.navigation.main` in a pill in the center, the
  GitHub link with its stars and the session buttons. Public pages are always
  light, without a theme switcher (SPEC 40); the theme is chosen in the
  dashboard. It's transparent at the top and gains a background on scroll.
  The buttons are an island in `<Suspense>` that reads the session with
  `getClaims()`; the fallback is the signed-out state ("Iniciar sesión" and
  "Crear cuenta") and signed in it shows "Abrir Tesoro". That way `/` stays
  prerendered (PPR). On mobile, the links, the buttons and GitHub go in a
  `Drawer`.
- **GitHub stars**: `getRepoStars()` (`src/libs/github.ts`) fetches them on
  the server with `"use cache"` and `cacheLife("hours")`. If the API fails,
  the link shows without a number.
- **Footer**: `Logo`, slogan, legal pages, repository, issues, security,
  "Invítame un café" (`SITE.support`), social links from `SITE.social`,
  license, version and "Hecho por" `SITE.author`.
- The landing makes no requests to external domains from the browser: no
  third-party analytics or cookies; videos are served from the site itself
  and the stars are resolved on the server.

### Legal pages

`/legal/privacy` and `/legal/terms` come from a single route,
`app/(public)/legal/[slug]/page.tsx`, with `generateStaticParams` from
`SITE.legal`. An unknown slug answers 404.

- The content lives in TSX (`src/content/legal/privacy.tsx` and
  `terms.tsx`), in Spanish: a description for the metadata and a list of
  sections (`id`, `title`, `content`). `LegalDocument` paints the title,
  "Última actualización", an index with anchors and the body.
- `SITE.legal[].updatedAt` is changed by hand every time a text changes.
- The URL is built with `legalHref(slug)`, never by hand.
- Data controller: Angel De La Torre, a natural person in Colombia.
  Framework: Law 1581 of 2012 and Decree 1377 of 2013. Minimum age: 18.
- `/sign-up` shows under the form "Al crear tu cuenta aceptas los Términos y
  Condiciones y la Política de Privacidad". There's no checkbox and the
  accepted version isn't stored.

## Brand

- **Mark** (SPEC 50): a T monogram on a 64 × 64 grid. The stem is two rising
  bars, like a chart; the taller one holds the crossbar. Two paths, without
  box or background. Versions: **ink** (`mark.svg`, the light foreground
  `#151820`; in the UI, `currentColor`) and **color** (`mark-color.svg`, the
  same T in `#059669`). `app/icon.svg` comes from `mark-color.svg`.
- **Wordmark**: "Tesoro" in our own paths, based on Inter Bold with a
  geometric sans-serif T and hand-corrected spacing. It doesn't depend on the
  UI font.
- **Brand color**: in the UI, `--brand` (emerald-500, `#10b981`), the same in
  light and dark. Generated assets use the script's `BRAND_HEX` (`#059669`,
  emerald-600), which gives ≥ 3:1 on white and on dark; SPEC 51 refines both.
  For small text the `text-brand` utility is used (`--brand` mixed with the
  foreground), which passes AA contrast in light and dark.
- **UI primary** (`--primary`), depending on where you are:
  - **Neutral** outside the workspaces (landing, auth, legal, account and
    Empresa's empty state): near black in light, near white in dark.
  - **Emerald** on `/dashboard/personal/**` (emerald-600 in light, a less
    saturated emerald in dark, `oklch(70% .15 162.5)`).
  - **Orange** on `/dashboard/business/[id]/**` (orange-600 in light, a less
    saturated orange in dark, `oklch(72% .18 48)`).
  - On emerald and orange the text is dark: white doesn't pass AA.
  - The route decides it: `WorkspaceThemeRoot` (the dashboard layout) sets a
    `data-workspace` marker and `globals.css` changes the primary with
    `:has()`. No component receives a color through props.
  - Base UI overlays (dialogs, menus, sheets) mount inside that container
    (`PortalContainerProvider`), so they also take the primary.
- **Neutrals**: bluish blacks and grays (background, surface, borders, text
  and muted text), with AA in light and dark. In light, white borderless
  cards on a soft gray, with a two-layer shadow (`--surface-shadow`,
  `--overlay-shadow`). In dark, a deeper and neutral background
  (≈ `#07080a`, the same hue as light), more separated surface levels and
  elevation from a 1 px top highlight plus a diffuse shadow, without
  borders.
- **`Logo` component** (`src/components/brand/logo.tsx`): mark and wordmark
  inline as paths, with a mark-only variant (`variant="mark"`), `default`
  and `lg` sizes, and `tone` (`"ink"` by default, `"color"`). If `mark.svg`
  changes, it's updated here too.

### Assets

`pnpm brand:assets` (`scripts/generate-brand-assets.mjs`, with sharp)
generates from the source SVGs in `assets/brand/`:

| File                                 | Source                    | Size       |
| ------------------------------------ | ------------------------- | ---------- |
| `public/opengraph-image.png`         | `opengraph.svg`           | 1200×630   |
| `public/brand/logo.png`              | `logo.svg`                | 512×512    |
| `public/apple-touch-icon.png`        | `mark-color.svg` on white | 180×180    |
| `public/icons/icon-192.png`          | `mark-color.svg` on white | 192×192    |
| `public/icons/icon-512.png`          | `mark-color.svg` on white | 512×512    |
| `public/icons/icon-maskable-512.png` | `mark-color.svg` at 80 %  | 512×512    |
| `app/favicon.ico`                    | `mark-color.svg`          | 16, 32, 48 |
| `app/icon.svg`                       | `mark-color.svg`          | 64×64      |
| `workbook/logo-data.ts` (Excel)      | `mark-color.svg`          | 128×128    |
| `pdf/brand-data.ts` (PDF)            | `mark-color.svg`          | SVG        |

- The brand color of all output is the script's `BRAND_HEX`: the source SVGs
  are drawn with `SOURCE_BRAND_HEX` and the script swaps it when generating.
  Icons that don't support transparency go on `ICON_BACKGROUND` (white).
- The texts in `logo.svg` and `opengraph.svg` are converted to outlines, so
  rasterizing doesn't depend on system fonts.
- The `.ico` is built in the script with embedded PNGs, without extra
  dependencies.
- The output is committed; CI doesn't run the script. It's deterministic:
  running it twice gives the same bytes.

## Authentication

Supabase Auth with three methods:

- **Email and password**: sign-up with name, email and password (at least 8
  characters). Confirming the email isn't required (see below).
- **Google** and **GitHub** (OAuth), with the callback at `/auth/callback`.
  The name and avatar come from the provider.

On sign-up, by any method, the user automatically gets their profile and
their _Personal_ workspace. Someone who already has a session and goes to
`/sign-in` or `/sign-up` goes straight to the dashboard; someone without one
who goes to the dashboard is sent to `/sign-in?next=<route>` and returns to
that route after signing in.

**No email for now**: Tesoro doesn't send email (sign-up confirmation,
password reset or email change). They were removed while an email service of
our own is chosen, and the Supabase project must have _Confirm email_ off.
The account's email shows in Profile, read-only.

Password reset, email confirmation, email change and magic link are left for
a future spec.

## Data model

Migrations live in `supabase/migrations/`. Every table with user data has
RLS.

| Table                       | What it stores                                                                                                                                                                                                    | RLS (client)                                        |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `profiles`                  | One profile per user: `full_name`, `avatar_url`, `currency` (COP by default), `hide_amounts` (SPEC 22)                                                                                                            | `select` and `update` of one's own profile          |
| `workspaces`                | The user's workspaces: `type` (`personal` / `business`), `name` and `deletion_requested_at` (Empresa only)                                                                                                        | `select`; Empresa `insert` and `update (name)`      |
| `business_profiles`         | A business's data, 1:1 with its workspace: `tax_id` (optional NIT) and `sector`                                                                                                                                   | `select`, `insert`, `update`                        |
| `categories`                | Income or expense categories: system ones (`workspace_id` null) or the user's own, with `scope` (`personal` / `business`)                                                                                         | `select`, `insert` and `update`                     |
| `transactions`              | Movements: `type`, `amount`, `occurred_on`, `category_id`, `description`, `note`, `occurred_time` and `day_position` (SPEC 19), optional `account_id` and, in Empresa, `counterparty` and `invoice_ref`           | `select`, `insert`, `update`, `delete`              |
| `accounts`                  | Accounts and payment methods: `name` (unique per workspace), `kind` (`cash` / `bank` / `wallet` / `other`), `icon`, `color`, `opening_balance`, `opening_balance_on`, `archived_at`                               | `select`, `insert`, `update`                        |
| `transfers`                 | Transfers between one's own accounts: `from_account_id`, `to_account_id` (different), `amount` > 0, `occurred_on`, `note`                                                                                         | `select`, `insert`, `update`, `delete`              |
| `account_adjustments`       | Balance adjustments from "Actualizar saldo": `account_id`, `amount` ≠ 0 (> 0 raises the balance), `occurred_on`, `note`                                                                                           | `select`, `insert`, `update`, `delete`              |
| `recurring_expenses`        | Recurring expenses: `name`, `amount`, `category_id`, `frequency`, payment day and month, validity, `is_active`                                                                                                    | `select`, `insert`, `update`, `delete`              |
| `recurring_incomes`         | Recurring incomes (SPEC 30, Personal only): `name`, `amount`, `category_id`, optional `account_id`, `frequency`, payment days and month, validity, `is_active`                                                    | `select`, `insert`, `update`, `delete`              |
| `budgets`                   | Budget per expense category and month (`month` = first day), unique per category and month                                                                                                                        | `select`, `insert`, `update`, `delete`              |
| `savings_goals`             | Savings goals: `name`, `target_amount`, optional `target_date`, `icon`, `color`, `status`                                                                                                                         | `select`, `insert`, `update`                        |
| `goal_contributions`        | Contributions (`amount` > 0) and withdrawals (`amount` < 0) of a goal, with `occurred_on` and `note`                                                                                                              | `select`, `insert`, `update`, `delete`              |
| `dismissed_recommendations` | Hidden recommendations: `rule`, `entity_key` and the `month` they were hidden, unique on all three                                                                                                                | `select`, `insert`, `delete`                        |
| `tutorial_progress`         | Completed guided tutorials (SPEC 27): one row per `user_id` and `section`, with `completed_at`. No row = pending                                                                                                  | `select`, `insert`, `update`, `delete` of one's own |
| `imports`                   | Imports: `target`, `filename`, `sheets`, `status` (`completed` / `undone`), `stats`, `undone_at`. Imported rows carry `import_id` in `transactions`, `recurring_expenses`, `debt_entries` or `goal_contributions` | `select` (only the RPCs write)                      |

- Each user has **a single** Personal workspace (partial unique index) and
  up to `business_workspace_limit()` businesses (1 today).
- The `on_auth_user_created` trigger (function `handle_new_user`,
  `security definer`) creates the profile and the Personal workspace on
  insert into `auth.users`. That's why the client has no `insert` or
  `delete` policies.
- Each module's data (movements, goals, debts…) hangs from `workspace_id`.
  Its RLS policies use the `is_workspace_owner(workspace_id)` function
  (`security invoker`), and the reusable `set_updated_at()` trigger keeps
  `updated_at`. (Since SPEC 56a, policies use the set functions; see
  `CLAUDE.md`.)
- The write policies for movements, categories, accounts, transfers,
  adjustments and `business_profiles` use
  `is_workspace_writable(workspace_id)`: owner **and** no deletion mark. See
  [Empresa workspace](#empresa-workspace-1).

## Account, privacy and hiding figures (SPEC 22)

`/dashboard/account` is split into sections with an inner aside
(`SITE.account.sections`; adding one is a line there plus its route):

| Section     | Route                            | Content                                   |
| ----------- | -------------------------------- | ----------------------------------------- |
| General     | `/dashboard/account/general`     | Profile, avatar and email (read-only)     |
| Security    | `/dashboard/account/security`    | Password and danger zone (delete account) |
| Privacy     | `/dashboard/account/privacy`     | Hide figures switch                       |
| Preferences | `/dashboard/account/preferences` | Currency and tutorials (SPEC 27)          |

**Hide figures**: an eye button in the header of the whole dashboard (and the
Privacy switch, which shares its state) replaces balances and totals with
`***`, to look at the app in public.

- It's stored in `profiles.hide_amounts` (a single value per user): it
  applies to Personal, to Empresa and to all their devices. It's read on the
  server, so the first render already comes out hidden.
- **Hidden**: account balances, net worth, total debt, KPIs, totals in
  Summary, Reports, Cash flow, Budgets, Goals and Debts, and chart values
  (labels, axes, tooltips and their screen reader table).
- **Always visible**: each Movements row's amount, edit dialogs and forms,
  and the individual amounts of Recurring expenses, contributions, entries
  and debt payments.
- The mask doesn't let the number reach the DOM or the screen reader
  (`aria-label="Monto oculto"`).
- The score's recommendations build texts with amounts on the server and
  don't respect this setting yet.

## Guided tutorials (SPEC 27)

Each Personal section has a step-by-step tour with
[Driver.js](https://driverjs.com) that teaches what can be done in it.

| Section         | Key               | Route                                 |
| --------------- | ----------------- | ------------------------------------- |
| Summary         | `summary`         | `/dashboard/personal`                 |
| Movements       | `transactions`    | `/dashboard/personal/transactions`    |
| Accounts        | `accounts`        | `/dashboard/personal/accounts`        |
| Recurring exp.  | `recurring`       | `/dashboard/personal/recurring`       |
| Budgets         | `budgets`         | `/dashboard/personal/budgets`         |
| Goals           | `goals`           | `/dashboard/personal/goals`           |
| Debts           | `debts`           | `/dashboard/personal/debts`           |
| Reports         | `reports`         | `/dashboard/personal/reports`         |
| Recommendations | `recommendations` | `/dashboard/personal/recommendations` |

- **Automatic start:** on entering a section whose tutorial isn't
  completed, the tour starts by itself after the first render. It waits until
  no dialog or sheet is open (for example, the quick actions sheet that
  auto-opens on mobile) and until the page finishes loading.
- **Finishing** (last step) marks it completed and it won't start by itself
  again. **Closing halfway** (X, Escape or clicking outside) doesn't mark it:
  it starts again on the next visit to that section.
- **Repeat:** the header's `?` button (only on the 9 sections) starts the
  current section's tutorial even if it's completed. In **Cuenta ›
  Preferencias**, the **Tutoriales** card lists the 9 sections with their
  status (Completado / Pendiente), **Ver de nuevo** (navigates to the section
  and starts it) and **Reiniciar todos** (clears the progress).
- **Desktop and mobile:** each step can be desktop-only or mobile-only
  (`< 768 px`). On mobile the bottom bar, the `+` button and the sheet filters
  are highlighted, not the aside.
- A step whose element isn't on screen (empty list, no archived items,
  another tab) is skipped and the tour continues.
- **Accessibility:** focus trapped in the popover, Anterior / Siguiente /
  Terminar buttons, a "Paso 2 de 6" counter and Escape to close. With
  `prefers-reduced-motion`, no animation or smooth scrolling.
- **Progress:** the `tutorial_progress` table, one row per completed section
  (no row = pending). It's read in the dashboard layout and arrives through
  context, without a per-page query. Resetting is a `delete`. When adding
  Empresa tutorials, the `section` `check` is widened with a migration.
- Driver.js is only downloaded when a tutorial starts; it isn't in the
  dashboard's initial bundle.

## Dashboard

A layout with a navigation **aside**. At the top of the aside there's a
tab-style switcher to change workspace:

- **Personal** (default): always exists, with its full structure.
- **Empresa** (Business): if the user has none, the dashboard shows an empty
  state inviting them to create their business workspace. With one business,
  `/dashboard/business` redirects to it.

Workspaces are defined in `SITE.workspaces`.

### Personal workspace

- Summary: balance, money in vs. money out for the month, score
- Movements: money in and out with categories, plus transfers and
  adjustments
- Accounts: balance of cash, banks and wallets
- Budgets per category and recurring expenses
- Savings goals
- Debts
- Reports and charts
- Recommendations

### Empresa workspace

- Summary: the month's money in, money out and profit, plus the last 5
  movements
- Movements: money in and out, with customer or supplier and invoice
- Accounts: the same as Personal, inside the business
- Cash flow, Reports and Recommendations (SPEC 11)
- Settings: name, NIT, sector and delete the business

### Reaching any action (SPEC 51)

The goal: reach any action without searching for it. There are four paths
and all of them read the same list of actions for the active workspace.

- **One click from the header:** "Registrar movimiento" and "Más" (transfer,
  pay a debt, contribute to a goal, collect a receivable, import,
  categories, verify, theme and hide figures). Empresa has no debts, goals or
  import. On phones, the quick actions sheet shows the same list.
- **One search: the command palette.** It opens with ⌘K / Ctrl+K, with the
  header's "Buscar o ejecutar" or from the phone's sheet. It has three
  groups:
  - **Acciones** (actions): the list above, with its shortcut on the right;
  - **Ir a** (go to): every screen of the active workspace and of Account,
    with its G + letter shortcut;
  - **Tus datos** (your data): the workspace's active accounts, debts and
    goals, by name. They're loaded the first time the palette opens (with
    RLS, only the workspace's and the user's) and stay in memory until the
    workspace changes. Choosing a debt or goal opens its detail panel; an
    account goes to Accounts.
- **A keyboard shortcut:**
  - `⌘K` / `Ctrl+K`: palette;
  - `N`: new movement; `T`: transfer; `?`: sheet with every shortcut;
  - `G` and then a letter (at most 1 s between keys) goes to a screen.
    Personal: `R` Resumen, `M` Movimientos, `C` Cuentas, `I` Ingresos fijos,
    `F` Gastos fijos, `P` Presupuestos, `E` Metas, `D` Deudas, `O` Reportes,
    `S` Recomendaciones. Empresa: `R` Resumen, `M` Movimientos, `C` Cuentas,
    `F` Flujo de caja, `A` Ajustes. (The letters follow the Spanish screen
    names.)
  - They don't fire while typing in a field or with a dialog, panel or menu
    open. They're turned off in **Cuenta → Preferencias → Atajos de
    teclado** (per browser, `tesoro-shortcuts` cookie); `⌘K` / `Ctrl+K` stays
    active. Required by WCAG 2.1.4.
- **A right click on a row:** the context menu shows the same actions as the
  row's ⋯ button; on touch screens, with a 500 ms long press. Screens adopt
  it when migrated to shadcn (SPEC 52 and 53).

Out of scope for now: searching individual movements in the palette and
user-configurable shortcuts.

## Movements and categories

The `/dashboard/personal/transactions` page. Movements are the raw material
for charts, budgets, goals, debts and the score.

### Vocabulary (SPEC 47)

A single vocabulary in Personal and Empresa: **Entrada** (money that comes
in) and **Salida** (money that goes out), plus **Traspaso** (transfer)
between one's own accounts. In the database they're still `income` and
`expense`. **Gasto fijo** (recurring expense) and **Ingreso fijo**
(recurring income) don't change (modules and entities), nor a debt's
**Pago** and **Abono** types, nor the texts for paying something specific
("Pago de tarjeta", "Día de pago", paying a recurring expense). Generic
buttons say **Registrar movimiento**. MCP keeps income/expense and
ingreso/gasto. Every form field carries a (?) with its help (`FIELD_HELP`,
see `docs/ui.md`).

### Movements

- Type (`income` / `expense`), amount, date, category, description (1 to 120
  characters) and an optional note (up to 500).
- Amounts in `numeric(14, 2)`, greater than 0 and up to
  999,999,999,999.99. The COP UI shows them without decimals with
  `Intl.NumberFormat("es-CO")`, and the form accepts the `1.500.000` or
  `1500000,50` format.
- `date` dates. Future dates are allowed. "Today" and "current month" are
  always calculated in `America/Bogota`. The time is optional (see "Time,
  day order and Verificar").
- They're created and edited in a dialog, and deleted with confirmation.
  When editing, the type can be changed; that clears the category.
- The header's "Registrar movimiento" button opens the same dialog from any
  page of the workspace, and **Movimiento rápido** in the phone's **+** sheet
  opens the same one (SPEC 30). In Personal, when recording, the tabs are
  **Salida**, **Entrada**, **Traspaso**, **Gasto fijo**, **Deuda** (payments
  and advances), **Me deben** (collections, SPEC 39) and **Meta**
  (contributions and withdrawals), in that order (SPEC 41: recurring expenses
  are recorded more often than debts). In Empresa: **Entrada**, **Salida**
  and **Traspaso**. Traspaso only appears with two or more accounts.
  Personal's Entrada tab starts with the
  ["Ingreso fijo" select](#ingreso-fijo-select). Aporte a meta is also still
  in the Más menu, as is **Cobro de Me deben**, which opens the dialog on the
  **Me deben** tab.
- The header's **Más** menu, in Personal and Empresa, opens **Categorías**
  and **Verificar movimientos** from any page, even if the workspace has no
  movements yet.
- Every Category or Account select ends with **+ Crear categoría** /
  **+ Crear cuenta**: it creates without leaving the form and leaves the new
  one selected. The new category takes the form's type.

### Linked movements (SPEC 26)

Every movement that comes from a debt, a goal or a recurring expense is
edited and deleted from Movements (desktop and mobile). Each row opens its
origin's dialog, which validates the same as when recording and recalculates
the balance:

| Row in Movements                       | Edit opens                                | Delete                                                   |
| -------------------------------------- | ----------------------------------------- | -------------------------------------------------------- |
| Card payment, extra payment or advance | The payment or advance dialog             | `deleteEntry`                                            |
| Goal contribution or withdrawal (gray) | The contribution dialog                   | `deleteContribution`                                     |
| Loan payment or receivable collection  | The payment dialog (the debt entry leads) | `deleteEntry`: deletes the entry and the movement        |
| Income from an advance (SPEC 36)       | The advance dialog (the advance leads)    | `deleteEntry`: deletes the advance and the income        |
| Recurring expense payment              | The movement dialog (recurring type)      | `deleteTransaction`: the occurrence goes back to pending |
| Standalone income or expense           | The movement dialog                       | `deleteTransaction`                                      |

- A payment's debt, goal or recurring expense isn't changed: it's deleted
  and recorded again. Maintenance fees don't appear in Movements.
- An amount that leaves the debt negative is rejected with the error on the
  field.
- A movement with a linked debt entry is only edited from the payment
  dialog: `updateTransaction` and `deleteTransaction` answer "Este movimiento
  es un pago de deuda: edítalo desde su diálogo de pago".
- The `realign_debt_entries_with_transactions` migration aligns with their
  movement (amount, date and time) the debt entries that had drifted before
  SPEC 26. Those that violate a trigger are reported and left as they are.
- A row that can't be dragged (alone in its day or with a search) isn't
  registered in dnd-kit: disabled, it received `aria-disabled` and the table
  at the time took away its clicks, so its menu didn't open.

### Duplicating movements (SPEC 49)

**Duplicar** opens the **create** dialog prefilled with a movement's data. It
writes nothing: the user reviews, changes whatever they want and saves with
the same flow, validations and toast as when creating. Canceling creates
nothing and the original doesn't change.

- **Copied:** type, amount, category, account, description, note and
  counterparty (Empresa). For debts, also the type (payment, extra payment,
  purchase, advance or maintenance fee) and a purchase's or advance's
  installments.
- **Not copied:** the date (today), the time (empty), the invoice number
  (empty) and the order within the day. For debts, not the category either:
  creating assigns the usual one.
- **Archived account or category:** the field is left empty and the user
  picks another (`activeAccountId`).
- **The same period is never paid twice:**

  | Original                      | The duplicate                                                                                             |
  | ----------------------------- | --------------------------------------------------------------------------------------------------------- |
  | Recurring expense payment     | Pays the first unpaid occurrence after the original's (`nextUnpaidOccurrence`)                            |
  | Recurring income receipt      | Carries the same recurring income and is allocated with SPEC 38's rule (oldest open period)               |
  | Monthly receivable collection | Opens **Una cuota** with the pending installment after the last one it covered (`nextPendingInstallment`) |
  | Loan or card payment          | A new payment on the same debt; with the cycle's installment covered, a non-blocking notice               |

  For recurring expenses and incomes the description names the period being
  paid ("Pago Arriendo · diciembre"), not the original's. The receivable
  prefills the amount with what's left on that installment.

- **No pending period** (the recurring item ended, everything is covered or
  the receivable has no installments): in the Sheet, Duplicar doesn't
  appear; in Movements the action answers with a toast and doesn't open the
  dialog. Movements' target period is resolved on the server
  (`loadTransactionDuplicate`, `loadReceivableDuplicate`); debt payments are
  read with `loadDebtEntryEditor(id, { cycle: true })`.
- **Doesn't appear:** on account or debt adjustments (they're corrected with
  **Actualizar saldo**), on debts or goals that aren't active and on
  workspaces marked for deletion.

### Date, description and account when paying (SPEC 41)

It applies when paying a recurring expense (the Gasto fijo tab, **Marcar como
pagado** in Próximos pagos and in the Sheet), when receiving a recurring
income (**Recibir** and the Ingreso tab's select), when paying a card or loan
(the Deuda tab, the Sheet and **Más → Movimiento de deuda**) and when
collecting a receivable.

- **Date:** today (`America/Bogota`), not the due date. The real payment
  happens today; the occurrence or installment being paid is still the chosen
  one and keeps its due date separately (`recurring_due_on`, allocations).
  It can be changed. Editing a saved payment keeps its date.
- **Description:** `{Verb} {name} · {period}`, editable. For a debt payment
  and a receivable collection, the history's **note** is prefilled with the
  same text (on a card it's the payment's only text); a purchase or advance
  starts without a note. For recurring expenses and incomes the note is
  empty. Verb (Spanish): **Pago** (recurring expense and debt), **Ingreso**
  (recurring income) and **Cobro** (receivable). The period is that of the
  installment being paid, not today's, and without a year: the movement's
  date already says it and the month is enough to tell each installment
  apart (`src/libs/payment-description.ts`):

  | Installment                                     | Period                                                                        |
  | ----------------------------------------------- | ----------------------------------------------------------------------------- |
  | Monthly                                         | `noviembre`                                                                   |
  | Biweekly (day ≤ 15 / ≥ 16)                      | `1.ª quincena de noviembre` / `2.ª quincena de noviembre`                     |
  | Yearly                                          | the installment's month: `marzo`                                              |
  | Weekly, daily or every N days                   | `8 nov`                                                                       |
  | Several installments                            | `septiembre a noviembre`, `noviembre a enero`, `1 a 29 nov`, `29 dic a 5 ene` |
  | No frequency, one-off collection, extra payment | no period: `Pago {name}`                                                      |
  - **Recibir** describes the open occurrences up to the row; the Ingreso
    tab's select, the oldest open one.
  - **Receivable:** Una cuota uses its month; Varios meses, the preview's
    range; a one-off collection, no period.
  - **Debt:** the cycle's payment uses the month of the overdue installment
    or of the next uncovered one; an extra payment or an already covered
    cycle, no period. A card doesn't create a movement, so it carries no
    description.
  - If the user changes the description, what they typed is saved. The
    `record_debt_payment` and `record_receivable_collection` RPCs receive
    `p_description` (null = the usual text).

- **Default account:** recurring expenses and debts have an optional
  `account_id` ("Cuenta por defecto (opcional)", SPEC 48), just like
  recurring incomes. When paying it's prefilled if it's still active;
  archived it isn't prefilled and deleted it becomes null
  (`on delete set null (account_id)`) without deleting the origin. Without an
  account, the field is left empty.

### Categories

- **System** categories (fixed, visible to everyone, not editable or
  hideable):
  - Income: Salario, Freelance, Otros ingresos.
  - Expenses: Vivienda, Comida, Transporte, Salud, Educación, Ocio,
    Servicios, Compras, Otros gastos.
- **Own** categories per workspace: create, rename, change icon and color,
  archive and restore, from the "Categorías" Sheet in the Más menu (or the
  quick actions sheet on phones). They're also created from any Category
  select. The type doesn't change after they're created.
- They're not deleted (FK `on delete restrict`, no `delete` policy):
  historical movements never lose their category.
- Unique name per workspace and type, case-insensitive.
- An icon from a curated set (`CATEGORY_ICONS`) and a color from a fixed
  palette (`CATEGORY_COLORS`), stored as keys.
- An archived category doesn't appear when creating movements. Its movements
  keep it, a movement that already had it can be saved, and in the filter it
  appears at the end as "(archivada)".
- The `check_transaction_category` trigger guarantees in the database that
  the category has the same type as the movement and is a system one or from
  the same workspace.

### Time, day order and Verificar

So Tesoro's history can be reconciled against the bank statement (SPEC 19):

- **Optional time (`occurred_time`, `time` type)** on movements, transfers,
  account adjustments, debt payments and advances, debt adjustments and goal
  contributions or withdrawals.
  - It's the user's local time (`America/Bogota`), without time zone
    conversion.
  - It's informational: it doesn't sort, filter or change any balance.
    Without a time, the app behaves as before.
  - A paid recurring expense inherits the time of the movement that pays it.
    Editing a loan's or a receivable's payment copies the time to the linked
    movement (`sync_debt_entry_transaction` trigger).
  - Budgets, the recurring expense template, target and due dates, and the
    import wizard's rows carry no time.
  - It shows as `2:30 p. m.` wherever the event's date shows, only if it
    exists.
- **Manual order within the day (`day_position`)**.
  - Rows with the same `occurred_on` are sorted by `day_position`, then
    `created_at desc` and `id`. A new row comes in with 0 and sits at the top
    of its day.
  - Each row carries a subtle drag handle (⋮⋮), to the left of the date.
    When dragging, a card with the row's text follows the pointer, rows
    reorder live with animation, those of the same day are highlighted as the
    drop zone and the rest dim. Dropping on another day does nothing and
    `Esc` cancels.
  - It works with a mouse, a finger (on phones, holding the handle for a
    moment, so the table's scroll keeps working) and the keyboard (`Enter`
    or `Space` on the handle, arrows to move, `Enter` to drop, `Esc` to
    cancel). There are no arrow buttons.
  - Moving never changes the date and there's no move-to-another-day
    action. The handle doesn't appear with the text search active; with
    type, category or account filters it does.
  - The whole unified list is reordered: transfers, adjustments, card
    payments, advances and contributions with an account too.
  - The `move_ledger_entry` RPC (`security invoker`) reassigns `1..n` to the
    workspace's whole day in a single transaction and rejects rows from
    another day. Changing a row's date resets its `day_position` to 0
    (`reset_day_position` trigger).
  - Dragging uses [dnd-kit](https://dndkit.com) (`@dnd-kit/react`).
- **Order in the side panels (SPEC 45).** The same drag (handle, preview,
  highlight and keyboard) works in the lists of the right-hand panels:
  - **Debts and receivables**: the debt's history is reordered within the
    same day (`move_debt_entry`, only that debt's rows).
  - **Goals**: contributions and withdrawals of the same day
    (`move_goal_contribution`).
  - **Recurring incomes**: receipts of the same day within an occurrence
    (they're movements: `move_ledger_entry`).
  - **Categories**: the active own ones, within their type
    (`categories.position`, `move_category`). Selects follow that order; a
    new category goes at the end and system ones aren't reordered.
  - These RPCs renumber `1..n` only the list's group: those rows' relative
    order is respected in Movements and the rest of the day doesn't change.
  - **Recurring expenses** aren't reordered: each period has a single
    payment and its date is set by the calendar.
- **Verificar movimientos.** The **Verificar** button in the Movements bar
  opens a read-only modal (a full-screen sheet on mobile) with the whole
  history, without the monthly filter and in the same order as the table.
  - It loads 50 at a time with "Cargar más".
  - In Personal it has an account selector; with an account chosen, a
    transfer shows its sign relative to that account.
  - Each row carries date and time, account, amount, description and note.
    Green ↑ arrow: money in, card advance and goal withdrawal. Red ↓ arrow:
    money out, card payment and goal contribution. Gray ⇄ arrow: transfer and
    adjustment.
  - It doesn't mark rows as verified or import statements.

### Table, filters and totals

- A table paginated by URL, 20 per page, sorted by
  `occurred_on desc, day_position asc, created_at desc, id`.
- Totals (money in, money out and balance) for the whole filtered period,
  calculated in Postgres with the `transaction_totals` RPC
  (`security invoker`).
- Filters in the URL; changing one goes back to page 1:

| Parameter  | Values                          | Default                           |
| ---------- | ------------------------------- | --------------------------------- |
| `month`    | `YYYY-MM` or `all`              | current month in `America/Bogota` |
| `type`     | `income`, `expense`, `transfer` | no filter                         |
| `category` | uuid                            | no filter                         |
| `account`  | uuid or `none`                  | no filter                         |
| `q`        | text (description and note)     | no filter                         |
| `page`     | integer ≥ 1                     | `1`                               |

- The search is `ilike` on description and note, case-insensitive and
  escaping `%` and `_`.
- Empty states: with no movements at all, an invitation to record the first
  one; with filters without results, "No hay movimientos con estos filtros"
  and a link to clear them (or to see all months, if only filtering by
  month).

## Summary and reports

The `/dashboard/personal` (Summary) and `/dashboard/personal/reports`
(Reports) pages. They turn movements into cards, charts and tables.

### Aggregation rules

- Every total is calculated in Postgres with `security invoker` RPC
  functions, which respect RLS. With someone else's workspace they return
  zeros or empty, and `anon` can't run them.
  - `monthly_totals(workspace, from, to)`: income, expenses and number of
    movements per month. Fills months without movements with zeros.
  - `category_totals(workspace, from, to, type)`: total and number of
    movements per category in an inclusive date range, sorted by descending
    total. Includes archived categories.
  - `workspace_balance(workspace)`: income minus expenses over the whole
    history.
- Calendar month in `America/Bogota`. Movements with a future date count in
  their date's month, just like in Movements.
- Colors: each category uses in charts the same color as its badge
  (`CATEGORY_CHART_COLORS`, `--category-*` variables, at least 3:1 against
  the surface in light and dark). Income in emerald, expenses in rose and
  balance in sky: `--income`, `--expense` and `--balance` give at least
  4.5:1 as text. "Otras" uses the secondary text gray. (The money tokens were
  later recolored to turquoise, coral and ink; see `docs/ui.md`.)
- Each chart has an `aria-label`, an `sr-only` table with its data and a
  keyboard-navigable tooltip.

### Summary metrics

Always over the current month. "Previous" is the full previous month. The
page title is the header's greeting ("Buenas tardes, Angel").

| KPI                 | Calculation                                        | Change badge                                    |
| ------------------- | -------------------------------------------------- | ----------------------------------------------- |
| Month's income      | Month's total                                      | % vs. previous; going up is good                |
| Month's expenses    | Month's total                                      | % vs. previous; going up is bad                 |
| Month's balance     | Income − expenses                                  | % vs. previous; going up is good                |
| Accumulated balance | Income − expenses over the whole history, with (i) | % vs. the balance at the previous month's close |

- With no movements in the previous month, or with a base of 0, there's no
  badge. The badge's color depends on meaning, not on sign (`StatCard`,
  `docs/ui.md`).
- Below, in order:
  1. Income vs. expenses over the last 6 months (including the current
     one), with those months' balance as the main figure; next to it, the
     column with "Salud financiera" (score with (i), band, change and 3
     recommendations) and "Saldo en cuentas" (total and the 4 accounts with
     the largest balance).
  2. The last 5 movements, with a link to Movements.
  3. "Próximos pagos", "Presupuestos en riesgo", "Metas de ahorro" and
     "Deudas" (with (i) on utilization), two per row (see
     [Recurring expenses and budgets](#recurring-expenses-and-budgets)).
- In SPEC 14 these left the Summary, for "clarity over quantity":
  - the donut by category (Reports keeps the top 5 and the table);
  - the savings rate, which moves to Reports' KPIs;
  - the average daily expense, the expense projection, the top expense
    category and the month's movement count.

### Reports periods

Period and type live in the URL, so a link can be shared and reloaded:

| Parameter | Values                                    | Default                  |
| --------- | ----------------------------------------- | ------------------------ |
| `period`  | `month`, `quarter`, `year`, `range`       | `month`                  |
| `value`   | `YYYY-MM`, `YYYY-Qn` or `YYYY` per period | current period in Bogotá |
| `from`    | `YYYY-MM-DD` (`range` only)               | —                        |
| `to`      | `YYYY-MM-DD` (`range` only)               | —                        |
| `type`    | `expense`, `income`                       | `expense`                |

- Any invalid value falls back to its default. A range with invalid dates,
  `from > to` or more than 24 months shows a notice and falls back to the
  current month.
- At the top, 4 period KPIs with a change badge against the equivalent
  previous period (the N previous months, or the same days before for a
  range): income, expenses, balance and savings rate (in Empresa, margin),
  the latter with its (i) and the change in points.
- The trend always groups by month (income and expense bars, balance line)
  and doesn't change with the type. It shows at least the 6 months ending in
  the chosen period, so a month or a quarter doesn't end up with 1–3 bars.
- The Gastos/Ingresos toggle changes the top 5 in horizontal bars and the
  summary table, side by side. Since SPEC 14 there's no donut in Reports: it
  repeated the same totals per category.
- The table shows per category the total, the % of the type's total
  (rounded so it adds up to 100), the number of movements and the average
  per movement. Each row opens Movements filtered by category and type, in
  that month if the period is a month or across all months if not.
- Empty states: with no movements at all, an invitation to record the first
  one; a period without movements, "No hay movimientos en este periodo"; a
  type without data, "No hay gastos/ingresos en este periodo".

## Recurring expenses and budgets

Two separate screens, both about planning the month: what must be paid and
what you want to spend at most.

- **Recurring expenses:** `/dashboard/personal/recurring`, with the `month`
  parameter (SPEC 37). It comes first in the aside.
- **Budgets:** `/dashboard/personal/budgets`, with the `month` parameter.
- `/dashboard/personal/budgets?tab=recurring` redirects to Recurring
  expenses (compatibility with old links).
- **On phones (`< 768 px`)** both share the bottom bar's entry, which opens
  Recurring expenses, and a **Gastos fijos | Presupuestos** switcher at the
  top changes route. From 768 px the switcher hides.

| Parameter | Values    | Default                           |
| --------- | --------- | --------------------------------- |
| `month`   | `YYYY-MM` | current month in `America/Bogota` |

- In Budgets, an invalid value falls back to its default. Every month, past
  and future, can be viewed and edited.
- In Recurring expenses, `month` goes from the month of the oldest
  `starts_on` among the recurring expenses to the current month. An invalid,
  future or earlier value falls back to the nearest limit.

### Recurring expenses

- Name (1 to 60 characters), amount (same rules as movements), an active
  expense category, `monthly` or `yearly` frequency, payment day (1 to 31),
  payment month (yearly only), start date and optional end date (≥ start).
- They can be paused and resumed. A paused one doesn't appear in Próximos
  pagos (of any month), in the overdue ones or in the budgets' committed
  amount, and its Sheet lists no periods: the RPC only calculates active
  expenses.
- When it's deleted, its payments are kept in Movements with the link set to
  `null` (`on delete set null` + `check_transaction_recurring` trigger).
- Occurrences aren't stored: the `recurring_occurrences(workspace, from, to)`
  RPC calculates them with their payment, if any.

Due date rules:

| Frequency | Due date                                       | Example                                 |
| --------- | ---------------------------------------------- | --------------------------------------- |
| `monthly` | `day_of_month` of each month                   | day 31 in November → November 30        |
| `yearly`  | `day_of_month` of `month_of_year` of each year | February 29 in 2027 → February 28, 2027 |

- If the day doesn't exist in the month, the due date falls on the month's
  last day.
- The first occurrence is the first due date ≥ `starts_on` and the last one,
  the last ≤ `ends_on`.

An occurrence's status (dates in `America/Bogota`):

| Status             | Condition                    | Color   |
| ------------------ | ---------------------------- | ------- |
| Pagado (paid)      | has a linked movement        | green   |
| Atrasado (overdue) | pending and `due_on < today` | red     |
| Hoy (today)        | pending and `due_on = today` | amber   |
| Próximo (upcoming) | pending and `due_on > today` | neutral |

- **Próximos pagos** has a month navigator (`‹ month ›`, `?month`). Next is
  disabled on the current month and previous on the oldest recurring
  expense's month. On another month, the title says "Pagos de <mes>".
  - **Current month:** all its occurrences and all earlier unpaid ones,
    from each expense's start (no month cap), in due date order.
  - **Previous month:** all its occurrences, paid (with "Pagado el <fecha>"
    and the amount paid) and unpaid (**Atrasado**).
  - Above the list, "Pagado $ X de $ Y": what's paid and what's expected of
    the occurrences due in the chosen month (overdue ones from earlier months
    don't count in the current month).
  - A past month without occurrences says "Sin pagos en este mes".
  - Yearly ones only appear in their due month.
- **Overdue:** if there are unpaid occurrences from months before the
  current one, the actions row shows "N atrasados · $ Z"
  (`getOverdueSummary`), which goes to the oldest overdue one's `?month=`.
- **Recurring expense Sheet:** a click on the list row opens it (the ⋮ still
  opens its menu). It brings the amount, frequency, category, validity,
  **Editar**, **Pausar/Reanudar** and **Eliminar**, "Pagado en <año>" and
  "Atrasado a la fecha", and the periods from `starts_on` up to the current
  month, the most recent first (one period per month or, for yearly ones,
  per year). Each row has a status, due date and, if paid, the payment's date
  and amount; unpaid ones have **Marcar como pagado**. It shows the last 12
  and **Ver más** adds 12. It reloads after recording a payment from it. On
  phones it's a bottom sheet. The status is calculated, not stored.
- **Marcar como pagado** opens the movement dialog prefilled (expense,
  amount, category, today's date, description "Pago {name} · {period}" and
  the default account; see
  [Date, description and account when paying](#date-description-and-account-when-paying-spec-41)).
  The paid occurrence is still the chosen one. The amount can be changed
  before saving; if the category is archived it's left empty with a notice.
  Nothing is created without confirming.
- The payment is a movement with `recurring_expense_id` and
  `recurring_due_on`. A unique index prevents paying the same occurrence
  twice ("Este pago ya está registrado"). Deleting the movement returns the
  occurrence to pending. Editing it from Movements keeps the link, and it
  must remain an expense: amount, date, time, account, category and note
  change, and the occurrence (`recurring_due_on`) stays paid.

### Budgets

- An amount per expense category and month, without income or archived
  categories. The month's total is the sum of the categories.
- The `budget_progress(workspace, month)` RPC returns per category the
  budget, the **spent** amount (the month's expenses, future ones included)
  and the **committed** amount (pending recurring expense occurrences due in
  the month). It also returns categories with expenses and no budget.
- Cards: budgeted, spent (only categories with a budget) and remaining =
  budgeted − spent, in red if negative.
- Each row has a bar with the spent amount solid and the committed amount
  hatched.

| Spent / budgeted | Label                         | Color   |
| ---------------- | ----------------------------- | ------- |
| < 80 %           | —                             | neutral |
| 80 % – 99 %      | Cerca del límite (near limit) | amber   |
| ≥ 100 %          | Excedido (exceeded)           | red     |

- The percentage is truncated: it never says 80 % before reaching the
  threshold.
- The committed amount doesn't change the status. If spent + committed
  reaches 80 %, the row says "Con pagos pendientes llegarías al X %".
- **Copiar del mes anterior** only creates the missing budgets
  (`on conflict do nothing`), skips archived categories and never overwrites
  amounts already set.
- **Sin presupuesto** lists the categories with expenses in the month and no
  budget, with a "Presupuestar" button.

### Summary widgets

- **Próximos pagos:** up to 5 pending occurrences, overdue first (from any
  earlier month), with "Marcar como pagado".
- **Presupuestos en riesgo:** up to 5 of the current month's budgets with
  spent ≥ 80 %, from highest to lowest percentage.
- Both with a "Ver todos" link to their tab.

### Security

- RLS on `recurring_expenses` and `budgets` with `is_workspace_owner`.
- The `check_expense_category` trigger requires an expense category that's a
  system one or from the same workspace. `check_transaction_recurring`
  requires a payment to have a due date, be an expense and link a recurring
  expense from the same workspace.
- The RPCs are `security invoker` and only `authenticated` runs them. With
  someone else's workspace they return empty.

## Recurring incomes (SPEC 30 and 38)

The `/dashboard/personal/recurring-income` page, in the aside right after
Recurring expenses (`CalendarPlus` icon). It only exists in Personal: Empresa
already has Sales.

- A recurring income is something that comes into your accounts repeatedly:
  salary, rent received, an investment's weekly return, a project.
- Fields: name (1 to 60 characters), expected amount (same rules as
  movements), an active income category, an optional default account,
  frequency, that frequency's data, start date and optional end date
  (≥ start).
- The form only asks for the chosen frequency's fields and shows a live
  summary: "Cada sábado · $ 50.000", "Cada 14 días desde el 3 nov", "Los días
  15 y 30 de cada mes" (plus "hasta el …" with an end date).
- They can be paused and resumed. A paused one doesn't appear in **Próximos
  ingresos** or in the **Ingreso fijo** select.
- When it's deleted, its incomes are kept in Movements with the link set to
  `null` and its allocations are deleted. If the default account is deleted,
  it becomes `null`.

| Frequency      | Asks for                                 | Due date                                       |
| -------------- | ---------------------------------------- | ---------------------------------------------- |
| `weekly`       | `day_of_week` (ISO: 1 Monday … 7 Sun.)   | that day of each week                          |
| `biweekly`     | `day_of_month` and `second_day_of_month` | both days of each month (15 and 30 by default) |
| `monthly`      | `day_of_month`                           | that day of each month                         |
| `yearly`       | `day_of_month` and `month_of_year`       | that day and month of each year                |
| `daily`        | nothing                                  | every day from `starts_on`                     |
| `every_n_days` | `interval_days` (2 to 90)                | every N days counted from `starts_on`          |
| `none`         | nothing                                  | no occurrences (projects, investments)         |

- When choosing **Semanal** (weekly), the start date's weekday is proposed.
- A biweekly income's second day must be greater than the first.
- A day of the month that doesn't exist falls on the last day (30 →
  February 28 or 29; 31 → April 30). If both days fall on the same date, it
  counts as a single occurrence.
- Occurrences aren't stored: `recurring_income_dates` calculates them (and
  `incomeDueDates` in TS, with the same rule). The
  `recurring_income_occurrences(workspace, from, to)` RPC returns them (only
  active ones with a calendar) with `received_amount` = the sum of their
  allocations. It also returns occurrences with allocations whose date no
  longer fits the current calendar (the frequency or the days changed): they
  keep showing on their date.

### Receipts and allocations

- A receipt is **a single** income in the account, even if it covers several
  occurrences. Its amount is split in `recurring_income_allocations` (one row
  per covered occurrence, with the allocated amount).
- **Allocation:** from the source's oldest unreceived occurrence; each
  occurrence receives what it's missing (the expected amount minus what
  other receipts already allocated to it). Overdue ones go first; if there's
  a surplus, it covers future occurrences, up to 12 ahead, and never beyond
  `ends_on`. If there's still a surplus, the receipt is rejected with an
  error on the amount field: "El monto cubre más de 12 ocurrencias futuras"
  or "El monto supera lo que falta por recibir de este ingreso fijo".
- The server allocates (`allocate_income_receipt`) and has the final say. A
  `transactions` trigger calls it when a linked income is created and when
  its amount, type or source changes, in the same transaction: if the
  allocation fails, the movement isn't saved. It works the same for the app,
  MCP and the importer. `allocateOldestFirst` (`src/libs/allocate.ts`)
  applies the same rule on the client only for the preview.
- `allocate_income_receipt` locks the source (`for update`): two receipts at
  once don't allocate over the same thing.
- **Sin fecha fija** (no fixed date) sources: the income is linked to the
  source, without allocations.

An occurrence's status (dates in `America/Bogota`):

| Status              | Condition                                      | Tone    |
| ------------------- | ---------------------------------------------- | ------- |
| Recibido (received) | the allocations add up to the expected or more | success |
| Abonado (partial)   | something allocated, but less than expected    | warning |
| De hoy (today)      | no allocations and `due_on = today`            | warning |
| Pendiente (pending) | no allocations and `due_on > today`            | neutral |
| Atrasado (overdue)  | no allocations and `due_on < today`            | danger  |

A partial occurrence shows "Recibió $ X de $ Y · Falta $ Z".

### Page

The same structure as Recurring expenses (SPEC 37):

- **Month navigator** (`MonthNav`, `?month=YYYY-MM`): it doesn't go past the
  current month or before the oldest `starts_on` among incomes with a
  calendar. The title is "Próximos ingresos" on the current month and
  "Ingresos de <mes>" on the others.
- **Current month:** the month's occurrences and all unreceived or partial
  ones from earlier months, from each source's start (no month cap).
  **Previous month:** all of that month's occurrences with their status.
- "Recibido $ X de $ Y" for the chosen month (what's received in excess on an
  occurrence doesn't count above the expected amount).
- "N atrasados · $ Z" (`OverdueIndicator`) in the heading: occurrences from
  earlier months that are unreceived or partial and what they're missing. It
  goes to the oldest one's month.
- **Diaria** (daily) and **Cada N días** (every N days) sources go in one
  summary row per source ("Diario · 18 de 30 días · Falta $ Z", plus "N
  pendientes de meses anteriores" on the current month); their name opens
  the Sheet. The others go one row per occurrence.
- **Recibir** appears on every unreceived or partial occurrence (also on the
  summary row). It opens the movement dialog on the Ingreso tab with the
  source, its category, the default account (if still active), the name as
  the description and, as the amount, what's missing from **all** the open
  occurrences up to the row's. Everything is editable; the date is today.
- **Sin fecha fija** lists the `none` sources with what was received in the
  month and in the year, without statuses.
- With figures hidden, the amounts on the page, the preview and the Sheet
  show `***`.

### Sheet per recurring income

A click on the sources list row (or on a summary row's name) opens
`RecurringIncomeSheet` (right on desktop, bottom sheet on mobile):

- data (category, frequency, account, validity) and **Editar**, **Pausar** /
  **Reanudar** and **Eliminar**;
- "Recibido en <año>" (allocated to this year's occurrences) and "Por cobrar
  a la fecha" (what's missing from the overdue or today's ones);
- occurrences from `starts_on` until today plus the next one, the most recent
  first: date, status, what was received and the movements covering it
  (description, date and allocated amount). **Recibir** on the open ones (not
  on a paused source);
- 12 per page (31 for daily) and **Ver más**.

### "Ingreso fijo" select

- It's the first field of the movement dialog's Ingreso tab, Personal only.
  It defaults to **Otro ingreso** (no link, as before) and lists the active
  recurring incomes.
- Choosing one prefills the expected amount, category, default account and
  description ("Ingreso {name} · {period}" of the oldest open occurrence,
  SPEC 41), only in fields that are empty or still have the previously
  prefilled value.
- A **preview** under the amount, with the same allocation the server will
  do: "Cubre sáb 1 nov, sáb 8 nov · Abona $ 20.000 a sáb 15 nov" (with more
  than 3 dates: "18 ocurrencias, del sáb 1 nov al mié 18 nov"), or the error
  if there's a surplus. The occurrences it needs arrive in
  `IncomeSourceOption` (`periods`, `futureLimited`), also in the quick
  actions loader.
- On save, the toast says which occurrences it was applied to.
- **Editing** from Movements:
  - without changing the select the link is kept; if the amount changes, it's
    allocated again from the oldest unreceived occurrence, without counting
    what that movement already had allocated (the preview accounts for it);
  - another recurring income re-links and allocates in it;
  - **Otro ingreso**, or turning the movement into an expense, removes the
    link and deletes its allocations: the occurrences go back to their
    calculated status.
- Deleting the movement deletes its allocations (cascade).
- Linked incomes count like any income: they don't change the score, budgets
  or reports.

### Security

- RLS on `recurring_incomes` and `recurring_income_allocations`: `select`
  with `is_workspace_owner`; `insert`, `update` and `delete` with
  `is_workspace_writable`.
- `check_recurring_income` requires a Personal workspace, an income category
  that's a system one or from the same workspace and an account from the same
  workspace. The table's checks require only each frequency's fields.
- `check_transaction_recurring_income` requires the linked income to be of
  type `income` and from the same workspace. A movement can't link a
  recurring expense and a recurring income at once.
- `check_recurring_income_allocation` requires an allocation's movement to be
  an income from the same workspace and the same source, the source to have a
  calendar and `due_on` to be one of its real dates
  (`is_recurring_income_due_date`). `allocate_income_receipt` balances the sum
  of a movement's allocations.
- The RPCs are `security invoker`, with an empty `search_path`, and only
  `authenticated` runs them.
- **Migration from SPEC 30:** each income with `recurring_income_due_on`
  became an allocation for its full amount; then that column and its unique
  index were dropped.

## Savings goals

The `/dashboard/personal/goals` page. A goal is something the user sets money
aside for: a trip, an emergency fund, a purchase.

- Contributions are **independent of movements**: they don't change the
  balance, expenses, budgets or reports. The contribution dialog says so:
  "Los aportes no cambian tu balance ni tus movimientos".
- An emergency fund is a normal goal, without a special type.
- Goals aren't deleted: they're archived and can be reactivated. The savings
  history isn't lost.

### Model

- **Goal:** name (1 to 60 characters), target amount (same rules as
  movements), optional target date, an icon and color from the category
  palettes, and `active`, `completed` or `archived` status.
- The target date must be after today when creating the goal or changing it.
  When editing other fields, an already past date is kept.
- **Contribution:** a signed amount in a single table (`> 0` contribution,
  `< 0` withdrawal), a date up to today (also before the goal's creation)
  and an optional note of up to 120 characters. In the form, Aporte or Retiro
  is chosen and the amount is typed as positive.
- Contributions can be edited and deleted from the history, only while the
  goal is active.
- The `goal_progress(workspace)` RPC returns each goal, in any status, with
  `saved` (the sum of its contributions, 0 if none) and
  `contributions_count`.

### Calculations

Dates in `America/Bogota`.

| Value                          | Calculation                                                                              |
| ------------------------------ | ---------------------------------------------------------------------------------------- |
| Progress                       | `saved / target_amount`, as a truncated percentage. It can go over 100 %                 |
| Remaining                      | `max(target_amount − saved, 0)`                                                          |
| Months left                    | Months from the month after the current one to `target_date`'s, counting both; minimum 1 |
| Suggested monthly contribution | `remaining / months left`. Only with a date and remaining > 0                            |
| Start                          | `created_at`'s date in `America/Bogota`                                                  |
| Expected today                 | `target_amount × (today − start) / (target_date − start)`, capped at `target_amount`     |

- If `target_date ≤ start`, the expected amount is `target_amount`.
- Example: today October 30 and target date December 15 → 2 months left
  (November and December). A target date in the current month → 1.
- Example: "Viaje" for 3,000,000, created on October 1 with a target of March 31. On October 30, with 500,000 it's "En camino" and the suggested
  contribution is 500,000 (2,500,000 / 5 months). With 400,000 it's "En
  riesgo".
- Linear progress from creation, without margin. Previous savings are
  recorded as a first contribution.

### Statuses

| Status               | Condition                                             | Color   |
| -------------------- | ----------------------------------------------------- | ------- |
| Cumplida (completed) | `status = 'completed'`                                | green   |
| Archivada (archived) | `status = 'archived'`                                 | neutral |
| En camino (on track) | active, with a date and `saved ≥ expected today`      | green   |
| En riesgo (at risk)  | active, with a date and `saved < expected today`      | amber   |
| —                    | active without a date: no label, "Sin fecha objetivo" | neutral |

- An active goal with `target_date < today` and remaining > 0 is "En riesgo",
  shows "La fecha objetivo ya pasó" and its suggested contribution is the full
  remaining amount.
- With `saved ≥ target_amount`, an active goal shows "¡Lo lograste!" and
  "Marcar como cumplida" instead of the suggested contribution. Completing it
  is manual: a later withdrawal doesn't reopen it without the user noticing.

### Transitions

| Action               | From                    | To          | Effect                 |
| -------------------- | ----------------------- | ----------- | ---------------------- |
| Marcar como cumplida | `active`                | `completed` | `completed_at = now()` |
| Archivar             | `active`, `completed`   | `archived`  | `completed_at = null`  |
| Reactivar            | `completed`, `archived` | `active`    | `completed_at = null`  |

- Completed and archived goals go in the collapsible "Cumplidas y
  archivadas" section. They don't accept contributions and their Sheet is
  read-only, with "Reactivar". When reactivated, their contributions remain
  intact.

### Page and Summary

- Active goals are shown in cards, sorted by target date (without a date at
  the end). Each card opens a Sheet with the summary, "Aportar", "Retirar" and
  the contributions history.
- **Summary widget:** "Metas de ahorro" with up to 3 active goals, the
  nearest date first, with bar, percentage, status and "Ver todas". Like the
  Recurring expenses and budgets widgets, it only appears when there are
  movements.

### Security

- RLS on `savings_goals` and `goal_contributions` with
  `is_workspace_owner`. No `delete` policy on `savings_goals`: there's no way
  to delete a goal from the client.
- `goal_contributions` has `workspace_id` with a composite FK
  `(goal_id, workspace_id)` to the goal: a contribution always belongs to the
  same workspace as its goal.
- The `check_goal_contribution` trigger (`before`): the goal must be active
  (on `delete`, the old row), the contribution doesn't change goals and its
  date is ≤ today. It locks the goal's row to serialize concurrent
  contributions.
- The `check_goal_balance` trigger (`after`): the goal's sum never goes
  negative after a withdrawal, an edit or a deletion ("No puedes retirar más
  de lo ahorrado").
- `goal_progress` is `security invoker` and only `authenticated` runs it.

## Credit cards and debts

The `/dashboard/personal/debts` page, with two tabs in the URL: **Debo** (I
owe; `?tab=debts`, default) and **Me deben** (they owe me;
`?tab=receivables`). An invalid `tab` value falls back to Debo.

- Three types in a single table: **credit card**, **loan** and **receivable**
  (what's owed to the user). The type doesn't change after the debt is
  created.
- Card purchases are expenses when bought (Movements). That's why **paying
  the card doesn't create a movement**: it would count the same spending
  twice. The card payment dialog says so. With an account, the payment moves
  capital between the account and the card (see "Payments from accounts").
- A loan payment can create an expense in the "Deudas" system category, and a
  receivable collection an income in "Cobros". The movement's description is
  prefilled and editable (SPEC 41); if it arrives empty, the RPC uses "Pago
  <name>" / "Abono <name>". The checkbox comes checked by default; it's
  unchecked to load old payments without inflating expenses.
- Cards and loans have an optional **default account**
  (`debts.account_id`, SPEC 41) that's prefilled when recording a payment.
- A card's or loan's **Pago** prefills the amount with what's missing from
  the cycle's installment (the overdue one or the next uncovered one).
  Without a pending installment or without a minimum payment it's left
  empty; **Abono** and **Compra** start empty. Whatever the user types is
  kept when switching tabs.
- Receivables also have an optional **default account** (`debts.account_id`):
  it's chosen when creating or editing them and prefilled as "Cuenta que
  recibe" when collecting, if still active.
- Debts aren't deleted: they're marked as paid, archived and reactivated.
  The payment history isn't lost.

### Model

- **Card:** name, optional institution, opening balance (≥ 0), credit limit,
  payment day, and optionally a rate with its type, minimum payment,
  statement day and maintenance fee with its charge day (see "Maintenance
  fee").
- **Loan:** name, optional institution, opening balance (> 0), installment,
  rate (required, 0 allowed) with its type, payment day, and optionally the
  original amount and term in months (informational).
- **Receivable:** name and optional debtor, without rate or projection. Two
  collection types (`schedule`), chosen on creation and unchangeable:
  - **Una vez** (once, `once`): amount (> 0) and optional expected date.
  - **Mes a mes** (monthly, `monthly`): monthly amount, payment day, start
    date and optional number of installments. See "Monthly receivables".
- **Rate:** a percentage with a decimal comma (`28,5`), E.A. (effective
  annual, at most 200 %) or M.V. (monthly, at most 10 %).
- **Entries** (`debt_entries`): payments (amount > 0) and adjustments
  (signed amount), with a date up to today and an optional note of up to 120
  characters. A loan payment or a collection can link its movement
  (`transaction_id`).
- **Balance:** not stored. It's
  `opening balance − Σ payments + Σ adjustments + Σ advances + Σ maintenance fees`.
  That way editing an old payment doesn't throw anything off and the history
  explains every change. The balance never goes negative and there's no
  credit balance.
- **"Actualizar saldo":** the user types the real balance (for example, the
  statement's) and an adjustment for the difference is created. If it's 0,
  "El saldo ya es ese". It corrects purchases and interest the balance
  doesn't raise by itself.
- Editing a linked payment copies its amount, date and time to the movement;
  deleting it deletes the movement. The payment is the source of truth: from
  Movements, that movement opens the payment's dialog and deleting it deletes
  both (SPEC 26). `updateTransaction` and `deleteTransaction` reject it.

### Editing a debt's entries (SPEC 42)

- **A single editor** (`DebtEntryDialog`, titled **Editar movimiento**) for
  any debt entry, from the debt's Sheet and from Movements. It saves **as if
  recording again**: the type changes too.
- **Type** (a selector with a help line per option):
  - Card: **Pago**, **Abono** (extra payment to principal), **Compra**
    (purchase), **Avance** (cash advance), **Cuota de manejo** (maintenance
    fee) and **Ajuste** (adjustment).
  - Loan: **Pago**, **Abono** and **Ajuste**.
  - Receivable: **Cobro** (collection) and **Ajuste**. A monthly one only
    **Cobro** (an old adjustment keeps the option).
- **Fields by type** (those that don't apply aren't shown or saved):
  - All: amount, date, time and note.
  - Adjustment: **Sube | Baja** (raise | lower) the balance; the amount is
    unsigned.
  - Card payment or extra payment: paying account (optional; it lives on the
    entry).
  - Loan payment or extra payment, receivable collection: **Registrar como
    gasto / ingreso**; with it, account (required), description and
    category.
  - Purchase: installments. Advance: receiving account (required),
    installments, the income's description and category.
  - If a required value is missing when changing type, the form says so
    ("Para guardar como avance, completa la cuenta") and the server marks the
    field.
- **¿Ya lo registraste?** (Did you already record it?) If the new type
  carries a movement (or it's a card payment that wasn't a payment before),
  standalone expenses or incomes of the same amount within ±7 days are
  searched (`findLinkableTransactions`). Choosing one adopts its account,
  date and description: a loan, receivable or advance links it; a card
  payment deletes it (the payment already deducts from the account) and moves
  its description to the note. Without candidates it isn't shown.
- Below, the effect: **Saldo de la deuda: antes → después** and what happens
  to the account (out, in, doesn't touch your accounts or "su movimiento se
  elimina").
- The `update_debt_entry` RPC (`security invoker`, all through RLS) in a
  single transaction: it validates type, amount and account; creates, reuses
  (if it's still the same type), links or deletes the movement; stores the
  card payment's account on the entry; installments only on purchases and
  advances; an automatic maintenance fee stops being one when the type
  changes; on a monthly receivable the collection is allocated again
  (SPEC 39). `check_debt_entry` no longer restricts the type change: the
  result goes through the same rules and `check_debt_balance` checks the
  balance.
- Recording offers the same types (SPEC 46): **Registrar movimiento** (the
  Sheet's button, **Más → Movimiento de deuda** and the **Deuda** tab) has
  the editor's **Tipo** select with Pago, Abono, Compra, Avance, Cuota de
  manejo and Ajuste on cards, and Pago, Abono and Ajuste on loans. Pago and
  Abono go through `record_debt_payment`; Compra and Avance through
  `record_card_advance` (Avance requires the receiving account); Cuota de
  manejo and Ajuste (with **Sube** / **Baja**) are inserted without an
  account or movement (`recordDebtCharge`). With a 0 balance, a card can
  still record purchases and charges. **Actualizar saldo** stays the same
  (the real balance creates an adjustment for the difference).
- A paid or archived debt can't be edited. There's no bulk editing or free
  search of entries. MCP edits payments with `updatePaymentEntry` (no type
  change).

### Installment purchases and card adjustments (SPEC 42, part 2)

- **Purchase or advance** (`kind = 'advance'`): raises the card's balance.
  Without an account it's a **purchase**; with an account it's an
  **advance** and enters the account as an "Avance de tarjeta" income
  (SPEC 36). The history says "Compra" or "Avance" depending on whether it
  has an account. It's recorded from **Registrar movimiento → Compra** or
  **→ Avance**.
- **Installments** (`debt_entries.installments`, optional, 1 to 48; empty =
  no installments). Card purchases and advances only.
  - Each purchase in N installments contributes `amount / N` (rounded to
    cents) to the payment of each of the N cycles after its date. The first
    cycle is the first due date after the purchase; with a statement day, the
    first due date after the first statement that includes it
    (`card_installment_start`, the same rule in `installmentStartMonth`).
  - A card's **monthly payment**:
    `max(minimum payment, Σ the cycle's installments)`; without a minimum or
    installments there's no monthly payment. `debt_overview` returns
    `installments_due_current` (next due date) and
    `installments_due_previous` (the previous one, for "Vencido"). Without
    installment purchases everything stays the same. No interest per
    installment: the projection uses the resulting monthly payment.
  - The history shows "a 3 cuotas · 2 de 3" (the next due date's
    installment) or "a 3 cuotas · pagada"; the Sheet, "Pago del mes · $ X de
    compras a cuotas".
- Editing a purchase or advance (amount, date, time, note, installments and
  account) or turning an adjustment into a purchase, advance or maintenance
  fee is done in the single editor above. `update_card_advance` is still
  available for MCP: with an account and no income it creates and links it
  (also on advances from before SPEC 36); without an account, the purchase
  loses its income.
- **Recurring expenses and incomes:** in their Sheet's history, each recorded
  payment or receipt has **Editar** (that movement's `TransactionDialog`) and
  **Eliminar** (the period goes back to unpaid, or to partial for an income
  with several receipts, SPEC 38). It's the same movement as in Movements.
- The `debt_entries_transaction_kind` check allows linking a movement to
  payments and advances. SPEC 06's only allowed it on payments, so SPEC 36's
  advance with income couldn't be saved: the migration fixes it and converts
  advances with the account on the entry again.

### Payment cycle

Cards and loans. Dates in `America/Bogota`. Each month's due date is
`due_day`; if the day doesn't exist in the month, it falls on the month's last
day (just like recurring expenses).

| Date     | Calculation                            |
| -------- | -------------------------------------- |
| `D_n`    | First due date ≥ today (next due date) |
| `D_b`    | The due date before `D_n`              |
| `D_bb`   | The due date before `D_b`              |
| Cycle    | Σ payments dated in `(D_b, today]`     |
| Previous | Σ payments dated in `(D_bb, D_b]`      |

- Example: today October 30 and payment day 5 → `D_n` November 5, `D_b`
  October 5, `D_bb` September 5. With payment day 31 → `D_n` October 31;
  November's and February's fall on the 30th and the 28th.

### Calculations

| Value               | Calculation                                                                         |
| ------------------- | ----------------------------------------------------------------------------------- |
| Monthly rate `r`    | E.A.: `(1 + i/100)^(1/12) − 1`. M.V.: `i/100`. No rate: 0                           |
| Required payment    | `min(installment or minimum payment, balance)`. A card without a minimum: none      |
| Utilization         | `balance / limit`, as a truncated percentage. It can go over 100 %                  |
| Overall utilization | `Σ balances / Σ limits` of active cards                                             |
| Total debt          | `Σ balance` of active cards and loans                                               |
| Owed to you         | `Σ balance` of active receivables, without the open-ended monthly ones              |
| Month's interest    | `balance × r` per debt (in cents); the header adds up the active ones               |
| % paid              | `(original amount − balance) / original amount`, only loans with an original amount |
| % collected         | `(opening amount − balance) / opening amount`                                       |

- Example: 26.82 % E.A. ≈ 2 % monthly.

### Projection

Active cards and loans with a balance > 0.

- Payment `P`: the loan's installment or the card's minimum payment. In the
  Sheet's "Si pagaras X al mes" (if you paid X a month) simulator, the value
  the user types (it saves nothing).
- Month by month from `D_n`: `interest = balance × r` (rounded to cents),
  `balance = balance + interest − P`, until reaching 0, capped at 600 months.
- Result: months `n`, the payoff month (`D_n`'s month + `n − 1`) and total
  interest. The card shows "Terminas en octubre de 2027"; the Sheet, all
  three values.
- `P ≤ balance × r`: "Con este pago la deuda no baja". Cap: "Más de 50 años".
  A card without a rate: no interest, with the notice "Sin tasa, la
  proyección no incluye intereses". A card without a minimum payment:
  "Agrega el pago mínimo para ver la proyección" (the simulator does work).
- Example: balance 1,000,000, 2 % M.V., installment 100,000, `D_n` November
  15, 2026 → 12 months, ends in October 2027, interest `$ 127.033`.
- It doesn't use the average of real payments or the loan's term.

### Statuses

The next payment's status (active cards and loans with a balance > 0 and a
required payment), evaluated in this order:

| Status              | Condition                                                                         | Date  | Color   |
| ------------------- | --------------------------------------------------------------------------------- | ----- | ------- |
| Vencido (overdue)   | previous cycle < required, current cycle < required and the debt existed on `D_b` | `D_b` | red     |
| Pagado (paid)       | current cycle ≥ required                                                          | `D_n` | green   |
| Hoy (today)         | `D_n = today`                                                                     | `D_n` | amber   |
| Pendiente (pending) | the rest                                                                          | `D_n` | neutral |

- "The debt existed on `D_b`": its creation date in `America/Bogota` ≤
  `D_b`. A newly created debt doesn't show as overdue.
- A late payment (after `D_b`) removes "Vencido" and counts toward the
  current cycle, so it can mark it "Pagado". The app doesn't split payments
  across cycles.
- **Extra payments** (`debt_entries.is_extra_payment`) don't count toward the
  cycle: they lower the balance, but the next payment stays "Pendiente" until
  a **Pago** is recorded. See "Extra payment".
- A card without a minimum payment only shows the date, without a status.

A card's utilization (the thresholds follow credit bureaus' usual
reference):

| Range       | Label               | Color |
| ----------- | ------------------- | ----- |
| < 30 %      | Saludable (healthy) | green |
| 30 % – 69 % | Moderada (moderate) | amber |
| ≥ 70 %      | Alta (high)         | red   |

Debt labels:

| Status                           | Card or loan  | Receivable    | Color   |
| -------------------------------- | ------------- | ------------- | ------- |
| `paid`                           | Pagada        | Cobrada       | green   |
| `archived`                       | Archivada     | Archivada     | neutral |
| active with a past expected date | —             | Vencida       | amber   |
| active with a 0 balance          | Saldo en cero | Saldo en cero | green   |

An open-ended monthly receivable never shows "Saldo en cero": it starts at 0
without being collected.

### Transitions

| Action             | From               | To         | Condition | Effect              |
| ------------------ | ------------------ | ---------- | --------- | ------------------- |
| Marcar como pagada | `active`           | `paid`     | balance 0 | `closed_at = now()` |
| Archivar           | `active`, `paid`   | `archived` | —         | `closed_at = null`  |
| Reactivar          | `paid`, `archived` | `active`   | —         | `closed_at = null`  |

- Closing is manual: a card at 0 can still be used. With a balance > 0,
  "Marcar como pagada" fails with "La deuda aún tiene saldo".
- Archiving with a balance asks for confirmation: "Esta deuda tiene saldo. Al
  archivarla sale de los totales y de los próximos pagos."
- Paid, collected and archived ones go in the collapsible "Pagadas y
  archivadas" and "Cobradas y archivadas" sections. They don't count in
  totals, utilization, interest, upcoming payments or Summary. They don't
  accept payments or adjustments and their Sheet is read-only, with
  "Reactivar". When reactivated, their history stays intact.

### Page and Summary

- **Debo:** totals (total debt, overall utilization, the month's estimated
  interest), "Próximos pagos" (overdue first and then by date) and one card
  per active debt, sorted by next due date.
- **Me deben:** the "Te deben" total and one card per active receivable,
  sorted by expected date (without a date at the end; monthly ones have no
  expected date).
- Each card opens a Sheet with the detail, the projection and the simulator,
  "Registrar movimiento" (or "Registrar abono"), "Actualizar saldo" and the
  history of payments and adjustments, editable while the debt is active.
- **Summary widget:** "Deudas" with total debt, overall utilization (if there
  are active cards) and up to 3 upcoming payments, overdue first, with "Ver
  todas". Receivables don't appear. Like the other widgets, it only shows
  when there are movements.

### Monthly receivables (SPEC 28)

For someone who pays a fixed installment every month (rent, an installment
agreed with a relative). It's a receivable with `schedule = 'monthly'`: it
inherits the Sheet, archiving, collections with an account, Movements and
SPEC 26's editing.

- **Create:** the receivable dialog has **Una vez | Mes a mes** tabs only
  when creating. Mes a mes asks for name, debtor (optional), **monthly
  amount** (`installment`), **payment day** 1–31 (`due_day`), **start date**
  (`starts_on`) and an optional **number of installments** (`term_months`;
  empty = open-ended). When editing, the saved type's fields are shown; the
  collection type doesn't change (`check_debt_update`).
- **Balance:** with a number of installments,
  `opening_balance = monthly amount × installments` and the balance drops
  with each collection. Open-ended: `opening_balance = 0`, no total balance;
  it doesn't add to "Te deben" or validate a negative balance.
- **Installments:** one per month from the start month until the month after
  the current one or the last installment, whichever comes first. If there's
  a collection for a later installment (an advance), the list reaches it. The
  payment day falls on the month's last day if the month is shorter (31 →
  April 30, February 28 or 29).
- **Statuses** (calculated in `receivable-schedule.ts`, not stored; dates in
  `America/Bogota`):

  | Status              | Condition                                             | Color   |
  | ------------------- | ----------------------------------------------------- | ------- |
  | Pagada (paid)       | its collections add up to the installment or more     | green   |
  | Abonada (partial)   | it has collections, but they add up to less           | yellow  |
  | Atrasada (overdue)  | no collections and the payment date has passed        | red     |
  | Pendiente (pending) | no collections and the payment date is today or later | neutral |

- **Partial collections (SPEC 29):** an installment accepts several
  collections. A partial one shows what was collected, what's missing and
  **Abonar** (prefilled with what's missing). A partial one with the payment
  date already past counts as overdue in the card's badge.
- **Installment value over time (SPEC 29):** on an open-ended one, the value
  can change (a subscription goes up). `receivable_installment_history`
  keeps the previous values: each row says "until `through_period` the
  installment was worth `amount`". A month's value is that of the row with
  the smallest `through_period` ≥ month; without a row, `installment`. When
  editing the amount of an open-ended one that started before this month, the
  previous value is stored up to last month, so months already elapsed don't
  come up short.
- **Por cobrar a la fecha:** an open-ended one's card shows what's missing
  from the installments up to the current month, and "Te deben" adds it.

- **Collect:** see [Collecting a receivable](#collecting-a-receivable-spec-39).
  **Marcar pagada** or **Abonar** on an installment opens the collection on
  **Una cuota** with that installment and what it's missing prefilled.
- **Editing or deleting** a collection (from the History or from Movements):
  changing the amount allocates it again from the oldest unpaid installment;
  deleting it returns the installments to their calculated status.
- **Sheet:** a **Cuotas** section (the last 12 and **Ver más**), with month,
  status, "Vence el …" or "Pagada el …" and the collected amount. If an
  installment has several collections or a split one, it lists them: "$ 4.700
  · parte de un pago de $ 20.000 del 12 nov". **Registrar cobro** opens the
  collection; no "Actualizar saldo". With a number of installments it shows
  the balance, the % collected bar and "N de M cuotas cobradas"; open-ended,
  the monthly amount and what was collected in the year.
- **Card:** with a number of installments, balance and "Mensual";
  open-ended, the monthly amount "al mes" and what was collected in the year.
  Also, the next installment and an "N cuotas atrasadas" badge. No
  "Actualizar saldo" in the menu.
- **End:** with a number of installments, collecting the last one brings the
  balance to 0 and it's marked as collected like any receivable. Open-ended:
  it stays active until the user archives it (`markDebtPaid` rejects it).
- With figures hidden, card amounts, totals and installments show `***`.
- Out of scope: reminders, interest or late fees, monthly collections in
  Empresa, importing installments, effect on the score and recommendations,
  other frequencies and switching between **Una vez** and **Mes a mes**.

### Collecting a receivable (SPEC 39)

A single collection form (`receivable-collect-form.tsx`) for the movement
dialog's **Me deben** tab (Personal only) and for the receivable's Sheet. The
**Deuda** tab only lists cards and loans.

- **Fields:** an active receivable (with "Saldo $ X" or "N cuotas por cobrar
  · $ Z"; in the Sheet it comes already chosen), date, note, "Registrar como
  ingreso" and the receiving account with "Quedará en" (SPEC 36). Without
  active receivables, the tab links to Me deben.
- **One-off collection:** **Abono** (an amount greater than 0 and up to the
  balance) or **Pago completo** (the balance, read-only; the receivable
  becomes paid).
- **Monthly:** **Una cuota** (an unpaid installment, the oldest by default,
  with what's missing prefilled and editable, without exceeding it; less
  leaves it **Abonada**) or **Varios meses** (a free amount allocated from
  the oldest unpaid installment with `allocateOldestFirst`).
  - A preview under the amount: "Cubre sep, oct y nov · Abona $ 4.700 a dic
    (falta $ 400)". More than 4 months are summarized as a range.
  - **2 meses**, **3 meses** and **6 meses** shortcuts fill the amount with
    what's missing from those installments (only the ones that fit).
  - With a number of installments, it can't exceed what's missing in total.
    Open-ended: it covers up to 12 months after the current one. If there's a
    surplus, an error on the field.
- **One payment, one record:** it creates a single debt entry and, if
  checked, a single income ("Cobros"). The installments it covers go in
  `debt_entry_allocations` (one row per installment with the allocated
  part). If the collection leaves at 0 a receivable with a total balance
  (once, or monthly with a number of installments), it becomes paid.
- **Server:** the `record_receivable_collection` RPC (`partial`, `full`,
  `single` and `allocate` modes), which locks the receivable and allocates
  with `allocate_debt_entry`. `reallocate_debt_entry` allocates a collection
  again. A trigger reallocates when a collection's amount changes (from the
  Sheet, Movements or MCP) and another, deferred, checks at the end of the
  transaction that the allocations add up to the amount (a collection without
  allocations, like the one MCP's undo recreates, is allocated from the
  oldest installment).
- **Más menu:** **Cobro de Me deben** opens the dialog on the **Me deben**
  tab.
- Out of scope: choosing months by hand, switching between **Una vez** and
  **Mes a mes**, groups of debtors, reminders, interest, Empresa and
  multi-month payments on recurring expenses or one's own debts.

### Maintenance fee

The bank charges the maintenance fee directly to the card's balance: the
user puts no money in from their accounts and pays it later, inside the card
payment. That's why Tesoro generates it by itself, without touching
accounts.

- **Settings:** on the card, **Cuota de manejo** (amount) and **Día de
  cobro** (charge day, 1–31), optional and always together. Cards only: the
  database rejects `fee_amount` on loans and receivables. Clearing both
  fields stops the charges.
- **`fee` entry:** raises the card's balance, never carries an account or a
  movement and doesn't count as an expense: Movements, Reports, Budgets and
  the score don't change. The history shows it as "Cuota de manejo ·
  automática" (`debt_entries.generated`). It can be edited (amount, date,
  note) and deleted like any entry; the correction doesn't undo itself.
- **Job:** `pg_cron` `charge-card-fees` runs daily at 05:10 UTC (00:10 in
  Bogotá) and calls `charge_card_fees()`. For each active card with a fee it
  inserts one entry per `fee_day` due date after the cursor and up to today,
  dated on the due date. A day that doesn't exist in the month falls on the
  month's last day (31 → November 30, February 28).
- **`fee_charged_through` cursor:** the last due date already processed.
  It's what prevents regenerating a fee the user deleted, and it recovers the
  pending ones if the job didn't run that day. A failure on one card doesn't
  stop the others.
- **Never charged retroactively:** the cursor moves to today when creating
  the card with a fee, when changing the amount or the day, and when
  reactivating a paid or archived card. The first fee is the first `fee_day`
  after today; archived months aren't charged.
- The card's Sheet shows "Próxima cuota: 5 de diciembre · $ 22.000". If the
  user was already recording the fee with "Actualizar saldo", they should
  stop: the fee isn't retroactive.
- Out of scope: variable or tiered fees, automatic waivers, other charges
  (insurance, interest: they still go through "Actualizar saldo"), fees on
  loans and manually recording a fee.

### Security

- RLS on `debts` and `debt_entries` with `is_workspace_owner`. No `delete`
  policy on `debts`.
- `debt_entries` has `workspace_id` with a composite FK
  `(debt_id, workspace_id)`: an entry always belongs to the same workspace as
  its debt.
- The `check_debt_update` trigger: a debt's type and a receivable's
  collection type don't change.
- The `debts_kind_fields_check` check: required and forbidden fields per type
  and collection type (SPEC 28). Cards and loans carry no `schedule` or
  `starts_on`.
- Monthly collection (SPEC 28 and 39): the installments a collection covers
  go in `debt_entry_allocations` (RLS with `is_workspace_owner` /
  `is_workspace_writable`). `check_debt_entry_allocation` only allows them on
  collections of a monthly receivable from the same workspace, on day 1, not
  before the start month or after the last installment. A deferred trigger
  requires them to add up to the collection's amount. `check_debt_balance`
  doesn't validate the balance on open-ended ones.
  `debt_entries.period_on` was dropped in SPEC 39 after migrating each
  collection to an allocation for its full amount.
- `receivable_installment_history` (SPEC 29): previous installment values,
  only on open-ended monthly ones (`check_receivable_installment_history`
  trigger), one value per cutoff month, RLS with `is_workspace_owner` /
  `is_workspace_writable`.
- The `check_debt_entry` trigger (`before`): the debt must be active (on
  `delete`, the old row), the entry doesn't change debt or type, the date is
  ≤ today, and a linked movement is an expense of a loan or an income of a
  receivable from the same workspace. A card never has a movement. Removing
  the link when the movement is deleted is allowed even if the debt isn't
  active. It locks the debt's row to serialize concurrent payments.
- The `check_debt_balance` trigger (`after`, on `debt_entries` and on
  `debts.opening_balance`): the balance never goes negative.
- The `sync_debt_entry_transaction` trigger: the payment rules over its
  movement.
- `debt_overview` and `record_debt_payment` are `security invoker` and only
  `authenticated` runs them. `record_debt_payment` creates the movement and
  the payment in a single transaction.
- Maintenance fee (SPEC 17): `check_debt_entry` accepts `fee` only on cards
  and with an amount > 0, and a table check prevents an account or movement
  on a `fee`. `charge_card_fees()` is `security definer` (it inserts entries
  for every workspace) and isn't granted to `anon` or `authenticated`: only
  `pg_cron` runs it. The fee fields are protected by the `debts` RLS.

## Accounts and transfers

The `/dashboard/personal/accounts` page (the "Cuentas" aside item). It says
where the money comes from: cash, banks and wallets like Nequi.

### Accounts

- Name (1 to 40 characters, unique per workspace, case-insensitive), type,
  icon and color (those of the category picker) and an opening balance,
  which can be negative.
- **Opening balance date** (`opening_balance_on`, optional, not in the
  future): the opening balance only counts in balances on that date or
  later. Earlier movements are added just the same. Empty, the opening
  balance applies before any movement (the previous behavior). It's edited in
  the account's dialog.
- Every workspace, new or existing, comes with the "Efectivo" (cash) account
  with a 0 balance (`seed_workspace_accounts` trigger and backfill).
- They're archived and restored, not deleted. An archived account leaves the
  `select`s, but its movements keep it.

| `kind`   | Label                      | Icon       | Color     |
| -------- | -------------------------- | ---------- | --------- |
| `cash`   | Efectivo (cash)            | `banknote` | `emerald` |
| `bank`   | Banco (bank)               | `landmark` | `blue`    |
| `wallet` | Billetera digital (wallet) | `wallet`   | `violet`  |
| `other`  | Otra (other)               | `wallet`   | `slate`   |

### Balance

The balance isn't stored: it's calculated with the `account_balances` RPC.

```text
balance = opening_balance             (if opening_balance_on is null or has arrived)
        + Σ income − Σ expenses       (transactions with that account_id)
        + Σ incoming transfers − Σ outgoing
        + Σ adjustments
```

The `account_balance_at(p_account_id, p_on)` RPC (`security invoker`)
applies the same rules with all rows where `occurred_on ≤ p_on`, including
debt entries and goal contributions with an account. It returns `null` if the
account doesn't exist or RLS doesn't let it be seen. `account_balances` also
returns `opening_balance_on`.

- **Balance as of today:** only rows with `occurred_on ≤ today`
  (`America/Bogota`). It's the one shown, in red if negative.
- **Including scheduled:** all rows. It only appears if it differs.
- The balance can be negative: an overdraft or a forgotten movement is real.
- "Actualizar saldo" asks for the real balance and creates an adjustment for
  `real balance − balance as of today` dated today. If the difference is 0,
  it creates nothing ("El saldo ya coincide").
- Movements without an account don't count in any balance.

### Reconciling an account

A **Conciliar** button on each account's card (Personal and Empresa). It's
for squaring the account with a bank's or wallet's real balance on a date.

- The user types the **real balance** and the **date** (today by default, not
  in the future). The dialog shows the **balance calculated by Tesoro** on
  that date (it recalculates when the date changes) and the **difference** =
  real − calculated, signed (green if positive, red if negative).
- **Crear ajuste** inserts into `account_adjustments` an adjustment for the
  difference, with `occurred_on` = the chosen date, the note "Conciliación
  con saldo real", no time and at the end of the day (`day_position` = the
  day's highest + 1). The difference is **recalculated on the server**; the
  client's is only displayed. It doesn't correct `opening_balance`: the
  adjustment is visible and deleted from Movements like any other. There's no
  reconciliations table.
- A 0 difference: "La cuenta ya cuadra", the button stays disabled and the
  server rejects creating a 0 adjustment.
- **Notice** (non-blocking): if the absolute difference exceeds 5 % of the
  calculated balance **or** $ 50.000, "Probablemente faltan movimientos por
  registrar" is shown. The thresholds are `SITE.reconciliation.warnPercent`
  and `warnAmount`. "Or" is used because 5 % of a balance close to 0 is almost 0.
- With a past date, the balance on that date ends up at the real one, but
  today's balance moves with later movements (the dialog's (i) explains it).
- It writes with `requireWritableWorkspace`: another user's account or one
  from a workspace marked for deletion can't be reconciled.

### Negative balance notice

An active `wallet` or `bank` account with a balance as of today < 0 shows a
notice on its card ("Saldo negativo: probablemente faltan movimientos") with
a shortcut to **Conciliar**. `cash` and `other` are left out. The condition
is `isNegativeAccount` (`src/features/accounts/negative-balance.ts`) and the
`negative_account` recommendations of Personal and Empresa also use it.

### Account on movements

- The movement form has an optional "Cuenta" `select` ("Sin cuenta" by
  default). When editing a movement from an archived account, the account
  shows as "(archivada)" and it can be saved without changing it.
- A loan payment or a receivable collection with "Registrar como
  gasto/ingreso" accepts an account for the movement it creates.

### Transfers and adjustments

- A transfer moves money between two different accounts of one's own. It's
  created from Accounts or Movements, and edited and deleted from Movements.
- Transfers and adjustments live in their own tables: **they're neither
  income nor expense** and don't affect Summary, Reports, Budgets or the
  score.
- Movements shows them in the same paginated list, reading the
  `ledger_entries` view, with a neutral style: "Nequi → Efectivo" (unsigned
  amount) and "Ajuste de saldo · Nequi" (signed amount, delete only). The
  header's totals only add up movements.
- `?account=<id>` shows the account's movements and adjustments and the
  transfers where it's the origin or the destination. `?account=none` only
  shows movements without an account. `?type=transfer` only shows transfers
  and adjustments.

### Summary

- The "Saldo en cuentas" card: the sum of the active accounts' balances as of
  today, with a link to Accounts.

### Payments from accounts

When paying a recurring expense, a debt or a card, or when contributing to a
goal, the user picks which account the money comes from. It's always
optional: "Sin cuenta" means the payment was made outside the recorded
accounts, touches no balance and the history says "Fuera de cuentas".
Payments and contributions from before this change show that way and
balances don't change.

**What moves in each case**

| Operation                            | Where the account lives         | Effect on the account | Creates a `transactions` row     |
| ------------------------------------ | ------------------------------- | --------------------- | -------------------------------- |
| Expense (includes recurring expense) | `transactions.account_id`       | down                  | yes (it's an expense)            |
| Loan payment                         | linked movement (box checked)   | down                  | yes ("Deudas" expense)           |
| Receivable collection                | linked movement (box checked)   | up                    | yes ("Cobros" income)            |
| Card payment                         | `debt_entries.account_id`       | down                  | no                               |
| Card advance                         | linked movement (SPEC 36)       | up                    | yes ("Avance de tarjeta" income) |
| Goal contribution                    | `goal_contributions.account_id` | down                  | no                               |
| Goal withdrawal                      | `goal_contributions.account_id` | up                    | no                               |

Card payments, contributions and withdrawals move capital: **they're neither
income nor expense**, just like transfers. Reports, Budgets and the score
give the same numbers before and after recording them with an account. A card
advance with an account is the exception since SPEC 36: it's an income.

**Balance formulas** (always calculated, never stored)

```text
debt balance    = opening balance − Σ payments + Σ adjustments + Σ advances
account balance = (Accounts formula)
                − Σ card payments with an account
                + Σ card advances with the account on the entry (old ones only)
                − Σ goal contributions with an account   (a withdrawal is negative and adds)
```

An advance with an account adds to the account through its income, which
already goes into the Accounts formula. The branch for advances with
`debt_entries.account_id` only covers the old ones SPEC 36's migration
couldn't convert.

`debt_overview`, `check_debt_balance` and `score_balances` add advances to
the debt's balance; `account_balances` and `account_monthly_balances` add the
three new origins.

**Card advance** (SPEC 16 and 36)

- Cards only (the database rejects it on loans and receivables). The payment
  dialog has the **Pago**, **Abono** and **Avance** tabs.
- It raises the card's balance. It carries no transfer. A fee or interest
  specific to the advance is corrected with "Actualizar saldo".
- **With an account it's an income** (SPEC 36): `record_card_advance`
  creates, in the same transaction, an income in the chosen account (the
  **Avance de tarjeta** system category, description "Avance <card>", and the
  advance's amount, date and time) and the `advance` entry linked by
  `transaction_id`, without `account_id`. The income counts in Summary,
  Reports, charts, exports and the score like any income. The user's
  decision: for them it's new money in their account; if it bothers the
  score, another spec can exclude the category.
- **Without an account** it only raises the debt and creates no movement: no
  money came into a recorded account.
- The advance rules over its income, as with loans and receivables
  (SPEC 26): editing it from the card copies amount, date and time to the
  income (`sync_debt_entry_transaction`) and deleting it deletes both.
- The `card_advance_as_income` migration converted earlier advances with an
  account: each one got its income and the account moved to the movement,
  without changing balances. Those that couldn't be converted (a paid or
  archived card) stay as a gray capital row.

**Extra payment** (SPEC 26)

- An extra payment ("Abono") is money the user puts into the card or the loan
  outside the month's installment. It's a payment (`kind = 'payment'`) with
  `is_extra_payment = true`: it lowers the balance, counts in `paid_total`
  and carries an account and transfer just like a payment.
- **It doesn't cover the cycle's payment:** `debt_overview` excludes it from
  `paid_current_cycle` and `paid_previous_cycle`. The next payment's status
  doesn't become "Pagado" because of an extra payment.
- An **Abono** tab in the payment dialog for cards (Pago · Abono · Avance)
  and loans (Pago · Abono), from every entry point: the debt's button, **Más
  → Movimiento de deuda**, the mobile actions sheet and the movement dialog's
  **Deuda** tab. When editing a payment it can switch from Pago to Abono and
  back.
- It doesn't apply to a receivable: everything that comes in is already a
  collection and there's no cycle. The database (`record_debt_payment`) and
  the actions reject it.
- The history, Movements and the toast call it "Abono" ("Abono a tarjeta" on
  the gray row). The movement for an extra loan payment is described "Abono
  <debt>".

**Account section** (`PaymentAccountSection`)

1. **Sin cuenta** (default): outside the accounts.
2. **With an account**: a `select` of active accounts and, below it, its
   balance as of today.
3. **With a transfer**: a "Traspasar fondos antes" `Switch`, visible with an
   account chosen and at least one other active account. It brings "Desde"
   (the one with the largest balance by default, with its balance) and the
   transfer amount (the payment's by default, editable). The transfer's date
   is the payment's.

If the chosen account's balance is less than the payment, the dialog warns
"Nequi tiene $ 50.000. Faltan $ 250.000" and the switch starts on. It only
warns: a negative balance is still allowed.

**Money direction** (SPEC 36): the `direction` prop says whether money leaves
(`"out"`, default) or enters (`"in"`) the account. Receivable collections
(including **Marcar pagada**), the cards' **Avance** tab and goals' **Retiro**
use `"in"`. With `"in"` there's no shortfall or transfer: below the select
it says "Nequi tiene $ 20.000. Quedará en $ 120.000" in muted text (without a
valid amount, only "Saldo de Nequi: $ 20.000"). Each use sets the direction
explicitly.

For loans and receivables the section only appears with the "Registrar como
gasto/ingreso" box checked, because the account is that of the created
movement. A collection doesn't allow a transfer (the money comes in). For
expenses, the transfer is offered on new Personal ones; when editing there's
no section.

**Transfer when paying**

- The transfer and the payment are saved in a single transaction (the
  `record_debt_payment`, `record_goal_contribution` and `record_transaction`
  RPCs): if the payment fails, the transfer doesn't remain either. A transfer
  from the same account that pays fails in the form and in the database.
- Once created, the transfer is independent: deleting or editing the payment
  doesn't touch it. It's corrected in Movements.
- A goal withdrawal ignores the transfer.

**Editing and deleting**

- When editing a payment, contribution or advance only amount, date and note
  change; the account is changed by deleting and recording again. Changing
  the amount or date moves the account's balance by itself.
- The history of debts, goals and recurring expenses says "Desde <cuenta>",
  "A <cuenta>" or "Fuera de cuentas". For loans and receivables it comes from
  the linked movement's account.

**Movements**

Card payments and contributions and withdrawals with an account appear in
the unified list (`ledger_entries`, kinds `debt_payment` and
`goal_contribution`), in gray and without adding to the totals. They're
edited and deleted from Movements with the debt's or goal's dialog (SPEC 26,
see "Linked movements"). They come in under the "Traspasos" filter and under
`?account=`.

An advance with an account appears as a normal income (SPEC 36), with the
banknote icon and the **Avance de tarjeta** category; Editar and Eliminar
open the card's advance dialog. The `debt_advance` kind only remains for old
advances the migration didn't convert.

### Security

- RLS on `accounts`, `transfers` and `account_adjustments` with
  `is_workspace_owner`. No `delete` policy on `accounts`.
- Composite FKs `(account_id, workspace_id)` on `transactions`, `transfers`
  and `account_adjustments`: the account always belongs to the same
  workspace.
- The `check_account_active` trigger: a new row, or one that changes account,
  can't use an archived account.
- `ledger_entries` is `security_invoker` and only `authenticated` reads it.
  `account_balances` is `security invoker` and only `authenticated` runs it.
- Payments from accounts (SPEC 16): composite FK `(account_id, workspace_id)`
  on `debt_entries` and `goal_contributions`, and `check_account_active` on
  both. `check_debt_entry` rejects `advance` outside cards and `account_id`
  outside card payments (SPEC 36: the advance carries the account on its
  income, which must be `type = 'income'`). `record_card_advance`,
  `record_goal_contribution` and `record_transaction` are `security invoker`
  and only `authenticated` runs them; the internal transfer
  (`create_payment_transfer`) isn't exposed.

## Score and recommendations

The `/dashboard/personal/recommendations` page and the "Salud financiera"
card on the Summary. The score sums up the Personal workspace's financial
health from 0 to 100; the recommendations say what to do, which data they're
based on and link to the section where they're resolved.

- The score **is calculated on the fly** and isn't stored. All data has a
  date, so the history is rebuilt month by month: editing an old movement
  also corrects the history.
- The sums run in Postgres (`score_monthly_inputs`, `score_weekly_activity`,
  `score_balances`, plus `debt_overview` and `goal_progress`). The curves,
  the score and the rules are pure functions in `src/features/score/`.
- Recommendations are **fixed rules, no AI**.

### A month's period

Dates in `America/Bogota`. The **reference** is today if `M` is the current
month, or `M`'s last day if it's past.

| Concept          | Definition                                                                                                  |
| ---------------- | ----------------------------------------------------------------------------------------------------------- |
| Window           | From `max(M − 2 months, the first movement's month)` to `M`, inclusive (1 to 3 months)                      |
| Monthly income   | `Σ the window's income / window months`                                                                     |
| Closed months    | The 3 months before `M`, from the first movement's month                                                    |
| Average expense  | `Σ the closed months' expenses / number of closed months`                                                   |
| Balances         | At the end of `M`: each debt's balance, each goal's savings and the accumulated balance (`closing_balance`) |
| Window weeks     | ISO weeks (Monday) touching `[max(window start, first movement), reference]`                                |
| Debts considered | Cards and loans created ≤ end of `M`, not archived today and not paid before the end of `M`                 |
| Goals considered | Goals with a target date, created ≤ end of `M`, not archived today and not completed before the end of `M`  |

### Enough data

A month has a score if the window has income > 0 and the first movement is
at least 30 days old (against the reference). If not, it shows "Sin datos
suficientes" with each reason: "Registra tus ingresos" or "Necesitamos 30
días de registros (faltan N días)".

### Factors and weights

Each factor gives 0 to 100 points by linear interpolation between its
curve's points, capped at the ends. A factor without data is **excluded** and
the other weights are rescaled.

| Factor                         | Weight | Data                                                   | Curve                                           | Excluded if                   |
| ------------------------------ | ------ | ------------------------------------------------------ | ----------------------------------------------- | ----------------------------- |
| Tasa de ahorro (savings rate)  | 25     | the window's `(income − expenses) / income`            | ≤ 0 % → 0; ≥ 20 % → 100                         | never                         |
| Deuda / ingresos (debt/income) | 20     | `Σ required payment / monthly income`                  | ≤ 15 % → 100; ≥ 50 % → 0. No debts → 100        | never                         |
| Colchón (cushion)              | 15     | `max(closing_balance, 0) / average expense`, in months | 0 → 0; ≥ 6 → 100                                | no closed months or expense 0 |
| Presupuestos (budgets)         | 15     | `M`'s budgets with spent ≤ budget / total              | 0 % → 0; 100 % → 100                            | no budgets in `M`             |
| Utilización de tarjetas        | 10     | `Σ balances / Σ limits` of the considered cards        | ≤ 10 % → 100; 30 % → 75; 70 % → 25; ≥ 100 % → 0 | no cards                      |
| Metas (goals)                  | 10     | % of considered goals "En camino" at the reference     | 0 % → 0; 100 % → 100                            | no goals with a target date   |
| Regularidad (regularity)       | 5      | Window weeks with ≥ 1 movement / window weeks          | 0 % → 0; 100 % → 100                            | never                         |

- **Required payment** per debt:
  `min(installment or minimum payment, balance at the end of M)`, as in
  Debts. A card without a minimum payment adds 0; utilization does measure
  it.
- **"En camino"** uses the Goals rule with today = reference and the savings
  at the end of `M`.
- **Score:** `round(Σ (weight × points) / Σ included weights)`.
- The **cushion** is an estimate: there are no bank accounts, so it uses the
  accumulated balance (goal contributions don't subtract from it). Its data
  says "Tu balance cubre N meses de gastos".

Example: today October 30, 2026, first movement on August 1, income of
4,000,000 and expenses of 3,400,000 every month, a loan with a 600,000
installment and movements every week. Savings 15 % → 75; debt 15 % → 100;
cushion 0.53 months → 8.82; regularity → 100; the rest excluded. Score
`(25 × 75 + 20 × 100 + 15 × 8.82 + 5 × 100) / 65` = **69, Bueno**.

### Bands, change and history

| Score    | Band                  | Color |
| -------- | --------------------- | ----- |
| 0 – 39   | Débil (weak)          | red   |
| 40 – 59  | Regular (fair)        | amber |
| 60 – 79  | Bueno (good)          | sky   |
| 80 – 100 | Excelente (excellent) | green |

- **Change:** `M`'s score − `M − 1`'s score, in points; "—" if the previous
  one has no score.
- **History:** the 12 months up to the current one. A month without enough
  data is a gap in the line.
- **Approximation:** credit limit, installment, minimum payment, rate, target
  date and archived status are taken with their **current value**. Archiving
  a debt or changing a credit limit also changes past months. There's no
  `archived_at` on goals or debts.

### Recommendation rules

They're evaluated on today and the current month, even if the score is "Sin
datos suficientes".

| Rule                  | Condition                                                                                                                                                       | Severity | Link                        |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------------------------- |
| `deficit`             | The last closed month with expenses > income                                                                                                                    | high     | That month's Reports        |
| `category_growth`     | With 3 full months before the last closed one: a category ≥ 130 % of its average over those months and a difference ≥ 5 % of the closed months' average expense | medium   | That category's Movements   |
| `budget_exceeded`     | A current month budget with spent ≥ 100 %                                                                                                                       | high     | Budgets                     |
| `goal_at_risk`        | An active goal "En riesgo"                                                                                                                                      | medium   | Goals                       |
| `high_utilization`    | An active card with utilization ≥ 70 %                                                                                                                          | medium   | Debts                       |
| `highest_rate_first`  | ≥ 2 active cards or loans with a balance and a rate > 0; it points to the one with the highest monthly rate                                                     | low      | Debts                       |
| `overdue_payment`     | A "Vencida" debt or an overdue recurring expense occurrence                                                                                                     | high     | Debts or Recurring expenses |
| `low_cushion`         | The cushion factor included and < 3 months                                                                                                                      | medium   | Goals                       |
| `unbudgeted_spending` | ≥ 2 categories with expenses in the current month and no budget                                                                                                 | low      | Budgets                     |
| `irregular_records`   | The current month's regularity < 50 %, only with enough data                                                                                                    | low      | Movements                   |
| `negative_account`    | An active wallet or bank with a balance as of today < 0 (`isNegativeAccount`; `cash` and `other` don't count)                                                   | high     | Accounts                    |

- **Order:** severity (high, medium, low) and then descending amount
  (deficit, overage, shortfall, interest…). The first 3 not hidden go to the
  Summary.
- **Ocultar este mes** (hide this month) stores
  `(rule, entity_key, current month)` in `dismissed_recommendations`. The
  recommendation moves to "Ocultas este mes" and comes back the next month if
  the condition still holds. **Mostrar de nuevo** deletes the row. They're
  never dismissed forever.
- A hidden row whose condition no longer holds isn't shown anywhere and
  needs no cleanup.

### Security

- RLS on `dismissed_recommendations`: `select` with `is_workspace_owner`;
  `insert` and `delete` with `is_workspace_writable` (SPEC 11); no `update`.
  A `check` limits `rule` to Personal's and Empresa's keys.
- The score's three RPCs are `security invoker` and `stable`, and only
  `authenticated` runs them. With someone else's workspace they return no
  data.
- `dismissRecommendation(workspaceId, rule, entityKey)` and
  `restoreRecommendation` resolve the workspace with
  `requireWritableWorkspace` and validate with Zod the rule against its
  workspace type's keys and the entity.

## Import

The `/dashboard/personal/import` page, reached from the "Importar" button in
Movements and its empty state, in the Budgets' Recurring expenses tab, in
Debts and in Goals. It isn't in the aside: importing is occasional. It
imports into the Personal workspace with **one target per import**:
movements, recurring expenses, debt payments and adjustments, or goal
contributions and withdrawals (see [Targets](#targets)).

- The file **is read in the browser** (`read-excel-file` for `.xlsx` and
  `papaparse` for `.csv`, loaded with `import()` only when the file is
  chosen). Only the already mapped rows reach the server. The file isn't
  stored.
- The wizard's state lives on the client and is lost on reload.

### Formats and limits

| Limit           | Value                                                  |
| --------------- | ------------------------------------------------------ |
| Formats         | `.xlsx` (one or several sheets) and `.csv` (one sheet) |
| Size            | 5 MB, validated before reading                         |
| Rows per import | 2,000 rows with data, across all chosen sheets         |
| Action payload  | `serverActions.bodySizeLimit` at `2mb`                 |
| CSV delimiter   | Detected by `papaparse` (`,`, `;`, tab…)               |

### Steps

1. **File:** target ("¿Qué vas a importar?") and a drop zone or picker. The
   target is preloaded with `?target=` (`transactions`,
   `recurring_expenses`, `debt_entries`, `goal_contributions`; an invalid
   value falls back to movements). Changing it resets the mapping.
2. **Table:** sheets with checkboxes, the detected table, adjusting the
   header row and the columns, and the first 5 rows.
3. **Columns:** a `select` per field with the suggestion, the type mode, the
   date format and the mapping of the type values.
4. **Categories:** each (type, source value) pair goes to an existing
   category, a new one or "No importar". For debts and goals this step is
   **Deudas** or **Metas** (see [Targets](#targets)).
5. **Preview:** counters by status, a filter, a table of 100 rows per page
   with checkboxes and "Importar N movimientos".
6. **Summary:** imported, skipped, skipped duplicates and with errors.

### Table detection

- **Headers:** a row with ≥ 3 contiguous text cells whose next non-empty
  row, within the same range, has a date-like cell and a number-like one.
  The range is the contiguous stretch of non-empty cells; a row can give
  several tables if at least one empty column separates them.
- **End:** 3 empty rows in a row within the range, or the end of the sheet.
- Without detection, row 1 is used with all the columns that have data.
- **Several sheets:** the first checked sheet defines the table and the
  mapping. In the others, a table with the same normalized headers
  (lowercase, no accents or extra spaces) is searched for, whatever column it
  starts at. Those that don't match are marked "No coincide" and excluded.

### Mapping

Fields: date, amount, type, income, expense, category, description, note and
account (the Método column, SPEC 08c). Columns without a target are ignored.
Headers that suggest each field (Spanish and English spreadsheets):

| Field            | Headers                                            |
| ---------------- | -------------------------------------------------- |
| `date`           | fecha, date, día                                   |
| `amount`         | monto, valor, importe, amount                      |
| `type`           | tipo, salida entrada, entrada salida, movimiento   |
| `income_amount`  | ingreso, entrada, abono, crédito                   |
| `expense_amount` | gasto, salida, cargo, débito                       |
| `category`       | categoría, category, rubro                         |
| `description`    | descripción, concepto, detalle, notas, description |
| `note`           | nota, observación, comentario                      |
| `account`        | método, medio de pago, forma de pago, cuenta       |

**Type**, in 3 modes:

- **A column with values:** each distinct value is mapped to income,
  expense or "Omitir fila" (skip row). entrada / ingreso / income → income and
  salida / gasto / egreso / expense → expense are suggested. An unassigned
  value gives "Tipo desconocido".
- **The amount's sign:** negative → expense, positive → income.
- **Two columns:** the column with a value ≠ 0. Both > 0 gives "Ingreso y
  gasto a la vez".

**Categories:** each (type, source value) pair is mapped. The category of the
same type with that name (case- and accent-insensitive) is suggested, or a
new one with the source value (at most 40 characters). Without a category
column, everything goes to "Otros ingresos" or "Otros gastos". An empty value
is the (type, "Sin categoría") pair. Archived ones don't appear as a target.
New ones are created with `receipt` / `slate` (expense) or `coins` / `lime`
(income).

**Accounts:** with the Método column mapped, step 4 adds an "Cuentas"
section: each distinct value with its row count and a `select` with the
active accounts, "Crear «valor»" and "Sin cuenta". The account with that
normalized name is suggested, or a new one (at most 40 characters); an empty
value goes to "Sin cuenta". The account doesn't skip rows. New ones are
created as "Otra" (`wallet` / `slate`) and stay after an undo. Without the
column, movements are left without an account. The Excel's "Traspaso" rows
still go to "No importar".

### Per-row normalization

| Field       | Rule                                                                                                                                                                                                                           | Error                  |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- |
| Date        | Excel date cell → UTC components (`read-excel-file` delivers it at 00:00 UTC). A number between 20,000 and 80,000 → Excel serial. Text → DD/MM/YYYY (default), MM/DD/YYYY or YYYY-MM-DD. Between 2000-01-01 and today + 1 year | "Fecha inválida"       |
| Amount      | Text with a comma and a dot: the last separator is the decimal one. With only one, es-CO format. A sign like `-50.000`, `50.000-` or `(50.000)`. Rounded to 2 decimals; > 0 and ≤ 999,999,999,999.99                           | "Monto inválido"       |
| Description | Trimmed; empty → the source category value. More than 120 characters is trimmed with a notice                                                                                                                                  | "Falta la descripción" |
| Note        | Optional; more than 500 characters is trimmed                                                                                                                                                                                  | —                      |

- A row **without a date or an amount** is empty: it isn't shown and counts
  as skipped.
- A row with the "Omitir fila" type or the "No importar" category is
  **skipped** with the reason, even if it has other errors.

### Duplicates

- Key: `date | type | amount with 2 decimals | normalized description`
  (lowercase, no accents, collapsed spaces).
- It's compared against the movements in the file's
  `[min date, max date]` range (`transactions_for_duplicates`) and against
  earlier rows of the same file.
- A duplicate row is left **unchecked** with "Posible duplicado de un
  movimiento del DD/MM/AAAA" or "Posible duplicado de la fila N (Hoja)". The
  user can check it.

### Saving, history and undo

- `import_transactions` saves **all or nothing**: it creates the `imports`
  row with its stats, the new categories and accounts and the movements with
  `import_id`. The `check`s and the `check_transaction_category` trigger
  still apply.
- Stats: `read` (rows with data), `imported`, `skipped` ("No importar",
  unchecked and empty), `duplicates` (duplicates not included) and `errors`.
- The history, below the wizard, shows the file, sheets, date, stats and
  status. **Deshacer** (undo) is always available: it asks for confirmation
  with the number of movements, deletes all of the import's (also those
  edited later) and leaves it "Deshecho". Created categories stay. A linked
  debt payment is left without a movement.

### Targets

Each import has a single target. To load recurring expenses and
contributions from the same file, the wizard is run twice. Debts and goals
**aren't created** when importing: they're created beforehand on their page.
Without active debts (or goals), their target appears disabled with "Primero
crea una deuda" (or "una meta").

Dates and amounts follow the
[Per-row normalization](#per-row-normalization) rules. Fields with \* are
required.

**Recurring expenses** (`recurring_expenses`, always active when imported):

| Field     | Headers                              | Rule                                                                                                                      |
| --------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Name \*   | nombre, gasto, concepto, descripción | More than 60 characters is trimmed with a notice. Empty → "Falta el nombre"                                               |
| Amount \* | monto, valor, importe, cuota         | Absolute value                                                                                                            |
| Category  | categoría, rubro                     | Mapping as for movements, expense only. Without a column → "Otros gastos"                                                 |
| Frequency | frecuencia, periodicidad             | Each value → monthly, yearly or "Omitir fila" (mensual / mes / monthly, anual / año / yearly). Without a column → monthly |
| Day       | día, día de pago, vence              | Integer 1–31. Without a column → the start's day                                                                          |
| Month     | mes                                  | Yearly only: 1–12 or a Spanish month name. Without a value → the start column's month; without that, "Falta el mes"       |
| Start     | inicio, desde, fecha                 | Without a column → the first day of the current month                                                                     |
| End       | fin, hasta                           | Optional, ≥ start                                                                                                         |

Day or Start must be mapped (one is enough).

**Debts** (`debt_entries`) and **Goals** (`goal_contributions`):

| Field     | Debts                                                            | Goals                  |
| --------- | ---------------------------------------------------------------- | ---------------------- |
| Date \*   | fecha, date, día. It can't be in the future ("Fecha futura")     | Same                   |
| Amount \* | monto, valor, pago, abono                                        | monto, valor, aporte   |
| Type      | tipo, movimiento, concepto                                       | tipo, movimiento       |
| Debt/Goal | deuda, tarjeta, préstamo, crédito, entidad                       | meta, objetivo, ahorro |
| Note      | nota, descripción, detalle, observación (at most 120 characters) | Same                   |

- **Type**, in 3 modes:
  - **A column with values:** for debts, each value → Pago, Cargo (an
    adjustment that raises the balance), an adjustment that lowers the
    balance or "Omitir fila" (pago / abono → Pago; compra / cargo / interés /
    cuota de manejo → Cargo). For goals → Aporte, Retiro or "Omitir fila"
    (aporte / ahorro / depósito → Aporte; retiro / saca → Retiro).
  - **The amount's sign:** negative → Pago (or Retiro); positive → Cargo (or
    Aporte).
  - **All are payments** (or **All are contributions**).
- **Each row's debt or goal:** with the column, step 4 maps each value to an
  active debt or goal or to "No importar" (the one with the same name is
  suggested). Without the column, one is chosen for the whole file and step 4
  is skipped.
- Card purchases are still **movements**: a Cargo is for interest or
  maintenance fees from a statement.
- **Balances in the preview:** current balance → resulting balance of each
  debt (`balance + charges − payments − decreases`) or goal
  (`saved + contributions − withdrawals`) with checked rows. If any ends up
  < 0, "Importar" is disabled with "El saldo de «X» quedaría en −$ N".
- **The "Registrar también como gasto/ingreso" checkbox**, unchecked by
  default: each loan payment creates a "Pago <name>" expense in "Deudas" and
  each receivable collection a "Abono <name>" income in "Cobros", just like
  `record_debt_payment`. It only appears if some checked payment goes to a
  loan or a receivable; never on cards. It's left unchecked if those payments
  were already imported as movements.

**Duplicates by target** (unchecked by default, also against earlier rows of
the same file):

| Target             | Key                                                 | Compared against                                         |
| ------------------ | --------------------------------------------------- | -------------------------------------------------------- |
| Recurring expenses | Normalized name                                     | All of the workspace's recurring expenses, active or not |
| Debts              | Debt, payment or adjustment, signed amount and date | Those debts' entries in the file's range                 |
| Goals              | Goal, signed amount and date                        | Those goals' contributions in the file's range           |

**Saving and undo:** each target has its RPC (`import_recurring_expenses`,
`import_debt_entries`, `import_goal_contributions`), all or nothing. Debts
and goals insert first what raises the balance, so the balance trigger
doesn't fail on an intermediate state. "Deshacer" deletes the target's rows
with that `import_id`:

- for debts it also deletes the movements created with the payments;
- for recurring expenses, the movements that paid their occurrences are left
  unlinked;
- if the debt or goal is no longer active, or would end up with a negative
  balance, it fails without deleting anything and names which one ("Reactiva
  la meta «Viaje» para deshacer la importación").

The history shows each import's target and the confirmation uses its unit
("Borrar 3 gastos fijos").

### Security

- RLS on `imports`: only `select` with `is_workspace_owner`. No write
  policies: the history can't be forged from the client.
- `import_recurring_expenses`, `import_debt_entries` and
  `import_goal_contributions` are `security definer` with
  `search_path = ''`, verify the owner with the internal `create_import`
  function (which isn't exposed) and that each debt or goal belongs to the
  workspace. Only `authenticated` runs them.
- Their actions revalidate with Zod and check that the chosen categories,
  debts and goals are visible and active.
- `import_transactions` and `undo_import` are `security definer` with
  `search_path = ''` and verify `is_workspace_owner` at the start.
  `transactions_for_duplicates` is `security invoker` and also verifies it.
  Only `authenticated` runs the three of them.
- `confirmImport` revalidates with Zod the rows, the new categories and
  accounts and the stats, and checks that existing categories are visible,
  of the row's type and active, and that existing accounts are visible and
  active.

## Account and profile

`/dashboard/account`, from "Cuenta" in the user menu. It lives in the
dashboard layout (the aside shows the Personal menu without an active item)
and has four stacked sections.

### Profile and preferences

- **Avatar**: JPG, PNG or WebP up to 5 MB. The browser crops it square from
  the center and uploads it as a 256×256 WebP to
  `avatars/<user_id>/<uuid>.webp`. A single file per user remains. "Quitar
  foto" empties the folder and goes back to the initials.
- **Name**: 2 to 80 characters, as on sign-up.
- **Email**: read-only. Email change comes back when there's an email
  service.
- **Currency**: COP, USD, EUR, MXN, PEN, CLP or ARS (`SITE.currencies`). It
  only changes the format: stored amounts aren't converted. COP and CLP show
  without decimals.

### Password

- With a password: the current one is asked for and verified before changing
  it.
- OAuth only (`has_password()` is `false`): "Crear contraseña" without asking
  for the current one. The action checks `has_password()` on the server.

### Deletion with a grace period

1. The user types their exact email in the danger zone's dialog.
2. Their avatar is deleted (Postgres can't delete Storage files), the account
   is marked with `deletion_requested_at` in
   `auth.users.raw_app_meta_data` and the session is closed. `/sign-in` shows
   the deletion date.
3. For 30 days (`SITE.accountDeletionGraceDays`) they can sign in:
   `proxy.ts` takes them to `/account-deleted`, with the date, "Restaurar
   cuenta" and "Cerrar sesión". Restoring removes the mark; everything comes
   back except the photo.
4. The daily `pg_cron` job `purge-deleted-accounts` (08:00 UTC, 03:00 in
   Bogotá) deletes from `auth.users` the accounts marked more than 30 days
   ago, and all their data in cascade.

The mark lives in `app_metadata` and not in `profiles` because the proxy
already receives it in its `getUser()` and the user can't edit it.

### Security

- The `avatars` bucket is public for reading, 1 MB and `image/webp` only. Its
  4 policies require the first folder to be `auth.uid()`. `setAvatar` also
  requires the path `<user_id>/<uuid>.webp`.
- `has_password`, `request_account_deletion` and `cancel_account_deletion`
  are `security definer`, only touch `auth.uid()`'s row and only
  `authenticated` runs them. No API role runs `purge_deleted_accounts`.
- The FKs that used to be `on delete restrict` (categories and accounts) are
  `on delete no action`: inside the deletion cascade they're checked at the
  end of the statement, and outside it they still block deleting a category
  or account in use.
- Nothing uses `service_role`.

## Empresa workspace

The user creates their business from `/dashboard/business`'s empty state and
records sales and operating costs or expenses in it. Cash flow, reports,
score and recommendations are in
[Empresa: cash flow, reports and score](#empresa-cash-flow-reports-and-score).

### Create and edit

- The "Crear empresa" dialog: name (2 to 60 characters), optional NIT (tax
  id) and sector.
- The NIT is only validated by format: 5 to 10 digits and an optional check
  digit (`900123456-7`), the same in Zod and in the database `check`. The
  check digit isn't validated.
- The sector is a closed list in `SITE.businessSectors`, validated with Zod
  (no database `check`): adding one doesn't require a migration.
- `create_business` (a `security invoker` RPC) creates the workspace and its
  `business_profiles` in one transaction. On creation, the app goes to
  `/dashboard/business/[id]`.
- The `seed_workspace_accounts` trigger (SPEC 08c) creates its "Efectivo"
  account.
- Name, NIT and sector are edited in Settings. The name shows in the aside.

### Limit

- Each user has **one** business. `business_workspace_limit()` returns `1`
  and is the only place to change with a premium plan.
- The `check_business_limit` trigger raises "Alcanzaste el límite de
  empresas". A business scheduled for deletion counts toward the limit, so
  restoring it never clashes with another active one.
- `SITE.businessLimit` mirrors the value in the UI. The database has the
  final say.
- The routes (`/dashboard/business/[id]`) and the aside's business switcher
  already support several. The switcher only paints with more than one.

### Routes

- `/dashboard/business/[id]` is validated by its layout: someone else's
  `id`, a nonexistent one or the Personal workspace's gives 404.
- Navigation: Resumen, Movimientos, Cuentas, Flujo de caja, Reportes,
  Recomendaciones and Ajustes.
- The header's quick record records in the route's business.

### Business categories

- `categories.scope` says which workspace type a category belongs to. System
  ones have their scope in the seed. Own ones take their workspace's type via
  a trigger (`set_category_scope`).
- A workspace only sees and uses the categories of its scope: Personal
  doesn't list business categories, nor Empresa personal ones.
  `check_transaction_category` and `check_expense_category` enforce it in the
  database.
- Business seed:
  - Income: Ventas de productos, Ventas de servicios and Otros ingresos.
  - Expenses: Costo de ventas, Sueldos y honorarios, Arriendo, Servicios
    públicos, Marketing y publicidad, Transporte y logística, Software y
    herramientas, Impuestos y tasas, Comisiones bancarias and Otros gastos
    operativos.
- The functions that look up system categories by name ("Deudas", "Cobros")
  filter `scope = 'personal'`.

### Empresa movements

- The same table, filters, totals and pagination as Personal (SPEC 02).
- The texts are "Venta" (sale) and "Costo o gasto" (cost or expense).
- Optional fields, Empresa only:
  - `counterparty`: "Cliente" on sales, "Proveedor" on costs and expenses
    (max. 80 characters);
  - `invoice_ref`: "N.º de factura" (max. 40).
  - In Personal they're stored as `null` and not shown.
- The Movements search (table and `transaction_totals`) also searches them.
- Customers and suppliers are free text, not entities.

### Empresa summary

Over the current month in America/Bogota. Transfers and adjustments are
neither sales nor costs.

- The "Salud del negocio" card at the top: score, band, change and the top 3
  recommendations not hidden.
- Cards, with `monthly_totals`:

| Card              | Calculation                                           | No data                    |
| ----------------- | ----------------------------------------------------- | -------------------------- |
| Ventas / Costos   | Sum of income / expenses; % change vs. previous month | change "—" if previous = 0 |
| Utilidad (profit) | sales − costs; change as a money difference           | difference against 0       |
| Margen (margin)   | profit / sales × 100, can be negative                 | "—" if sales = 0           |
| Saldo en cuentas  | Σ `account_balances.balance` of active accounts       | `$ 0`                      |

- The costs' change uses an inverted color: going up is bad.
- Sales vs. costs bars over the last 6 months (empty months at zero) and a
  donut of costs and expenses by category for the month (top 6 + "Otras").
- The last 5 movements.
- Without movements: "Registra tu primera venta" with the new movement
  button.

### Deletion with a grace period

- In Settings, "Eliminar empresa" opens an `AlertDialog` that requires typing
  the exact name. The action revalidates it on the server.
- `request_workspace_deletion` stores `workspaces.deletion_requested_at`.
  It's `security definer`, idempotent and only acts on one's own businesses.
- While the business is marked:
  - every route of the business shows "Esta empresa se borrará el <fecha>"
    (mark + `SITE.workspaceDeletionGraceDays`, 30 days) with "Restaurar
    empresa" (`cancel_workspace_deletion`);
  - RLS blocks writing to its movements, categories, accounts, transfers,
    adjustments and profile (`is_workspace_writable`).
- The daily `pg_cron` job `purge-deleted-workspaces` (08:15 UTC) runs
  `purge_deleted_workspaces()`. It deletes the businesses marked more than 30
  days ago, cascading to all their tables.

### Security

- `workspaces` has `insert` only for Empresa and without a mark. The `update`
  is only for Empresa and only for the `name` column (column privilege): the
  user doesn't change the mark or the `type`. No `delete` policy: only the
  purge deletes.
- Personal never has a mark (`check workspaces_personal_not_deleted`).
- Only `authenticated` runs `request_workspace_deletion` and
  `cancel_workspace_deletion`. No API role runs `purge_deleted_workspaces`.
- Actions resolve the workspace with `requireWritableWorkspace(id)`, which
  requires the owner and no mark before writing.
- Nothing uses `service_role`.

## Empresa: cash flow, reports and score

Each business's Cash flow, Reports and Recommendations. Everything is built
from what's recorded: movements and account balances (SPEC 08c). There are
no accounts receivable or payable.

### Cash flow

The `/dashboard/business/[id]/cash-flow` page. It uses Reports' period
selector (month, quarter, year or a range of up to 24 months); the current
year by default.

| Column                     | Calculation                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------- |
| Entradas (money in)        | the month's sales (`monthly_totals.income`), with or without an account               |
| Salidas (money out)        | the month's costs and expenses (`monthly_totals.expense`), with or without an account |
| Neto (net)                 | money in − money out                                                                  |
| Saldo en cuentas al cierre | the month's `account_monthly_balances`                                                |

- `account_monthly_balances` adds up, at the end of each month, the accounts
  **active today**: the opening balance if the account was created (in
  Bogotá) up to that day, plus income − expenses with an account,
  ± transfers and + adjustments up to that day. The same rules as
  `account_balances`, so the current month's close matches Accounts' "Saldo
  en cuentas" when there are no future movements.
- Transfers and adjustments are neither money in nor money out, but they do
  move the balance.
- Net and the balance change don't match when there are movements without an
  account or adjustments. The page warns "N movimientos del periodo no
  tienen cuenta y no mueven el saldo" with a link to those movements.
- A bar chart of money in and money out with a closing balance line, a
  month-by-month table and the balance as of today of each active account
  with the total.

### Empresa reports

The `/dashboard/business/[id]/reports` page: the same as Personal's
(SPEC 03) with "Ventas" and "Costos y gastos". The toggle starts on costs and
expenses and the table's rows open the business's Movements.

### A month's period

The same definitions as Personal's score (window, closed months, window
weeks, reference), with income = sales and expenses = costs and expenses.
Also:

| Concept                  | Definition                                                        |
| ------------------------ | ----------------------------------------------------------------- |
| Average cost             | `Σ the closed months' costs (up to 3) / number of closed months`  |
| Balance in accounts      | `account_monthly_balances` at the end of `M`                      |
| Recent quarter           | The 3 closed months before `M`                                    |
| Previous quarter         | The 3 closed months before the recent quarter                     |
| The year's closed months | Up to 6 closed months before `M`, from the first movement's month |

Enough data: the window's sales > 0 and a first movement at least 30 days
old. The reasons are "Registra tus ventas" and "Necesitamos 30 días de
registros (faltan N días)".

### Factors and weights (Empresa)

Calculated on the fly, without `score_snapshots`, with Personal's score
mechanics (`src/features/score/curves.ts`): linear interpolation capped at the
ends, exclusion and rescaling, bands, change and a 12-month history. The
factors and rules are in `src/features/business-score/`.

| Factor                                       | Weight | Data                                                     | Curve                               | Excluded if                                        |
| -------------------------------------------- | ------ | -------------------------------------------------------- | ----------------------------------- | -------------------------------------------------- |
| Margen neto (net margin)                     | 30     | the window's `(sales − costs) / sales`                   | ≤ 0 % → 0; ≥ 20 % → 100             | never                                              |
| Liquidez (liquidity)                         | 25     | `max(balance in accounts, 0) / average cost`, in months  | 0 → 0; ≥ 3 → 100                    | no closed months or average cost 0                 |
| Crecimiento de ventas (sales growth)         | 15     | `(recent quarter's sales − previous) / previous's sales` | ≤ −20 % → 0; 0 % → 50; ≥ 20 % → 100 | fewer than 6 closed months or previous's sales = 0 |
| Meses con utilidad (profitable months)       | 15     | % of the year's closed months with sales > costs         | 0 % → 0; 100 % → 100                | no closed months                                   |
| Concentración de costos (cost concentration) | 10     | % of the window's costs in the costliest category        | ≤ 30 % → 100; ≥ 70 % → 0            | the window's costs = 0                             |
| Regularidad (regularity)                     | 5      | window weeks with ≥ 1 movement / window weeks            | 0 % → 0; 100 % → 100                | never                                              |

- **Score:** `round(Σ (weight × points) / Σ included weights)`. Bands the same
  as Personal: Débil, Regular, Bueno and Excelente.
- **Liquidity** uses the real balance in accounts (opening balances and
  adjustments included), not the accumulated balance.
- **Growth** compares closed quarters: the ongoing, partial month would make
  growth drop at the start of every month.

Example: today October 31, 2026, first movement on April 1, sales of
9,000,000 from April to June and 10,000,000 from July to October, costs of
8,500,000 every month ("Costo de ventas" 60 %), a balance in accounts of
12,750,000 and movements every week. Margin 15 % → 75; liquidity 1.5 months
→ 50; growth +11.11 % → 77.78; profitable months 6 of 6 → 100; concentration
60 % → 25; regularity → 100. Score **69, Bueno**.

### Recommendation rules (Empresa)

They're evaluated on today and the current month, even if the score is "Sin
datos suficientes". Order, "Ocultar este mes" and "Mostrar de nuevo" the same
as Personal, on the business's `dismissed_recommendations`.

| Rule                   | Condition                                                                                                                                     | Severity | Link                                  |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------- |
| `loss_month`           | The last closed month with costs > sales                                                                                                      | high     | That month's Reports                  |
| `negative_account`     | An active wallet or bank with a balance as of today < 0 (`cash` and `other` don't count). Key and condition shared with Personal              | high     | Accounts                              |
| `low_liquidity`        | The liquidity factor included in the current month and < 1 month                                                                              | high     | Cash flow                             |
| `sales_drop`           | With 3 closed months before the last closed one: the last closed month's sales ≤ 80 % of their average (> 0)                                  | medium   | That month's Reports, sales           |
| `low_margin`           | The window's sales > 0 and the window's net margin < 10 %                                                                                     | medium   | Reports                               |
| `cost_growth`          | With 3 full months before the last closed one: a category ≥ 130 % of its average over those months and a difference ≥ 5 % of the average cost | medium   | That category's and month's Movements |
| `client_concentration` | A customer (`counterparty_totals` of the window's sales) adds up to ≥ 50 % of the window's sales                                              | medium   | That customer's Movements, sales      |
| `cost_concentration`   | A category adds up to ≥ 50 % of the window's costs                                                                                            | low      | Costs Reports                         |
| `missing_accounts`     | The current month with movements and `(sales + costs without an account) / (sales + costs)` ≥ 30 %                                            | low      | Movements without an account          |
| `irregular_records`    | The current month's regularity < 50 %, only with enough data. Key and text shared with Personal                                               | low      | Movements                             |

- `client_concentration` groups customers by `lower(btrim())`: "Café Sol"
  and "café sol " are the same. A different spelling stays separate;
  customers as an entity go in another spec.
- In retail, "Costo de ventas" usually dominates costs. That's why
  concentration weighs 10 and its rule is low severity. The thresholds can be
  revisited with real data.

### Approximations

- Accounts' archived status is taken with its **current value**: archiving
  an account changes the balance in accounts of past months. There's no
  historical `archived_at`.
- Movements without an account add up in sales, costs, money in and money
  out, but not in the balance in accounts.

### Empty states

- A business without movements: Summary, Cash flow, Reports and
  Recommendations show "Registra tu primera venta" with the new movement
  button.
- A period without movements: "No hay movimientos en este periodo".
- Without active recommendations: "Todo en orden por ahora".
- A score without data: the reasons.

### Security

- `account_monthly_balances` and `counterparty_totals` are
  `security invoker`, `stable` and `search_path = ''`. Only `authenticated`
  runs them; with someone else's business they return zeros or empty.
- Hiding or showing a recommendation on a business marked for deletion fails
  through RLS (`is_workspace_writable`). A Personal rule on a business, or
  vice versa, is a validation error and doesn't write.
- Hiding in Empresa hides nothing in Personal: rows are per `workspace_id`.

## Export (SPEC 32 and 33)

From Reports (Personal or a business), the header's **Exportar** button
downloads a `.xlsx` workbook, a `.csv` or a `.pdf` report of a workspace.
Excel and CSV are for working with the data the user's own way; the PDF, for
**presenting** it (to an accountant, the family or a bank) or archiving it.
Google Sheets opens the `.xlsx` and the `.csv` with File → Import; there's no
integration with its API.

### Period

- **Mes**, **Trimestre**, **Año**, **Rango de meses** or **Todo el
  historial** (from the first month with a movement or transfer to the
  current one).
- Full months only, from day 1 to the last in `America/Bogota`. The current
  month goes up to today and its title says "(en curso)": a movement with a
  future date doesn't come in.
- At most **36 months** per file in Excel and CSV, and **12 months** in PDF,
  in the dialog and on the server. With a longer history, **Todo el
  historial** is disabled and it's exported in ranges.
- The dialog is prefilled with Reports' period; a day range becomes the
  months that contain its two dates.
- **Ocultar montos** doesn't apply: the file belongs to the user and carries
  the real amounts (the dialog says so).

### File name

`tesoro-<workspace>-<period>.<ext>` (`xlsx`, `csv` or `pdf`): `personal` or
the business name's slug (no accents, at most 40 characters) and `2026-10`
(a month), `2026` (January to December) or `2026-01_2026-10` (another range).
Example: `tesoro-cafe-nunoa-2026.xlsx`.

### `.xlsx` workbook

Sheets in order: **Resumen**, one per month (`Octubre 2026`, from oldest to
most recent) and **Movimientos**. Sheet names, headers and texts are in
Spanish, like the UI.

- **Resumen:** a month-by-month table with Ingresos, Gastos, Balance, Tasa
  de ahorro and Saldo en cuentas al cierre (in Empresa: Ventas, Costos y
  gastos, Utilidad, Margen). Each cell is a formula pointing to the month's
  sheet. Totals: they add up Ingresos, Gastos and Balance; the rate is the
  total's; the balance, the last month's.
- **Personal month sheet**, sections stacked vertically:
  1. The month's summary;
  2. Balances by account;
  3. Recurring incomes;
  4. Recurring expenses;
  5. Budgets;
  6. Goals;
  7. Debts and cards;
  8. Receivables;
  9. Movements, with transfers.

  Sections 3 to 8 are skipped without records that apply to the month. 1, 2
  and 9 always appear ("Sin movimientos este mes").

- **Empresa month sheet:** the month's summary, Balances by account, Costs by
  category, Sales, Costs and expenses and, if any, Transfers.
- **Movimientos:** a flat table of the period (Mes, Fecha, Hora, Tipo,
  Descripción, Categoría, Cuenta, Destino, Nota, Monto; in Empresa also
  Contraparte and Factura), with a frozen header and autofilter.

Data rules:

- Movements are income, expenses and transfers. Transfers don't add to
  income or expenses. Adjustments, card payments and goal contributions don't
  go in Movimientos, but they do move **Balances by account**. An advance
  with an account goes as income (SPEC 36).
- **Balances by account** comes from the `account_balances_by_month` RPC,
  with the same calculation as Accounts' balance. Opening + in − out =
  closing; a dated opening balance counts as money in on that day. Archived
  accounts show if they had a balance or movements in the period.
- Statuses (Pagado, Recibido, Pendiente, De hoy, Vencido, Atrasado…) are the
  same as on each page, with today in `America/Bogota`.
- A debt, goal or receivable without a balance or activity in the month, or
  closed before the month, doesn't show on that sheet.
- Totals and the month's summary are A1 formulas (`SUM`, `SUMIFS`) with their
  stored value: if the user edits an amount, it recalculates; a viewer
  without a calculation engine still sees the number. Excel recalculates on
  open.
- Format: amounts `"$" #,##0` (COP without decimals), real Excel dates
  `dd/mm/yyyy`, time as text, percentages `0.0%`. Income and sales in green,
  expenses and costs in red, transfers in gray. A4 portrait printing, one
  page wide and the footer "Tesoro · <sheet> · Página N de M"; in Movimientos,
  the band and the headers repeat on every page.
- Presentation: sheets don't show gridlines, so everything that isn't a table
  stays blank. Each table is a block with a thick border in the workspace's
  color and thin borders inside: a merged title band across the table's width
  (large white text on the workspace's color), headers in a light tint,
  alternating rows in white and very light gray and a total row with its own
  tint and bold dark text. Only the title band, the "Sin movimientos este mes"
  notice and the sheet's header are merged; data and totals never, so
  sorting, filtering and formulas keep working. Each column's width adjusts
  to its content, with a minimum per type and a maximum.

### CSV

The same rows and columns as the **Movimientos** sheet, for Excel in es-CO:
UTF-8 with BOM, `;` separator, amounts without a thousands separator
(`35000`), `YYYY-MM-DD` dates and `\r\n` line breaks. Fields with `;`, quotes
or line breaks go in double quotes. A cell starting with `=`, `+`, `-`, `@`,
tab or carriage return gets an apostrophe in front so it isn't run as a
formula.

With another regional setting, Excel may open it in a single column: it's
imported with Data → From Text/CSV and the `;` separator. Google Sheets
detects the separator on import.

### PDF (SPEC 33)

A report to read or print, generated on the server with **pdfmake**. The user
picks **Tamaño** (size; A4 by default or Letter), **Orientación**
(orientation; Portrait by default or Landscape) and **Tema** (theme):

- **Color** (default): title bands in the workspace's color (emerald in
  Personal, orange in Empresa) and white text, column headers in a light
  tint, alternating rows, income and sales in green, expenses and costs in
  red, transfers in gray. Every text/background pair passes AA (4.5:1).
- **Para imprimir** (print): no color fills. Titles with a line under them,
  bold headers, amounts in dark gray with a `+` (income, sale) or `−`
  (expense, cost; transfers unsigned) sign and charts in grays with hatching.
  Text ≥ `#4b5563` on white.

Page: A4 (595 × 842 pt) or Letter (612 × 792 pt), 40 pt side margins, 72 at
the top and 56 at the bottom; tables and charts take the usable width.
Embedded font (Inter at first; Atkinson Hyperlegible Next since SPEC 51) in
Regular, SemiBold, Bold and Italic. Metadata: title "Tesoro · <Workspace> ·
<Period>", author "Tesoro", subject "Reporte financiero", creator "Tesoro
<version>" and language `es-CO`.

Structure, each part on a new page (the report's texts are in Spanish):

1. **Cover**, without header or footer: logo, "Reporte financiero",
   workspace, period ("Enero – Octubre 2026"; it ends in "(en curso)" if the
   last month is the current one), generation date, an introduction and a
   **QR** code to the workspace's Reports with the same period (month,
   quarter, year or day range). The page requires the owner's session: the QR
   exposes no data.
2. **Period summary**: four KPIs (Personal: Ingresos, Gastos, Balance, Tasa
   de ahorro; Empresa: Ventas, Costos y gastos, Utilidad, Margen) with their
   change against the previous period of equal length, calculated as in
   Reports (rate and margin in points, "pp"), and the Excel Resumen sheet's
   month-by-month table.
3. **Charts**, in our own SVG (vector, selectable text): Personal: income vs
   expenses per month, expenses by category (donut, top 6 + "Otras"), top
   expense categories (top 8) and closing balance in accounts; Empresa: sales
   vs costs per month, costs by category, top cost categories and profit per
   month (losses below the axis). Abbreviated amounts ("$ 1,2 M"). With a
   single month, the two per-month charts are replaced by a card "Un solo
   mes: compara periodos más largos para ver la tendencia."; without data,
   each chart says "Sin datos en este periodo".
4. **Score and recommendations**: the **current** score, as of the generation
   day ("Score al 7 nov 2026"), not a history of the period, with its band,
   gauge, factors table (weight, data and status) and the active
   recommendations (those hidden this month don't show) with the on-screen
   text. Without enough data, the reasons and no number.
5. **Detail per month**, in chronological order, with the same sections,
   columns, omissions and empty texts as the Excel's month sheets.
   - Personal movements in a compact table: in portrait Fecha, Descripción,
     Categoría, Cuenta ("Origen → Destino" for transfers) and Monto; in
     landscape the Movimientos sheet's 9 columns without Mes.
   - Empresa has no Movimientos table: Sales and Costs and expenses go with
     those same 5 columns in portrait and with the Excel's 9 in landscape;
     Transfers, with their 6 columns.

The other pages carry a header (logo, "Tesoro · <Workspace>" and the period,
with a line in the workspace's color) and a footer ("Generado el 7 nov 2026"
and "Página N de M"; the cover counts as page 1). Tables repeat the header
when breaking across pages, no row is split and a title band isn't left alone
at the end of a page.

### Security

- `GET /api/export/[workspaceId]?format=xlsx|csv|pdf&from=YYYY-MM&to=YYYY-MM`
  (with PDF, also `size=a4|letter`, `orientation=portrait|landscape` and
  `theme=color|ink`; if missing, they take the default value) reads with the
  user's session (publishable key) and RLS, never with `service_role`.
  Without a session it answers 401; someone else's or a nonexistent
  workspace, 404; invalid parameters, more than 36 months or more than 12
  with PDF ("El PDF admite hasta 12 meses."), 400. Errors in JSON
  `{ error }`. Response with `Cache-Control: no-store`.
- A workspace marked for deletion can also be exported: it's the last way to
  get the data out.
- `account_balances_by_month` is `security invoker`, `stable` and
  `search_path = ''`; only `authenticated` runs it.
- Queries paginate 1000 at a time: a period with more rows is exported in
  full.
- `exceljs`, `pdfmake`, `html-to-pdfmake` and `jsdom` only run on the server;
  they don't reach the browser. pdfmake doesn't read files or download
  anything: the fonts and the logo go in memory and its access policies deny
  everything.
- In the PDF, HTML is only used for Tesoro's own texts (introduction and
  recommendations) and goes through an allowlist of tags (`p`, `strong`,
  `em`, `ul`, `ol`, `li`, `br` and `a` with `https:` or the site's own); the
  interpolated values are escaped. The user's notes, descriptions and names
  always go as plain text, and every SVG chart text is escaped.

## AI agents (MCP)

Since SPEC 34 the user can connect Claude, ChatGPT, Claude Code, Cursor or
another agent that speaks MCP with a URL (`<SITE_URL>/api/mcp`). The agent
signs in with the user's account and works with their real data: it records,
asks about and corrects movements and transfers in Personal and Empresa. The
user guide is at `/mcp`; the technical one, in [`docs/mcp.md`](mcp.md).

### Connecting

- The agent opens `/oauth/consent`. Without a session, it goes through
  `/sign-in` and comes back. With the account marked for deletion, it goes to
  `/account-deleted`.
- The screen shows "**<Cliente>** quiere acceder a tu cuenta de Tesoro", the
  session's email, what it will be able to do and the **Acceso** selector:
  **Leer y escribir** (read and write, default) or **Solo lectura**
  (read-only). **Cancelar** leaves the agent without access.
- An invalid or expired request shows "Esta solicitud ya no es válida.
  Vuelve a conectar desde tu agente.".

### What it can do

- **Read** (with any access): workspaces, accounts with balance, categories,
  movements and transfers (with filters and pagination), the month's
  summary, a period's report (up to 36 months), cash flow (Empresa), score
  with factors and recommendations, budgets, goals, debts, recurring
  expenses and incomes, what you're owed and the operations history. Budgets,
  goals, debts, recurring items and receivables only exist in Personal.
- **Write** (only with **Leer y escribir**): create, edit and delete 1 to 200
  movements or transfers per call, create categories, bring an account up to
  date with a statement and record debt payments, collections, recurring
  expenses and incomes and goal contributions (SPEC 43).
- **Create and edit** (only with **Leer y escribir**, SPEC 44): accounts (in
  Personal and Empresa), debts, receivables, recurring expenses and incomes,
  goals and budgets (Personal only). One entity per call.
- **Undo** an operation by its id.
- The agent sees the real amounts even if **Ocultar montos** is on: it's a
  visual preference of the app, as with export.

### Write rules

- The same validations as the app (category of the right type, active
  account, amount > 0, description of 1 to 120 characters, note of up to
  500).
- **All or nothing:** every row is validated before writing; if one fails
  none is saved and the answer lists the errors by index. If something fails
  halfway, what was written is undone and the operation ends up **Fallida**
  (failed).
- **Preview:** with `dry_run` the agent shows the before and after without
  saving.
- **Loan payments and receivable collections:** the debt entry rules. Amount,
  date and time are changed on the entry (with the payment dialog's rules)
  and the movement is updated with it; the note goes to the movement. Type,
  category, account and description don't change. Deleting the movement
  deletes its entry.
- A recurring expense payment remains an expense and keeps its occurrence; a
  recurring income keeps its link and, if the amount changes, it's allocated
  again across its occurrences (SPEC 38). In the movements the agent reads,
  the `recurring_income` link carries `allocations` (`due_on` and amount)
  instead of a single date.
- A workspace marked for deletion doesn't accept writes; it does accept
  reads.
- **Creating and editing entities** (SPEC 44): the same rules as their
  dialogs. Editing only changes the fields the agent sends. If a value is
  missing, a field doesn't apply to the type (e.g. statement day on a loan)
  or the name repeats another active one of the same type, the agent asks
  before saving. The agent doesn't delete or archive entities.

### Undo

- Every agent write stays in the history with each row's state before and
  after.
- Undo deletes what was created, recreates what was deleted with the same ids
  and links and restores what was edited. It's all or nothing: if a row
  changed afterwards (e.g. from the app), it undoes nothing and says how many
  changed.
- Undoing the creation of an account, debt, recurring item, goal or budget
  fails if it already has linked data (movements, transfers, payments,
  contributions or recurring items that use it as the default account): it
  deletes nothing and the operation stays **Aplicada** (applied) to try again
  later. Undoing an edit only restores the entity's fields; its payments don't
  change.
- An operation is undone only once, up to 30 days later. There's no redo. The
  `purge-mcp-operations` job deletes older operations.

### Account → AI agents

- **Tu URL de MCP** with a **Copiar** button and the link to `/mcp`.
- **Connected agents:** name, authorization date and last use. Per agent,
  **Leer y escribir** / **Solo lectura** (applies on its next call) and
  **Revocar** (with confirmation; its next call gets 401).
- **History:** the last 50 operations with date, agent, workspace, summary
  and status (**Aplicada**, **Revertida** or **Fallida**). **Revertir** on the
  applied and failed ones under 30 days old.

### Security

- OAuth 2.1 with PKCE and dynamic registration from Supabase's server. The
  agent's token only works on `/api/mcp`; a browser session token doesn't.
- Every read and write goes through RLS as the user; the server never uses
  `service_role`.
- **120 calls per minute** per user (429 with `Retry-After`).
- Access per agent in `mcp_connections`: Supabase OAuth has no scopes of its
  own. An agent without a row stays read-only.
- Descriptions and notes reach the agent as data: a malicious text in a
  movement could try to give it instructions. The agent only acts on the
  user's own data and every write can be undone; `/mcp` warns about it.

## Specs

Tesoro was first planned in 13 specs (`specs/`), each building on the
previous ones. Each one's detail (goal, scope, model and decisions) is in its
file in `specs/`; the original planning roadmap is kept locally, outside the
repo. The specs that followed (14 onward) refine and extend them.

1. Authentication and dashboard layout ✅
2. Personal movements and categories
3. Summary and reports with charts
4. Recurring expenses and budgets
5. Savings goals
6. Credit cards and debts
7. Financial score and recommendations
8. Import from Excel or CSV (plus 8b, recurring expenses, debts and goals,
   and 8c, accounts and transfers)
9. Account and profile
10. Empresa workspace: create and record operations ✅
11. Empresa: cash flow, reports, score and recommendations
12. Landing, legal pages and assets ✅
13. v1.0 launch (published in SPEC 59) ✅
