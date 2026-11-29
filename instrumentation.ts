import * as Sentry from "@sentry/nextjs"
import {
  SENTRY_ENABLED,
  SENTRY_TUNNEL_PATH,
  sentryOptions
} from "@/libs/sentry/options"

// Server-side error monitoring (SPEC 60): Node and Edge. Without a DSN or
// outside Vercel's production, Sentry isn't initialized at all
export function register() {
  if (!SENTRY_ENABLED) return

  Sentry.init({
    ...sentryOptions(),
    // Answers the browser's events on /monitoring and forwards them to Sentry
    // (only for this DSN), without the request's cookies or headers
    integrations: [Sentry.serveTunnelIntegration({ path: SENTRY_TUNNEL_PATH })]
  })
}

export const onRequestError = Sentry.captureRequestError
