# Performance

How Tesoro's performance is measured, what each measurement showed and what
was applied to improve it. It comes from the SPEC 56 series:
[56a](../specs/56a-performance-baseline-database-and-server.md) (baseline,
database and server),
[56b](../specs/56b-performance-client-bundle-and-dashboard.md) (client
bundle and dashboard) and
[56c](../specs/56c-performance-landing-public-pages-and-field-metrics.md)
(landing and public pages). It continues in
[SPEC 57](../specs/57-performance-dashboard-render-and-hydration.md)
(dashboard render and hydration).

The architecture is in [`architecture.md`](architecture.md). Commands, in
[`CLAUDE.md`](../CLAUDE.md).

Figures use English number formatting (`3.4 s`, `1,217 ms`).

## Method

### Environment

- **App:** Vercel against the remote Supabase (production). Locally there's
  no network latency between the function and the database, which is
  exactly what we want to lower. "Before" is measured on the production
  domain, which serves `master` in the same region. Previews have Vercel
  Authentication, so "After" is measured on the branch's Preview with the
  _Protection Bypass for Automation_ secret
  (`VERCEL_AUTOMATION_BYPASS_SECRET` in `.env.local`).
- **Test account:** an account with a fictitious email, created only to
  measure through the normal sign-up (`signUp` with the publishable key,
  without `service_role`). Its credentials live in `.env.local`
  (`PERF_EMAIL`, `PERF_PASSWORD`, `PERF_USER_ID`, `PERF_WORKSPACE_ID`),
  never in the repo.
- **Data:** `node scripts/generate-perf-csv.mjs` generates
  `tmp/perf-movimientos.csv` (git-ignored): 1,956 movements over 12 months,
  with generic categories, methods and amounts and a fixed seed. They're
  loaded into the test account's Personal workspace with the Import wizard's
  RPC (`import_transactions`), with that account's session.

### What is measured

| Measure           | Tool                                                        | Routes                                                                                        |
| ----------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Mobile Lighthouse | CLI 12.8.2, signed in: median of 3 runs (see below)         | `/`, `/dashboard/personal`, `/dashboard/personal/transactions`, `/dashboard/personal/reports` |
| Function duration | Playwright script, signed in: median of 5 loads (see below) | The same three dashboard routes                                                               |
| JS per route      | `next build` output                                         | All                                                                                           |
| Query plans       | `EXPLAIN (ANALYZE, BUFFERS)` with RLS on (see below)        | The heaviest queries                                                                          |
| Export            | Response time of `/api/export/[workspaceId]`, current month | PDF and XLSX                                                                                  |

The first load of each route is discarded because it includes the
function's cold start. Both snapshots ("Before" and "After") use the same
account and the same data.

### Lighthouse

Lighthouse 12.8.2 via CLI (default mobile profile,
`--only-categories=performance`) with Playwright's Chromium in headless
mode. A Playwright script signs in with the test account and passes its
session cookie with `--extra-headers`. Three runs per route; each metric is
the median. TTFB is the `server-response-time` audit.

### Function duration

Vercel's Hobby plan keeps runtime logs for one hour and without each
invocation's duration, so duration is measured from the browser. A local
Playwright script (outside the repo) signs in with the test account, loads
each route 6 times and takes the median of the last 5 with the Navigation
Timing API:

- **TTFB** (`responseStart − requestStart`): with Partial Prerendering it's
  the static shell, which comes out almost without touching the database.
- **Document** (`responseEnd − requestStart`): the full HTML, including the
  dynamic content the function streams. It's the measure used as "function
  duration".

Export is measured the same way: the download's total time
(`/api/export/[workspaceId]?format=pdf|xlsx`, current month), median of 5.

### EXPLAIN with RLS on the remote database

From Supabase's SQL Editor (or its MCP), always inside a transaction that's
rolled back, so the query goes through the policies the way the app's
would:

```sql
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"<test account id>","role":"authenticated"}';
explain (analyze, buffers)
select ...;
rollback;
```

The plans are copied here without real ids.

### Regions

| Service          | Region                              |
| ---------------- | ----------------------------------- |
| Vercel functions | `iad1` (Washington D.C., us-east-1) |
| Supabase project | `us-east-2` (Ohio)                  |

They don't match: every query crosses from us-east-1 to us-east-2.
**Proposal:** move the functions to `cle1` (Cleveland, Vercel's region next
to us-east-2) from _Project Settings → Functions → Function Region_. The
project owner confirms the change; if it's applied, it's measured before and
after separately so its effect isn't mixed with SPEC 56a's.

## Baseline ("Before")

Measured on 2026-11-26 on `master` (v0.3.1), in production (`iad1`).

### Mobile Lighthouse

| Route                              | Performance | LCP   | TBT      | CLS   | TTFB  |
| ---------------------------------- | ----------- | ----- | -------- | ----- | ----- |
| `/`                                | 67          | 3.4 s | 1,217 ms | 0.000 | 87 ms |
| `/dashboard/personal`              | 53          | 4.8 s | 1,683 ms | 0.000 | 91 ms |
| `/dashboard/personal/transactions` | 63          | 4.2 s | 915 ms   | 0.000 | 89 ms |
| `/dashboard/personal/reports`      | 52          | 4.8 s | 1,871 ms | 0.000 | 89 ms |

TTFB is even (~90 ms) because with Partial Prerendering the static shell
comes out of Vercel's cache; the server time that matters is in the
"Document" column below. The high TBT comes from the client JS (56b).

### Function duration (median of 5)

| Route                              | TTFB  | Document |
| ---------------------------------- | ----- | -------- |
| `/`                                | 89 ms | 266 ms   |
| `/dashboard/personal`              | 89 ms | 739 ms   |
| `/dashboard/personal/transactions` | 88 ms | 514 ms   |
| `/dashboard/personal/reports`      | 88 ms | 486 ms   |

### JS per route (`next build`)

Next 16 no longer prints the size per route in `next build`. The initial JS
is measured: the sum of the `/_next/static/**.js` chunks referenced by each
route's prerendered HTML (`.next/server/app/<route>.html`), raw and
gzip-compressed.

| Route                              | Chunks | JS       | gzip   |
| ---------------------------------- | ------ | -------- | ------ |
| `/`                                | 18     | 960 kB   | 311 kB |
| `/sign-in`                         | 14     | 765 kB   | 245 kB |
| `/mcp`                             | 17     | 829 kB   | 267 kB |
| `/dashboard/personal`              | 32     | 2,003 kB | 635 kB |
| `/dashboard/personal/transactions` | 30     | 1,658 kB | 533 kB |
| `/dashboard/personal/reports`      | 31     | 1,986 kB | 629 kB |
| `/dashboard/personal/budgets`      | 30     | 1,621 kB | 522 kB |
| `/dashboard/personal/debts`        | 32     | 1,705 kB | 550 kB |
| `/dashboard/personal/accounts`     | 30     | 1,626 kB | 524 kB |
| `/dashboard/business`              | 29     | 1,572 kB | 506 kB |

### Query plans

With RLS on, as the test account (1,956 movements).

**Movements list** (`getTransactions`: the `ledger_entries` view, a page of
50, plus `count: "exact"`). Each branch of the view filters with
`is_workspace_owner(workspace_id)` **per row**:

```text
Limit (actual time=2.061..2.309 rows=50)
  ->  Incremental Sort
        ->  Merge Append
              ->  Index Scan using transactions_workspace_date on transactions t
                    Index Cond: (workspace_id = '<workspace>')
                    Filter: is_workspace_owner(workspace_id)
              ->  Index Scan using transfers_workspace_date on transfers tr
                    Filter: is_workspace_owner(workspace_id)
              ->  Seq Scan on account_adjustments a
                    Filter: ((workspace_id = '<workspace>') AND is_workspace_owner(workspace_id))
              ->  Index Scan using debt_entries_account on debt_entries e
                    Filter: ((workspace_id = '<workspace>') AND is_workspace_owner(workspace_id))
                    ->  Index Scan using debts_id_workspace_id_key on debts d
                          Filter: is_workspace_owner(workspace_id)
              ->  Seq Scan on goal_contributions c
                    Filter: (... AND is_workspace_owner(workspace_id))
                    ->  Index Scan using savings_goals_id_workspace_id_key on savings_goals g
                          Filter: is_workspace_owner(workspace_id)
Execution Time: 2.552 ms
```

**List total** (`count(*)` of the workspace's `ledger_entries`):

```text
Aggregate (actual time=39.666..39.668 rows=1)
  Buffers: shared hit=4107
  ->  Append (rows=1956)
        ->  Index Only Scan using transactions_workspace_date on transactions t
              Filter: is_workspace_owner(workspace_id)
              Buffers: shared hit=4102
        ...
Execution Time: 39.967 ms
```

**12 months of movements** (reports: the workspace's `type, amount,
occurred_on, category_id` in the range):

```text
Index Scan using transactions_workspace_date on transactions
  (actual time=0.260..37.331 rows=1956)
  Index Cond: ((workspace_id = '<workspace>') AND (occurred_on >= ...) AND (occurred_on <= ...))
  Filter: is_workspace_owner(workspace_id)
  Buffers: shared hit=4053
Execution Time: 37.548 ms
```

In the two large reads, ~2 buffers per row come from the subquery to
`workspaces` that `is_workspace_owner` runs on every row: about 38 ms for
1,956 rows.

### Export (current month)

| Format | Time      |
| ------ | --------- |
| PDF    | Error 500 |
| XLSX   | Error 500 |

Export is down in production before 56a, in every format: the route loads
the PDF module at startup and `jsdom` fails with `ERR_REQUIRE_ESM`
(`html-encoding-sniffer` does a `require()` of
`@exodus/bytes/encoding-lite.js`, which is ESM). It's fixed separately; 56a
can't compare export times until then.

### Supabase advisors

**Performance:**

- `unindexed_foreign_keys` (18): `account_adjustments`, `budgets`,
  `debt_entries` (2), `debt_entry_allocations`, `debts`,
  `goal_contributions` (2), `mcp_operations`,
  `receivable_installment_history`, `recurring_expenses` (2),
  `recurring_income_allocations`, `recurring_incomes` (2), `transactions`
  and `transfers` (2).
- `unused_index` (3): `goal_contributions_account`,
  `recurring_expenses_account_id_idx` and `debts_account_id_idx`. They're
  simple indexes on `account_id`; the composite foreign keys
  `(account_id, workspace_id)` still have no index covering them.
- No `auth_rls_initplan`.

**Security:**

- `rls_enabled_no_policy` (1): `mcp_rate_limits`, on purpose: no grants for
  `anon` or `authenticated`, only `mcp_hit_rate_limit` touches it.
- `authenticated_security_definer_function_executable` (11): the import,
  undo import, request and cancel deletion (account and business) RPCs,
  `has_password` and `mcp_hit_rate_limit`. They're product RPCs that already
  existed; they stay as the baseline (56a doesn't add any like that).
- `auth_leaked_password_protection` (1): leaked password protection off.

## After

Measured on 2026-11-26 on the `spec-56a` branch's Preview (`iad1`), with the
three migrations already in production. The Preview is accessed with a
Vercel share link (`_vercel_share`, 23 h) instead of the bypass secret.

### Function duration

The first run on the Preview (6 loads) came out with a lot of variation
between routes, so it was repeated with 11 loads per route (median of the
last 10), twice, alternating with production. As a control, production was
also measured at that time: `master`'s code on the already migrated
database, which isolates the effect of the branch's code.

| Route                              | Before (master) | Control (master + new DB) | After (branch) | Difference |
| ---------------------------------- | --------------- | ------------------------- | -------------- | ---------- |
| `/`                                | 266 ms          | 255 ms                    | 210 ms         | −21 %      |
| `/dashboard/personal`              | 739 ms          | 573 ms                    | 517 ms         | −30 %      |
| `/dashboard/personal/transactions` | 514 ms          | 522 ms                    | 456 ms         | −11 %      |
| `/dashboard/personal/reports`      | 486 ms          | 471 ms                    | 425 ms         | −13 %      |

"Document" (full HTML with streaming). Control and After are the average of
the two 11-load runs. The Preview's first run (6 loads) gave 261, 661, 591
and 473 ms: the variation between runs is ±60 ms, on the order of the
improvement on `/transactions`.

TTFB (the Partial Prerendering shell) doesn't change: 87–94 ms on every
route, before and after.

### Mobile Lighthouse

| Route                              | Performance | LCP   | TBT      | CLS   | TTFB  |
| ---------------------------------- | ----------- | ----- | -------- | ----- | ----- |
| `/`                                | 66 (67)     | 3.4 s | 1,601 ms | 0.000 | 89 ms |
| `/dashboard/personal`              | 50 (53)     | 5.3 s | 1,774 ms | 0.000 | 89 ms |
| `/dashboard/personal/transactions` | 56 (63)     | 4.6 s | 1,390 ms | 0.000 | 87 ms |
| `/dashboard/personal/reports`      | 50 (52)     | 5.1 s | 1,414 ms | 0.002 | 87 ms |

In parentheses, the "Before" Performance. 56a doesn't touch the client: the
score is dominated by the JS's TBT and LCP (56b), which in Lighthouse's
simulated mobile profile vary by several hundred ms between runs. TTFB
doesn't change.

### JS per route

Identical to "Before" on the 10 measured routes (same number of chunks and
same kB): 56a doesn't change the client code. The branch's `pnpm build`
finishes without errors.

### Query plans

Same queries and same account as in "Before". In all three, the set of
workspaces is an `InitPlan` that goes into the index condition:

```text
Index Scan using transactions_workspace_date on transactions t
  Index Cond: ((workspace_id = '<workspace>') AND (workspace_id = ANY ((InitPlan 1).col1)))
InitPlan 1
  ->  ProjectSet (rows=1)
```

| Query                            | Before                   | After                 |
| -------------------------------- | ------------------------ | --------------------- |
| List total (`count`)             | 39.97 ms · 4,107 buffers | 5.60 ms · 210 buffers |
| 12 months of movements (reports) | 37.55 ms · 4,053 buffers | 1.85 ms · 347 buffers |
| List page of 50 (cold EXPLAIN)   | 2.55 ms · 314 buffers    | 6.78 ms · 224 buffers |
| List page of 50 (20 runs)        | —                        | median 0.65 ms        |

Buffers are the stable measure: a single EXPLAIN's time on the shared
database varies a lot (one run gave 51 ms, 128 ms of it planning). The page
of 50 reads few rows, so it gains little; the savings are in the reads that
go through the whole workspace (totals, reports, score), which stop doing a
subquery to `workspaces` per row.

### Export

It still answers 500 on the Preview and in production (`jsdom`,
`ERR_REQUIRE_ESM`, see "Before"): there are no times to compare.

### Supabase advisors

- **Performance:** no `unindexed_foreign_keys` (18 before) or
  `auth_rls_initplan`. 19 `unused_index` remain: the new indexes, still
  without usage statistics.
- **Security:** the same three warnings as the baseline, no new ones.

## What was applied

- **Session:** `getSessionUser` (`src/features/account/session.ts`) is the
  only session read on the dashboard's read path; the proxy uses
  `getClaims()` (JWKS) instead of `getUser()`.
- **RLS:** the `owned_workspace_ids()` and `writable_workspace_ids()` set
  functions, and 67 policies rewritten to
  `workspace_id = any (array(select …))`. Access is pinned by
  `supabase/tests/rls_workspace_access.test.sql`.
- **Indexes:** `workspaces (owner_id, type)` and the 18 foreign key ones.
- **Queries:** explicit columns in reads; debt entries and goal
  contributions in a single query; upcoming payments, recommendations and
  the financial health card fetch in parallel whatever doesn't depend on
  each other.

Left for 56b: the client JS, which dominates the dashboard's TBT and LCP.
Left open: the Empresa score calls `category_totals` once per month (~18
calls); it's a candidate for an RPC if the Empresa measurement calls for it.

## Client (SPEC 56b)

### Method

In addition to the measures above (JS per route with the same method and
mobile Lighthouse):

- **Turbopack's Bundle Analyzer.**
  `pnpm next analyze --output --snapshot <name>` and then
  `pnpm next analyze export --snapshot <name> --route <route>` (JSON
  Lines). The modules of the client JS chunks that aren't `async`
  (`bootstrap` and `render_dependent` groups) are added up, grouped by
  `node_modules` package (or by file if it's our own code). CSS doesn't
  count. `next` includes `react` and `react-dom`, which Next ships compiled.
  In Git Bash, `MSYS_NO_PATHCONV=1` keeps `--route /dashboard/...` from
  being turned into a Windows path.
- **React DevTools Profiler.** A production build with profiling
  (`pnpm next build --profile` + `pnpm start`), signed in with the test
  account. Three interactions: typing "mercado" in the Movements search box,
  changing month in Reports and opening the movement dialog from the header.
  The longest commit and how many components it renders are noted.
- **Click to skeleton.** Chrome's Performance panel, from the Personal aside
  to another route: time from the `click` event to the first frame that
  paints the `loading.tsx`. Five clicks, median.

### Before

Measured on 2026-11-26 on `master` (with SPEC 56a merged).

**JS per route.** 56a's "After": `/dashboard/personal` 2,003 kB (635 kB
gzip), `/dashboard/personal/transactions` 1,658 kB (533 kB) and
`/dashboard/personal/reports` 1,986 kB (629 kB). 56b's goal is to lower
`/dashboard/personal` by at least 20 %: 1,602 kB or less.

**Analyzer: the 10 heaviest packages in the initial JS**

`/dashboard/personal` (32 chunks, 1,895 kB, 803 kB compressed):

| Package            | Size     | Compressed |
| ------------------ | -------- | ---------- |
| `next`             | 444.8 kB | 167.8 kB   |
| `@base-ui/react`   | 274.0 kB | 135.0 kB   |
| `recharts`         | 273.3 kB | 123.2 kB   |
| `zod`              | 105.8 kB | 33.7 kB    |
| `@dnd-kit/dom`     | 70.6 kB  | 25.2 kB    |
| `react-day-picker` | 42.7 kB  | 19.4 kB    |
| `sonner`           | 34.3 kB  | 9.2 kB     |
| `lucide-react`     | 29.3 kB  | 18.4 kB    |
| `date-fns`         | 28.4 kB  | 12.6 kB    |
| `tailwind-merge`   | 26.7 kB  | 8.2 kB     |

`/dashboard/personal/transactions` (30 chunks, 1,549 kB, 646 kB
compressed): the same without `recharts`. `@base-ui/react` rises to
282.9 kB and `@dnd-kit/abstract` (19.8 kB) enters in tenth place.

`/dashboard/personal/reports` (32 chunks, 1,904 kB, 807 kB compressed): the
same as `/dashboard/personal` (`recharts` 273.5 kB).

The four packages 56b wants out of the initial chunk are on all three
routes, including those that don't use them on entry:

| Package            | `/personal` | `/transactions` | `/reports` |
| ------------------ | ----------- | --------------- | ---------- |
| `recharts`         | 273.3 kB    | —               | 273.5 kB   |
| `@dnd-kit/*`       | 111.2 kB    | 111.2 kB        | 111.2 kB   |
| `react-day-picker` | 42.7 kB     | 42.7 kB         | 42.7 kB    |
| `cmdk`             | 11.4 kB     | 11.4 kB         | 11.4 kB    |

**Profiler**

| Interaction              | Longest commit   | Components       |
| ------------------------ | ---------------- | ---------------- |
| Search in Movements      | _to be measured_ | _to be measured_ |
| Change month in Reports  | _to be measured_ | _to be measured_ |
| Open the movement dialog | _to be measured_ | _to be measured_ |

**Click to skeleton** (median of 5): _to be measured_.

### After

Local build of the `spec-56b` branch (2026-11-26). JS per route and the
analyzer are measured as in "Before"; `master` rebuilt with the same script
gives exactly 56a's figures, so the comparison is direct. Lighthouse,
Profiler and click to skeleton are measured on the branch's Preview.

**JS per route** (`next build`, chunks of the prerendered HTML)

| Route                              | Chunks  | JS               | gzip         | Difference |
| ---------------------------------- | ------- | ---------------- | ------------ | ---------- |
| `/`                                | 18      | 967 kB (960)     | 315 kB (311) | +1 %       |
| `/sign-in`                         | 16 (14) | 771 kB (765)     | 249 kB (245) | +1 %       |
| `/mcp`                             | 17      | 836 kB (829)     | 270 kB (267) | +1 %       |
| `/dashboard/personal`              | 28 (32) | 1,314 kB (2,003) | 429 kB (635) | −34 %      |
| `/dashboard/personal/transactions` | 32 (30) | 1,460 kB (1,658) | 485 kB (533) | −12 %      |
| `/dashboard/personal/reports`      | 26 (31) | 1,253 kB (1,986) | 406 kB (629) | −37 %      |
| `/dashboard/personal/budgets`      | 29 (30) | 1,355 kB (1,621) | 445 kB (522) | −16 %      |
| `/dashboard/personal/debts`        | 33 (32) | 1,646 kB (1,705) | 545 kB (550) | −3 %       |
| `/dashboard/personal/accounts`     | 30      | 1,373 kB (1,626) | 452 kB (524) | −16 %      |
| `/dashboard/business`              | 23 (29) | 1,081 kB (1,572) | 353 kB (506) | −31 %      |

In parentheses, "Before". `/dashboard/personal` meets the goal (1,602 kB or
less). Public pages go up ~1 % because of the React Compiler: its
memoization adds code to every component and there was nothing to defer
there. In the dashboard the compiler adds too (on
`/dashboard/personal/transactions`, ~120 kB before deferring anything), but
lazy loading more than makes up for it. Debts barely goes down: its detail
Sheet still comes in whole (see "Pending").

**Analyzer: the 10 heaviest packages in the initial JS**

`/dashboard/personal` (28 chunks, 1,210 kB, 501 kB compressed; before
1,895 kB):

| Package          | Size     | Compressed |
| ---------------- | -------- | ---------- |
| `next`           | 444.8 kB | 168.0 kB   |
| `@base-ui/react` | 263.1 kB | 128.8 kB   |
| `zod`            | 106.0 kB | 33.7 kB    |
| `sonner`         | 34.3 kB  | 9.2 kB     |
| `lucide-react`   | 27.1 kB  | 17.5 kB    |
| `tailwind-merge` | 26.7 kB  | 8.2 kB     |
| `tutorials.ts`   | 15.7 kB  | 4.8 kB     |
| `@base-ui/utils` | 15.1 kB  | 8.4 kB     |
| `@floating-ui`   | 10.6 kB  | 4.0 kB     |
| `help.ts`        | 10.5 kB  | 3.9 kB     |

`/dashboard/personal/transactions` (32 chunks, 1,356 kB, 571 kB compressed;
before 1,549 kB) and `/dashboard/personal/reports` (30 chunks, 1,283 kB,
535 kB compressed; before 1,904 kB): the same packages, with
`@base-ui/react` at 273.5 kB and 269.0 kB, and `date-fns` (25.8 kB) in
Reports.

The four deferred packages are no longer in the initial chunk of any of the
three routes:

| Package            | `/personal` | `/transactions` | `/reports` |
| ------------------ | ----------- | --------------- | ---------- |
| `recharts`         | —           | —               | —          |
| `@dnd-kit/*`       | —           | —               | —          |
| `react-day-picker` | —           | —               | —          |
| `cmdk`             | —           | —               | —          |

**Mobile Lighthouse** (2026-11-26, median of 3)

The branch's Preview (commit `0a9d8a9`, `iad1`, Vercel share link) and, as
a control, production (`master`) in the same time window, interleaved run by
run. The CPU of the machine running Lighthouse was slower than in 56a
(`benchmarkIndex` ~900 on the first two routes and ~1,400 on Reports,
against ~1,600 in a local build): that's why the control matters more than
the standalone figures.

| Route                              | Performance | LCP   | TBT      | CLS   | Control (`master`)        |
| ---------------------------------- | ----------- | ----- | -------- | ----- | ------------------------- |
| `/dashboard/personal`              | 45          | 4.5 s | 3,535 ms | 0.000 | 43 · 5.0 s · 6,408 ms TBT |
| `/dashboard/personal/transactions` | 46          | 4.7 s | 3,844 ms | 0.000 | 47 · 4.4 s · 5,909 ms TBT |
| `/dashboard/personal/reports`      | 49          | 5.1 s | 1,276 ms | 0.002 | 55 · 4.7 s · 1,202 ms TBT |

With the same CPU, TBT drops 45 % on `/dashboard/personal` and 35 % on
Movements; on Reports it stays the same. Performance doesn't move: it's
dominated by the remaining TBT and the LCP, which is a Summary figure that
arrives via streaming. In the report, ~2.7 s of script is `react-dom`
(render and hydration of the dashboard tree with the simulated 4× CPU), not
JS download. 56b's goal (Performance ≥ 90, LCP ≤ 2.5 s, TBT ≤ 200 ms) is
**not met**; CLS is (≤ 0.002). The test account also opens the tutorial's
welcome dialog on entry.

**Profiler**

| Interaction              | Longest commit   | Components       |
| ------------------------ | ---------------- | ---------------- |
| Search in Movements      | _to be measured_ | _to be measured_ |
| Change month in Reports  | _to be measured_ | _to be measured_ |
| Open the movement dialog | _to be measured_ | _to be measured_ |

**Click to skeleton** (median of 5): 66 ms (50, 61, 66, 71 and 115 ms),
from the Personal aside to Movements, Reports, Budgets, Goals and Debts,
with the prefetch already done. Measured with Playwright on the local
production build: from the `click` to the frame that paints the
`loading.tsx`.

**Functional** (same build): ⌘K / Ctrl+K opens the palette on the first
press, without going through the button (~400 ms with the chunk download);
Movements' handle is enabled on idle and dnd-kit hooks it
(`aria-roledescription="draggable"`).

**Movements table with 2,000 rows.** The table paginates 50 at a time
(`getTransactions`), so it never paints the 2,000 rows: typing in the search
box only re-renders the filter bar and the table changes once, when the new
page arrives. No further pagination or virtualization, unless the Profiler
shows commits over 200 ms.

### What was applied

- **React Compiler** (`reactCompiler: true`, `babel-plugin-react-compiler`
  1.0.0). A sweep with the plugin and a logger found 10 uncompiled
  functions; 8 were fixed (`useMemo` dependencies, `useEffectEvent` instead
  of `eslint-disable` and two expressions the compiler doesn't lower yet).
  2 remain with `try/finally` (`use-export-form.ts`, `file-step.tsx`),
  without `"use no memo"` because they don't break rules.
- **Lazy loading** with `lazyWithPreload` and preload on `pointerenter` /
  `focus`: charts (`…-lazy.tsx`), the ⌘K palette, movement forms, export,
  contribution, debt payment and Verificar movimientos, the Categories body
  and the `DatePickerField` calendar.
- **`@dnd-kit` on idle** in the Movements table, hooked to the rows from
  outside so they don't remount.
- **Prefetch:** the aside and the mobile bar already used `<Link>` with the
  default prefetch, and the dashboard's 27 routes have a static shell (◐)
  and their `loading.tsx`, without URL data outside `Suspense`. The
  palette, which navigates with `router.push`, preloads its destinations on
  open.
- **Re-renders:** context values were already memoized (or the compiler
  memoizes them) and the search box's text lives in the filter bar, not in
  the table.

### Pending

Everything in this section moves to
[SPEC 57](../specs/57-performance-dashboard-render-and-hydration.md)
(dashboard render and hydration), together with the Lighthouse ≥ 90 goal and
the two Profiler criteria.

- **Detail Sheets** for Debt, Goal, Recurring expense and Recurring income:
  still in their pages' initial JS (that's why `/dashboard/personal/debts`
  only drops 3 %). Their content is coupled to the Sheet (edit state, data
  fetched on open, sibling dialogs); deferring it is a refactor of its own.
- **React Compiler cost:** its memoization adds ~1 % on the public pages and
  ~120 kB on `/dashboard/personal/transactions` before deferring. It's
  reviewed with 56c's field figures.

## Landing and public pages (SPEC 56c)

### Method

- **Lighthouse:** same as in 56a (CLI 12.8.2, mobile profile, Playwright's
  Chromium in headless, median of 3), without a session, on `/`,
  `/legal/privacy`, `/legal/terms` and `/mcp`.
- **Bytes transferred for `/`:** a local Playwright script (outside the
  repo) with DevTools' "Fast 4G" network and the cache disabled via CDP. It
  adds up each request's `encodedDataLength`: "No scroll" 5 s after the
  `load` event; "With scroll" after scrolling to the end in 400 px steps and
  waiting 5 s. Median of 3, on mobile (Pixel 7) and desktop (1440 × 900).
- **Initial JS:** the sum of the `<script src>` in each route's HTML, raw
  and with gzip (as in 56a).

### Before

Measured on 2026-11-27 in production, on `master` (v0.3.1 with 56a, 56b and
57 merged).

**Mobile Lighthouse**

| Route            | Performance | LCP   | TBT      | CLS   | TTFB  | Weight   |
| ---------------- | ----------- | ----- | -------- | ----- | ----- | -------- |
| `/`              | 70          | 3.4 s | 914 ms   | 0.000 | 87 ms | 1,048 kB |
| `/legal/privacy` | 87          | 2.5 s | 388 ms   | 0.000 | 88 ms | 398 kB   |
| `/legal/terms`   | 89          | 2.5 s | 339 ms   | 0.000 | 91 ms | 397 kB   |
| `/mcp`           | 72          | 2.9 s | 1,022 ms | 0.000 | 88 ms | 706 kB   |

The TBT of `/` varies a lot between runs (530–1,947 ms).

**Initial JS**

| Route            | Chunks | JS     | gzip   |
| ---------------- | ------ | ------ | ------ |
| `/`              | 18     | 991 kB | 323 kB |
| `/legal/privacy` | 10     | 606 kB | 189 kB |
| `/legal/terms`   | 10     | 606 kB | 189 kB |
| `/mcp`           | 17     | 857 kB | 277 kB |

**Bytes transferred for `/`**

| Screen  | No scroll | With scroll |
| ------- | --------- | ----------- |
| Mobile  | 1,018 kB  | 2,948 kB    |
| Desktop | 1,560 kB  | 3,490 kB    |

Videos without scroll: the hero video (`hero-mobile.webm` 496 kB on mobile,
`hero.webm` 1,037 kB on desktop) and the posters of the hero, the demo and
`registros`. Scrolling down adds `registros.webm` (1,612 kB, the active
tab's clip) and `agentes.webm` (244 kB). The demo doesn't download without
play.

**Finding:** with `unoptimized`, `getImageProps` doesn't return `srcSet`, so
the two `<source>` elements of the hero's `<picture>` come out empty and the
`<img>` paints `hero-mobile-poster.webp` (720 × 1280) on desktop too. It's
fixed in step 6 (public page images).

### Videos

Re-encoded with FFmpeg from the masters in `video/renders/` and
`video/hero/renders/`, with the same frames and the same duration. Quality
is compared with SSIM against the master and with 1:1 crops of the same
frame (clips, at the card's width: 800 px).

| Video                           | Before   | After   | Settings                                         |
| ------------------------------- | -------- | ------- | ------------------------------------------------ |
| Clips (5 × MP4 + WebM + poster) | 12.6 MB  | 7.3 MB  | 1280 × 720, H.264 CRF 26, VP9 CRF 36             |
| `demo.mp4` / `demo.webm`        | 12.05 MB | 8.94 MB | 1920 × 1080, H.264 CRF 32 (was 31), VP9 CRF 53   |
| Hero (4 videos + 2 posters)     | 4.10 MB  | 2.99 MB | H.264 CRF 36 / 34 (was 32 / 31), VP9 CRF 45 (42) |
| **`public/videos`**             | 28.8 MB  | 19.8 MB |                                                  |

- **Clips:** at 800 px SSIM drops from 0.9967 to 0.9948 (MP4) and stays the
  same in WebM (0.974 → 0.973). No difference is visible in the crops.
- **Demo:** in H.264 the UI's thin separators (low-contrast lines) are lost
  from CRF 33; `aq-mode=3` and less deblocking don't fix it. VP9 keeps them
  up to CRF 53, so the savings come from the WebM, which is the first
  `<source>`. The MP4 (fallback) only goes up one point.
- **Hero:** SSIM 0.981 → 0.974 (desktop) and 0.983 → 0.978 (mobile). At 1:1
  the wood grain softens a bit; under the hero's shade it isn't noticeable.

### JS of the public pages

Turbopack's Bundle Analyzer with 56b's method (modules of the client's
initial chunks). Before, on `master`:

| Route           | Chunks | Initial JS | What was extra in the first paint                                                                                    |
| --------------- | ------ | ---------- | -------------------------------------------------------------------------------------------------------------------- |
| `/`             | 17     | 924.3 kB   | `motion-dom` 112.6 kB and `framer-motion` 21 kB (demo and tour, below the fold), `sonner` 35.1 kB, FieldHelp Popover |
| `/legal/[slug]` | 9      | 491.3 kB   | nothing: almost everything is `next` (460 kB)                                                                        |
| `/mcp`          | 16     | 789.3 kB   | `sonner` 35.1 kB, FieldHelp Popover (`@base-ui/react`, `@floating-ui/*`, `config/help.ts` 10.7 kB)                   |

After:

| Route           | Chunks | Initial JS         |
| --------------- | ------ | ------------------ |
| `/`             | 13     | 583.7 kB (−36.9 %) |
| `/legal/[slug]` | 9      | 491.3 kB           |
| `/mcp`          | 13     | 588.1 kB (−25.5 %) |

### Routes

`/`, `/legal/*` and `/mcp` come out as Partial Prerender (◐) in
`next build`, with the static shell. The only dynamic part is the header's
session island (`SiteHeaderSession`, which reads cookies inside a `Suspense`
whose fallback is the signed-out state). `getRepoStars` (`"use cache"` +
`cacheLife("hours")`) stays inside the prerendered shell (revalidates every
hour) and doesn't block it.

### What was applied

- **Re-encoded videos** (see above).
- **Video caching.** `/videos/*` answers with
  `public, max-age=604800, stale-while-revalidate=86400` in `Cache-Control`
  (`headers()` in `next.config.ts`).
- **Clips on approach.** `feature-clip.tsx` mounts the `<source>` elements
  when the card is less than one viewport away (`rootMargin: "100% 0px"`).
- **Hero after the LCP.** In the baseline the hero video started
  downloading 70–170 ms before the poster painted: the server painted it
  with `autoPlay` and its `<source>` elements. `hero-video.tsx` mounts the
  sources after `load` and on idle, and calls `play()`; now it starts
  ~0.5 s after the LCP. Without JS the poster stays.
- **Hero poster on desktop.** The `<picture>`'s `<source>` elements carry
  the file path; before they came out empty and desktop painted the mobile
  vertical poster.
- **Islands below the fold.** `DemoPlayer` and `FeatureTour` are loaded with
  `lazyWithPreload` (`landing-islands-lazy.tsx`): the server paints them
  the same and their JS, with `motion`'s, hydrates separately.
- **`McpUrlField`** uses `Label` instead of `FieldLabel` (it uses no help or
  state), and **`CopyButton`** requests `sonner` on copy: public pages have
  no `Toaster`.
- **Vercel Speed Insights** in `app/layout.tsx`, with `normalizeVitalsUrl`
  (`src/libs/vitals-url.ts`) in `beforeSend`.

### After

Measured on 2026-11-27 on the branch's Preview (commit `1cb1f16`, `iad1`),
with the same scripts as "Before". The Preview is accessed with a Vercel
share link (`_vercel_share`, 23 h), whose `_vercel_jwt` cookie is passed to
Lighthouse and Playwright, with `x-vercel-skip-toolbar: 1` so the Vercel
toolbar doesn't count. On `/` and `/mcp`, median of 5 runs, because TBT
varies a lot between runs.

**Mobile Lighthouse** (in parentheses, "Before")

| Route            | Performance | LCP           | TBT               | CLS   | TTFB  | Weight            |
| ---------------- | ----------- | ------------- | ----------------- | ----- | ----- | ----------------- |
| `/`              | 72 (70)     | 3.7 s (3.4 s) | 753 ms (914 ms)   | 0.000 | 86 ms | 903 kB (1,048 kB) |
| `/legal/privacy` | 95 (87)     | 2.4 s (2.5 s) | 174 ms (388 ms)   | 0.000 | 85 ms | 302 kB (398 kB)   |
| `/legal/terms`   | 95 (89)     | 2.4 s (2.5 s) | 159 ms (339 ms)   | 0.000 | 85 ms | 300 kB (397 kB)   |
| `/mcp`           | 91 (72)     | 2.5 s (2.9 s) | 313 ms (1,022 ms) | 0.000 | 87 ms | 616 kB (706 kB)   |

On `/`, the TBT of the 5 runs went from 332 to 1,381 ms and the LCP from 2.6
to 3.9 s.

**Initial JS**

| Route            | Chunks | JS              | gzip            |
| ---------------- | ------ | --------------- | --------------- |
| `/`              | 14     | 702 kB (991 kB) | 223 kB (323 kB) |
| `/legal/privacy` | 10     | 610 kB (606 kB) | 191 kB (189 kB) |
| `/legal/terms`   | 10     | 610 kB (606 kB) | 191 kB (189 kB) |
| `/mcp`           | 14     | 707 kB (857 kB) | 226 kB (277 kB) |

The legal pages go up 4 kB because of the root layout's Speed Insights
component.

**Bytes transferred for `/`**

| Screen  | No scroll           | With scroll         |
| ------- | ------------------- | ------------------- |
| Mobile  | 873 kB (1,018 kB)   | 2,178 kB (2,948 kB) |
| Desktop | 1,348 kB (1,560 kB) | 2,653 kB (3,490 kB) |

Without scroll no clip or demo is requested anymore. The hero video is, but
after the LCP. Desktop paints `hero-poster.webp` (50 kB) instead of the
mobile poster.

**Cache-Control:** `/videos/*` answers
`public, max-age=604800, stale-while-revalidate=86400` on the Preview.

### Pending

The Lighthouse ≥ 90 goal is met on `/legal/*`. On `/mcp` only TBT is missing
(313 ms against 200 ms). `/` doesn't get there: in the median run, the LCP
is the hero's `<h1>` (text), with ~1.9 s of "Render Delay". What's left is no
longer the landing's JS:

- **Render-blocking CSS.** A single 174 kB sheet (31 kB compressed) with the
  whole app's styles, including the dashboard's. The levers are splitting
  CSS by route group or `experimental.inlineCss` (CSS travels in the HTML;
  it affects the whole app and returning visitors' cache).
- **Style cost.** ~1 s of "Style & Layout" at 4× and unattributed long
  tasks of up to 836 ms, the same Tailwind 4 cost SPEC 57 found.
- **Field metrics.** With Speed Insights on, real users' p75 LCP and INP
  say whether the problem shows outside the lab before opening a spec for
  it.

## Series summary (56a, 56b, 56c)

From 56a's baseline (v0.3.1, 2026-11-26) to the close of 56c (v0.4.0). Each
row compares measures with the same method. When the final figure came from
SPEC 57, which continued the series in the dashboard, it's noted.

| Metric                                          | Before         | After          | Difference | Spec      |
| ----------------------------------------------- | -------------- | -------------- | ---------- | --------- |
| `/dashboard/personal` document                  | 739 ms         | 517 ms         | −30 %      | 56a       |
| `/` document                                    | 266 ms         | 210 ms         | −21 %      | 56a       |
| Reading a whole workspace with RLS              | ~38 ms         | 2–6 ms         | −85–95 %   | 56a       |
| `/dashboard/personal` initial JS (`next build`) | 2,003 kB       | 1,314 kB       | −34 %      | 56b       |
| `/dashboard/personal/reports` initial JS        | 1,986 kB       | 1,253 kB       | −37 %      | 56b       |
| `/dashboard/personal/debts` initial JS          | 1,774 kB       | 1,578 kB       | −11 %      | 57        |
| Components hydrating Movements (mobile)         | 2,307          | 1,695          | −27 %      | 57        |
| `/` initial JS (the HTML's `<script>`)          | 991 kB         | 702 kB         | −29 %      | 56c       |
| `/mcp` initial JS                               | 857 kB         | 707 kB         | −18 %      | 56c       |
| `/` bytes without scroll (mobile, Fast 4G)      | 1,018 kB       | 873 kB         | −14 %      | 56c       |
| `/` bytes scrolling to the end (mobile)         | 2,948 kB       | 2,178 kB       | −26 %      | 56c       |
| `public/videos`                                 | 28.8 MB        | 19.8 MB        | −31 %      | 56c       |
| `/legal/*` mobile Lighthouse                    | 87–89          | 95             | +6–8       | 56c       |
| `/mcp` mobile Lighthouse                        | 72             | 91             | +19        | 56c       |
| `/` mobile Lighthouse                           | 67 (LCP 3.4 s) | 72 (LCP 3.7 s) | +5         | 56a → 56c |
| `/` TBT                                         | 1,217 ms       | 753 ms         | −38 %      | 56a → 56c |

**What wasn't met:** the Lighthouse ≥ 90 / LCP ≤ 2.5 s / TBT ≤ 200 ms goal
on `/` and in the dashboard. In the dashboard Performance stays at 50–57
depending on the machine (56b and 57). In both cases the cause is no longer
the JS being downloaded: it's the LCP of a figure or a title that waits for
streaming or CSS, and the cost of styles and `react-dom` with the 4× CPU.
The levers are in 56b's, 56c's and 57's "Pending". Since 56c, Speed
Insights' field metrics decide which to tackle first.

## Render and hydration (SPEC 57)

### Method

56b's measures (mobile Lighthouse and Profiler) plus two new ones. The
scripts live in `tmp/perf-57/` (git-ignored) and use the test account from
`.env.local`:

- **React commits** (`measure.mjs`). A build with profiling
  (`pnpm next build --profile` + `pnpm next start`) and a minimal DevTools
  hook (`__REACT_DEVTOOLS_GLOBAL_HOOK__`) injected before the page's
  scripts. On each commit it records the root's `actualDuration` and counts
  the components that rendered: those that mount or carry the
  `PerformedWork` flag. Subtrees React reused untouched are skipped, just
  like DevTools' Profiler.
  - **Profiler:** 56b's three interactions, at 1440 × 900 and without CPU
    throttling. The longest commit, how many components it renders and the
    interaction's total are recorded. The tutorial the test account opens is
    removed from the DOM without marking it as completed.
  - **Render on load** (hydration and what mounts afterwards): every commit
    from opening the route until 3 s without commits, with the CPU at 4×
    (like mobile Lighthouse) and at 412 × 823 and 1440 × 900.
    `networkidle` doesn't work as the end: with the CPU at 4×, the
    `Suspense` boundaries keep hydrating more than 8 s later.
  - **By region:** each component's own time (its `actualDuration` minus its
    children's) is added to the DOM region where it paints: aside, header,
    bottom bar, dialogs and sheets, each `data-tour` in `main` or "no DOM"
    (providers and components that only have effects). Turbopack minifies
    names even with `--profile`, so it's grouped by region and not by
    component.
- **RSC payload** (`measure.mjs` and `rsc-rows.mjs`). The
  `self.__next_f.push([1, …])` strings from each route's HTML, joined: it's
  what React serializes to hydrate (client component props and the server
  tree). It's measured in bytes and split by Flight protocol row.
  `self.__next_f` doesn't work read from the page, because Next empties it
  when processing it.
- **Lighthouse** (`lighthouse.mjs`). 56a/56b's method: base A and control B
  interleaved run by run, median of 3 and each run's `benchmarkIndex`.
  Against a Preview it uses `VERCEL_AUTOMATION_BYPASS_SECRET`.

### Before

Measured on 2026-11-26 on `master` (`de555fb`, with SPEC 56b merged), on
the local production build against the remote Supabase.

**Local mobile Lighthouse** (`next start` without profiling, median of 3)

| Route                              | Performance | LCP   | TBT      | CLS   | `benchmarkIndex`  |
| ---------------------------------- | ----------- | ----- | -------- | ----- | ----------------- |
| `/dashboard/personal`              | 44          | 5.1 s | 3,270 ms | 0.000 | 1,054, 873, 930   |
| `/dashboard/personal/transactions` | 47          | 5.1 s | 3,120 ms | 0.000 | 834, 750, 905     |
| `/dashboard/personal/reports`      | 42          | 6.5 s | 4,245 ms | 0.002 | 669, 1,431, 1,009 |

The machine's CPU was below the criterion's minimum (1,200) in 8 of 9 runs,
and the server runs on the same machine. It serves as an order-of-magnitude
reference, not to close the criterion. Reports' LCP is the period balance's
`dd`. 93 % of its time is "Render Delay" (6.1 s, with 490 ms of TTFB): the
HTML has already arrived and the main thread is busy. On that run's main
thread there are 6.3 s of script evaluation and **2.8 s of style and
layout**. The latter hadn't been measured in 56b: the `:has()` selectors of
the per-workspace theme (`globals.css`) and of the bottom bar
(`[body:has([role='dialog'])_&]:hidden`) are candidates, because they
invalidate styles on every DOM change during streaming.

**Profiler** (without CPU throttling)

| Interaction              | Longest commit | Components in that commit | Commits | Total components |
| ------------------------ | -------------- | ------------------------- | ------- | ---------------- |
| Search in Movements      | 94 ms          | 1,466                     | 10      | 1,590            |
| Change month in Reports  | 24 ms          | 268                       | 27      | 3,370            |
| Open the movement dialog | 63 ms          | 225                       | 8       | 298              |

Between runs, the longest commit varies: 89–119 ms when searching, 24–37 ms
when changing month and 18–63 ms when opening the dialog. None goes over
200 ms without CPU throttling. When searching, the longest commit repaints
the whole table (526 components) and the row actions (444). It's triggered
by the new page arriving from the server, not by each keystroke. Changing
month mostly repaints the trend chart (189 components).

**Render on load** (4× CPU)

| Route                              | Screen    | Total render | Commits | Longest commit | Components |
| ---------------------------------- | --------- | ------------ | ------- | -------------- | ---------- |
| `/dashboard/personal`              | 412 × 823 | 3,943 ms     | 42      | 887 ms         | 1,199      |
| `/dashboard/personal`              | 1440×900  | 3,877 ms     | 38      | 745 ms         | 1,477      |
| `/dashboard/personal/transactions` | 412 × 823 | 3,696 ms     | 33      | 1,673 ms       | 2,307      |
| `/dashboard/personal/transactions` | 1440×900  | 3,550 ms     | 27      | 1,712 ms       | 2,182      |
| `/dashboard/personal/reports`      | 412 × 823 | 4,058 ms     | 40      | 1,193 ms       | 1,667      |
| `/dashboard/personal/reports`      | 1440×900  | 4,771 ms     | 52      | 786 ms         | 2,363      |

By region (own time, ms · components), 412 × 823 unless noted:

| Region                              | `/personal`       | `/transactions`   | `/reports`        |
| ----------------------------------- | ----------------- | ----------------- | ----------------- |
| Trend chart (`*-trend`)             | 1,481 · 624       | —                 | 1,707 · 669       |
| Movements table                     | —                 | 766 · 857         | —                 |
| Table row actions                   | —                 | 226 · 460         | —                 |
| No DOM (providers and effects)      | 572 · 202         | 482 · 551         | 632 · 299         |
| Header (quick actions, title, help) | 299 · 44          | 310 · 44          | 161 · 49          |
| Aside (hidden on phones)            | 164 · 52          | 169 · 52          | 40 · 52           |
| Bottom bar (hidden on desktop)      | 57 · 22 (desktop) | 63 · 22 (desktop) | 65 · 22 (desktop) |
| Quick actions sheet (auto-opened)   | 69 · 63           | 60 · 63           | 39 · 63           |

What shows:

- The shell hydrates on both screens what's only visible on one: on phones,
  the desktop aside's 52 components, and on desktop, the bottom bar's 22.
  On phones, also, the quick actions sheet opens by itself on entry
  (SPEC 15) and mounts its 63 components.
- The trend chart is the most expensive part of Summary and Reports (~1.5 s
  with the CPU at 4×), even though its chunk was already deferred (56b). The
  download is deferred, but Recharts' mounting still happens on load.
- In Movements, the table and its row actions add up to ~1 s and make the
  load's longest commit (1.7 s): the 50 rows hydrate at once.

**RSC payload**

| Route                              | RSC      | HTML     | `className` in the RSC | Heaviest row                                  |
| ---------------------------------- | -------- | -------- | ---------------------- | --------------------------------------------- |
| `/dashboard/personal`              | 204.3 kB | 400.9 kB | 85.3 kB (42 %)         | Quick actions context: 7.1 kB                 |
| `/dashboard/personal/transactions` | 146.4 kB | 491.8 kB | 49.5 kB (34 %)         | Filters with categories and accounts: 14.5 kB |
| `/dashboard/personal/reports`      | 166.8 kB | 352.7 kB | 63.1 kB (38 %)         | Quick actions context: 7.1 kB                 |

The quick actions context travels on every Personal route. In the test
account it carries 19 categories (5.6 kB) and 3 accounts (1.2 kB), with no
goals, debts, receivables, pending payments or active recurring incomes. In
an account with that data, each list is added to every route. The weight
that repeats most is the Tailwind classes of the server components
(34–42 %). No single row dominates: the payload is spread over ~300 rows.

### After

Measured on 2026-11-26 locally, with the same scripts. The control is a
`master` worktree (`de555fb`) served at the same time on another port, with
the runs interleaved. Lighthouse doesn't send the `tesoro-viewport` cookie,
so each run is a first visit. The render on load does carry it, like a
returning visit.

**Mobile Lighthouse on the branch's Preview**: Performance **57**. The
project owner measured it by hand with `lighthouse.mjs`, and only that
figure is noted here.

**Local mobile Lighthouse** (median of 3, interleaved, `benchmarkIndex`
1,558–1,778 in every run)

| Route                              | Branch                        | Control (`master`)            |
| ---------------------------------- | ----------------------------- | ----------------------------- |
| `/dashboard/personal`              | 52 · 5.9 s · 1,084 ms · 0.000 | 53 · 5.8 s · 1,099 ms · 0.000 |
| `/dashboard/personal/transactions` | 60 · 4.8 s · 889 ms · 0.000   | 55 · 4.8 s · 1,541 ms · 0.000 |
| `/dashboard/personal/reports`      | 50 · 6.0 s · 1,348 ms · 0.002 | 53 · 5.9 s · 952 ms · 0.002   |

Performance · LCP · TBT · CLS. Between runs of the same version, TBT varies
±500 ms. On Reports, with 5 interleaved runs, the medians land at 1,298 ms
(branch) and 1,331 ms (`master`): no difference. With the
`tesoro-viewport=mobile` cookie (returning visit), Movements drops to
767–844 ms. The 90 / 2.5 s / 200 ms goal is **not met**: the LCP doesn't
depend on client render (see "LCP").

**Render on load** (4× CPU, with the viewport cookie, `master` → branch)

| Route                              | Screen    | Total render     | Components    | Longest commit |
| ---------------------------------- | --------- | ---------------- | ------------- | -------------- |
| `/dashboard/personal`              | 412 × 823 | 1,792 → 1,695 ms | 1,289 → 1,287 | 386 → 368 ms   |
| `/dashboard/personal`              | 1440×900  | 2,132 → 1,535 ms | 1,837 → 1,953 | 508 → 238 ms   |
| `/dashboard/personal/transactions` | 412 × 823 | 1,807 → 1,587 ms | 2,307 → 1,695 | 813 → 656 ms   |
| `/dashboard/personal/transactions` | 1440×900  | 1,694 → 1,525 ms | 2,182 → 1,598 | 797 → 778 ms   |
| `/dashboard/personal/reports`      | 412 × 823 | 2,606 → 2,437 ms | 2,211 → 1,847 | 560 → 549 ms   |
| `/dashboard/personal/reports`      | 1440×900  | 2,341 → 2,069 ms | 3,135 → 2,865 | 400 → 283 ms   |

CLS stays the same on all of them (≤ 0.003).

**Profiler** (without CPU throttling, `master` → branch)

| Interaction              | Longest commit | Total components |
| ------------------------ | -------------- | ---------------- |
| Search in Movements      | 47.8 → 30.4 ms | 1,590 → 1,080    |
| Change month in Reports  | 17.1 → 16.4 ms | 4,138 → 3,638    |
| Open the movement dialog | 35.1 → 29.2 ms | 298 → 295        |

No commit goes over 200 ms. When changing month, almost everything is the
~25 frames of Recharts' animation, of ~136 components each. That's why the
total varies between 3,600 and 4,050 in both versions.

**Initial JS per route** (the HTML's `<script>`, `master` → branch)

| Route                                  | JS               |
| -------------------------------------- | ---------------- |
| `/dashboard/personal`                  | 1,354 → 1,356 kB |
| `/dashboard/personal/transactions`     | 1,503 → 1,495 kB |
| `/dashboard/personal/reports`          | 1,428 → 1,415 kB |
| `/dashboard/personal/debts`            | 1,774 → 1,578 kB |
| `/dashboard/personal/goals`            | 1,559 → 1,416 kB |
| `/dashboard/personal/recurring`        | 1,436 → 1,417 kB |
| `/dashboard/personal/recurring-income` | 1,567 → 1,422 kB |

Recurring expenses barely drops: the heavy part of its Sheet (history and
payment dialog) is already brought in by the same page's upcoming payments
list. On `/dashboard/personal`, Turbopack now splits the budgets card's
modules into two chunks (one for `loading.tsx` and another for `page.tsx`);
the Sheets' code doesn't come in.

**RSC payload.** In the test account it stays the same (204.6 against
204.3 kB): it has none of what stopped traveling in the layout. With a
temporary debt, receivable, goal, recurring expense and recurring income
(deleted afterwards), `/dashboard/personal` goes from 212.7 to 210.7 kB, and
Movements and Reports drop the same (−1.8 and −1.9 kB). In a real account,
each list is saved on every Personal route.

### LCP

The LCP is the KPIs' figure (`summary-kpis` and `reports-kpis`). For a text
figure, Lighthouse's "Render Delay" counts everything that happens after the
TTFB, including the wait for the streaming chunk. Measured locally
(`stream-timing.mjs` and `reveal-timing.mjs`, 4× CPU):

1. **Arrival.** The figure's HTML arrives 0.5–0.9 s after the first byte,
   because of the auth → workspace → server queries chain.
2. **Reveal.** From arrival until React shows it takes 0.1–1.1 s. React 19
   batches streaming reveals (`$RC` waits for `$RT + 300 ms`) and the figure
   is nested in two `Suspense` boundaries (the layout's preferences and the
   page).
3. **Paint.** From reveal to paint takes 0.3–0.7 s, almost always without
   long tasks in between. A load spends 1.1–1.8 s recalculating styles
   (~1 ms per element at 4×). According to `SelectorStats`, selector
   matching is only ~240 ms; the rest is style calculation (Tailwind 4's
   and the theme's custom properties).

Tried and reverted, without measurable change:

- Passing the layout's preferences as a promise, so as not to wait for the
  profile before the page. The figure still arrives at ~500 ms: both chains
  start with authentication.
- Giving a subject to the per-workspace primary's `:has()`
  (`[data-workspace-root]:has(…)`). The style cost didn't move.
- `content-visibility: auto` on what goes below the KPIs (injected
  prototype).

Moving table rows (`ui/table.tsx` without `"use client"`) and
recommendation items to the server was also reverted: they lowered
hydration, but raised `/dashboard/personal`'s RSC payload by 3.4 to 5.9 kB.

### What was applied

- **Shell by screen size.** The `tesoro-viewport` cookie (the client writes
  it and the layout reads it) says whether to mount the aside's column or
  the bottom bar, the quick actions sheet and `RowActions`' inline buttons.
  Without a cookie (first visit) both variants mount, as before, until the
  screen crosses 768 px.
- **Quick actions data on demand.** Goals, debts, receivables, unpaid
  recurring expenses and recurring incomes no longer travel in the layout.
  They're requested with `GET /api/quick-actions/form-data` when the form
  opens or when hovering its trigger. It's a Route Handler and not a server
  action, because an action re-renders the router and queues up with the
  others.
- **Mount on open.** The quick actions' dialogs, the shortcuts sheet and
  each Movements row's dialogs mount the first time they open
  (`useOpenedOnce`).
- **Tutorials.** The steps' texts (`config/tutorial-steps.ts`) are
  downloaded with driver.js, and the automatic start watches the DOM after
  `load` and on idle.
- **Deferred Sheets.** Debt, Goal, Recurring expense and Recurring income
  keep the header and state in the Sheet and defer the body
  (`…-sheet-body.tsx`).

### Pending

The Lighthouse ≥ 90 goal is beyond what can be done in render and
hydration. If it's picked up again, it goes in a spec of its own, with these
levers in order:

- **LCP:** have the KPIs' figure arrive in the first chunk. For that, fetch
  Summary's and Reports' data in a single round trip to the database (the
  Personal workspace id from the session and a KPI RPC), or cache it per
  user with tag invalidation. The latter clashes with 56a's rule of not
  caching user data across requests.
- **TBT:**
  - paint charts as static SVG and mount Recharts on interaction (about
    1.5 s at 4× on Summary and Reports);
  - fewer client components in the shell (aside, header and providers);
  - review Tailwind 4's style cost (1.1–1.8 s per load at 4×).
- **Goal:** for a signed-in dashboard, use field metrics as the main
  criterion (p75 LCP and INP, 56c's Speed Insights), with Lighthouse as a
  guide.
