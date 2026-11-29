import type { Breadcrumb, ErrorEvent } from "@sentry/nextjs"
import { describe, expect, it } from "vitest"
import { scrubSentryBreadcrumb, scrubSentryEvent } from "./scrub"

const ORIGIN = "https://tesoro.example"
const UUID = "3f2b8c1e-9a4d-4e7b-8f21-6c0d5a9e1b34"

function errorEvent(event: Partial<ErrorEvent>): ErrorEvent {
  return { type: undefined, ...event } as ErrorEvent
}

describe("scrubSentryEvent", () => {
  it("drops cookies, body, query string and env from the request", () => {
    const clean = scrubSentryEvent(
      errorEvent({
        request: {
          method: "POST",
          url: `${ORIGIN}/dashboard/personal/transactions?q=mercado#top`,
          cookies: { "sb-access-token": "secret" },
          data: { amount: 45000, description: "Mercado" },
          query_string: "q=mercado",
          env: { REMOTE_ADDR: "203.0.113.7" }
        }
      })
    )

    expect(clean.request).toEqual({
      method: "POST",
      url: `${ORIGIN}/dashboard/personal/transactions`
    })
  })

  it("keeps only the user-agent header", () => {
    const clean = scrubSentryEvent(
      errorEvent({
        request: {
          headers: {
            "User-Agent": "Mozilla/5.0",
            cookie: "sb-access-token=secret",
            authorization: "Bearer token",
            "x-forwarded-for": "203.0.113.7",
            referer: `${ORIGIN}/dashboard?next=x`
          }
        }
      })
    )

    expect(clean.request?.headers).toEqual({ "User-Agent": "Mozilla/5.0" })
  })

  it("swaps the business id of the URL for [id]", () => {
    const clean = scrubSentryEvent(
      errorEvent({
        request: { url: `${ORIGIN}/dashboard/business/${UUID}/sales?month=3` },
        transaction: `GET /dashboard/business/${UUID}/sales`
      })
    )

    expect(clean.request?.url).toBe(`${ORIGIN}/dashboard/business/[id]/sales`)
    expect(clean.transaction).toBe("GET /dashboard/business/[id]/sales")
  })

  it("keeps only the user id", () => {
    const clean = scrubSentryEvent(
      errorEvent({
        user: {
          id: "user-1",
          email: "someone@example.com",
          username: "Someone",
          ip_address: "203.0.113.7"
        }
      })
    )
    expect(clean.user).toEqual({ id: "user-1" })

    const anonymous = scrubSentryEvent(
      errorEvent({ user: { email: "someone@example.com" } })
    )
    expect(anonymous.user).toBeUndefined()
  })

  it("removes keys that look like user data from extra and contexts", () => {
    const clean = scrubSentryEvent(
      errorEvent({
        extra: {
          amount: 45000,
          monto: "45.000",
          note: "Pago del arriendo",
          description: "Mercado",
          email: "someone@example.com",
          accountName: "Ahorros",
          nested: { categoryName: "Salud", step: "submit" },
          step: "save"
        },
        contexts: {
          os: { name: "Windows", version: "11" },
          runtime: { name: "node", version: "26.13.0" },
          form: { amount: 120000, field: "amount", nombre: "Ana" }
        }
      })
    )

    expect(clean.extra).toEqual({ nested: { step: "submit" }, step: "save" })
    expect(clean.contexts).toEqual({
      os: { name: "Windows", version: "11" },
      runtime: { name: "node", version: "26.13.0" },
      form: { field: "amount" }
    })
  })

  it("redacts emails and long numbers in the message and the exceptions", () => {
    const clean = scrubSentryEvent(
      errorEvent({
        message: "Could not save 120.000 for someone@example.com",
        logentry: {
          message: "Budget %s over by %s",
          params: ["someone@example.com", 45000]
        },
        exception: {
          values: [
            {
              type: "Error",
              value: `Account 4111111111111111 of ${UUID} failed with 1,234,567.89`,
              stacktrace: {
                frames: [
                  {
                    filename: "app:///_next/server/chunks/page.js",
                    lineno: 12,
                    vars: { amount: 45000, email: "someone@example.com" }
                  }
                ]
              }
            }
          ]
        }
      })
    )

    expect(clean.message).toBe("Could not save [redacted] for [redacted]")
    expect(clean.logentry).toEqual({
      message: "Budget %s over by %s",
      params: ["[redacted]", "[redacted]"]
    })
    const exception = clean.exception?.values?.[0]
    expect(exception?.value).toBe(
      "Account [redacted] of [redacted] failed with [redacted]"
    )
    expect(exception?.stacktrace?.frames?.[0]).toEqual({
      filename: "app:///_next/server/chunks/page.js",
      lineno: 12
    })
  })

  it("keeps short numbers and technical text", () => {
    const clean = scrubSentryEvent(
      errorEvent({ message: "Failed to fetch: status 500 after 3 retries" })
    )
    expect(clean.message).toBe("Failed to fetch: status 500 after 3 retries")
  })

  it("scrubs the breadcrumbs already in the event", () => {
    const clean = scrubSentryEvent(
      errorEvent({
        breadcrumbs: [
          { category: "console", message: "someone@example.com" },
          {
            category: "fetch",
            data: { method: "GET", url: `${ORIGIN}/api/x?email=a@b.co` }
          }
        ]
      })
    )

    expect(clean.breadcrumbs).toEqual([
      { category: "fetch", data: { method: "GET", url: `${ORIGIN}/api/x` } }
    ])
  })

  it("doesn't mutate the original event", () => {
    const event = errorEvent({
      request: { cookies: { a: "b" } },
      user: { email: "someone@example.com" }
    })
    scrubSentryEvent(event)
    expect(event.request?.cookies).toEqual({ a: "b" })
    expect(event.user).toEqual({ email: "someone@example.com" })
  })
})

describe("scrubSentryBreadcrumb", () => {
  it("drops console and DOM breadcrumbs", () => {
    expect(scrubSentryBreadcrumb({ category: "console" })).toBeNull()
    expect(
      scrubSentryBreadcrumb({ category: "ui.click", message: "button" })
    ).toBeNull()
    expect(scrubSentryBreadcrumb({ category: "ui.input" })).toBeNull()
  })

  it("keeps only method, normalized URL and status of a request", () => {
    const crumb: Breadcrumb = {
      category: "fetch",
      type: "http",
      data: {
        method: "POST",
        url: `${ORIGIN}/dashboard/business/${UUID}?tab=sales`,
        status_code: 500,
        request_body_size: 120,
        body: '{"amount":45000}'
      }
    }

    expect(scrubSentryBreadcrumb(crumb)).toEqual({
      category: "fetch",
      type: "http",
      data: {
        method: "POST",
        url: `${ORIGIN}/dashboard/business/[id]`,
        status_code: 500
      }
    })
  })

  it("normalizes both ends of a navigation", () => {
    expect(
      scrubSentryBreadcrumb({
        category: "navigation",
        data: {
          from: `/dashboard/business/${UUID}?month=3`,
          to: "/sign-in?next=%2Fdashboard"
        }
      })
    ).toEqual({
      category: "navigation",
      data: { from: "/dashboard/business/[id]", to: "/sign-in" }
    })
  })

  it("redacts the message and the user data of other breadcrumbs", () => {
    expect(
      scrubSentryBreadcrumb({
        category: "sentry.event",
        message: "Saved 45000 for someone@example.com",
        data: { amount: 45000, kind: "income" }
      })
    ).toEqual({
      category: "sentry.event",
      message: "Saved [redacted] for [redacted]",
      data: { kind: "income" }
    })
  })
})
