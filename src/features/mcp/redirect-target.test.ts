import { describe, expect, it } from "vitest"
import { redirectTarget } from "./redirect-target"

describe("redirectTarget", () => {
  it("muestra el host de una URL web, con puerto", () => {
    expect(redirectTarget("https://agent.example/oauth/callback")).toBe(
      "agent.example"
    )
    expect(redirectTarget("http://127.0.0.1:33418/callback")).toBe(
      "127.0.0.1:33418"
    )
  })

  it("no se deja engañar por credenciales ni rutas", () => {
    expect(redirectTarget("https://trusted.example@evil.example/cb")).toBe(
      "evil.example"
    )
    expect(redirectTarget("https://evil.example/trusted.example")).toBe(
      "evil.example"
    )
  })

  it("identifica un esquema propio de app", () => {
    expect(redirectTarget("claude://oauth/callback")).toBe("claude://oauth")
    expect(redirectTarget("cursor:callback")).toBe("cursor:")
  })

  it("devuelve null si no es una URL", () => {
    expect(redirectTarget("")).toBeNull()
    expect(redirectTarget("no es url")).toBeNull()
    expect(redirectTarget(undefined)).toBeNull()
  })
})
