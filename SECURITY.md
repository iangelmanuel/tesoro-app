# Security Policy

Tesoro handles personal and business financial information. We take security
seriously and appreciate every responsible report.

## Supported versions

| Version | Supported          |
| ------- | ------------------ |
| 1.1.x   | :white_check_mark: |
| < 1.1   | :x:                |

**Current version**: 1.1.0. It adds end-to-end tests in CI, error monitoring
with Sentry (errors only, production only, with user data stripped before
sending) and Vercel Web Analytics on the public pages (SPEC 60), on top of
the three-round security audit and the SPEC 58 hardening (security headers,
per-user rate limiting, MCP agent authority enforced in the database and a
hardened CI).

## Reporting a vulnerability

### 🔐 Private disclosure

**Please DO NOT open a public issue to report vulnerabilities.**

Use one of these private channels:

1. **GitHub**: [Report a vulnerability](https://github.com/iangelmanuel/tesoro-app/security/advisories/new)
   (private Security Advisories).
2. **Email**: [iangelmanuel02@gmail.com](mailto:iangelmanuel02@gmail.com) with
   the subject `SECURITY: [Short description]`.

### 📋 What to include

- **Type of vulnerability** (XSS, CSRF, injection, RLS bypass, data leak
  between users, etc.)
- **Location** (file path, URL, affected table or policy)
- **Steps to reproduce it**
- **Proof of concept** (if applicable)
- **Estimated impact**
- **Suggested mitigation** (if you have one)

### ⏱️ Response times

- **Initial response**: within 48 hours
- **Status update**: within 5 business days
- **Fix**: depending on severity
  - **Critical**: 24–72 hours
  - **High**: 1–2 weeks
  - **Medium**: 2–4 weeks
  - **Low**: next release

### 🏆 Recognition

We thank those who research and report responsibly:

- Acknowledgment of your contribution (with your permission)
- Credit in the security advisory
- A mention in the Hall of Fame (optional)

## Security model

### 🗄️ Data and Supabase

- **Row Level Security (RLS)** enabled on every table with user data: each
  user can only read and write their own records.
- **Isolated workspaces**: _Personal_ and _Business_ data are separated by
  workspace and checked against the authenticated user.
- **Publishable key vs. service key**: the client only uses Supabase's
  publishable key. The `service_role` (or secret) key is never exposed to the
  browser nor stored in the repository.
- **Authentication**: handled by Supabase Auth; sessions are validated on the
  server before any data access.
- **Scheduled jobs** (`pg_cron`): the ones that go through rows of every user
  isolate each row, so one row never stops the work for the rest.

### 🤖 AI agents (MCP)

- Agents connect with OAuth 2.1 and each one has its own permission
  (read-only or write), which the database enforces with restrictive
  policies, not only the endpoint.
- A revoked agent stops reading and writing immediately; it cannot delete the
  account or the business, upload avatars, raise its own permission or rewrite
  the undo history.
- An agent token is only valid on `/api/mcp`: the rest of the app rejects it.

### 🧱 HTTP headers

- Static `Content-Security-Policy` with `frame-ancestors 'none'`,
  `object-src 'none'` and explicit external origins. It has no nonce so it
  doesn't break prerendering; that's why `script-src` allows Next's inline
  scripts.
- `Strict-Transport-Security` (2 years, `includeSubDomains`, `preload`),
  `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`
  without camera, microphone, geolocation or payments, and
  `X-Frame-Options: DENY`.

### 🚦 Rate limiting

- Per-user limits in Postgres for MCP, export, import and the quick-actions
  data (`src/config/rate-limits.ts`). Past the limit, the app answers `429`
  with `Retry-After`.
- Each agent has its own quota; sign-in and sign-up use Supabase Auth's
  limits.

### 🔎 Audits

- Three rounds of Cloudflare's `security-audit` skill (SPEC 58), each with
  independent verification of the findings. Every fix ships with a regression
  test (pgTAP or Vitest).
- The summary, without exploitation steps, is in
  [`docs/security.md`](docs/security.md). The details of the findings are not
  published in the repository.

### 🛡️ Development

- **Input validation** on the server for every piece of data that comes from
  the user.
- **Code review** before every merge to `main`.
- **Static analysis** with ESLint and type checking with TypeScript in CI;
  GitHub Actions are pinned by SHA with read-only permissions.
- **HTTPS** for every connection.

### 📦 Dependencies

- **Dependabot** for updates and security alerts (npm, with a 7-day cooldown,
  and GitHub Actions).
- **`pnpm audit --prod --audit-level high`** on every CI run: it fails on a
  high or critical vulnerability.
- **Exact versions** in `package.json` and a lockfile kept in sync.
- **Minimal dependencies**: only the packages that are needed.

### 🔑 Environment variables

- No secrets in the code: every sensitive value lives in environment
  variables (`.env.local`, ignored by git).
- `.env.example` documents the variables without real values.
- Separate keys for development and production; rotate them if you suspect a
  leak.

## Disclosure policy

1. **Day 0**: private report of the vulnerability
2. **Day 1–2**: initial response and triage
3. **Day 3–7**: investigation and development of the fix
4. **Day 8–14**: testing and validation
5. **Day 15+**: public disclosure (after the fix is deployed)

### 🏅 Hall of Fame

_No reports yet — be the first to help us improve!_

## Contact

- **Maintainer**: Angel De La Torre (Angel DM)
- **Email**: [iangelmanuel02@gmail.com](mailto:iangelmanuel02@gmail.com)
- **GitHub**: [@iangelmanuel](https://github.com/iangelmanuel)

For critical vulnerabilities with immediate risk use the subject
`URGENT SECURITY - [Short description]`.

## Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Supabase: Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Next.js: Data Security](https://nextjs.org/docs/app/guides/data-security)
- [GitHub Security Advisories](https://github.com/advisories)

---

Thanks for helping keep Tesoro and its users safe! 🙏

_Last updated: November 29, 2026_
