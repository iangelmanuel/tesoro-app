# Security

How Tesoro is protected and what's left to apply in the Supabase dashboard.
It comes from [SPEC 58](../specs/58-security-audit-and-hardening.md). The
architecture is in [`architecture.md`](architecture.md); performance, in
[`performance.md`](performance.md).

> This document only has counts, categories and fixes. The details of each
> finding and its reproduction steps live outside the repo
> (`~/security-audit-skill/tesoro-app/run-N/`), because the repo is public.

## Threat model

What is protected: each user's finances (their Personal and Empresa
workspaces and everything hanging from them), their account (credentials and
deletion mark), their avatars and their AI agents' permissions.

| Who                                     | What they can do by design                                         | What stops them                                                                                            |
| --------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Visitor without a session               | Public pages, sign-up, sign-in, OAuth discovery                    | RPCs aren't granted to `anon`; Supabase Auth rate-limits sign-in and sign-up                               |
| Another user                            | Their own data                                                     | RLS with set functions, composite foreign keys and same-workspace triggers                                 |
| The user themselves through PostgREST   | The same as the app, without going through Zod or the app's limits | RLS, `check` and triggers in the database; shared jobs isolate each row                                    |
| Read-only MCP agent                     | Read the user's data                                               | `RESTRICTIVE` `_agent_*` policies, `is_workspace_writable`, read-only answer from `/api/mcp`               |
| MCP agent with write access             | Write the user's data and undo its operations                      | Can't delete the account or the business, upload avatars, raise its own permission or rewrite the undo log |
| Revoked agent or token without session  | Nothing                                                            | `mcp_agent_allowed` requires a live session; `/api/mcp` answers 401                                        |
| Agent token placed in a cookie          | Nothing on the app's routes                                        | `proxy.ts` answers 401 to any cookie whose JWT carries `client_id`                                         |
| Owner of a business marked for deletion | Read and export; cancel the deletion                               | `writable_workspace_ids` in every write policy and in the RPCs                                             |

Out of scope for now: MFA, email flows, a pentest of the deployment,
per-column encryption, CSP with nonce and a WAF (see SPEC 58).

## Headers

`src/libs/security-headers.ts` builds them and `next.config.ts` applies them
to every route (`headers()`); `security-headers.test.ts` pins their values.

- Static **Content-Security-Policy**: `default-src 'self'`,
  `script-src 'self' 'unsafe-inline'`, `style-src 'self' 'unsafe-inline'`,
  `img-src` with `data:`, `blob:`, Supabase and the Google and GitHub
  avatars, `connect-src` with Supabase (HTTPS and WSS),
  `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'` and
  `form-action` with Supabase and the Google and GitHub logins. Supabase's
  origins come from `NEXT_PUBLIC_SUPABASE_URL`.
- **No nonce, on purpose.** A per-request nonce makes every page dynamic and
  breaks `cacheComponents` and `partialPrefetching` (SPEC 56c and 57).
  Without a nonce, Next needs its inline scripts (the RSC payload) and
  `next-themes` needs its own, which is why `script-src` carries
  `'unsafe-inline'`. The other directives are strict.
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`,
  `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`
  without camera, microphone, geolocation or payments, and
  `X-Frame-Options: DENY` as a backup for `frame-ancestors`.
- When adding an external origin (script, image, API), it's added in
  `security-headers.ts` and in its test.
- Speed Insights, Web Analytics (`/_vercel/*`) and Sentry (`/monitoring`)
  use the app's own origin in production, so they need no new origin.

## Rate limiting

Per user, in Postgres, without an external service.

- `public.rate_limits` table (fixed windows, no policies or grants) and the
  `public.consume_rate_limit(scope, limit, window)` function
  (`security definer`). The key is `auth.uid()` inside the function, never a
  parameter. An agent token only uses the `mcp` scope, counts against its
  own quota (`mcp:<client_id>`) and only while it's still authorized.
- The limits live in `src/config/rate-limits.ts`; the server helper is
  `consumeRateLimit` (`src/features/rate-limits/service.ts`).

| Scope                | Where                                      | Limit        |
| -------------------- | ------------------------------------------ | ------------ |
| `mcp`                | `app/api/mcp/route.ts`, per request        | 120 / minute |
| `export`             | `app/api/export/[workspaceId]/route.ts`    | 20 / 10 min  |
| `import`             | The four import actions                    | 10 / 10 min  |
| `quick-actions-data` | `app/api/quick-actions/form-data/route.ts` | 60 / minute  |

- Over the limit: Route Handlers answer `429` with `Retry-After`, MCP answers
  with the tool's error and the actions with the form's error.
- If the RPC fails for a transient reason, the request goes through (the
  rate limit protects, it doesn't authorize). A permission rejection
  (`42501`) doesn't open the quota.
- `pg_cron` runs `purge-rate-limits` daily and deletes windows older than one
  day.
- What happens before the session (sign-in, sign-up) uses Supabase Auth's
  limits (see the checklist): a function for `anon` with the IP as a
  parameter would let anyone spend another IP's quota.

## Error monitoring and analytics

Since [SPEC 60](../specs/60-e2e-error-monitoring-and-analytics.md), three
services receive data from the app. None of them gets the user's finances,
and none sets cookies.

| Service               | What leaves the app                                                              | Where             | How it's cleaned                                                     |
| --------------------- | -------------------------------------------------------------------------------- | ----------------- | -------------------------------------------------------------------- |
| Vercel Speed Insights | Web Vitals and the visited route                                                 | Every page        | `normalizeVitalsUrl`: no query string or hash, business id → `[id]`  |
| Vercel Web Analytics  | Page views (route, country, browser, device)                                     | Public pages only | `normalizeVitalsUrl` in `beforeSend`; no custom events               |
| Sentry                | Technical errors: message, stack trace, normalized route, browser (`user-agent`) | Vercel production | `dataCollection` at its minimum, `scrubSentryEvent`, panel scrubbers |

Sentry is set up in `src/libs/sentry/options.ts` (shared by Node, Edge and
the browser), `instrumentation.ts`, `instrumentation-client.ts` and
`app/global-error.tsx`:

- **Production only.** It's only initialized with `NEXT_PUBLIC_SENTRY_DSN`
  and `VERCEL_ENV === "production"`. Locally, in previews and in CI nothing
  is initialized, so nothing is sent (the e2e fixture fails on any request
  to the tunnel or to Sentry).
- **Errors only.** `tracesSampleRate: 0`, no Session Replay and no session
  pings; the tracing and Replay code is left out of the bundle
  (`bundleSizeOptimizations`).
- **What the SDK collects on its own**, `dataCollection`: no user info,
  cookies, bodies, query strings, local variables or database data; only the
  `user-agent` header.
- **`scrubSentryEvent` / `scrubSentryBreadcrumb`** (`src/libs/sentry/scrub.ts`,
  with tests) as `beforeSend` / `beforeBreadcrumb`: they drop cookies,
  headers (except `user-agent`), body, query string and `env` from the
  request; keep only an optional `user.id`; normalize URLs with
  `normalizeVitalsUrl`; remove keys that look like user data (`amount`,
  `note`, `description`, `email`, `name`…) from `extra` and custom
  `contexts`; and redact emails, UUIDs and numbers of four or more digits in
  messages and exceptions. Console and DOM breadcrumbs are dropped; request
  breadcrumbs keep only method, URL and status.
- **Tunnel on `/monitoring`.** The browser sends its events to the app's own
  origin and the server forwards them to Sentry (only for its DSN), so the
  CSP has no new origin. `proxy.ts` skips the path (no session) and
  `robots.ts` blocks it.
- **Source maps** are uploaded in Vercel's build with `SENTRY_AUTH_TOKEN`,
  `SENTRY_ORG` and `SENTRY_PROJECT` (Vercel variables, never in the repo) and
  deleted afterwards, so they aren't published. The build passes without
  them.
- A new place that attaches data to an error (`setExtra`, `setContext`,
  `captureException` with context) checks that its keys go through the
  scrubber's list, or adds them there and to its test.

### Sentry dashboard checklist

Applied by hand in the Sentry project. Status: **pending** until the owner
marks it.

| Setting               | Where                                     | Expected value                                    | Status  |
| --------------------- | ----------------------------------------- | ------------------------------------------------- | ------- |
| Data Scrubber         | Project Settings → Security & Privacy     | On                                                | Pending |
| Use Default Scrubbers | Project Settings → Security & Privacy     | On                                                | Pending |
| Store IP addresses    | Project Settings → Security & Privacy     | Off                                               | Pending |
| Variables in Vercel   | Vercel → Settings → Environment Variables | The four Sentry variables, Production only        | Pending |
| First real events     | Sentry → Issues                           | Reviewed by hand: no amounts, notes, emails or IP | Pending |
| Web Analytics         | Vercel → Analytics                        | On                                                | Pending |

## How to run an audit round

1. Install the skill in the project (it stays git-ignored in
   `.claude/skills/security-audit/`):
   `npx skills add https://github.com/cloudflare/security-audit-skill --skill security-audit`.
2. Ask for the full audit with the output in
   `~/security-audit-skill/tesoro-app/run-N/`, outside the repo, and the
   previous rounds as context (the skill is additive).
3. This machine has no OS sandbox: the audit is source-only and whatever
   needs execution stays as `needs_validation`.
4. Each testable `needs_validation` is resolved with a test (pgTAP in
   `supabase/tests/` or Vitest next to the module) that fails without the
   fix. If it fails, the finding becomes confirmed and gets fixed.
5. The repo, the PR and the CHANGELOG describe the fix, never the attack.

## Remote Supabase

### Security advisors

Read with the Supabase MCP (`get_advisors`, read-only) on 2026-11-28, before
applying SPEC 58's migrations and again after applying the three rounds
(`supabase db push`, up to `20261128030000_round_3_hardening`). No `ERROR`
level warnings. That day, read-only queries found no rows with categories
from another workspace, fee cursors moved backwards or failed job runs.

**`authenticated_security_definer_function_executable` (WARN, 13).** These
are product RPCs that `authenticated` must be able to call. Each one binds
its target to the user inside the function, so they stay as
`SECURITY DEFINER`:

| Function                                                                                               | Why it's definer                                    | What bounds it                                                                                                       |
| ------------------------------------------------------------------------------------------------------ | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `import_transactions`, `import_recurring_expenses`, `import_debt_entries`, `import_goal_contributions` | Bulk inserts, all or nothing, across several tables | `is_workspace_writable` (owner, no deletion mark and, with an agent token, write access) and same-workspace triggers |
| `undo_import`                                                                                          | Deletes an import's rows across several tables      | `is_workspace_writable` of the import's workspace                                                                    |
| `request_account_deletion`, `cancel_account_deletion`                                                  | Writes `auth.users.raw_app_meta_data`               | Only `auth.uid()`; never with an agent token                                                                         |
| `request_workspace_deletion`, `cancel_workspace_deletion`                                              | Writes the mark, which isn't an editable column     | Owner and `business` type; never with an agent token                                                                 |
| `has_password`                                                                                         | Reads `auth.users.encrypted_password`               | Only `auth.uid()`, only returns a boolean                                                                            |
| `consume_rate_limit` (replaces `mcp_hit_rate_limit`)                                                   | Writes `rate_limits`, which has no grants           | `auth.uid()` key; scopes from a fixed list                                                                           |
| `mcp_agent_allowed`                                                                                    | Reads `auth.sessions` and `mcp_connections`         | Only the current token; returns a boolean                                                                            |
| `mcp_operation_open_for_agent`                                                                         | Reads the MCP log without its rows' RLS             | Only the current token and its operations; returns a boolean                                                         |

**`auth_leaked_password_protection` (WARN, 1).** Dashboard setting: see the
checklist.

**`rls_enabled_no_policy` (INFO, 1).** `mcp_rate_limits` (and since SPEC 58
`rate_limits`, which replaces it): RLS on without policies or grants, on
purpose. Only its function touches it.

### Dashboard checklist

`supabase/config.toml` only configures the local stack. This is applied by
hand in the project's dashboard. Status: **pending** until the owner marks
it.

| Setting                                                             | Where                                   | Expected value                                                                                    | Status                 |
| ------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------- |
| Leaked password protection (HaveIBeenPwned)                         | Authentication → Providers → Email      | On                                                                                                | Pending (Pro plan)     |
| Minimum password length                                             | Authentication → Providers → Email      | 8 or more (like `config.toml`)                                                                    | Applied (2026-11-29)   |
| Secure password change                                              | Authentication → Providers → Email      | On (SPEC 58: a token alone doesn't change the password)                                           | Applied (2026-11-29)   |
| Require current password when changing it, if the project offers it | Authentication → Providers → Email      | On (`changePassword` already sends `current_password`)                                            | Applied (2026-11-29)   |
| Secure email change                                                 | Authentication → Providers → Email      | On                                                                                                | Applied (2026-11-29)   |
| Confirm email                                                       | Authentication → Providers → Email      | Off while Tesoro doesn't send email (see known risks)                                             | Applied (2026-11-29)   |
| Auth rate limits (sign-in, sign-up, token refresh, verifications)   | Authentication → Rate Limits            | At least those in `config.toml` (`sign_in_sign_ups = 30`, `token_refresh = 150` per 5 min per IP) | Applied (2026-11-29)   |
| JWT expiry                                                          | `exp - iat` of a session's access token | 3600 s or less                                                                                    | Confirmed (2026-11-29) |
| Refresh token rotation                                              | Authentication → Sessions               | On, 10 s reuse interval                                                                           | Applied (2026-11-29)   |
| Allowed redirect URLs                                               | Authentication → URL Configuration      | Only the production domain (`/auth/callback`) and `http://localhost:3000/auth/callback`           | Applied (2026-11-29)   |
| OAuth Server: dynamic registration                                  | Authentication → OAuth Server           | On (MCP agents use it)                                                                            | Applied (2026-11-29)   |
| OAuth Server: agents' access token lifetime                         | Authentication → OAuth Server           | The shortest the clients accept; revocation cuts off in the database when the session is deleted  | Applied (2026-11-29)   |
| OAuth Server: token shape                                           | Decode a token from a test account      | `role: authenticated`, `client_id` and `session_id` (what `mcp_agent_allowed` assumes)            | Confirmed (2026-11-28) |
| `avatars` bucket                                                    | Storage → Buckets                       | Public, 1 MB, `image/webp` only                                                                   | Confirmed (2026-11-28) |
| `statement_timeout` for `authenticated` and `authenticator`         | Read-only SQL on `pg_roles`             | 8 s or less (bounds each reports RPC)                                                             | Confirmed (2026-11-28) |
| API maximum body size and spend cap                                 | Settings → API / Billing                | The defaults, with the spend cap on                                                               | Pending                |

### Known risks

- **Sign-up without confirming the email.** With "Confirm email" off,
  someone can create an account with someone else's email. If Supabase later
  links the Google or GitHub login with that email to that account, whoever
  created it would keep their password. The owner validates it with test
  accounts of their own; it's closed by turning email confirmation back on,
  once Tesoro has an email service (outside SPEC 58).
- **Password or email change with a loose token.** The app protects its own
  actions, but any user token (an MCP agent's too) can call Supabase Auth
  directly. Secure password change only asks for reauthentication on
  sessions older than 24 h, and with "Confirm email" off an email change can
  apply without confirmation. It's closed with "Require current password" and
  "Secure email change" in the dashboard (see the checklist); the owner
  validates it with test accounts.
- **Dynamic OAuth client registration.** Anyone can register an agent with
  any name they like. The consent screen shows where the grant goes and
  proposes read-only; the remaining risk is that the user approves a
  destination they don't recognize.
- **Reports RPCs with long periods.** `monthly_totals`,
  `score_monthly_inputs`, `recurring_occurrences` and
  `account_balances_by_month` accept any date range, because the user's
  dates have no cap and a limit would break legitimate exports. Each call is
  cut off by `statement_timeout` (see the checklist).

## Audits

Rounds of Cloudflare's `security-audit` skill in full mode, source-only (see
SPEC 58). Findings that needed execution were resolved with a test (pgTAP or
Vitest) that fails without the fix.

### Round 1

- 6 `needs_validation` findings, no `confirmed` in the audit.
- Resolved with a test and fixed: 4 (redirect after sign-in, import RPCs in
  a business marked for deletion, MCP agent authority in the database,
  JSON-RPC batches in MCP).
- Partly fixed: 1 (password change without reauthentication; the rest is
  dashboard configuration).
- Pending on the owner: 1 (identity linking without email confirmation).

### Round 2

- 10 records: 4 from round 1 rejected (fixed), 6 `needs_validation`; no
  `confirmed` in the audit.
- Resolved with a test and fixed: 2 (normalization of the redirect after
  sign-in; rate-limit quotas spent with an agent token).
- Still pending on the owner: 4 (the 2 from round 1 and 2 about resources:
  reports RPC periods and direct write volume; see known risks and the
  checklist).
- Hardening without its own finding:
  - an agent token without `session_id` no longer passes
    `mcp_agent_allowed`;
  - `undo_import` only touches rows of the import's workspace;
  - budgets, debts, debt entries, goals, contributions and recurring
    expenses no longer accept writes in a business marked for deletion;
  - a cap of 2,000 new categories in `import_recurring_expenses`;
  - a 1 MB cap on the `/api/mcp` body (413);
  - a catalog test requires the four agent policies on every table with
    RLS;
  - a fixed CI runner (`ubuntu-24.04`) and a 7-day cooldown in Dependabot
    for npm.
- Left as notes, without change: `'unsafe-inline'` in `script-src` (the CSP
  has no nonce on purpose), the limiter lets requests through if the RPC
  fails and fixed windows allow up to double at the edge.

### Round 3

- 13 records: 2 from round 2 rejected (fixed), 11 `needs_validation`; no
  `confirmed` in the audit.
- Resolved with a test and fixed: 7.
  - Maintenance fees: the daily job no longer charges from a date the user
    moved backwards.
  - Business purge: a reference from another workspace no longer stops it
    for everyone, and a category can no longer change workspace.
  - MCP undo log: an agent can no longer rewrite it.
  - MCP quota: each agent has its own.
  - Rate limit: a permission rejection no longer opens the quota, and
    cookie routes reject an agent's token.
  - OAuth consent: with an agent token in the cookie, grants can no longer
    be approved or revoked.
- Mitigated in the app, with validation pending on the owner: 1 (the consent
  screen shows the grant's destination and proposes read-only).
- Still pending on the owner: 4.
  - Password or email change directly in Supabase Auth.
  - Identity linking without email confirmation.
  - Reports RPC periods.
  - Direct write volume.
- Left as notes, without change:
  - the MCP body without `Content-Length` is read in full before the cap;
  - `profiles` has no per-column grants (it only affects the user's own
    row);
  - the account and MCP purges don't isolate row by row (no row a user can
    poison was found);
  - `has_password` doesn't go through `mcp_agent_allowed`.
