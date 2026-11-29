import type { Breadcrumb, ErrorEvent } from "@sentry/nextjs"
import { normalizeVitalsUrl } from "@/libs/vitals-url"

// Tesoro stores people's finances: nothing the user typed or owns may leave
// in an error report (SPEC 60). This is the first layer; Sentry's own Data
// Scrubber (panel) is the second one.

const REDACTED = "[redacted]"

/** The only request header that travels: it tells the browser and the OS */
const KEPT_HEADERS = new Set(["user-agent"])

/**
 * Keys that look like user data. Matched anywhere in the key, ignoring case,
 * in `extra` and in our own `contexts` (`accountId`, `noteText`, `monto`…).
 */
const SENSITIVE_KEY =
  /amount|monto|balance|saldo|total|note|nota|descri|email|correo|mail|name|nombre|phone|tel[eé]fono|address|direcci[oó]n|account|cuenta|password|contrase|token|secret|cookie|authorization|query|body|payload|data/i

/**
 * Contexts the SDK fills with technical data only (runtime, OS, browser,
 * device). Their keys (`name`, `version`) aren't user data, so they skip the
 * key filter. Every other context goes through it.
 */
const TECHNICAL_CONTEXTS = new Set([
  "app",
  "browser",
  "cloud_resource",
  "culture",
  "device",
  "nextjs",
  "os",
  "react",
  "runtime",
  "trace"
])

const EMAIL = /[^\s@<>()[\]"',;:]+@[^\s@<>()[\]"',;:]+\.[a-z]{2,}/gi
const UUID =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi
/** Four or more digits, with `.` or `,` between them: amounts, ids, cards */
const LONG_NUMBER = /\d(?:[.,]?\d){3,}/g
/** A business id inside a route written in free text (`GET /dashboard/…`) */
const BUSINESS_ROUTE = /(\/dashboard\/business\/)[^/?#\s]+/g
const QUERY_OR_HASH = /[?#][^\s]*/g

/** Emails, ids and long numbers of a free text become `[redacted]` */
function redactText(text: string): string {
  return text
    .replace(EMAIL, REDACTED)
    .replace(UUID, REDACTED)
    .replace(LONG_NUMBER, REDACTED)
}

/** A route in free text: no query or hash, and the business id as `[id]` */
function normalizeRouteText(text: string): string {
  return text.replace(QUERY_OR_HASH, "").replace(BUSINESS_ROUTE, "$1[id]")
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

/** Drops the sensitive keys at any depth and redacts the strings left */
function scrubValue(value: unknown, depth = 0): unknown {
  if (typeof value === "string") return redactText(value)
  if (depth > 8) return undefined
  if (Array.isArray(value)) {
    return value.map((item) => scrubValue(item, depth + 1))
  }
  if (!isRecord(value)) return value

  const clean: Record<string, unknown> = {}
  for (const [key, item] of Object.entries(value)) {
    if (SENSITIVE_KEY.test(key)) continue
    clean[key] = scrubValue(item, depth + 1)
  }
  return clean
}

function scrubRecord(
  record: Record<string, unknown> | undefined
): Record<string, unknown> | undefined {
  if (!record) return undefined
  return scrubValue(record) as Record<string, unknown>
}

function scrubContexts(
  contexts: ErrorEvent["contexts"]
): ErrorEvent["contexts"] {
  if (!contexts) return undefined
  const clean: NonNullable<ErrorEvent["contexts"]> = {}
  for (const [name, context] of Object.entries(contexts)) {
    if (TECHNICAL_CONTEXTS.has(name)) {
      clean[name] = context
    } else if (isRecord(context)) {
      clean[name] = scrubRecord(context)
    }
  }
  return clean
}

function scrubHeaders(
  headers: Record<string, string> | undefined
): Record<string, string> | undefined {
  if (!headers) return undefined
  const kept = Object.entries(headers).filter(([key]) =>
    KEPT_HEADERS.has(key.toLowerCase())
  )
  return kept.length > 0 ? Object.fromEntries(kept) : undefined
}

function scrubRequest(
  request: ErrorEvent["request"]
): ErrorEvent["request"] | undefined {
  if (!request) return undefined
  const headers = scrubHeaders(request.headers)
  return {
    ...(request.method ? { method: request.method } : {}),
    ...(request.url ? { url: normalizeVitalsUrl(request.url) } : {}),
    ...(headers ? { headers } : {})
  }
}

function scrubException(
  exception: ErrorEvent["exception"]
): ErrorEvent["exception"] {
  if (!exception?.values) return exception
  return {
    ...exception,
    values: exception.values.map((value) => ({
      ...value,
      ...(value.value ? { value: redactText(value.value) } : {}),
      ...(value.stacktrace?.frames
        ? {
            stacktrace: {
              ...value.stacktrace,
              // Local variables can hold anything the code was handling
              frames: value.stacktrace.frames.map((frame) => {
                const rest = { ...frame }
                delete rest.vars
                return rest
              })
            }
          }
        : {})
    }))
  }
}

/** Same cleaning for breadcrumbs: normalized URLs, no bodies or query */
export function scrubSentryBreadcrumb(crumb: Breadcrumb): Breadcrumb | null {
  const category = crumb.category ?? ""

  // Console lines and DOM clicks/inputs carry text from the screen
  if (category === "console" || category.startsWith("ui.")) return null

  const data = crumb.data
  let cleanData: Breadcrumb["data"]

  if (category === "fetch" || category === "xhr") {
    cleanData = {
      ...(data?.method ? { method: data.method } : {}),
      ...(typeof data?.url === "string"
        ? { url: normalizeVitalsUrl(data.url) }
        : {}),
      ...(data?.status_code ? { status_code: data.status_code } : {})
    }
  } else if (category === "navigation") {
    cleanData = {
      ...(typeof data?.from === "string"
        ? { from: normalizeVitalsUrl(data.from) }
        : {}),
      ...(typeof data?.to === "string"
        ? { to: normalizeVitalsUrl(data.to) }
        : {})
    }
  } else {
    cleanData = scrubRecord(data)
  }

  return {
    ...crumb,
    ...(crumb.message
      ? { message: redactText(normalizeRouteText(crumb.message)) }
      : {}),
    data: cleanData
  }
}

/** Removes every piece of user data from the event before sending it (SPEC 60) */
export function scrubSentryEvent(event: ErrorEvent): ErrorEvent {
  const { request, user, extra, contexts, breadcrumbs, ...rest } = event
  const cleanRequest = scrubRequest(request)
  const cleanExtra = scrubRecord(extra)
  const cleanContexts = scrubContexts(contexts)

  return {
    ...rest,
    ...(event.message ? { message: redactText(event.message) } : {}),
    ...(event.logentry
      ? {
          logentry: {
            ...(event.logentry.message
              ? { message: redactText(event.logentry.message) }
              : {}),
            ...(event.logentry.params
              ? {
                  params: event.logentry.params.map((param) =>
                    typeof param === "string" ? redactText(param) : REDACTED
                  )
                }
              : {})
          }
        }
      : {}),
    ...(event.transaction
      ? { transaction: redactText(normalizeRouteText(event.transaction)) }
      : {}),
    ...(event.exception ? { exception: scrubException(event.exception) } : {}),
    ...(cleanRequest ? { request: cleanRequest } : {}),
    // Only an optional id: never the email, the name or the IP
    ...(user?.id !== undefined ? { user: { id: user.id } } : {}),
    ...(cleanExtra ? { extra: cleanExtra } : {}),
    ...(cleanContexts ? { contexts: cleanContexts } : {}),
    ...(breadcrumbs
      ? {
          breadcrumbs: breadcrumbs.flatMap((crumb) => {
            const clean = scrubSentryBreadcrumb(crumb)
            return clean ? [clean] : []
          })
        }
      : {})
  }
}
