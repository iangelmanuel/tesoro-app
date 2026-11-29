<div align="center">

# Tesoro

### Clear personal and business finances, built from your own records

https://github.com/user-attachments/assets/44db9668-874c-4d7c-90c8-a9af04c379ea

[<img src="public/videos/demo-poster.webp" alt="Tesoro demo: the Personal workspace summary with the month's money in, money out and balance, and a chart of money in versus money out over the last six months" width="880">](https://tesoro-app-eosin.vercel.app/#demo)

[![CI](https://github.com/iangelmanuel/tesoro-app/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/iangelmanuel/tesoro-app/actions/workflows/ci.yml)
[![Version](https://img.shields.io/badge/version-1.1.0-10B981)](CHANGELOG.md)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![MIT License](https://img.shields.io/badge/code-MIT-000000)](LICENSE)

[**Open the app**](https://tesoro-app-eosin.vercel.app) &nbsp;•&nbsp;
[**Documentation**](docs/architecture.md) &nbsp;•&nbsp;
[**Installation**](docs/installation.md) &nbsp;•&nbsp;
[**Changelog**](CHANGELOG.md) &nbsp;•&nbsp;
[**Contributing**](CONTRIBUTING.md)

</div>

---

## What it is

Tesoro is an open-source personal and business finance manager and
recommender. It doesn't ask you to connect your bank: it starts from the
records you give it (income, expenses, debts, goals) and turns them into a
clear picture.

- **Clear charts**: income, expenses, categories and trends at a glance.
- **Recommendations**: concrete suggestions based on your own movements, not
  generic advice.
- **Financial score**: a score that sums up the health of your finances and
  how it changes month to month.
- **Two workspaces, one account**: _Personal_ (default) and _Business_, with
  its own cash flow, sales and costs.
- **Import and export**: bring your movements in from Excel or CSV and take
  your reports out as Excel, CSV or PDF.
- **MCP server**: connect your AI agent to read and record movements with your
  permission, every write reversible.

The app's interface is in Spanish (`es-CO`, COP by default); other languages
will come with i18n.

## Stack

Built with [Next.js](https://nextjs.org/) (App Router, Cache Components and
`typedRoutes`), [React](https://react.dev/) and
[TypeScript](https://www.typescriptlang.org/), styled with
[Tailwind CSS](https://tailwindcss.com/) 4. Authentication and database run on
[Supabase](https://supabase.com/) (Postgres + Auth), with Row Level Security
so each user only sees their own data. The interface uses
[shadcn/ui](https://ui.shadcn.com/) on top of [Base UI](https://base-ui.com/),
charts with [Recharts](https://recharts.org/) and validation with
[Zod](https://zod.dev/).

## Getting started

Requirements:

- **Node.js** ≥ 26.13.0
- **pnpm** 12.18.0 (pinned by the repo via `packageManager`)
- A [Supabase](https://supabase.com/dashboard) project (free)

```bash
git clone https://github.com/iangelmanuel/tesoro-app.git
cd tesoro-app
cp .env.example .env.local   # add your Supabase keys
pnpm install
pnpm dev
```

The app runs at `http://localhost:3000`.

| Variable                               | What it's for                                     |
| -------------------------------------- | ------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                 | Public URL: canonical, Open Graph, sitemap, OAuth |
| `NEXT_PUBLIC_SUPABASE_URL`             | Supabase project URL                              |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key (protected by RLS)       |
| `SUPABASE_AUTH_EXTERNAL_*`             | OAuth credentials for the local stack (CLI only)  |

| Command               | What it does                        |
| --------------------- | ----------------------------------- |
| `pnpm dev`            | Development server                  |
| `pnpm build`          | Production build                    |
| `pnpm start`          | Serves the production build locally |
| `pnpm check`          | Type checking (`tsc --noEmit`)      |
| `pnpm eslint`         | Lint the whole project              |
| `pnpm eslint:fix`     | Lint with automatic fixes           |
| `pnpm prettier`       | Format the code                     |
| `pnpm prettier:check` | Check formatting without writing    |
| `pnpm test`           | Pure-logic tests with Vitest        |
| `pnpm test:watch`     | Vitest in watch mode                |
| `pnpm e2e`            | End-to-end tests with Playwright    |
| `pnpm e2e:ui`         | Playwright in UI mode               |

Migrations, Supabase Auth settings and the OAuth providers (Google and
GitHub) are in [docs/installation.md](docs/installation.md), along with how
to run the end-to-end tests against a local Supabase.

CI (`.github/workflows/ci.yml`) runs `check`, `eslint`, `prettier:check` and
`test` in parallel, the `audit` job (production dependencies), then the
build and the `e2e` job (Playwright against a local Supabase on the runner),
on every push and PR to `main`.

## Structure

```text
app/                      Routes (App Router) and metadata files
├── (auth)/               /sign-in and /sign-up
├── (public)/             Landing, /legal/* and /mcp
├── api/                  Export, MCP and quick-actions data
├── auth/callback/        OAuth callback
├── dashboard/            Layout with aside, /personal/..., /business/... and account
├── oauth/consent/        Consent screen for AI agents
├── global-error.tsx      Error screen when the root layout fails
├── layout.tsx            Global metadata, viewport and JSON-LD
├── manifest.ts           manifest.webmanifest
├── robots.ts             robots.txt
└── sitemap.ts            sitemap.xml
instrumentation*.ts       Sentry on the server and in the browser (production only)
proxy.ts                  Refreshes the session and protects /dashboard/*
src/
├── components/
│   ├── charts/           Recharts card, container, tooltip and legend
│   ├── dashboard/        Dashboard shell and shared pieces, by role
│   ├── forms/            Form fields and FormDialog
│   ├── site/             Header and footer of the public pages
│   ├── ui/               shadcn primitives on Base UI
│   └── …                 brand/, seo/, theme/
├── config/site.ts        SITE: brand, author, routes, navigation, workspaces and SEO
├── features/             One folder per module (transactions, debts, mcp…)
├── libs/                 SEO, Supabase, dates, amounts and pure utilities
├── types/database.ts     Generated database types
└── styles/globals.css    Tailwind, theme tokens and per-workspace primaries
supabase/                 config.toml, migrations, pgTAP tests (tests/) and local seed
e2e/                      Playwright end-to-end tests
.github/                  CI, Dependabot and issue and PR templates
docs/                     Product, UI and architecture documentation
specs/                    Implementation specs
```

## Documentation

| Document                                         | Contents                                       |
| ------------------------------------------------ | ---------------------------------------------- |
| [`docs/installation.md`](docs/installation.md)   | Variables, Supabase and OAuth providers        |
| [`docs/architecture.md`](docs/architecture.md)   | Layers, anatomy of a feature, naming and tests |
| [`docs/product.md`](docs/product.md)             | Product and score specification                |
| [`docs/ui.md`](docs/ui.md)                       | Tokens, components and interface guide         |
| [`docs/mcp.md`](docs/mcp.md)                     | MCP server for AI agents                       |
| [`docs/security.md`](docs/security.md)           | Threat model and Supabase checklist            |
| [`docs/performance.md`](docs/performance.md)     | Performance baseline and measurements          |
| [`docs/media-credits.md`](docs/media-credits.md) | Credits for videos and stock footage           |
| [`DESIGN.md`](DESIGN.md)                         | Visual system                                  |
| [`PRODUCT.md`](PRODUCT.md)                       | Users, purpose, voice and design principles    |
| [`CHANGELOG.md`](CHANGELOG.md)                   | Version history                                |
| [`CONTRIBUTING.md`](CONTRIBUTING.md)             | How to contribute                              |
| [`SECURITY.md`](SECURITY.md)                     | Supported versions and how to report a flaw    |

## Roadmap

- [x] Project foundation: configuration, SEO and documentation
- [x] Landing page and legal pages
- [x] Supabase authentication (`/sign-in`, `/sign-up`, Google and GitHub)
- [x] Dashboard with aside and _Personal_ / _Business_ workspace switcher
- [x] Movements (income, expenses, categories, accounts and transfers)
- [x] Charts and reports
- [x] Financial score
- [x] Recommendation engine
- [x] Import from Excel or CSV and export to Excel, CSV and PDF
- [x] MCP server for AI agents
- [x] Security audit and hardening (headers, rate limiting)
- [x] 1.0.0 launch
- [x] End-to-end tests in CI
- [x] Error monitoring and analytics
- [ ] Email: password reset, email confirmation and email change
- [ ] Unified filters and mobile visual review
- [ ] Internationalization (i18n) of the interface

Each module is detailed in [docs/product.md](docs/product.md).

## Recognition

[![XERJ Corpus Hub contributor](https://hub.xerj.org/contributors/iangelmanuel/badge.svg)](https://hub.xerj.org/contributors/iangelmanuel)

Tesoro was contributed to the XERJ Corpus Hub.

## Support the project

If Tesoro is useful to you, you can buy me a coffee or give the repo a star ⭐.

[<img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy me a coffee on Buy Me a Coffee" width="217" height="60">](https://buymeacoffee.com/iangelmanuel)

## License

Code released under the [MIT](LICENSE) license. You can use, copy, modify and
distribute it for anything you like — personal, educational or commercial
projects — on one condition: keep the copyright notice that credits
**Angel De La Torre (Angel DM)** as the original author.

## Author

**Angel De La Torre** — Angel DM

- GitHub: [@iangelmanuel](https://github.com/iangelmanuel)
- LinkedIn: [@iangelmanuel](https://www.linkedin.com/in/iangelmanuel)
- X: [@iangelmanuel](https://x.com/iangelmanuel)
- Website: [angeldm.dev](https://angeldm.dev)

---

<div align="center">

If anything in this repo helped you, leave a star ⭐

Made by [Angel DM](https://angeldm.dev)

</div>
