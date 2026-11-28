import { describe, expect, it } from "vitest"
import { BATCH_NOT_SUPPORTED, isJsonRpcBatch } from "./request-body"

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
