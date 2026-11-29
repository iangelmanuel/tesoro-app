import * as Sentry from "@sentry/nextjs"
import {
  SENTRY_ENABLED,
  SENTRY_TUNNEL_PATH,
  sentryOptions
} from "@/libs/sentry/options"

// Browser error monitoring (SPEC 60). Without a DSN or outside Vercel's
// production, Sentry isn't initialized and makes no requests
if (SENTRY_ENABLED) {
  Sentry.init({
    ...sentryOptions(),
    // Same origin: the server forwards the events to Sentry
    tunnel: { path: SENTRY_TUNNEL_PATH },
    // Errors only: no session pings on every page load (release health)
    integrations: (defaults) =>
      defaults.filter((integration) => integration.name !== "BrowserSession")
  })
}
