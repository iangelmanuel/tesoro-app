import { describe, expect, it } from "vitest"
import {
  BATCH_NOT_SUPPORTED,
  isJsonRpcBatch,
  rateLimitedResponse
} from "./request-body"

const LIMIT = {
  retryAfter: 30,
  message: "Demasiadas solicitudes. Intenta de nuevo en 30 segundos."
}

describe("rateLimitedResponse", () => {
  it("a una llamada de tool le responde el error de la tool", async () => {
    const response = rateLimitedResponse(
      { jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: "x" } },
      LIMIT
    )
    expect(response.status).toBe(200)
    expect(response.headers.get("Retry-After")).toBe("30")
    expect(await response.json()).toEqual({
      jsonrpc: "2.0",
      id: 7,
      result: {
        isError: true,
        content: [{ type: "text", text: LIMIT.message }]
      }
    })
  })

  it("a lo demás le responde 429 con Retry-After", async () => {
    for (const body of [
      { jsonrpc: "2.0", id: 1, method: "tools/list" },
      { jsonrpc: "2.0", method: "tools/call" },
      undefined
    ]) {
      const response = rateLimitedResponse(body, LIMIT)
      expect(response.status).toBe(429)
      expect(response.headers.get("Retry-After")).toBe("30")
      expect(await response.json()).toEqual({ error: LIMIT.message })
    }
  })
})

describe("isJsonRpcBatch", () => {
  it("detecta un lote de mensajes JSON-RPC", () => {
    const call = { jsonrpc: "2.0", id: 1, method: "tools/call" }
    expect(isJsonRpcBatch([call, { ...call, id: 2 }])).toBe(true)
    expect(isJsonRpcBatch([])).toBe(true)
  })

  it("deja pasar un mensaje único y cuerpos no JSON", () => {
    expect(
      isJsonRpcBatch({ jsonrpc: "2.0", id: 1, method: "tools/list" })
    ).toBe(false)
    expect(isJsonRpcBatch(undefined)).toBe(false)
    expect(isJsonRpcBatch(null)).toBe(false)
    expect(isJsonRpcBatch("[]")).toBe(false)
  })

  it("responde Invalid Request de JSON-RPC", () => {
    expect(BATCH_NOT_SUPPORTED.error.code).toBe(-32600)
    expect(BATCH_NOT_SUPPORTED.id).toBeNull()
  })
})
