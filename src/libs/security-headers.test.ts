import { describe, expect, it } from "vitest"
import {
  buildContentSecurityPolicy,
  buildSecurityHeaders
} from "./security-headers"

const SUPABASE = "https://abcd.supabase.co"

function directives(csp: string) {
  return new Map(
    csp.split(";").map((part) => {
      const [name = "", ...values] = part.trim().split(/\s+/)
      return [name, values] as const
    })
  )
}

describe("buildContentSecurityPolicy", () => {
  const csp = directives(
    buildContentSecurityPolicy({ supabaseUrl: SUPABASE, isDev: false })
  )

  it("es estricta en lo que no depende de Next", () => {
    expect(csp.get("default-src")).toEqual(["'self'"])
    expect(csp.get("object-src")).toEqual(["'none'"])
    expect(csp.get("base-uri")).toEqual(["'self'"])
    expect(csp.get("frame-ancestors")).toEqual(["'none'"])
    expect(csp.get("font-src")).toEqual(["'self'"])
    expect(csp.get("media-src")).toEqual(["'self'"])
  })

  it("no lleva nonce ni unsafe-eval en producción", () => {
    const raw = buildContentSecurityPolicy({
      supabaseUrl: SUPABASE,
      isDev: false
    })
    expect(raw).not.toContain("nonce-")
    expect(raw).not.toContain("'unsafe-eval'")
    expect(csp.get("script-src")).toEqual(["'self'", "'unsafe-inline'"])
  })

  it("deriva los orígenes de Supabase de su URL", () => {
    expect(csp.get("connect-src")).toEqual([
      "'self'",
      "https://abcd.supabase.co",
      "wss://abcd.supabase.co"
    ])
    expect(csp.get("img-src")).toContain("https://abcd.supabase.co")
    expect(csp.get("form-action")).toContain("https://abcd.supabase.co")
  })

  it("deja los avatares y el login de Google y GitHub", () => {
    expect(csp.get("img-src")).toEqual(
      expect.arrayContaining([
        "'self'",
        "data:",
        "blob:",
        "https://lh3.googleusercontent.com",
        "https://avatars.githubusercontent.com"
      ])
    )
    expect(csp.get("form-action")).toEqual(
      expect.arrayContaining([
        "'self'",
        "https://accounts.google.com",
        "https://github.com"
      ])
    )
  })

  it("en desarrollo permite eval (React) y el script de Speed Insights", () => {
    const dev = directives(
      buildContentSecurityPolicy({ supabaseUrl: SUPABASE, isDev: true })
    )
    expect(dev.get("script-src")).toContain("'unsafe-eval'")
    expect(dev.get("script-src")).toContain("https://va.vercel-scripts.com")
  })

  it("usa solo el origen de la URL de Supabase", () => {
    const local = directives(
      buildContentSecurityPolicy({
        supabaseUrl: "http://127.0.0.1:54321/rest/v1",
        isDev: true
      })
    )
    expect(local.get("connect-src")).toEqual(
      expect.arrayContaining(["http://127.0.0.1:54321", "ws://127.0.0.1:54321"])
    )
  })

  it("sin URL de Supabase no agrega orígenes inválidos", () => {
    const raw = buildContentSecurityPolicy({
      supabaseUrl: undefined,
      isDev: false
    })
    expect(raw).not.toContain("undefined")
    expect(directives(raw).get("connect-src")).toEqual(["'self'"])
  })
})

describe("buildSecurityHeaders", () => {
  const headers = new Map(
    buildSecurityHeaders({ supabaseUrl: SUPABASE, isDev: false }).map(
      ({ key, value }) => [key, value]
    )
  )

  it("incluye todas las cabeceras de seguridad", () => {
    expect([...headers.keys()].sort()).toEqual([
      "Content-Security-Policy",
      "Permissions-Policy",
      "Referrer-Policy",
      "Strict-Transport-Security",
      "X-Content-Type-Options",
      "X-Frame-Options"
    ])
    expect(headers.get("Strict-Transport-Security")).toBe(
      "max-age=63072000; includeSubDomains; preload"
    )
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff")
    expect(headers.get("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin"
    )
    expect(headers.get("X-Frame-Options")).toBe("DENY")
  })

  it("apaga cámara, micrófono, geolocalización y pagos", () => {
    expect(headers.get("Permissions-Policy")).toBe(
      "camera=(), microphone=(), geolocation=(), payment=()"
    )
  })
})
