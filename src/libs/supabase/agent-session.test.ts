import { describe, expect, it } from "vitest"
import { agentSessionRejected, isAgentSession } from "./agent-session"

describe("isAgentSession", () => {
  it("reconoce el token de un agente por su client_id", () => {
    expect(isAgentSession({ client_id: "agent-1" })).toBe(true)
  })

  it("deja pasar la sesión del navegador y la ausencia de sesión", () => {
    expect(isAgentSession({})).toBe(false)
    expect(isAgentSession({ client_id: "" })).toBe(false)
    expect(isAgentSession({ client_id: 42 })).toBe(false)
    expect(isAgentSession(null)).toBe(false)
    expect(isAgentSession(undefined)).toBe(false)
  })
})

describe("agentSessionRejected", () => {
  it("responde 401 sin caché", async () => {
    const response = agentSessionRejected()
    expect(response.status).toBe(401)
    expect(response.headers.get("Cache-Control")).toBe("no-store")
    expect(await response.json()).toHaveProperty("error")
  })
})
