# Tesoro UI

Guide to the dashboard interface: theme, tokens, our own components, where
each piece lives and how design work is done with Impeccable. It comes from
[SPEC 14](../specs/14-ui-polish-with-impeccable.md); SPEC 14b applies it to
the rest of the screens.

The product context (users, voice, principles) is in
[`PRODUCT.md`](../PRODUCT.md). This guide covers **how it looks**.

## Principles

- **Dark by default, light available.** The design is conceived on black;
  the aside's toggle switches to light and remembers it (`next-themes`). Both
  themes share a language: borderless cards, the same neutral hue (255),
  stepped levels and subtle elevation (shadow in light, top highlight in
  dark).
- **A single accent per workspace.** Neutral outside the workspaces, emerald
  in Personal and orange in Empresa. Blacks and grays are the same in both.
- **Borderless cards.** Separation comes from the contrast between
  background and surface (in light, plus the layered `--surface-shadow`).
  Large radii on cards and pills on buttons, tabs, selects and filters.
- **Medium density and a single title per screen.** The header sets the
  title (or the greeting on the Summary); pages don't repeat their `<h1>`.
- **Color by meaning.** Income, expenses and balance have their own tokens;
  states (good, careful, bad) use `tone.ts`. An increase in expenses is
  painted as bad even though the number goes up.
- **Short motion.** ≤ 200 ms in the UI and ≤ 400 ms in charts, and nothing
  with `prefers-reduced-motion: reduce`.

## Voice

Rules for every UI text (SPEC 48). The UI is in Spanish, so the rules and
examples are about Spanish copy. They're verifiable: they're checked with the
text in hand, without matters of taste. The movements vocabulary is in
[Vocabulary](#vocabulary-spec-47).

1. **"Tú" form, neutral Spanish (es-CO), no anglicisms** when there's a
   common word. "score" and "email" stay, since they're well known.
2. **Buttons: verb + object, at most 3 words.** E.g.: "Registrar
   movimiento", "Crear meta", "Actualizar saldo".
3. **Titles: a noun, no verb or punctuation.** E.g.: "Próximos
   vencimientos".
4. **Success toasts: object + participle.** E.g.: "Meta creada". No "¡", no
   "exitosamente" and no final period.
5. **Errors: what happened + what to do.** E.g.: "No se pudo guardar. Revisa
   tu conexión e intenta de nuevo". Never a code or an internal term.
6. **Empty states: what's missing + what it's for, in one sentence.** The
   action goes in the button.
7. **One concept, one word.** The equivalences are in SPEC 47's glossary
   and in SPEC 48's findings table.
8. **Sentences of at most 20 words.** If more is needed, split it or move it
   to a (?) help.

Names set by SPEC 48: **Progreso** (of a budget; "Avance" is only the card
cash advance), **Cuenta por defecto**, **Saldo en tu banco**, **Cuadrar
saldo**, **Periodos** (of a recurring expense or income), **Próximos
vencimientos** and **Deshacer cambio** (AI agents).

## Theme and tokens

Everything lives in `src/styles/globals.css`, with shadcn's names plus our
own (SPEC 51, "Signage" direction). Cool single-hue neutrals (255): near-black
bluish graphite in dark and light gray paper in light.

| Token                                     | What it is                                                                  |
| ----------------------------------------- | --------------------------------------------------------------------------- |
| `--background`, `--foreground`            | Background and text. Dark ≈ `#08090d`, light `#f1f4f7`                      |
| `--card`, `--card-foreground`             | Cards. Dark ≈ `#14171d`, light white                                        |
| `--popover`, `--popover-foreground`       | Dialogs, menus, popovers, panels and toasts                                 |
| `--secondary`                             | Levels inside a card and the secondary button                               |
| `--highlight`, `--highlight-foreground`   | Hover and selected (shadcn's `--accent`, renamed)                           |
| `--subtle`                                | Muted background (shadcn's `--muted`, renamed)                              |
| `--muted-foreground`                      | Muted text, labels and chart ticks                                          |
| `--primary`, `--primary-foreground`       | Primary. The workspace changes it (see below)                               |
| `--ring`                                  | Focus (2 px outline) and text caret                                         |
| `--destructive` and `--destructive-soft*` | Errors and destructive actions                                              |
| `--success`, `--warning` and `*-soft*`    | States in chips and bars (`tone.ts`)                                        |
| `--border`, `--input`                     | Dividers and chart grid (cards have no border)                              |
| `--sidebar-*`                             | Aside. `--sidebar-primary` is the workspace's "line" and the active station |
| `--field-background`, `--field-hover`     | Field fill, without border                                                  |
| `--surface-shadow`, `--overlay-shadow`    | Elevation: shadow in light; 1 px top highlight and shadow in dark           |
| `--brand`                                 | The mark's emerald; the same in every theme                                 |
| `--income`, `--expense`, `--balance`      | Money: turquoise income, coral expense, ink balance                         |
| `--category-*`                            | The 12 category colors (the keys are stored in the database)                |
| `--chart-1…5`                             | Neutral series (score, comparisons without meaning)                         |
| `--radius`                                | 0.5rem (Tailwind's radius scale)                                            |

In Tailwind: `bg-card`, `bg-popover`, `bg-highlight`, `bg-subtle`,
`text-muted-foreground`, `bg-field`, `outline-ring`… `bg-accent` and
`text-muted` don't exist: hover is `bg-highlight` and muted text,
`text-muted-foreground`.

- **Primary per workspace:** `WorkspaceThemeRoot` + `getWorkspaceTheme()`
  set `data-workspace` on the dashboard container and `globals.css` changes
  `--primary`, `--ring` and `--sidebar-primary` with `:has()`. A color is
  never passed through props. Base UI overlays mount in that container
  (`PortalContainerProvider`) to inherit it.
- **Colored buttons with white text:** the `--primary` fill is the 700
  shade (emerald-700 in Personal, orange-700 in Empresa) in light and dark,
  the first one that passes AA with white; hover darkens it. In dark, focus
  and the aside's line use the bright shade.
- **Color blindness:** income (turquoise) and expense (coral) are separated
  on the blue–yellow axis, the one red-green vision keeps (ΔE ≥ 8 simulated
  with deuteranopia and protanopia); balance goes in ink. They also carry a
  sign and an icon, and `Amount` reads them in words. With `signed`,
  `Amount` shows the sign on positives too ("+ $ 50.000") and reads it as
  "más" or "menos" (a debt's history and a goal's contributions). Every
  visible amount goes through `Amount`, so it respects "Ocultar cifras"
  (hide figures).
- **Typography:** Atkinson Hyperlegible Next (OFL), made for low vision,
  local with `next/font/local` in `app/layout.tsx` (`--font-sans`). Amounts,
  KPIs, tables and axes with `tabular-nums` (the font has `tnum`). Exported
  PDFs use the same font.

### shadcn migration closed (SPEC 51 to 53)

The whole app uses shadcn on Base UI. SPEC 53 removed the previous component
library with its dependencies, the token bridge and the portal bridge (the
details are in `CHANGELOG.md`). Overlays (Dialog, AlertDialog, Sheet, Drawer,
Popover, Select, Combobox, menus) are Base UI, mount in the workspace's
container (`PortalContainerProvider`) and modals trap focus and close with
Escape. Toasts are sonner: the `Toaster` lives in the dashboard layout and in
`app/account-deleted/layout.tsx`.

## Contrast

Pairs calculated with the tokens in `src/styles/globals.css` (WCAG 2.x,
OKLCH → sRGB, SPEC 51). Minimums: 4.5:1 text, 3:1 graphics and focus.

| Pair                                                      | Light | Dark  |
| --------------------------------------------------------- | ----- | ----- |
| `foreground` / `background`                               | 16.19 | 18.15 |
| `foreground` / `card`                                     | 17.91 | 16.42 |
| `muted-foreground` / `card`                               | 6.26  | 7.77  |
| `muted-foreground` / `popover`                            | 6.26  | 7.04  |
| `muted-foreground` / `highlight`                          | 5.09  | 6.12  |
| `muted-foreground` / `background`                         | 5.65  | 8.59  |
| `muted-foreground` / `field-background`                   | 5.38  | 6.12  |
| `muted-foreground` / `subtle`                             | 5.49  | 6.94  |
| `foreground` / `field-background`                         | 15.39 | 12.94 |
| `income` / `card`                                         | 5.58  | 9.42  |
| `income` / `background`                                   | 5.04  | 10.41 |
| `income` / `highlight`                                    | 4.54  | 7.42  |
| `expense` / `card`                                        | 5.85  | 6.96  |
| `expense` / `background`                                  | 5.28  | 7.69  |
| `expense` / `highlight`                                   | 4.76  | 5.48  |
| `destructive` / `card`                                    | 5.86  | 6.18  |
| `*-soft-foreground` / `*-soft` (minimum of the three)     | 6.38  | 6.09  |
| white / Personal `primary`                                | 5.22  | 5.22  |
| white / Empresa `primary`                                 | 5.08  | 5.08  |
| `primary-foreground` / neutral `primary`                  | 17.16 | 17.24 |
| `ring` / Personal `background`                            | 4.85  | 9.83  |
| `ring` / Empresa `background`                             | 4.73  | 8.46  |
| `ring` / Personal `popover`                               | 5.37  | 8.05  |
| `ring` / Empresa `popover`                                | 5.23  | 6.93  |
| `ring` / neutral `background`                             | 16.19 | 18.15 |
| aside line (`sidebar-primary`) / `background` P.          | 4.85  | 9.83  |
| aside line (`sidebar-primary`) / `background` E.          | 4.73  | 8.46  |
| `--category-*` / `card` and `background` (minimum)        | 3.31  | 5.67  |
| `--chart-*` / `card` (minimum)                            | 3.36  | 3.68  |
| `foreground` / applied filter P. (primary 14 % on `card`) | 14.72 | 14.69 |
| `foreground` / applied filter E. (primary 14 % on `card`) | 14.79 | 14.61 |
| `muted-foreground` / applied filter P.                    | 5.14  | 6.95  |
| `muted-foreground` / applied filter E.                    | 5.17  | 6.92  |
| `foreground` / chosen option P. (primary 10 % on `card`)  | 15.56 | 15.17 |
| `foreground` / chosen option E. (primary 10 % on `card`)  | 15.39 | 15.43 |
| `muted-foreground` / chosen option P.                     | 5.44  | 7.18  |
| `muted-foreground` / chosen option E.                     | 5.38  | 7.30  |
| chosen option ring (`primary`) / `card` P.                | 5.37  | 3.34  |
| chosen option ring (`primary`) / `card` E.                | 5.23  | 3.42  |

Charts never rely on color alone: they carry a legend, a fixed series order
and the amount in the tooltip and in the `sr-only` table.

`--primary` (the workspace's 700 shade) is a fill: with white text it passes
AA, but as text or outline on dark surfaces it doesn't (≈ 2.4:1). For text or
outlines in the workspace's color, `--ring` is used (for example "+ Crear …"
in selects, a category's chosen icon and the drag preview), which passes AA
in light and dark (`ring` / `popover`).

The audits below (SPEC 23) are of the previous palette and stay as history.

### Light mode audit (SPEC 23, step 1)

Code review (no browser) of `globals.css`, `surface.ts`, `StatCard`,
`ChartCard` and their use in Summary, Movements, Accounts and Budgets.
Impeccable's detector found no broken rules, but it only ran by regex. It's
resolved in steps 2 and 3 of the spec.

| Priority | Finding                                                                                                                                                                                                                                                     | Where                                                                                                                                                                                              |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1       | The card/background separation is weak: `--background` 0.975 vs `--surface` 1 (ΔL 0.025). The shadow came from the library of the time (`#0000000a/0f`, pure black, 3 thin layers) and gives no ambient elevation; light looks flat.                        | `globals.css` (`--surface-shadow` undefined), `surface.ts`, `Card`                                                                                                                                 |
| P1       | Each surface defines its own shadow (`shadow-(--surface-shadow)`, `shadow-lg`, `shadow-xl shadow-black/5`, `shadow-overlay`). Without an elevation scale, shadows pile up on nested cards.                                                                  | `surface.ts`, `transactions-table.tsx` (drag overlay), `chart-tooltip.tsx`                                                                                                                         |
| P2       | Tailwind's raw palette (`emerald-50`, `amber-100`, `rose-100`…) in notices and chips, against the "states with `tone.ts`" rule. They're blocks of fill color that muddy light mode and don't change with the workspace.                                     | `features/debts/components/{debt-card,receivable-card}.tsx`, `features/goals/components/{goal-card,goal-summary}.tsx`, `categories/constants.ts`, `app/dashboard/business/[id]/cash-flow/page.tsx` |
| P2       | `--chart-1…5` in light are slate-600…900: almost no luminance difference between 3, 4 and 5; neutral series can't be told apart.                                                                                                                            | `globals.css`                                                                                                                                                                                      |
| P2       | Grid and dividers: `--border` 0.912 and `--separator` 0.93 on white give ≈ 1.2:1. It's decorative, but the grid gets lost; the spec asks for 3:1 for graphic marks.                                                                                         | `globals.css`, `chart-style.ts`                                                                                                                                                                    |
| P2       | The Personal/Empresa primary in light (`accent`/`background` 3.41 and 3.34) only passes for focus. As text or link it doesn't reach 4.5:1; it must be confirmed that `accent-soft-foreground` (70/30 mix with the foreground) covers it where text is used. | `globals.css`, uses of `text-accent`                                                                                                                                                               |
| P3       | The landing (`hero-visual`, `score-visual`) uses `border` and `shadow-xl shadow-black/5`. Out of this spec's scope.                                                                                                                                         | `features/landing/components/`                                                                                                                                                                     |

Resolved in SPEC 23: both P1s (`#f1f2f5` background and the
`--surface-shadow` / `--overlay-shadow` shadow scale, applied to
`SURFACE_NOTE`, empty states, archived accounts and the drag overlay) and the
chart series. The grid stays decorative (≈ 1.5:1). Pending: Tailwind's raw
colors (P2) and the landing (P3).

No P0. What already works and is kept: borderless cards, tokens with their
own names, `Amount` and `tabular-nums` on figures, legends and `sr-only`
tables in charts, states through `tone.ts` in `StatCard`.

### Dark mode audit (SPEC 23, step 10)

Code review of the `.dark` tokens in `globals.css` (no browser), with
contrast ratios calculated on the current values. Every text pair passes AA;
the findings are about depth and elevation. They're resolved in steps 11 and
12 of the spec.

| Priority | Finding                                                                                                                                                                                                                                                               | Where                                                   |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| P1       | No elevation: dark `--surface-shadow` and `--overlay-shadow` are `transparent` / `1px #ffffff4d`. Menus, popovers and tooltips on a card sit at 1.05:1 (`overlay` 0.23 vs `surface` 0.21) and only dialogs lean on the dimmed background. Light already has a shadow. | `globals.css` (`.dark`), `chart-tooltip.tsx`, `Popover` |
| P1       | Little background/card separation: 1.12:1 (`background` 0.145 vs `surface` 0.21), with no highlight or shadow to help. Next to light, which has a two-layer shadow, dark looks flat.                                                                                  | `globals.css`, `Card`, `surface.ts`                     |
| P2       | Inconsistent hue: the background is pure neutral (chroma 0) and surfaces carry a violet tint (chroma 0.006, hue 286). A "dirty" gray between the two; for a deeper (OLED) look it's better to unify them.                                                             | `globals.css` (`--background` vs `--surface*`)          |
| P2       | Weak nested levels: `surface-secondary` 1.09:1 and `surface-tertiary` 1.19:1 on `surface`; hovered rows, chips and fields inside cards are barely distinguishable. `--separator` gives 1.11:1.                                                                        | `globals.css`, `CARD_ROW`, `Table`                      |
| P2       | Very vivid primary on black: emerald-500 and orange-500 give 8.03:1 and 6.84:1 against the background; on buttons and large fills they vibrate more than in light. Chroma/luminance can be lowered while keeping AA with the dark text (7.19 and 6.13).               | `globals.css` (`.dark :has(> [data-workspace])`)        |
| P2       | 24 uses of `dark:` with Tailwind's raw palette (`dark:bg-emerald-950`, `dark:text-amber-300`…) in notices and chips: they don't follow the new tokens. It's the same P2 as light's raw colors.                                                                        | `features/{debts,goals,categories}`, cash-flow          |
| P3       | Fields: `--field-background` 0.30 on a card gives 1.30:1; it works by fill, but it's lighter than the modal (0.23) by 1.24:1. Review after changing surfaces.                                                                                                         | `globals.css`                                           |

Resolved in SPEC 23 (steps 11 and 12): both P1s (`#07080a` background,
single-hue surfaces and more separated levels, `--surface-shadow` and
`--overlay-shadow` with a 1 px top highlight and a diffuse shadow), the
inconsistent hue, the nested levels, the less saturated primary (emerald
`oklch(70% .15 162.5)`, orange `oklch(72% .18 48)`) and the fields (0.32).
Pending: the `dark:` uses with the raw palette (P2), shared with light.
`SITE.seo.themeColor` was aligned with the new backgrounds.

No P0. What already works and is kept: AA on all text (`foreground`
18.96:1, `muted` 6.74:1 on the card, money ≥ 5.03:1), a chart series with
stepped luminance (minimum 3.72:1), primary with white text on the 700 shade
(≥ 5.08:1) and borderless cards.

## Our own components

All in `src/components/`, on top of the shadcn (Base UI) primitives in
`ui/`.

### Dashboard shell (`src/components/dashboard/`)

| Piece                                                                                                                | What it does                                                                                                                                                                                                                                                                                                                                                                                            |
| -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `shell/app-sidebar.tsx`, `sidebar/`                                                                                  | Aside: logo → Personal/Empresa tabs → navigation by groups and adjustable width (SPEC 31); at the bottom only the account menu (`user-menu.tsx`, with Help and theme inside, SPEC 40)                                                                                                                                                                                                                   |
| `shell/dashboard-title.tsx`                                                                                          | The page's single `<h1>`, in the header. A greeting by Bogotá time on the Personal Summary                                                                                                                                                                                                                                                                                                              |
| `quick-actions/quick-actions.tsx`, `quick-actions/quick-actions-menu.tsx`, `quick-actions/quick-actions-context.tsx` | Header shortcuts: "Registrar movimiento" (Salida, Entrada, Traspaso, Gasto fijo, Deuda, Me deben and Meta tabs, SPEC 41 and 47) + "Más" (contribution, payment, import, Categorías and Verificar) in Personal; "Registrar movimiento" + "Más" (Categorías and Verificar) in Empresa                                                                                                                     |
| `data/stat-card.tsx`                                                                                                 | KPI: label, value and change badge colored by meaning (`trend`); accessible `<dl>`                                                                                                                                                                                                                                                                                                                      |
| `data/card-heading.tsx`                                                                                              | Card heading: `<h2>`, optional (i) help and a discreet link with a chevron; `control` for the month switcher                                                                                                                                                                                                                                                                                            |
| `feedback/help-hint.tsx`                                                                                             | (i) icon with a `Popover`; the texts live in `src/config/help.ts` (`HELP`)                                                                                                                                                                                                                                                                                                                              |
| `feedback/empty-state.tsx`                                                                                           | `EmptyState` (page): icon, what's missing, what to do and the action. `CardEmpty` (inside a card)                                                                                                                                                                                                                                                                                                       |
| `card-skeleton.tsx`                                                                                                  | Generic placeholder being retired (SPEC 51): new code uses each component's `…Skeleton`                                                                                                                                                                                                                                                                                                                 |
| `feedback/tone.ts`                                                                                                   | State classes (chips, bars, text) from tokens                                                                                                                                                                                                                                                                                                                                                           |
| `data/month-switcher.tsx`, `data/month-nav.tsx`                                                                      | `MonthSwitcher` (SPEC 40): the dashboard's single `‹ month ›` pill, 44 px tall, `on="page"` or `on="card"`, and its skeleton. `MonthNav` (SPEC 37) wires it to `?month=YYYY-MM` with `router.replace` without moving the scroll; `prev` / `next` set to `null` disable the arrow. Used by Movements, Budgets, Recurring expenses and Recurring incomes                                                  |
| `overlays/detail-sheet.tsx`                                                                                          | `DetailSheet`, `DetailSection`, `DetailStats` and `DetailSheetSkeleton` (SPEC 40): the base of the five side detail panels                                                                                                                                                                                                                                                                              |
| `data/row-actions.tsx`, `overlays/delete-dialog.tsx`, `data/scroll-table.tsx`                                        | Row actions (menu on desktop, buttons on mobile), controlled delete confirmation and a table container with horizontal scroll and a fixed actions column (SPEC 20)                                                                                                                                                                                                                                      |
| `data/surface.ts`                                                                                                    | Borderless surface classes: `SURFACE_LIST`/`SURFACE_ROW` (list on the background), `CARD_LIST`/`CARD_ROW` (list inside a `Card`), `SURFACE_ITEM` (a grid card) and `SURFACE_NOTE`. Never `rounded-xl border` or `border-dashed`. Also `CONTROL_SURFACE` and `CONTROL_BUTTON` (toolbar controls, see Mobile). `SURFACE_ITEM_CLICKABLE`, `CARD_LINK` and `CARD_OVER_LINK`: fully clickable card (SPEC 25) |

### shadcn primitives (`src/components/ui/`, SPEC 51)

shadcn with **Base UI** primitives and the **Maia** style (`components.json`,
`style: "base-maia"`). The code is ours: it's customized in the file, not
wrapped. They're added with `pnpm exec shadcn add <name>`; afterwards
`from "cn"` is rewritten to `@/libs/cn` and `accent`/`muted` to
`highlight`/`subtle`.

Installed: `button`, `input`, `textarea`, `label`, `field`, `select`,
`combobox`, `input-group`, `checkbox`, `switch`, `radio-group`, `toggle`,
`toggle-group`, `tabs`, `dialog`, `alert-dialog`, `sheet`, `drawer` (Base
UI's, without vaul), `popover`, `tooltip`, `dropdown-menu`, `context-menu`,
`command` (cmdk), `calendar` (react-day-picker, Spanish by default),
`skeleton` (+ `LoadingRegion`), `badge`, `avatar`, `separator`,
`scroll-area`, `table`, `kbd` and `sonner` (+ `toast` with errors in
`role="alert"`). Plus `portal-container.tsx`: overlays mount in the
workspace's container to inherit the primary.

Primitive rules:

- **44 × 44 px** touch target at every size: 44 px buttons and fields;
  whatever is drawn smaller (checkboxes, switches, icons, `sm`) carries the
  `touch-hitbox` utility, an invisible `::before` that reaches 44 px.
- **Focus:** a 2 px outline in `--ring` with 2 px of offset
  (`focus-visible:outline-2 outline-offset-2 outline-ring`), never removed.
- **Fields:** `bg-field` fill, without border; an error sets the
  `--destructive` border and `FieldError` goes with `role="alert"`.
- **Overlays:** `bg-popover` with `--overlay-shadow`, without border; the
  backdrop at 55 %, without blur. Titles at 20 px semibold.
- **Reduced motion:** everything with `data-slot` stops animating with
  `prefers-reduced-motion: reduce` (rule at the end of `globals.css`).

### Skeletons (SPEC 51 §6)

Every component that loads data exports its skeleton **in the same file**
and with the **same container** (same rows, columns, heights and radii);
only the content changes to `Skeleton` blocks. Today: `StatCardSkeleton`,
`ChartCardSkeleton`, `ScrollTableSkeleton`, `DetailSheetSkeleton`,
`MonthSwitcherSkeleton`, `AppSidebarSkeleton`, `DashboardHeaderSkeleton`,
`DashboardTitleSkeleton`, `QuickActionsSkeleton` and `CardHeadingSkeleton`.
SPEC 52a adds those of Summary (`ScoreSummaryCardSkeleton`,
`AccountsCardSkeleton`, `UpcomingPaymentsCardSkeleton`,
`BudgetsAtRiskCardSkeleton`, `GoalsCardSkeleton`, `DebtsCardSkeleton`,
`RecentTransactionsSkeleton`, composed in `SummarySkeleton`), Movements
(`TransactionsFiltersSkeleton`, `TransactionsTotalsSkeleton`,
`TransactionsTableSkeleton`, `WorkspaceNoTransactionsSkeleton`,
`VerifyRowSkeleton`, in `TransactionsScreenSkeleton`) and Accounts
(`AccountCardSkeleton`, `AccountsGridSkeleton`, `AccountsScreenSkeleton`).
Summary, Movements and Accounts have their `loading.tsx`. SPEC 53 adds those
of Empresa (`BusinessSummaryCardsSkeleton` and `BusinessSummarySkeleton`,
`CashFlowTableSkeleton`, `AccountBalancesListSkeleton` and
`CashFlowScreenSkeleton`, `BusinessSettingsSkeleton`, `EmptyStateSkeleton`)
and of Account (`AccountSectionSkeleton`, `AccountFieldSkeleton`,
`ConnectionsListSkeleton`, `OperationsListSkeleton` and those in
`account-screen-skeletons.tsx`). Every Empresa and Account route has its
`loading.tsx`.

- Streaming: one `Suspense` per card and one `loading.tsx` per route that
  composes that screen's skeletons. `app/dashboard/loading.tsx` is the
  generic one.
- The loading region goes in `LoadingRegion` (`aria-busy="true"` and
  "Cargando…" for screen readers only); the blocks go with `aria-hidden`.

### Lazy loading (SPEC 56b)

What isn't used on entry doesn't travel in the route's initial JS: charts,
the ⌘K palette, dialog forms, the Categories body, the calendar and
Movements' drag and drop. It's downloaded on open or when hovering its
trigger.

- **`lazyWithPreload`** (`src/libs/lazy-with-preload.ts`) returns
  `{ Component, preload }`: a single download shared by the preload and the
  first render; if it fails, it's forgotten and the next attempt requests it
  again. `Component` goes inside a `Suspense`.
- **Preload** on the trigger's `onPointerEnter` and `onFocus` (on touch,
  `pointerenter` arrives on tap, before the click). `FormDialog` does it with
  `onTriggerIntent`; quick actions, with `preload(key)` from
  `useQuickActions()` (`quick-actions-context.tsx`), which preloads the
  form's chunk and, in Personal, its data (SPEC 57).
- **While it arrives** its skeleton shows with the real measurements, or the
  closed shape. A deferred dialog keeps its real title and description and
  only defers the form (`FormDialogBodySkeleton`): the trigger, the title and
  the animation don't change, and all its uses inherit it.
- **Charts:** each one is imported from its sibling `…-lazy.tsx`
  (`IncomeExpenseChartLazy`, `TopCategoriesChartLazy`,
  `CategoryDonutChartLazy`, `CashFlowChartLazy`, `ScoreHistoryChartLazy`)
  with `lazy()` + `Suspense` instead of `next/dynamic`: the placeholder
  (`ChartSkeleton`) takes its size from the chart's props, which
  `next/dynamic`'s `loading` doesn't receive. With server rendering (no
  `ssr: false`): the chart arrives painted in the HTML and the placeholder
  only shows on a client navigation if the chunk hasn't arrived. The skeleton
  and the shared measurements (`chart-sizes.ts`) live outside the chart's
  module: importing them from there would bring Recharts back.
- **⌘K palette:** the shortcut is registered from the start
  (`CommandPaletteProvider`); the dialog (`CommandPaletteLazy`) mounts the
  first time it opens and stays mounted to animate the close.
- **Movements drag and drop:** `@dnd-kit` arrives with
  `requestIdleCallback` (`setTimeout` as fallback). Until then the handle
  looks the same but is `disabled`. The provider and the `useSortable`s live
  next to the table (`transactions-table-dnd.tsx`) and hook each row's
  `<tr>` and handle by ref: when it arrives, no row remounts or loses focus.
- To know whether something left the initial chunk: `pnpm next analyze`
  (method in [`performance.md`](performance.md)).

### Mount only what's visible (SPEC 57)

- **Sheet with a deferred body.** Debt, Goal, Recurring expense, Recurring
  income and Categories follow the same pattern:
  - **Header** (`…-sheet.tsx`): passes the title, status and figure to
    `DetailSheet`, and keeps the state that survives closing. That state is
    the already loaded history, "Ver más", the installment being charged,
    "Reactivar" in progress and the edit, delete and pay or receive dialogs.
    The dialogs stay in the header because deleting closes the Sheet while
    its dialog is still animating.
  - **Body** (`…-sheet-body.tsx`): paints summary, action, history, details
    and footer in `DetailSheet`'s order, with the same boxes
    (`flex flex-col gap-2` for the action and the footer's top border).
  - **Loading:** the body uses `lazyWithPreload`, with `DetailSheetSkeleton`
    while it arrives. It exports `preload…Sheet`, which the card or the row
    puts on `onPointerEnter` / `onFocus`.
  - **Panel that fetches data on open** (Recurring expense, Recurring
    income): the body goes in the `details` slot, which `DetailSheet` also
    paints with `loading`. The body skips summary and history while loading,
    and the `Suspense` fallback is `null` if `DetailSheet` already shows its
    skeleton.
- **Dialogs on open.** A controlled dialog that isn't open on entry mounts
  with `useOpenedOnce(open)` (`src/hooks/use-opened-once.ts`): the first time
  it opens, and from then on it stays mounted. Quick actions (Aporte, Pago,
  Categorías and Verificar), the shortcuts sheet and each Movements row's
  actions (edit, duplicate and delete) use it that way.
- **What belongs to one screen.** `useViewport()`
  (`shell/viewport-context.tsx`) gives `mobile`, `desktop` or `unknown`, and
  `mountsOn(viewport, "mobile" | "desktop")` says whether a variant mounts.
  - **Who uses it:** the aside (column on desktop, Drawer on phones),
    `MobileShell` (bottom bar and quick actions sheet) and `RowActions` (⋯
    menu or inline buttons). CSS still hides the variant that doesn't apply,
    so there's no layout shift.
  - **Where it comes from:** on hydration, from the `tesoro-viewport`
    cookie, which the layout reads. Without a cookie, on the first visit,
    both mount until the screen crosses 768 px; the cookie is saved with the
    real size.
  - **What not to do:** decide the layout with an effect, because it would
    paint one variant and swap it for the other.

### Quick menus (SPEC 51 §5)

- **A single list of actions:** `quick-actions-context.tsx` defines the
  active workspace's actions (record: movement, transfer, pay a debt,
  contribute to a goal, collect a receivable; tools: import, categories,
  verify, theme, hide figures), mounts their dialogs once and runs them with
  `run(key)`. The header button ("Registrar movimiento" + "Más"), the mobile
  sheet and the palette's Actions group read it.
- **Command palette** (`command/`): ⌘K / Ctrl+K, the header trigger
  ("Buscar o ejecutar") or the mobile sheet. Groups: Actions, "Tus datos"
  (the workspace's accounts, debts and goals, with `loadCommandEntities`,
  loaded on first open) and "Ir a" (the workspace's and Account's screens). A
  debt or goal opens its panel with `?detalle=<id>` (`useDetailFromUrl`).
- **Shortcuts** (`shortcuts/`, `src/config/shortcuts.ts`): N new movement,
  T transfer, ? shortcuts sheet and G + letter (the letter lives in the
  `shortcut` field of `SITE.navigation`). They don't fire in fields or with a
  dialog, panel or menu open. They're turned off in Cuenta → Preferencias
  (`tesoro-shortcuts` cookie); ⌘K / Ctrl+K stays active.
- **Row context menu:** `RowContextMenu` (in `row-actions.tsx`) receives
  the same list as `RowActions` and shows it on right click or a 500 ms long
  press. Each screen wraps its rows when migrated.

### "Signage" aside (SPEC 51)

Each aside group is a vertical line in the workspace's color
(`--sidebar-primary`) and each screen a station: a circle with its G
shortcut letter (or its icon if it has none). The active station is filled
and its row sits on the card. 44 px rows. The Personal / Empresa switcher is
a two-link navigation (`aria-current`).

### Field help (SPEC 47)

Every form field with a visible label explains what to type with a (?) icon
to the right of the label. It's different from `HelpHint`: the (i) explains
a concept with a click; the (?) says what to put in a field.

| Piece                                                 | What it does                                                                                                                                                                                                                                        |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FieldLabel` (`src/components/forms/field-label.tsx`) | `Label` + (?). `<FieldLabel help="debt.creditLimit">Cupo</FieldLabel>`. Without `help` it's a normal `Label`. `helpLabel` names the help when the label isn't plain text                                                                            |
| `FieldHelp` (same file)                               | The standalone (?), for what has no `Label`: the text of a `Switch` or `Checkbox`, titles in `<p>`, `<legend>` and tab groups without a label (it goes at the end of the row)                                                                       |
| `FIELD_HELP` (`src/config/help.ts`)                   | Help texts, one sentence in the "tú" form (Spanish). Key `"<form>.<field>"` or `"common.<field>"`; `FieldHelpKey` types the prop. Every key must be used: it's checked with `grep`. Minimums and formats are compared against the Zod schemas       |
| Shared fields                                         | `AccountSelectField`, `CategorySelectField`, `DatePickerField`, `TimePickerField`, `TextInputField`, `SelectField` and `SegmentedField` receive `help?: FieldHelpKey`. `PaymentAccountSection` receives `accountHelp` (`common.account` by default) |

- Since SPEC 52a it's a Base UI `Popover`, like `HelpHint`: it opens with a
  click, a tap or the keyboard (before it was a `Tooltip` that didn't open on
  tap).
- 24 px button (`size-6`, `touch-hitbox` up to 44 px) with `-my-1`: it
  doesn't change the field's height.
- `MessageCircleQuestionMark` icon (`size-3.5`) in `text-muted-foreground`
  (AA on `card` and `popover` in light and dark); `text-foreground` on hover.

### Form fields (SPEC 52a)

They live in `src/components/forms/` and are the base of the migrated forms.
They validate on the server: the error arrives through `error`, the field
carries `aria-invalid` and `aria-describedby` pointing to `FieldError`
(`role="alert"`).

| Piece                 | What it does                                                                                                                                                                     |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TextInputField`      | `FieldLabel` + `Input` + `FieldError` (+ `description`). Amounts use it with `inputMode="decimal"`; the text doesn't change and parsing belongs to the schema                    |
| `SelectField`         | Short Select without search (account `Tipo`, the Verificar filter). Each option accepts a `description` (supporting line in the list) and the field a `placeholder`              |
| `SegmentedField`      | 2 or 3 options as tabs (`ToggleGroup`) with label and error: Aporte/Retiro, Sube/Baja, debt type, recurring expense frequency                                                    |
| `amount-format.ts`    | `amountInput` and `rateInput`: the initial text of an amount ("1.500.000") or a rate ("28,5") in a field                                                                         |
| `CreatableSelect`     | Base UI Combobox: the button shows the option; the search box goes inside the list and ignores accents. "+ Crear …" always last, never left as the value                         |
| `AccountSelectField`  | Accounts `CreatableSelect` with an optional "Sin cuenta" and `AccountDialog` to create                                                                                           |
| `CategorySelectField` | Categories `CreatableSelect` with `CategoryDialog` to create (the new one stays selected)                                                                                        |
| `DatePickerField`     | Button with the date ("20 nov 2026") and a `Calendar` in a `Popover`: Monday first, month and year in selects, `minValue`/`maxValue` disable days. 44 px cells; at 320 px, 40 px |
| `TimePickerField`     | Native `<input type="time">` (12 or 24 h per the system) and "Quitar hora"                                                                                                       |
| `FormDialog`          | Dialog with title, description and the form; `bottomOnMobile` pins it to the bottom on phones. Always modal (focus trapped)                                                      |

The movement type uses a tab-shaped `ToggleGroup`. Card status chips are
`ToneBadge` (`src/components/dashboard/feedback/tone-badge.tsx`): `tone`
picks a tone from `tone.ts`; `className` is for the toneless cases (a budget
without a status).

### Vocabulary (SPEC 47)

The UI talks about **Entrada** and **Salida** (money in and money out) in
Personal and in Empresa (formerly Ingreso / Gasto and Venta / Costo o
gasto). The data is still `income` and `expense`. **Gasto fijo** and
**Ingreso fijo**, a debt's **Pago** and **Abono** types, "Pago de tarjeta",
"Día de pago" and the texts for paying a recurring expense are kept. Generic
buttons say **Registrar movimiento** and their toast **Movimiento
registrado**. Full glossary in
`specs/47-entry-exit-vocabulary-and-field-help.md`.

### Charts (`src/components/charts/`)

| Piece                 | What it does                                                                                  |
| --------------------- | --------------------------------------------------------------------------------------------- |
| `chart-card.tsx`      | `ChartCard`: title, legend and selector on the right, main figure below and the chart         |
| `chart-container.tsx` | Tokens on grid, ticks and cursor; visible focus on the surface; `--color-<series>` per series |
| `chart-style.ts`      | Shared props: `GRID_PROPS`, `AXIS_PROPS`, `BAR_PROPS`, `LINE_PROPS`, `ANIMATION_PROPS`…       |
| `chart-format.ts`     | Abbreviated amounts in es-CO for axes: `$ 1,2 M`, `$ 350 k`                                   |
| `chart-tooltip.tsx`   | Tooltip on `--overlay` with the series name and the full amount (`valueFormatter`)            |
| `chart-legend.tsx`    | Legend inside Recharts (dot + text), for charts without `ChartCard`                           |

Rules for every chart:

- horizontal, dotted grid only; axes without a line; bars with a 4 px top
  radius; smooth 2 px lines without dots except on hover;
- colors from tokens; money with `--income`, `--expense`, `--balance` in
  that fixed order;
- `title` on the Recharts chart (the name of the focusable surface) and the
  `sr-only` table (`ChartDataTable`) with the data;
- a 400 ms entrance with `isAnimationActive: "auto"`, which Recharts turns
  off with reduced motion;
- functions that call server components don't go in `"use client"` files
  (that's why `incomeExpenseLegend` lives in
  `src/features/reports/series.ts`).

### Date, time and order in Movements (SPEC 19)

| Piece                                                  | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `forms/time-picker-field.tsx` (`TimePickerField`)      | `DatePickerField`'s sibling: native `<input type="time">`. It works with `HH:MM` or `""` (no time), the "Hora (opcional)" label and a 44 px button to clear it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `libs/format.ts` (`formatTime`)                        | `2:30 p. m.` in es-CO with a non-breaking space. Shown only if the event has a time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `transactions-table-sortable-row.tsx` (`SortableRow`)  | A narrow column left of Fecha with only the drag handle (`GripVertical`, faint `text-muted-foreground/50`; 44 px tall on touch). Each row is a dnd-kit `useSortable` (`@dnd-kit/react`) with the handle as `handleRef`, inside a `DragDropProvider`; it drags with mouse, finger (holding the handle) and keyboard. A `DragOverlay` (a `bg-popover` card with a `ring-ring` ring) follows the pointer and the original row stays as a gap (`bg-primary/15 opacity-50`); rows of the same day are highlighted (`bg-primary/10`) and the rest drop to `opacity-40`. dnd-kit's default feedback mode isn't used with `<tr>`. No arrows or other order buttons. It only exists with write permission and no search; a single-row day shows no handle |
| `dashboard/data/sortable-list.tsx` (`useSortableList`) | The same drag as Movements for `<li>` lists in the side panels (SPEC 45): debt history, goal contributions, recurring income receipts and categories. `SortableListItem` passes the handle to the row to place wherever it goes; the group (day or type) limits where it can drop. Optimistic order that rolls back with a toast if the action fails                                                                                                                                                                                                                                                                                                                                                                                             |
| `verify-movements-dialog.tsx`, `verify-row.tsx`        | Read-only "Verificar" modal (full screen on mobile). Two-line row with an `--income` / `--expense` / neutral arrow and accessible text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

Rules:

- The time field sits on the same row as the date from 768 px (`md:`) and
  below on mobile; the amount takes its own row.
- Verificar's arrow is never the only carrier of meaning: each row carries
  `sr-only` text ("Ingreso", "Gasto", "Traspaso", "Ajuste"…) and the signed
  amount.
- Manual order moves instantly with `useOptimistic` and goes back to its
  place with a toast if the action fails.

### Reconcile balance (SPEC 21 and 48)

| Piece                                      | What it does                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `accounts/components/reconcile-dialog.tsx` | `ReconcileDialog`: "Saldo en tu banco", `DatePickerField` (not in the future), a panel with the calculated balance and difference (`TONE_TEXT_CLASSES`: `success` if > 0, `danger` if < 0, neutral at 0) and the `reconciliation` `HelpHint`. Centered modal on desktop and bottom sheet (`placement="bottom"`) on mobile |
| `accounts/components/account-card.tsx`     | **Cuadrar saldo** button (`Scale`) and, only on `wallet` / `bank` with a balance < 0, a `TONE_BADGE_CLASSES.danger` notice with its own **Cuadrar saldo** button                                                                                                                                                          |

Rules:

- The dialog's amounts carry cents (`formatCurrency(amount, currency, 2)`),
  because the difference matters to the cent; the rest of the app hides them
  in COP.
- "La cuenta ya cuadra" and "Probablemente faltan movimientos por registrar"
  are `role="status"`; the second doesn't block the button. The figures
  panel is `aria-live="polite"`.
- The dialog's and the notice's buttons are 44 px on mobile
  (`max-md:h-11`).

### Hide figures and the Account aside (SPEC 22)

| Piece                                             | What it does                                                                                                                                                                        |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dashboard/hide-amounts/hide-amounts-context.tsx` | `HideAmountsProvider` (initial state from the server + `useOptimistic`), `useHideAmounts()` → `{ hidden, toggle }` and `useFormatAmount()` → `money()` for SVG, tooltips and tables |
| `dashboard/data/amount.tsx`                       | `<Amount value currency />`: the single formatting point for balances and totals. Hidden: `***` with `role="img"`, `aria-label="Monto oculto"` and the amount's width reserved      |
| `dashboard/hide-amounts/hide-amounts-toggle.tsx`  | The header's eye (`Eye` / `EyeOff`, `aria-pressed`, 44 px on mobile)                                                                                                                |
| `charts/chart-format.ts` → `formatChartAmount`    | Abbreviated axis or mask                                                                                                                                                            |
| `account/components/account-nav.tsx`              | Account's inner aside: vertical list on desktop, horizontal with scroll on mobile, `aria-current="page"`, 44 px                                                                     |

Rules:

- Every new balance or total is shown with `<Amount />` (or `money()` if
  it's SVG or `sr-only` text), never with `formatCurrency` directly.
  Movements rows and forms do use the real value.
- The layout reads `profiles.hide_amounts` inside a `Suspense`; while it
  loads it shows the header and an empty `<main>`, without numbers.

### Landing (SPEC 24)

- **No eyebrows or icons in boxes:** `SectionHeading` only carries a title
  and a description. No grids of identical cards, halos or fill gradients
  (`DESIGN.md`, "Lone Title" and "No Halo" rules).
- **Videos** (`demo-player.tsx`, `feature-clip.tsx`): a light container in
  both themes (the video brings its own light desktop), `preload="none"` and
  a poster. The demo never autoplays; clips play muted in a loop only while
  on screen (`IntersectionObserver`), and with reduced motion or data saver
  they stay on the poster without downloading the video.
- **Feature tour** (`feature-tour.tsx`): tabs with `role="tab"`, arrows,
  Home and End, and a large clip of at least 560 px.
- **Score** (`score-section.tsx`, `score-visual.tsx`, `score-bands.ts`):
  state colors from `tone.ts`; the factor bar uses a single `--income` tone
  with opacity mixes.
- **Hero** (SPEC 40): see
  [Hero, landing background…](#hero-landing-background-month-switcher-panels-and-account-menu-spec-40).
  The 3D scene and Three.js were removed.
- **Header** (`site-header.tsx`, `site-header-shell.tsx`,
  `github-stars.tsx`): pill navigation, GitHub with stars (server, cached),
  a 44 px theme toggle and session buttons with an arrow.

### More menu, creatable selects and clickable cards (SPEC 25)

- **More menu** (`quick-actions-menu.tsx`): on every page of a workspace.
  Personal: Aporte a meta, Movimiento de deuda, Importar, **Categorías** and
  **Verificar movimientos**. Empresa: only Categorías and Verificar. Both
  open `CategoriesSheet` and `VerifyMovementsDialog` over the current page,
  without navigating, and don't depend on there being movements. On phones
  they're at the end of the quick actions sheet (`quick-sheet.tsx`), after a
  separator. Both components are controlled only (`open` / `onOpenChange`);
  they don't paint their own button.
- **Payment tabs** (`transaction-type-tabs.tsx` and
  `transaction-form-panels.tsx`): the dialog that "Registrar movimiento"
  opens in Personal (and **Movimiento rápido** on phones) has **Salida ·
  Entrada · Traspaso · Gasto fijo · Deuda · Me deben · Meta** (`paymentTabs`
  prop, SPEC 30 and 39; `initialPanel` opens on a tab, like **Más → Cobro de
  Me deben**). In Empresa: **Entrada · Salida · Traspaso**. Meta uses
  `GoalContributionPanel` (`ContributionDialog`'s form) and, without active
  goals, `PanelEmpty` with a link to Metas. The active tab is brought into
  view with `scrollIntoView`. Personal's Entrada tab starts with
  `IncomeSourceField` (the "Ingreso fijo" select,
  `src/features/recurring-incomes/components/`). Deuda (payments and
  advances) uses `DebtPaymentPanel` (`PaymentDialog`'s form), cards and
  loans only. Me deben uses `ReceivableCollectForm`, the same as the
  receivable's Sheet (`ReceivableCollectDialog`), and without active
  receivables `PanelEmpty` with a link to Me deben. Gasto fijo picks the
  occurrence (`OccurrenceSelect`) and shows the linked movement form. They
  don't appear in Empresa, when editing or when paying a specific
  occurrence. With the tabs, the dialog grows to `max-w-lg` and the selector
  scrolls horizontally on narrow widths, without a visible bar. Aporte a meta
  is also still in Más.
- **Creatable selects** (`src/components/forms/`): `CategorySelectField`
  and `AccountSelectField` end with **+ Crear categoría** / **+ Crear
  cuenta** (`CreateOption`). The option opens `CategoryDialog` or
  `AccountDialog` on top of the form (nested modal: Escape only closes the top
  one and focus returns to the select). On save, the new one stays selected
  and the rest of the form isn't touched; until the refreshed list arrives,
  it lives in the field's local state. The category inherits the form's
  type. The category and account forms stop `submit` propagation so they
  don't trigger the form below. Every Category or Account select in a form
  uses these fields; import adds the same option to its target selects (in
  addition to "Crear «valor»", which creates on import).
- **Clickable cards** (debts, Me deben and goals): the stretched link
  pattern. The `<li>` carries `SURFACE_ITEM_CLICKABLE` (`relative`,
  `bg-secondary` hover and a focus ring when the button is focused); the
  detail button carries `CARD_LINK` and `data-card-link`, and its `::after`
  covers the card. The ⋮ and the inner actions carry `CARD_OVER_LINK`
  (`relative z-10`) to sit on top. A single element opens the Sheet; Tab
  reaches the card and then the ⋮. No visual change except hover and cursor.

### Guided tutorials (SPEC 27)

| Piece                                           | What it does                                                                                                                                        |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/config/tutorials.ts`                       | Keys (`TUTORIAL_SECTIONS`), types, each section's name and route, and `getTutorialSection(pathname)`                                                |
| `src/config/tutorial-steps.ts`                  | The steps (`TUTORIALS`). They're downloaded together with driver.js, outside the initial JS (SPEC 57)                                               |
| `tutorials/components/tutorial-provider.tsx`    | `TutorialProvider` (progress from the server + `useOptimistic`), `markCompleted`, `reset`, `requestStart` ("Ver de nuevo")                          |
| `tutorials/use-tutorial.ts`                     | `useTutorial(section)` → `{ completed, start }`. Downloads the engine with `import()` once per session and closes the tour when leaving the section |
| `tutorials/engine/run-tour.ts`                  | Engine: filters steps by viewport and visible elements, Spanish texts, reduced motion and the workspace's primary                                   |
| `tutorials/engine/tour-theme.css`               | Popover theme with tokens (contrast measured in the file)                                                                                           |
| `tutorials/components/tutorial-auto-start.tsx`  | Automatic start in the layout: it begins after `load` and on idle (SPEC 57) and waits for overlays and skeletons                                    |
| `tutorials/components/tutorial-help-button.tsx` | The header's `?` button, next to the eye                                                                                                            |
| `tutorials/components/tutorials-settings.tsx`   | The Tutoriales card in Cuenta › Preferencias                                                                                                        |

**Adding a step:**

1. Put `data-tour="<section>-<element>"` on the element (CSS classes are
   never targeted). `ui/` components pass the attribute to the DOM.
   `ChartCard` and `ScrollTable` receive the `tour` prop.
2. Add the step in `TUTORIALS[section]` (`tutorial-steps.ts`) with `target`
   (without it, it's centered), and `title` and `description` in Spanish, in
   `PRODUCT.md`'s voice ("tú" form, short sentences).
3. If it only applies on desktop or mobile, `viewport: "desktop" | "mobile"`.

Rules:

- The engine highlights the **first visible element** with that
  `data-tour`. That's why the same anchor can go in a component's desktop and
  mobile versions (CSS hides the one that doesn't apply and, with the
  viewport cookie, only one mounts; SPEC 57), or in each row of a list: the
  first one is highlighted.
- A step without a visible element is skipped. Steps don't need to be
  conditioned on there being data.
- Shared anchors, outside the section prefix: `header-quick-add`,
  `header-more`, `header-amounts`, `header-help`, `header-menu`,
  `aside-workspaces`, `aside-sections`, `mobile-nav`, `mobile-quick-add`,
  `row-actions` (in `RowActions`), `import-button` (in `ImportButton`) and
  `budgets-recurring-tabs` (Recurring expenses and Budgets).
- Some anchors live in components that Empresa also uses (Reports, score,
  latest movements). There they do nothing while Empresa has no tutorials.
- When removing or renaming a `data-tour`, search for it in
  `tutorial-steps.ts`: the step doesn't fail, but it disappears from the
  tour.
- The popover mounts in `<body>`, outside the workspace's container:
  `run-tour.ts` copies `--accent`, `--accent-foreground` and `--focus` to it
  from `#contenido`.

### Grouped aside and adjustable width (SPEC 31)

`SITE.navigation.personal` and `.business` are groups (`{ label, items }`)
in order. The aside paints each group with its `SidebarGroupLabel` and a
`<ul>` with `aria-labelledby` (ids from `useId`), inside
`<nav aria-label="Secciones del espacio" data-tour="aside-sections">`.
Between groups there's only space (`gap-4`), no lines or borders. The bottom
bar, the header title and the landing use `flattenNav`'s flat list
(`nav.ts`).

| Workspace | Groups                                                                                                                                                                       |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Personal  | **Día a día** (Resumen, Movimientos) · **Tu plan** (Cuentas, Ingresos fijos, Gastos fijos, Presupuestos, Metas, Deudas) · **Entiende tu dinero** (Reportes, Recomendaciones) |
| Empresa   | **Día a día** (Resumen, Movimientos) · **Tu operación** (Cuentas, Ajustes) · **Entiende tu negocio** (Flujo de caja, Reportes, Recomendaciones)                              |

- **Tu plan** / **Tu operación** is where what Tesoro uses to calculate is
  defined; the other two groups are for looking things up. A new section
  goes into the group that fits that criterion.
- With a single business, its name goes above the groups. The skeleton
  paints one block per Personal group (title + 2, 6 and 2 rows).
- **Width (desktop only, `≥ 768 px`):** `SidebarResizeHandle`, on the right
  edge of the open column. Range and step in `sidebar/width.ts`
  (`SIDEBAR_WIDTH`: 240–360 px, 256 by default, 16 per key). Dragging
  changes the width live (no `width` transition, `setPointerCapture` and
  `user-select: none` on the body); double click goes back to 256; `←` / `→`
  subtract or add 16, `Home` / `End` go to the minimum and the maximum. It's
  `role="separator"` with `aria-valuenow`. Invisible at rest; hover and drag
  show a 2 px `bg-focus` line, focus a `ring-focus` ring (≥ 3:1).
- **Persistence:** the `tesoro-sidebar-width` cookie (`saveSidebarWidth`:
  integer px, `path=/`, one year, `SameSite=Lax`), written on release and
  after each key. `DashboardSidebar` reads it with `cookies()` and
  `parseSidebarWidth` (missing or non-numeric → 256, out of range → to the
  limit), so the first render comes out with the right width. Closing the
  aside doesn't lose the width. The mobile Drawer stays at `w-72`, without a
  handle.

### Export (SPEC 32 and 33)

- **Button:** `ExportButton` (`src/features/exports/components/`), in the
  header's quick actions, only on Personal's and a business's Reports.
  `variant="secondary"`, `Download` icon, `aria-label="Exportar"`; with text
  from 640 px and a 44 px icon only below that.
- **Dialog:** `ExportDialog`, a centered `Modal` (bottom sheet on mobile),
  `sm:max-w-md`.
  - Tabs **Excel (.xlsx)** | **CSV (.csv)** | **PDF (.pdf)**; Excel by
    default.
  - **Periodo** `Select` and, depending on the period, another `Select` with
    the value, or **Desde** / **Hasta** in two columns (one on mobile). 44 px
    controls.
  - With PDF, under the period: **Tamaño** `Select` (A4 | Carta) and
    **Orientación** (Vertical | Horizontal) and **Tema** (Color | Para
    imprimir) tabs with a `text-muted-foreground` line explaining the chosen
    theme. The tabs carry a visible label (`OptionTabs`,
    `aria-labelledby`).
  - Under the period, in `text-muted-foreground`, "Se crearán N hojas de
    mes" (Excel) or "Incluye N meses de detalle" (PDF). With PDF the cap is
    12 months: a longer range shows "El PDF admite hasta 12 meses. Usa Excel
    para periodos más largos." and doesn't call the server; with a history
    longer than 12 months, **Todo el historial** is disabled. Range errors in
    `text-danger` with `role="alert"`; the **Ocultar montos** notice in
    `text-warning`. The zone is `aria-live="polite"`.
  - **Descargar** says "Generando…" while waiting; when done it closes and
    shows the "Archivo descargado" toast. If it fails, an error toast and the
    dialog stays open.
- **Contrast** on `--overlay`:

  | Pair                  | Light | Dark |
  | --------------------- | ----- | ---- |
  | `muted` / `overlay`   | 5.97  | 6.20 |
  | `warning` / `overlay` | 5.03  | 8.90 |
  | `danger` / `overlay`  | 5.44  | 5.31 |

- **Workbook:** ARGB palette per workspace in
  `src/features/exports/workbook/theme.ts` (`workbookPalette`). The base
  colors copy the light tokens; if `--accent`, `--income`, `--expense` or
  `--muted` change, they're updated there. No gridlines (`finishSheet`);
  each table (`writeSection`) carries a `medium` border in the workspace's
  color on the outside and a gray `thin` one (`E3E7EC`) inside.

  | Pair                                | Personal | Empresa |
  | ----------------------------------- | -------- | ------- |
  | White / title band (`accent`)       | 5.36     | 5.22    |
  | `accentDark` / header (tint)        | 7.13     | 6.91    |
  | Dark text / total row (tint)        | 11.54    | 11.00   |
  | `income` / alternate row (`F6F8FA`) | 5.19     | 5.19    |
  | `expense` / alternate row           | 5.01     | 5.01    |

  In the total row the amounts go in dark text: green and red on their tint
  drop below 4.5:1.

- **PDF** (`src/features/exports/pdf/`): `theme.ts`
  (`pdfTheme(type, "color" | "ink")`) takes the colors from the workbook's
  `COLORS` and `workbookPalette`, plus `balance` and `chart1`–`chart5`
  (`--balance` and `--chart-*` in light); no section sets a color by hand.
  The Color theme's pairs are the workbook's (table above); the total row
  also goes in dark text. Print uses text ≥ `#4b5563` on white, without
  color fills, and charts in grays with outline and hatching.
  - Reusable sections in `sections/` (`pdfTable` for every table) and charts
    in `charts/` as pure functions that return an SVG (only `rect`, `path`,
    `line`, `circle`, `text` and `g`).
  - The font (Atkinson Hyperlegible Next since SPEC 51) and the logo go in
    base64 (`fonts-data.ts`, `brand-data.ts`), generated by
    `pnpm brand:assets` from `assets/fonts/` and `assets/brand/mark.svg`.

### Hero, landing background, month switcher, panels and account menu (SPEC 40)

- **`site` scope:** the `app/(public)/` layout sets `data-surface="site"`
  and `globals.css` lifts it to `:root` with `:has()`. In light,
  `--background` becomes `#FFFFFF` and `--surface`
  `oklch(0.975 0.003 264)` (cards separate from the white by tone and by
  `--surface-shadow`; `--muted` gives 5.6:1 on them and 6:1 on the white).
  The dashboard and auth keep the gray.
- **Always light:** the `ThemeProvider` (`theme-provider.tsx`) doesn't live
  in the root layout but in each route group. `app/(public)/layout.tsx`
  mounts it with `forcedTheme="light"` (landing, legal and `/mcp`); the
  dashboard, `(auth)`, `/account-deleted` and `/oauth` mount it normally.
  That way the root doesn't need to read the URL (with `cacheComponents`,
  `usePathname` outside `<Suspense>` breaks prerendering) and next-themes,
  which ignores a nested provider, has only one per tree. The chosen theme
  is still saved and comes back in the dashboard. The public header has no
  theme switcher (`site-theme-toggle.tsx` was deleted).
- **Hero** (`hero.tsx`, a server component, and `hero-video.tsx`): the whole
  first screen (`min-h-[max(38rem,100svh)]`), with `-mt-16` to start at
  y = 0 under the header. It's the landing's only dark photo. Layers, from
  bottom to top: posters in `<picture>` (`hero-poster.webp` /
  `hero-mobile-poster.webp`, `fetchPriority="high"`, they're the LCP), the
  `<video>` (autoplay, muted, loop, `preload="metadata"`, WebM/MP4 by
  `media`), both in `.hero-media` (settles from 1.06 to 1), and
  `.hero-shade` (`globals.css`): dark only, a short band at the top for the
  header and a near-black green gradient from the bottom (92 % → 0 up to
  72 %; taller on mobile). Never white over the video. The text goes in white
  at the bottom left; `.on-media` swaps `--foreground`, `--muted-foreground`,
  `--primary` (white with ink text), `--border`, `--highlight` and `--ring`
  inside the section, so `ui/` components work as is. The slogan carries
  `.hero-accent` (emerald-300) and "Ver la demo" is `outline` with a white
  border at 50 %. The header (`site-header-shell.tsx`) takes `.on-media` via
  CSS (`:root:has([data-header-tone="on-media"]) [data-site-header]:not([data-past-media])`)
  and JS only sets `data-past-media` when the video leaves through the top;
  from there it uses the usual translucent background. The video is in
  natural color, with Hyperframes' `adjust` (contrast +0.1, highlights −0.1,
  temperature +0.04, vibrance +0.15; no wash, LUT or vignette).
  `hero-video.tsx` only pauses off screen and, with reduced motion or
  Save-Data, removes the sources and sets `data-paused` (CSS hides the video
  and the poster stays). No size depends on JS.
- **Header** (`site-header.tsx`, `site-header-shell.tsx`): one line without
  pills, dividers or theme switcher; "Iniciar sesión" as text and a compact
  "Crear cuenta" (`SiteHeaderSession size="compact"`; the mobile drawer has
  the 44 px ones). Transparent at the top and, on scroll, a translucent
  background with blur and a `--separator` line (a shadow, not a border).
- **Scrollbar** (`globals.css`): `scrollbar-width: thin` and
  `scrollbar-color: var(--scrollbar) transparent` across the project, with a
  `::-webkit-scrollbar` fallback (10 px, pill thumb) for Safari.
- **Score** (`score-visual.tsx`, `score-section.tsx`): simplified after
  `/impeccable distill`. A large sample figure with its band
  (`TONE_BADGE_CLASSES`) and, next to it, a bar that adds up to 100
  (`--income` segments from 100 to 50 %) with the factors and their weight
  in two columns. No card, descriptions, ranges or animated counter.
- **Workspaces** (`workspaces-section.tsx`): a static replica of each
  workspace's aside with the groups from `SITE.navigation`. Colors with
  `--workspace-personal` and `--workspace-business` (700 shade in light,
  bright in dark), because `--accent` can only be one per route.
- **Footer** (`site-footer.tsx`, `social-icons.tsx`): social links with a
  16 px icon (Simple Icons, CC0, in `currentColor`; lucide's `Globe` for the
  website) and the visible name. 44 px rows on mobile. Since SPEC 59 the
  project links share the same style (focus ring and 44 px rows), and
  "Invítame un café" opens `SITE.support.buyMeACoffee` with lucide's
  `Coffee` icon.
- **Month switcher** (`month-switcher.tsx`): a single pill for the whole
  dashboard. `on="page"` uses `CONTROL_SURFACE` (Movements, Budgets);
  `on="card"` uses `bg-secondary` so it doesn't get lost inside a card
  (Recurring expenses and Recurring incomes, in `CardHeading`'s `control`
  slot: on the right on desktop, full width under the title on mobile).
  `MonthNav` is the switcher wired to `?month`. `MonthSwitcherSkeleton` and
  `UpcomingPaymentsCardSkeleton withMonth` reserve its shape.
- **Detail panels** (`detail-sheet.tsx`): `DetailSheet` is the base of
  `RecurringExpenseSheet`, `RecurringIncomeSheet`, `DebtSheet`, `GoalSheet`
  and `CategoriesSheet`. Right on desktop and bottom with a handle on
  mobile, same width (`sm:max-w-md`). Header: name, status and key figure.
  Body in a fixed order: summary (`DetailStats`) → the current action (full
  width, visible without scrolling) → history → details → edit, pause and
  delete after a divider. Each titled block uses `DetailSection` (with an
  optional `HelpHint`: `frequency`, `installment`, `multipleReceipts`).
  `loading` sets `DetailSheetSkeleton` with the same shape and `aria-busy`.
- **Account menu** (`user-menu.tsx`): Cuenta → Ayuda (GitHub issues in
  another tab) → Modo oscuro → Cerrar sesión. The aside's footer only
  carries `UserMenu`; `ThemeToggle` was deleted.
- **Dark mode** (SPEC 41): an item like Cuenta and Ayuda (`Moon` icon, same
  height and padding, no pill) with a small `Switch` on the right that
  reflects `resolvedTheme`. It goes in a `Dropdown.Section` with
  `selectionMode="multiple"` and `shouldCloseOnSelect={false}`: the item is a
  `menuitemcheckbox` with `aria-checked`, Enter/Space toggle light ↔ dark
  and the menu doesn't close. The switch is decorative (`aria-hidden`,
  `inert`, `pointer-events-none`): the item handles the click, so it doesn't
  fire twice.
- **Videos (`public/videos/`):** a 30 MB cap (formerly 25) to make room for
  the hero, which weighs ≤ 4 MB across its four variants and two posters.

### Logo (SPEC 50)

- **`Logo`** (`src/components/brand/logo.tsx`): `variant="full"` (mark +
  wordmark) or `"mark"`, `size` `default` (28 px mark) or `lg` (32 px) and
  `tone`. The wordmark is paths, not text in Inter: it looks the same with or
  without the font loaded, and the name goes in an `sr-only`. `LogoMark` is
  exported to use the mark alone.
- **Versions:**
  - **ink** (`tone="ink"`, default): `currentColor`, it takes the color of
    the surrounding text in light and dark. It's the UI version.
  - **color** (`tone="color"`): the same T in `--brand`. Outside the UI
    (favicon, app icons, Excel, PDF, OG) it goes in `BRAND_HEX` (`#059669`).
    No box or background; white behind only where the system requires it
    (apple-touch, PWA, maskable).
- **Clear space:** around the mark, at least the crossbar's thickness (12 of
  64, ≈ 5 px at 28 px). The grid already has an 8 of 64 margin on the sides;
  the SVG isn't trimmed to stick it to another element.
- **Minimum size:** 16 px. The T is fitted to a 4-unit grid: at 16 px every
  stroke and gap falls on whole pixels.
- **Contrast:** ink on its theme's background, ≥ 15:1. `#059669` gives
  ≈ 3.8:1 on white and ≈ 5:1 on the dark background. `--brand` (`#10b981`)
  gives ≈ 2.5:1 on white: `tone="color"` isn't used on light until SPEC 51
  refines it.

## Where each screen lives

| Screen             | Route                                                          | Pieces                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------ | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shell              | `app/dashboard/layout.tsx`                                     | Aside, header with title and shortcuts, `<main id="contenido">` and "Saltar al contenido"                                                                                                                                                                                                                                                                                                                            |
| Personal Summary   | `app/dashboard/personal/page.tsx`                              | 4 `StatCard` → chart + column (score, accounts) → latest movements → 4 cards. shadcn (SPEC 52a), `Suspense` per card and `loading.tsx`                                                                                                                                                                                                                                                                               |
| Movements          | `app/dashboard/personal/transactions`                          | Pill filter bar (Sheet on phones), small KPIs, compact table with `RowContextMenu` and reordering by the handle (`src/features/transactions/`). shadcn (SPEC 52a)                                                                                                                                                                                                                                                    |
| Accounts           | `app/dashboard/personal/accounts`                              | "Nueva cuenta", total and cards with `RowContextMenu`, Archived in a `Collapsible` (`src/features/accounts/`). shadcn (SPEC 52a)                                                                                                                                                                                                                                                                                     |
| Recurring expenses | `app/dashboard/personal/recurring`                             | Actions with "N atrasados" (`OverdueIndicator`), Próximos pagos with `MonthNav` and "Pagado $ X de $ Y", and the list; the row opens `RecurringExpenseSheet` (right on desktop, bottom sheet on mobile). Mobile switcher `BudgetsAndRecurringTabs`. shadcn (SPEC 52b): rows with `RowContextMenu` and `loading.tsx`                                                                                                  |
| Recurring incomes  | `app/dashboard/personal/recurring-income`                      | Actions with "N atrasados" (`OverdueIndicator` with `path`), Próximos ingresos with `MonthNav` and "Recibido $ X de $ Y" (daily and every N days in a summary row), Sin fecha fija and the list; the row (or the summary row's name) opens `RecurringIncomeSheet` via `IncomeSheetProvider`. Under the Ingreso tab's amount, `IncomeReceiptPreview`. shadcn (SPEC 52b): rows with `RowContextMenu` and `loading.tsx` |
| Budgets            | `app/dashboard/personal/budgets`                               | Month, totals and progress rows; `?tab=recurring` redirects to Recurring expenses. shadcn (SPEC 52b): rows with `RowContextMenu` and `loading.tsx`                                                                                                                                                                                                                                                                   |
| Reports            | `src/features/reports/components/reports-view.tsx`             | Period and type bar, 4 KPIs, trend, top 5 + categories table                                                                                                                                                                                                                                                                                                                                                         |
| Account            | `app/dashboard/account/{general,security,privacy,preferences}` | Inner aside (`AccountNav`) and one `AccountSection` per topic                                                                                                                                                                                                                                                                                                                                                        |

### shadcn migration status

| Screen                                                     | Status            |
| ---------------------------------------------------------- | ----------------- |
| Shell, aside, header, quick menus, shared pieces           | shadcn (SPEC 51)  |
| `forms/` fields, categories                                | shadcn (SPEC 52a) |
| Personal Summary, Movements and Accounts and their dialogs | shadcn (SPEC 52a) |
| Recurring expenses and incomes, Budgets, Goals and Debts   | shadcn (SPEC 52b) |
| Reports, Recommendations and Import                        | shadcn (SPEC 52c) |
| Empresa, account, auth, OAuth and public pages             | shadcn (SPEC 53)  |

## Mobile

The phone experience (SPEC 15). It only applies to widths `< 768 px`, the
sidebar's same `md` breakpoint (`MOBILE_QUERY` and `useIsMobile` in
`src/hooks/use-is-mobile.ts`). Tablet and desktop use the desktop shell.
SPEC 18 removed the top tab and moved filters and tables to a sheet and
cards. Full-screen forms and narrow charts are still pending.

Pieces in `src/components/dashboard/mobile/`:

| Piece                          | What it does                                                                                                                                           |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `quick-sheet.tsx`              | Bottom sheet (`Drawer` with a handle), the same in Personal and Empresa: **Movimiento rápido**, **Categorías** and **Verificar movimientos** (SPEC 30) |
| `use-quick-sheet-auto-open.ts` | The sheet's state and its automatic opening                                                                                                            |
| `bottom-nav.tsx`               | Bottom bar: 4 destinations, [+] in the center (opens the sheet)                                                                                        |
| `mobile-shell.tsx`             | Joins the sheet, the bar and the hook with the same open state                                                                                         |

- **Sheet:** it closes by swiping the handle, tapping the backdrop, with
  "Cerrar" or with Escape. Each action closes the sheet and opens its dialog
  without changing page. **Movimiento rápido** opens `TransactionDialog`
  with all the workspace's tabs (Personal: Gasto · Ingreso · Traspaso ·
  Deuda · Me deben · Gasto fijo · Meta; they scroll horizontally and the
  active one is brought into view), on Gasto by default: the same dialog as
  the desktop **+**. The loose actions from before (Gasto, Ingreso, Aporte a
  meta, Pago de deuda, Marcar gasto fijo pagado, Venta and Costo o gasto)
  were removed. It only exists on workspace routes. The data comes from
  `QuickActionsProvider`, the same load as the header.
- **Automatic opening:** it opens on its own on every full load of a
  workspace route and when the tab becomes visible again after being hidden
  for 5 minutes or more. Navigating between pages doesn't open it, nor with
  the "Abrir al entrar" switch off, a dialog open, outside a workspace or at
  `>= 768 px`. The switch lives in `localStorage`
  (`tesoro:quick-sheet:auto-open:v1`, per device); the hide time, in
  `sessionStorage` (`tesoro:quick-sheet:hidden-at:v1`). If storage fails, it
  uses memory and the sheet opens as if the switch were on.
- **Bottom bar:** Personal: Resumen, Movimientos, [+], Gastos fijos,
  Cuentas (Metas stays in the aside, SPEC 20). The Gastos fijos entry is also
  marked on Budgets: on phones they're two tabs of the same screen
  (`BudgetsAndRecurringTabs`, SPEC 23), each with its route, and the
  switcher hides from 768 px. Empresa: Resumen, Movimientos, [+], Flujo de
  caja, Reportes. Outside a workspace (account, Empresa's empty state) it
  shows Personal's destinations, without [+]. The destinations come from
  `SITE.navigation.mobile`. It respects `safe-area-inset-bottom`, hides with
  a dialog open and `<main>` leaves bottom padding so it doesn't cover
  content.
- **Workspace switcher:** it only lives in the aside (`WorkspaceTabs` in
  `app-sidebar.tsx`, with `WORKSPACE_TABS` and `getActiveWorkspaceTab` from
  `workspace-tabs.tsx`). On phones the aside opens from the header's menu
  button (44 px). There's no sticky tab under the header (SPEC 18). The
  primary only changes by route (`WorkspaceThemeRoot`).
- **Tables with horizontal scroll (`< 768 px`, SPEC 20):** tables are shown
  in full and scroll horizontally inside `ScrollTable`
  (`src/components/dashboard/data/scroll-table.tsx`), which sets a minimum
  width (`minWidth`) and paints a gradient on the left edge once scrolled.
  Date, amount, category and account go in `whitespace-nowrap`; the
  description wraps (at most 3 lines with `line-clamp-3`, full text in
  `title`). Nothing is fixed: the actions column scrolls with the table so it
  doesn't cover information or the bottom bar. Movements, Recurring expenses,
  Summary by category, Latest movements and Cash flow use this pattern.
  `DataRows` was removed (SPEC 20): there are no more cards for tables. The
  import wizard's tables don't change.
- **Row actions (SPEC 20):** `RowActions`
  (`src/components/dashboard/data/row-actions.tsx`). From 768 px, a single
  three-dot button (`aria-label="Acciones de <fila>"`) opens a `Dropdown`
  with the options; destructive ones go at the end with the `danger` tone.
  Fixed order: **Editar**, **Duplicar** (`Copy` icon, SPEC 49) and
  **Eliminar**; Duplicar opens the prefilled create dialog, controlled just
  like Editar. On mobile the same options are inline 44 px icon buttons.
  Since the menu can't host a dialog's trigger, edit dialogs are controlled
  with `open` / `onOpenChange` and the delete confirmation is `DeleteDialog`
  (`src/components/dashboard/overlays/delete-dialog.tsx`). Account, debt and
  goal cards keep their buttons.
- **Toolbar controls (SPEC 20):** the search box, the month pill, Filtros,
  inactive pill filters, the period selector and the arrows in Reports and
  Budgets use the same gray as cards and tables (`bg-card`, hover
  `bg-highlight`). Buttons are `variant="ghost"` plus `CONTROL_BUTTON`, and
  pills carry `CONTROL_SURFACE`, from `surface.ts`. Never
  `variant="outline"` (with border) or `bg-highlight/60`. 44 px tall in the
  Movements row. The active filter stays in `accent-soft`.
- **Movements filters (`< 768 px`):** the search box at full width; below,
  `‹ Month ›` and the **Filtros** button with the number of active filters
  (type, category, account and "Todos los meses"). The bottom sheet
  (`Drawer`) has Tipo, Categoría, Cuenta and the months toggle, applies on
  selection (`router.replace`) and clears with "Limpiar filtros". From
  768 px, the main row is search box (takes the free width, minimum `18rem`)
  · month, 44 px and centered; the pill filters go below. **Categorías** and
  **Verificar** are no longer in the bar (SPEC 25): they live in the
  header's More menu and in the quick actions sheet. Server elements passed
  through props to a client component (`trigger`) go as a single child
  (`<div>` or `<Fragment>`): inside an array of children React asks for a
  `key`.
- **Numbers that don't break:** `formatDate`, `formatShortDate` and
  `formatPercentLabel` use a non-breaking space (` `), so no date or
  percentage takes two lines. Amounts already had it from `Intl`.
- **Pending:** unified filters across the app (Reports: period, month and
  Gastos / Ingresos tabs at full width) and the same `trigger` with `key` in
  the other dialogs (`{trigger}` next to `Backdrop`). Visual review at 360
  and 390 px of Personal and Empresa.
- **Touch:** the mobile shell's controls measure 44 × 44 px or more and the
  sheet's actions, 56 px tall or more. `size="sm"` buttons measure 36 px but
  add up to a 44 px touch target with `touch-hitbox`. Every amount field uses
  `inputMode="decimal"`.
- **Installable:** `app/manifest.ts` with a 512 px `maskable` icon
  (`public/icons/icon-maskable-512.png`, from `pnpm brand:assets`),
  `display: "standalone"` and `start_url` `/dashboard/personal`;
  `appleWebApp` and `viewportFit: "cover"` in `app/layout.tsx`. No service
  worker.

## Motion

- Hover on rows, aside items and links: 150 ms.
- Tabs and dialogs: the `ui/` transitions (`tw-animate-css`).
- Everything with `motion-reduce:transition-none` or inside
  `@media (prefers-reduced-motion: no-preference)`.
- **Landing (SPEC 24): reveals in CSS.** `reveal.tsx` only marks
  (`data-reveal`, `data-reveal-list` / `data-reveal-item`) and
  `reveal-observer.tsx`, a single `IntersectionObserver`, sets
  `data-pending` on what starts off screen and removes it on entering. The
  transition lives in `globals.css`: a single curve (expo.out
  `cubic-bezier(0.16, 1, 0.3, 1)`), 0.7 s with a 24 px rise, 80 ms stagger,
  once per element. What's already visible on load is never hidden (it
  protects the LCP). The hero enters with `.hero-enter` (`translate` only).
- `ScrollWipe` (the score's factor bar) and `ScrollSettle` (clips) use
  `animation-timeline: view()` without JS. `.press` gives the CTAs their
  lift and press.
- **Motion only on interactive pieces:** `motion-provider.tsx` (strict
  `LazyMotion` with the features loaded separately from
  `motion-features.ts` and `MotionConfig reducedMotion="user"`) covers the
  demo player and the feature tour.
- **Reduced motion and no JS:** there's no hidden state; everything shows
  in its final state and the hero stays on the poster.
- **Landing weight:** the `Toaster` only lives in the dashboard (and in
  `/account-deleted`), auth links go with `prefetch={false}` and the
  header's mobile menu (`ui/`'s `Sheet`) loads when opened. That way the
  landing doesn't load Base UI at the start.

## Accessibility

- Each screen has a single `<h1>` (the header) and cards use `<h2>`.
- Icon-only controls have an `aria-label`; filters show their name
  ("Tipo: Gastos").
- Progress bars have a name ("Mercado: 85 %").
- Reloads from filters carry `aria-busy` and announce the result.
- At 375 px there's no horizontal scroll: tables hide columns by breakpoint
  instead of overflowing.

## Impeccable

[Impeccable](https://github.com/pbakaus/impeccable) is the project's design
skill. It lives versioned in `.claude/skills/impeccable/`, with its subagents
in `.claude/agents/impeccable-*.md`. It's not installed as a plugin.

| Piece  | Version |
| ------ | ------- |
| Skill  | 4.8.0   |
| Engine | 0.1.18  |

- The engine is a per-platform binary. It isn't versioned
  (`.claude/skills/impeccable/scripts/bin/` is in `.gitignore`): the
  launcher downloads it the first time and checks it against
  `scripts/engine-checksums.txt`.
- The versioned copy differs from upstream 4.8.0 only in formatting: it went
  through Prettier once before being excluded in `.prettierignore`. The
  logic is the same. The next reinstall makes it identical.
- To update, reinstall with `npx skills add pbakaus/impeccable`, review the
  diff and update this table.

### Commands

They're invoked as `/impeccable <command> [target]` in Claude Code. The
target is a path (`app/dashboard/personal/page.tsx`) or a URL.

| Command    | What for                                                                                 |
| ---------- | ---------------------------------------------------------------------------------------- |
| `teach`    | Alias of `init`: interviews and writes `PRODUCT.md`. Run it again if the product changes |
| `audit`    | Technical review: accessibility, performance, theme, responsive. Scored out of 20        |
| `critique` | Design review with Nielsen's heuristics and personas. Scored out of 40                   |
| `polish`   | A final quality pass over a screen, without redesigning it                               |
| `distill`  | Remove what's extra (repeated metrics, buttons of equal weight)                          |
| `animate`  | Add purposeful motion (feedback, continuity), respecting reduced motion                  |

Recommended flow for a new or redesigned screen: `critique` and `audit` →
record P0/P1/P2 findings in the spec → implement → `polish` and `animate` →
verify contrast with the tokens.

- `audit` and `critique` run isolated subagents. Without a browser session
  they review the code: the detector rules that need the rendered page don't
  run, so contrast is verified separately.
- To see a signed-in screen without real data, use a temporary route with
  fictitious data and screenshots with headless Chrome (it doesn't go below
  500 px wide: mobile is measured inside a 375 px iframe). The route is
  deleted before committing.
- Impeccable's hook keeps a local cache in `.impeccable/`, ignored by git
  and by Prettier.
