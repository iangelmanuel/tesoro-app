import { describe, expect, it } from "vitest"
import { SITE } from "@/config/site"
import { safeRedirectPath } from "./safe-redirect"

describe("safeRedirectPath", () => {
  it("deja pasar rutas internas", () => {
    expect(safeRedirectPath("/dashboard/personal/transactions?x=1")).toBe(
      "/dashboard/personal/transactions?x=1"
    )
    expect(safeRedirectPath("/")).toBe("/")
  })

  it("bloquea open redirects y valores raros", () => {
    for (const next of [
      "//evil.com",
      String.raw`/\evil.com`,
      "https://evil.com",
      "dashboard",
      "",
      null,
      undefined,
      42
    ]) {
      expect(safeRedirectPath(next)).toBe(SITE.routes.dashboard)
    }
  })

  it("bloquea caracteres de control que el parser de URL descarta", () => {
    for (const next of [
      "/\t/evil.com",
      "/\n/evil.com",
      "/\r/evil.com",
      "/\t\\evil.com",
      "/dash\u0000board"
    ]) {
      expect(safeRedirectPath(next)).toBe(SITE.routes.dashboard)
    }
  })

  it("bloquea segmentos de punto que normalizan a `//host`", () => {
    for (const next of [
      "/.//evil.com",
      "/%2e//evil.com",
      "/%2E%2E//evil.com",
      "/a/..//evil.com",
      "/dashboard/../..//evil.com"
    ]) {
      expect(safeRedirectPath(next)).toBe(SITE.routes.dashboard)
    }
  })

  it("normaliza los segmentos de punto que se quedan en la ruta", () => {
    expect(safeRedirectPath("/./dashboard/personal")).toBe(
      "/dashboard/personal"
    )
    expect(safeRedirectPath("/dashboard/x/../personal")).toBe(
      "/dashboard/personal"
    )
  })

  it("lo que devuelve resuelve siempre al mismo origen", () => {
    const base = "https://tesoro.example/auth/callback"
    for (const next of [
      "/\t/evil.com",
      "/\n\n/evil.com",
      "/dashboard/personal?next=//evil.com",
      "/%2F%2Fevil.com",
      "/.//evil.com",
      "/%2e//evil.com",
      "/a/..//evil.com"
    ]) {
      expect(new URL(safeRedirectPath(next), base).origin).toBe(
        "https://tesoro.example"
      )
    }
  })
})
