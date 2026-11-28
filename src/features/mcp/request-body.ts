// Forma del cuerpo de una petición al endpoint MCP (SPEC 58).
//
// El rate limit cuenta una llamada por petición HTTP. Un lote JSON-RPC (un
// array de mensajes) correría hasta 100 tools con un solo cupo, y además se
// salta la respuesta de solo lectura, que mira un único mensaje. La revisión
// 2025-06-18 del protocolo MCP quitó los lotes, así que el endpoint los
// rechaza antes del transporte.

/** El cuerpo es un lote JSON-RPC (array de mensajes) */
export function isJsonRpcBatch(body: unknown): boolean {
  return Array.isArray(body)
}

/** Error JSON-RPC para un lote: Invalid Request, sin id */
export const BATCH_NOT_SUPPORTED = {
  jsonrpc: "2.0",
  id: null,
  error: {
    code: -32600,
    message: "Envía un mensaje JSON-RPC por petición; los lotes no se aceptan."
  }
} as const
