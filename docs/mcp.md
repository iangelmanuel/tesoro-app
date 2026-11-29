# MCP server

Technical guide to Tesoro's MCP server ([SPEC 34](../specs/34-mcp-server-for-ai-agents.md)):
how it's built, how to test it and how to add a tool. The product behavior is
in [`product.md`](product.md#ai-agents-mcp) and the user guide, on the public
`/mcp` page.

## Architecture

```text
Agent (Claude, ChatGPT…)
  │ 1. POST /api/mcp without token → 401 + WWW-Authenticate
  │ 2. GET /.well-known/oauth-protected-resource/api/mcp → authorization_servers
  │ 3. Dynamic registration, login and PKCE against Supabase Auth (OAuth 2.1)
  │    └─ /oauth/consent: the user authorizes and picks the access level
  │ 4. POST /api/mcp with Authorization: Bearer <token>
  ▼
app/api/mcp/route.ts
  ├─ auth.ts          getClaims (JWKS signature, exp, client_id) + getUser (live session)
  ├─ consumeRateLimit (features/rate-limits/service.ts): 120 calls per minute
  ├─ context.ts       access (mcp_connections), currency, last_used_at
  ├─ server.ts        stateless McpServer; writes hidden with read access
  └─ catalog.ts       the tools (tools/read, tools/write)
```

- **OAuth.** Supabase's OAuth 2.1 server (beta) handles it. Tesoro only
  provides the consent screen (`app/oauth/consent/page.tsx`) and the
  discovery metadata (`app/.well-known/*`, built in
  `src/features/mcp/discovery.ts`). Clients register themselves (dynamic
  registration).
- **Transport.** Stateless Streamable HTTP with
  `WebStandardStreamableHTTPServerTransport` and `enableJsonResponse`. One
  `McpServer` is created per request. `GET` and `DELETE` answer 405.
- **Identity.** `auth.ts` creates a Supabase client with the publishable key
  and the agent's Bearer: everything goes through RLS as the user. Never
  `service_role`.
  - `getClaims` validates the signature (the project's ES256 keys) and
    requires the `client_id` claim: a browser session token gets 401.
  - `getUser(token)` confirms the session is still alive. Revoking an agent
    (`revokeGrant`) deletes its session and the next call gets 401.
  - An account marked for deletion gets 403.
- **Client by context.** The route runs everything inside
  `runWithSupabaseClient(ctx.supabase, …)` (`src/libs/supabase/server.ts`):
  there `createClient()` returns the agent's client instead of reading
  cookies. That way the tools reuse the UI's queries (reports, score,
  budgets…) without changing them. Functions that read the session with
  `auth.getUser()` without a token, like `getPersonalWorkspace`, do **not**
  work inside.
- **Access.** `mcp_connections.access` (`read` or `write`) per agent.
  Without a row, one is created with `read`. With `read`, the `write`,
  `manage` and `undo` group tools are registered disabled (out of
  `tools/list`) and the route answers the read-only error if they're called.
- **Writes.** They use the services shared with the Server Actions
  (`transactions/service.ts`, with its messages in
  `transactions/transaction-errors.ts`, `accounts/transfer-service.ts`,
  `debts/entry-payment-service.ts` (payments and extra payments),
  `debts/entry-service.ts` (edit, delete and move entries),
  `debts/receivable-service.ts`, `goals/contribution-service.ts`,
  `categories/service.ts` and the create and edit services from SPEC 44)
  and the same prefills as the movement dialog
  (`recurring-expenses/payment.ts`, `recurring-incomes/receipt.ts`), never
  tables or RPCs directly. All or nothing: everything is validated before
  writing. The exception is `import_statement`, which inserts the already
  validated rows in bulk (one insert per table).
- **Missing data.** If a required value is missing or ambiguous, the tool
  doesn't write and answers `status: "needs_input"` (see below).
- **Log and undo.** `operations.ts` stores every write in `mcp_operations`
  and `mcp_operation_rows` (before and after snapshot). The
  `undo_mcp_operation` RPC restores in one transaction and aborts if a row
  changed afterwards. If a write fails halfway, it's stored as `failed` and
  compensated with the same RPC.

## Statements, payments and missing data

[SPEC 43](../specs/43-mcp-statements-payments-and-analysis.md) adds these
tools:

| Tool                       | What it does                                                                |
| -------------------------- | --------------------------------------------------------------------------- |
| `import_statement`         | Brings an account up to date with up to 400 rows of a statement             |
| `record_debt_payment`      | Payment or extra payment to a card or a loan                                |
| `collect_receivable`       | Collects a receivable ("Me deben"), one-off or monthly (SPEC 39 allocation) |
| `update_debt_entry`        | Edits a debt entry (SPEC 42 rules)                                          |
| `delete_debt_entry`        | Deletes a debt entry                                                        |
| `pay_recurring_expense`    | Pays the oldest unpaid occurrence of a recurring expense                    |
| `receive_recurring_income` | Receives a recurring income (SPEC 38 allocation)                            |
| `record_goal_contribution` | Contribution (`in`) or withdrawal (`out`) for a goal                        |
| `get_account_balance`      | An account's balance on a date and the difference to reconcile              |
| `get_spending_breakdown`   | Totals by category and counterparty against the previous period             |
| `list_upcoming_payments`   | What's due in the next N days and what's overdue, separately                |
| `get_recommendations`      | Active recommendations and the score breakdown by factor                    |

Payments, recurring items and goals are Personal only. Every write leaves its
log and is reverted with `undo_operation`.

### `needs_input`

Write tools (and `get_account_balance`) return it when a required value is
missing or ambiguous: nothing is saved and each field brings the question for
the user and its options. Questions and options are in Spanish, like the UI.

```json
{
  "status": "needs_input",
  "missing": [
    {
      "field": "account_id",
      "row": 0,
      "question": "¿Cuál es la cuenta?",
      "options": [
        { "id": "…", "label": "Efectivo" },
        { "id": "…", "label": "Nequi" }
      ]
    }
  ]
}
```

- Account and category go by id or by name (`account`, `category`). A name
  that matches several, or none, is asked about.
- Without an account: with a single active account that one is used; with
  several, it's asked about. Payments and recurring items first use the
  default account (SPEC 41).
- The pieces live in `tools/shared.ts` (`needsInput`, `NEEDS_INPUT_HINT`)
  and `tools/write/references.ts` (`resolveAccount`, `resolveCategory`).

### Bank statement

The agent reads the statement (PDF, image or CSV) and sends rows: a negative
amount leaves the account, a positive one enters it; `transfer_account_id`
turns it into a transfer with another of the user's accounts.

1. Preview (`dry_run` is `true` by default):

   ```json
   {
     "workspace_id": "…",
     "account": "Bancolombia",
     "statement_balance": 1250000,
     "statement_end_date": "2026-11-30",
     "rows": [
       { "date": "2026-11-11", "description": "UBER *TRIP", "amount": -45000 },
       { "date": "2026-11-15", "description": "Nómina", "amount": 3200000 }
     ]
   }
   ```

   It answers `ready`, `duplicates` (same account, type and amount within
   ±2 days, against what's recorded or against an earlier row of the
   statement), `needsInput`, `suggestions` (the category of the last movement
   with the same description in 180 days) and `reconciliation` (balance
   before and after against the statement).

2. With `dry_run: false` it creates everything in a single operation.
   Duplicates are skipped except the indexes in `include_rows`; a row without
   a category uses the suggested one.

The analysis lives in `tools/write/statement.ts`: the pure logic (row
schema, probable duplicates and reconciliation) in `statement-rows.ts` and
the reads in `statement-queries.ts`.

### Paying a debt

```json
{ "workspace_id": "…", "debt_id": "…", "amount": 350000 }
```

Today's date, the debt's default account and the description "Pago {debt} ·
{month}". Debt tools store the debt, the payment, its entries and its
allocations in the log (`tools/write/debt-snapshots.ts`), in the order
`undo_mcp_operation` needs. Allocations of monthly receivables and recurring
incomes are restored at the end, per payment or per movement (migration
`mcp_more_operation_tables`).

## Creating and editing entities

[SPEC 44](../specs/44-mcp-create-and-edit-entities.md) adds one tool per
entity and action (group `manage`, "Crear y editar" on `/mcp`):

| Tool                                                    | Entity                           | Workspace            |
| ------------------------------------------------------- | -------------------------------- | -------------------- |
| `create_account` / `update_account`                     | Accounts                         | Personal and Empresa |
| `create_debt` / `update_debt`                           | Cards and loans                  | Personal             |
| `create_receivable` / `update_receivable`               | Receivables (one-off or monthly) | Personal             |
| `create_recurring_expense` / `update_recurring_expense` | Recurring expenses               | Personal             |
| `create_recurring_income` / `update_recurring_income`   | Recurring incomes (SPEC 38)      | Personal             |
| `create_goal` / `update_goal`                           | Savings goals                    | Personal             |
| `set_budget`                                            | A category's budget for a month  | Personal             |

- **Same rules as the UI.** Each tool validates with its feature's Zod schema
  and writes with the service the action uses: `accounts/service.ts`,
  `debts/service.ts`, `recurring-expenses/service.ts`,
  `recurring-incomes/service.ts`, `goals/service.ts` and
  `budgets/service.ts`. Each service returns `before` and `after` for the
  log.
- **Editing** only changes the fields sent: the tool merges what's stored
  with what's sent and validates the whole entity. A debt's type and a
  receivable's collection type don't change.
- **`needs_input`** when a required value is missing, when a field doesn't
  apply to the type (`closing_day` on a loan) or when an account, category or
  entity name is ambiguous. Each frequency of a recurring income asks for its
  days.
- **Duplicates.** Creating with the name (ignoring case and accents) of
  another active entity of the same type answers `needs_input` on
  `confirm_duplicate`. With `confirm_duplicate: true` it's created anyway.
  For accounts, the `accounts_unique_name` unique index doesn't allow it.
- **Empresa.** Accounts only. The other entities only exist in Personal and
  answer `PERSONAL_ONLY`.
- **Undo.** Every create and update leaves its row in the log. Undoing a
  create deletes the entity only if nothing references it. If it already has
  movements, transfers, payments, contributions, adjustments or recurring
  items using it as the default account, `undo_mcp_operation` fails with the
  reason and deletes nothing (`mcp_row_references` checks the foreign keys).
  The operation stays `applied` and can be undone later. Undoing an update
  only restores the entity's fields: payments aren't touched.

Shared pieces in `tools/write/entities.ts`: `parsePatch`, `resolveEntity`,
`duplicateName`, `habitualAccount`, `entityCategory` and `commitEntity`.

### Creating a recurring expense

```json
{
  "workspace_id": "…",
  "name": "Netflix",
  "amount": 44900,
  "category": "Suscripciones",
  "day_of_month": 5
}
```

Monthly by default, starting today. If there's already an active "netflix":

```json
{
  "status": "needs_input",
  "missing": [
    {
      "field": "confirm_duplicate",
      "question": "Ya existe un gasto fijo activo con ese nombre: \"Netflix\". ¿Es otro distinto? …",
      "options": [{ "id": "…", "label": "Netflix" }]
    }
  ]
}
```

### Editing a goal

```json
{ "workspace_id": "…", "goal": "Viaje", "target_amount": 6000000 }
```

It changes the target; the name and the date stay the same.

## Testing locally

1. `pnpm dev`.
2. Supabase's OAuth server builds the consent URL with the project's **Site
   URL**. For the full login, the app at that Site URL must have this code:
   use a deployed preview or, only while testing, set
   `http://localhost:3000` as Site URL and `NEXT_PUBLIC_SITE_URL`.
3. Open [MCP Inspector](https://github.com/modelcontextprotocol/inspector):

   ```bash
   npx @modelcontextprotocol/inspector
   ```

   **Streamable HTTP** transport, URL `<SITE_URL>/api/mcp`. The Inspector
   discovers the OAuth server, registers, opens `/oauth/consent` and, after
   **Autorizar** (Authorize), lists the tools.

4. Without login, quick checks:

   ```bash
   # 401 with WWW-Authenticate
   curl -i -X POST <SITE_URL>/api/mcp -H "Content-Type: application/json" \
     -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
   # Metadata
   curl <SITE_URL>/.well-known/oauth-protected-resource/api/mcp
   curl <SITE_URL>/.well-known/oauth-authorization-server
   ```

5. Claude Code: `claude mcp add --transport http tesoro <SITE_URL>/api/mcp`
   and then `/mcp` to sign in.

## Adding a tool

1. Create one file per tool in `src/features/mcp/tools/read/` or
   `tools/write/`, named after the tool in kebab-case
   (`record_debt_payment` → `record-debt-payment.ts`), and define the tool
   with `defineTool({ name, group, title, description, input, annotations, run })`.
   What several tools share goes in a separate module
   (`debt-entry-shared.ts`, `debt-entity.ts`, `transfer-queries.ts`), and the
   pure logic in one with its test (`debt-entry-values.ts`,
   `debt-fields.ts`, `transfer-input.ts`, `recurring-income-fields.ts`). Tool
   rules:
   - `name` in English `snake_case`; title, description and errors in
     Spanish (they're user-facing, like the UI);
   - `input` is a `z.object`: the SDK turns it into the tool's JSON Schema
     and validates the input before calling `run`;
   - reads with `readOnlyHint: true`; deletes and undo with
     `destructiveHint: true`;
   - a workspace tool receives `workspace_id` and resolves it with
     `resolveWorkspace(ctx, id)` (or `{ writable: true }` to write);
   - it answers with `toolResult(summary, data)` or `toolError(message)`;
     amounts carry `currency: ctx.currency`.
2. Add it to `MCP_TOOLS` in `catalog.ts`. The server registers it and the
   `/mcp` page shows it without further changes. `catalog.test.ts` keeps a
   snapshot of each tool's name, description and input schema: a new tool
   updates it on purpose (`pnpm test -u`), but a change to an existing one
   breaks connected agents and goes in its own spec.
3. If it writes:
   - use (or extract) a service that the UI action also uses;
   - validate every row before writing and answer errors with `batchError`
     (`tools/write/batch.ts`);
   - accept `dry_run`;
   - if a required value is missing or ambiguous, answer `needsInput` and
     add `NEEDS_INPUT_HINT` to the description;
   - record every touched row in `changes` and close with
     `commitOperation`; if it fails halfway, `compensateOperation`;
   - if it touches a new table, add it to `SNAPSHOT_TABLES` and to the
     `check` of `mcp_operation_rows.table_name` in a migration.

## If the Supabase OAuth API changes

Supabase's OAuth server is in beta. All its usage lives in:

- `app/oauth/consent/page.tsx` and `src/features/mcp/connection-service.ts`
  (`getAuthorizationDetails`, `approveAuthorization`, `denyAuthorization` and
  `revokeGrant`; the actions in `actions.ts` only validate and call it), plus
  `listGrants` in `queries.ts`;
- `src/features/mcp/auth.ts` (`client_id` claim);
- `src/features/mcp/discovery.ts` (path of the
  `/.well-known/oauth-authorization-server/auth/v1` metadata).

Configuration: Supabase dashboard → Authentication → OAuth Server (on, route
`/oauth/consent`, dynamic registration) and `[auth.oauth_server]` in
`supabase/config.toml`.
