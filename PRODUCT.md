# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** a person in Colombia who records their income and expenses by
  hand, daily or at month end, to understand where their money goes and
  whether they're doing well. Not a finance expert. Works in `es-CO` and COP.
- **Secondary:** the owner of a small business or a freelancer who uses the
  Empresa (Business) workspace to keep the business's money apart from their
  personal finances.

## Product Purpose

Tesoro turns the user's records (income, expenses, debts, goals, accounts)
into a clear picture: charts, a financial health score and concrete
recommendations. It succeeds when the user understands their month at a
glance and knows what to do next, without learning accounting.

## Positioning

- It doesn't connect to banks and doesn't make you build your finances from
  scratch. It starts from what the user records or imports (Excel/CSV).
- The score and recommendations come from the user's own movements, not from
  generic advice.
- Open source (MIT) and private by default: each user only sees their own
  data.
- **It connects with your AI agent (SPEC 34).** Tesoro has no AI of its own:
  it exposes an MCP server so the agent the user already uses (Claude,
  ChatGPT, Claude Code, Cursor or another) can read and record their data,
  with their login and under their control. Copy talks about "connecting
  your agent", never about a Tesoro AI that analyzes, decides or recommends
  on its own.
- **Open (undecided):** an AI layer of our own on top of those records. There
  is no scope, provider or date yet. No UI or copy should promise it.

## Operating Context

- Two workspaces per account, with a switcher at the top of the aside:
  - **Personal**, the default: summary, movements, accounts, budgets, goals,
    debts, reports and recommendations;
  - **Empresa** (Business), optional: cash flow, sales, costs, reports and
    recommendations.
- The most frequent task is recording a movement. Next come checking the
  month's summary, contributing to a goal or paying a debt, and importing a
  statement.
- Mostly used on desktop. On mobile the UI must not break (the mobile layout
  is a separate spec).
- The interface is in Spanish (`es-CO`); the repository and its
  documentation are in English (SPEC 59). Other UI languages will come with
  i18n.

## Capabilities and Constraints

- Next.js (App Router) + React + TypeScript, shadcn with Base UI primitives
  in `src/components/ui/` (SPEC 51 to SPEC 53), Tailwind 4, Recharts,
  Supabase with RLS. Details in `CLAUDE.md` and `docs/product.md`.
- Brand, routes, navigation and brand copy live in `src/config/site.ts`
  (`SITE`). They're not duplicated in components.
- Amounts in COP by default and dates in `es-CO`. Time zone
  `America/Bogota`.
- Score from 0 to 100 with factors and weights defined in `docs/product.md`
  ("Factors and weights").

## Brand Commitments

- Name "Tesoro". Slogan: "Tus finanzas, claras desde el primer registro."
  ("Your finances, clear from the first record.")
- Mark: geometric T monogram (SPEC 50). The stem is two rising bars, like a
  chart; the taller one holds the crossbar. No box or background, single
  color: in ink (the text color) in the UI and in brand emerald (`#059669`)
  in the favicon, app icons, logo and OG (`assets/brand/mark.svg` and
  `mark-color.svg`). "Tesoro" wordmark as paths. UI brand color `--brand`
  (emerald-500, unchanged in SPEC 51).
- Voice (Spanish copy): warm, using "tú", short sentences, action verbs and
  no unexplained financial jargon. Calm about numbers, never alarmist.
- Visual constraints set by SPEC 14 and SPEC 51 (recorded here; the details
  live in DESIGN.md / `docs/ui.md`):
  - shadcn (Base UI, customized Maia style) with the tokens in
    `src/styles/globals.css`; "Signage" direction ("Señalética"): each
    screen is a station with its shortcut letter and the active workspace
    is the lit line of the aside;
  - in the dashboard, dark by default on a near-black base, with light
    available; public pages (landing, legal) always light on white
    (SPEC 40), except the dark photo of the hero video, with white text;
  - a single accent per workspace: neutral outside the workspaces, emerald
    in Personal and orange in Empresa, applied by route and never by props;
  - simplicity and medium density, borderless cards and filled fields;
  - money by meaning and safe for red-green color blindness: income
    turquoise, expense coral and balance in ink, always with sign and icon;
  - Atkinson Hyperlegible Next typeface (OFL), made for low vision, with
    tabular figures; also in the exported PDFs.

## Evidence on Hand

- Product specification: `docs/product.md`. Per-module specs in `specs/`.
- Landing videos (SPEC 24) in `public/videos/`: the real app recorded with a
  demo user and sample data, on a macOS-style desktop of our own (no Apple
  marks), rendered with Hyperframes. One ~94 s main video and 5 feature
  clips, all with the "Datos de ejemplo" (sample data) note.
- A score example with fictitious data that says so (`score-visual.tsx`).
- Hero ambient video (SPEC 40): freely licensed stock footage (Pexels), no
  faces or brands, in natural color. It doesn't show the app; its credits are
  in `docs/media-credits.md`.
- There are no testimonials, customers, usage metrics or press. None are
  made up.

## Product Principles

1. **Starts from your records.** Nothing requires prior setup or a bank
   connection. Every figure comes from what the user recorded.
2. **Clarity over quantity.** Few metrics, well explained, with contextual
   help wherever there's a concept (score, utilization, savings rate).
3. **Recording comes first.** Recording a movement is one click away from any
   screen in the workspace.
4. **Private by default.** No third-party analytics, no third-party cookies,
   data isolated per user and per workspace.

## Accessibility & Inclusion

WCAG AA in light and dark: 4.5:1 for text, 3:1 for graphic marks and focus.
Every animation respects `prefers-reduced-motion`. Since SPEC 51, also: 44 ×
44 px touch targets at every size, always-visible focus, a "Saltar al
contenido" (skip to content) link, amounts read in full ("menos 120.000
pesos") or "Monto oculto" (hidden amount), errors announced right away and
single-key shortcuts that can be turned off.
