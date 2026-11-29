"use client"

import { Analytics } from "@vercel/analytics/next"
import { normalizeVitalsUrl } from "@/libs/vitals-url"

// Page views of the public pages with Vercel Web Analytics (SPEC 60). Only
// the public layout mounts it: the dashboard, account, auth and OAuth aren't
// measured. No cookies and no custom events; the URL leaves without query
// string or ids, like Speed Insights. A client component because
// `beforeSend` is a function and doesn't cross from the server layout
export function WebAnalytics() {
  return (
    <Analytics
      beforeSend={(event) => ({ ...event, url: normalizeVitalsUrl(event.url) })}
    />
  )
}
