# Installation

How to get Tesoro running with your own Supabase project: environment
variables, database, authentication and OAuth providers. The quick start
(`git clone` → `pnpm dev`) is in the [README](../README.md#getting-started);
how the code is organized, in [`architecture.md`](architecture.md).

## Environment variables

Copy `.env.example` to `.env.local` and fill in the Supabase keys.

| Variable                               | What it's for                                     |
| -------------------------------------- | ------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                 | Public URL: canonical, Open Graph, sitemap, OAuth |
| `NEXT_PUBLIC_SUPABASE_URL`             | Supabase project URL                              |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key (protected by RLS)       |
| `SUPABASE_AUTH_EXTERNAL_*`             | OAuth credentials for the local stack (CLI only)  |
| `NEXT_PUBLIC_SENTRY_DSN`               | Sentry project to send errors to (optional)       |
| `SENTRY_AUTH_TOKEN`                    | Uploads the source maps at build time (optional)  |
| `SENTRY_ORG`, `SENTRY_PROJECT`         | Sentry organization and project (optional)        |

- `NEXT_PUBLIC_SITE_URL` is `http://localhost:3000` in development and the
  production URL in the deployment.
- The URL and the publishable key come from **Project Settings → API** in
  the [Supabase dashboard](https://supabase.com/dashboard), or from what
  `supabase start` prints locally.
- `SUPABASE_AUTH_EXTERNAL_*` are only read by the CLI (from `supabase/.env`
  or the environment). They never carry the `NEXT_PUBLIC_` prefix.

- The Sentry variables only go in the deployment (Vercel, Production). Sentry
  only runs there: without them, or outside Vercel's production, nothing is
  sent and the build uploads no source maps. See
  [`security.md`](security.md#error-monitoring-and-analytics).

Never put the `service_role` key or the secret key in `.env.local` or in
`NEXT_PUBLIC_*` variables: the app only uses the publishable key.

## Supabase

You need the [Supabase CLI](https://supabase.com/docs/guides/cli).
Migrations live in `supabase/migrations/` and apply the same way locally or
remotely.

**Remote project** (recommended, no Docker needed):

```bash
supabase login
supabase link --project-ref <ref>   # the ref is in the project URL
supabase db push                    # applies the migrations
```

In the Supabase dashboard, under **Authentication**:

- **Sign In / Providers → Email**: turn off _Confirm email_ and set
  _Minimum password length_ to `8`.
- **URL Configuration**: _Site URL_ `http://localhost:3000` and, in
  _Redirect URLs_, `http://localhost:3000/auth/callback` (and the production
  one).

After `db push`, check in the SQL Editor that the scheduled account deletion
is active: `select * from cron.job` must show `purge-deleted-accounts`.

**Email.** Tesoro doesn't send email for now (no sign-up confirmation,
password reset or email change). Leave _Confirm email_ off: if it's on,
sign-up fails because there's no session. Those flows come back when an
email service of our own is integrated.

**Local stack** (needs [Docker](https://docs.docker.com/desktop/) and quite a
bit of RAM):

```bash
supabase start      # starts Postgres, Auth and Studio; prints the URL and keys
supabase db reset   # reapplies the migrations from scratch
supabase stop
```

Locally, `supabase/config.toml` already has email confirmation off, the
redirect to `/auth/callback` and the minimum length of 8. Use the `API_URL`
and the publishable key that `supabase start` prints in your `.env.local`.

The Supabase dashboard checklist for production is in
[`security.md`](security.md#dashboard-checklist).

## End-to-end tests

Playwright (`playwright.config.ts`, tests in `e2e/`) runs the production
build against a **local** Supabase, in two projects: `desktop` (1280 × 800)
and `mobile` (Pixel 7). Each test signs up its own user, so they never touch
the remote project. You need Docker.

```bash
supabase start                      # local stack; runs supabase/seed.sql
pnpm exec playwright install chromium
```

Build and start the app with the local URL and publishable key inline, so
`.env.local` (which usually points at the remote project) isn't used:

```bash
eval "$(supabase status -o env | grep -E '^(API_URL|PUBLISHABLE_KEY)=')"
export NEXT_PUBLIC_SUPABASE_URL="$API_URL"   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="$PUBLISHABLE_KEY"   NEXT_PUBLIC_SITE_URL=http://localhost:3000
pnpm build
pnpm e2e        # starts `pnpm start` itself, or reuses a running server
pnpm e2e:ui     # Playwright's UI mode
```

- `supabase/seed.sql` replicates production's table grants, which new local
  images no longer give. `supabase start` and `supabase db reset` apply it;
  on a stack that's already running, apply it with
  `docker exec -i supabase_db_tesoro-app psql -U postgres -d postgres < supabase/seed.sql`
  (`supabase db query` only runs one statement).
- The tests only need the database, Auth, REST and Storage. To save RAM:
  `supabase start -x studio,imgproxy,edge-runtime,logflare,vector,supavisor,realtime,mailpit`.
- Besides each flow, every test fails on console errors, CSP violations or
  requests to the error monitoring (`e2e/fixtures.ts`).
- On failure, the report and the traces are in `playwright-report/` and
  `test-results/` (`pnpm exec playwright show-trace <trace.zip>`). In CI,
  the `e2e` job uploads them as an artifact.

## OAuth providers (optional)

Without them, email and password sign-up works the same.

1. **Google**: in [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
   create an _OAuth client ID_ of type _Web application_.
2. **GitHub**: in _Settings → Developer settings → OAuth Apps_ create an app.
3. In both, the authorized redirect URL is Supabase's callback, not the
   app's:
   - Remote: `https://<ref>.supabase.co/auth/v1/callback`
   - Local: `http://127.0.0.1:54321/auth/v1/callback`
4. Remote: paste the _client ID_ and the _secret_ in **Authentication → Sign
   In / Providers** for each provider. Local: put them in `supabase/.env` as
   `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID`, `..._GOOGLE_SECRET`,
   `..._GITHUB_CLIENT_ID` and `..._GITHUB_SECRET`, and restart
   `supabase start`.

## Branch protection (suggestion)

On your own fork, it's worth marking the CI checks on `main` as required
in GitHub's **Settings → Branches**: `quality (check)`, `quality (eslint)`,
`quality (prettier:check)`, `quality (test)`, `audit`, `build` and `e2e`. It isn't
automated from the repo.
