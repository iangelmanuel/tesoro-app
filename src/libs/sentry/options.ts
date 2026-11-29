import type * as Sentry from "@sentry/nextjs"
import { scrubSentryBreadcrumb, scrubSentryEvent } from "./scrub"

// Shared Sentry setup for the server, the edge and the browser (SPEC 60).
// Errors only: no tracing, no Session Replay, no user data.

type SentryOptions = NonNullable<Parameters<typeof Sentry.init>[0]>

/**
 * Same-origin path the browser sends its events to. The server forwards them
 * to Sentry, so the CSP needs no new origin and ad-blockers don't drop them.
 * `proxy.ts` skips it and `robots.ts` blocks it.
 */
export const SENTRY_TUNNEL_PATH = "/monitoring"

const DSN = process.env.NEXT_PUBLIC_SENTRY_DSN

/**
 * Vercel's environment. `VERCEL_ENV` on the server; in the browser,
 * `NEXT_PUBLIC_VERCEL_ENV`, which `next.config.ts` inlines at build time.
 */
const VERCEL_ENVIRONMENT =
  process.env.NEXT_PUBLIC_VERCEL_ENV || process.env.VERCEL_ENV

/**
 * Sentry only runs in Vercel's production with a DSN. Locally, in previews
 * and in CI nothing is initialized, so nothing is sent.
 */
export const SENTRY_ENABLED =
  Boolean(DSN) && VERCEL_ENVIRONMENT === "production"

/** Options every runtime shares */
export function sentryOptions(): SentryOptions {
  return {
    dsn: DSN,
    enabled: SENTRY_ENABLED,
    environment: "production",
    tracesSampleRate: 0,
    // What the SDK collects on its own: nothing about the user. The scrubber
    // below cleans whatever still gets in
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: { request: { allow: ["user-agent"] }, response: false },
      httpBodies: [],
      urlQueryParams: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
      stackFrameVariables: false
    },
    beforeSend: (event) => scrubSentryEvent(event),
    beforeBreadcrumb: (crumb) => scrubSentryBreadcrumb(crumb)
  }
}
