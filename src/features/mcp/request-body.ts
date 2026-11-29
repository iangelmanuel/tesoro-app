// Forma del cuerpo de una petición al endpoint MCP (SPEC 58).
//
// El rate limit cuenta una llamada por petición HTTP. Un lote JSON-RPC (un
// array de mensajes) correría hasta 100 tools con un solo cupo, y además se
// salta la respuesta de solo lectura, que mira un único mensaje. La revisión
// 2025-06-18 del protocolo MCP quitó los lotes, así que el endpoint los
// rechaza antes del transporte.
import { toolError } from "./tools/result"

/**
 * Tope del cuerpo de una petición al MCP. La tool más grande
 * (import_statement, hasta SITE.mcp.statementLimit filas) queda muy por
 * debajo; más que esto se rechaza antes de parsear (dos veces: aquí y en el
 * transporte).
 */
export const MAX_MCP_BODY_BYTES = 1_000_000

/** Error JSON-RPC para un cuerpo demasiado grande, sin id */
export const BODY_TOO_LARGE = {
  jsonrpc: "2.0",
  id: null,
  error: {
    code: -32600,
    message: "El mensaje es demasiado grande."
  }
} as const

export type McpBody = { ok: true; body: unknown } | { ok: false }

/**
 * Lee el JSON de una copia de la petición (el transporte lee el original) si
 * no pasa de MAX_MCP_BODY_BYTES. Content-Length corta antes de leer; sin él,
 * se mide lo leído. Un cuerpo que no es JSON queda en `undefined`.
 */
export async function readMcpBody(
  request: Request,
  maxBytes = MAX_MCP_BODY_BYTES
): Promise<McpBody> {
  const declared = Number(request.headers.get("content-length"))
  if (Number.isFinite(declared) && declared > maxBytes) {
    return { ok: false }
  }

  const text = await request
    .clone()
    .text()
    .catch(() => "")
  if (new TextEncoder().encode(text).byteLength > maxBytes) {
    return { ok: false }
  }

  try {
    return { ok: true, body: JSON.parse(text) as unknown }
  } catch {
    return { ok: true, body: undefined }
  }
}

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

/**
 * Respuesta cuando el agente se pasó del rate limit (SPEC 58). A una llamada
 * de tool le responde el error de la tool, con el mismo texto que la app,
 * para que el agente lo lea; a cualquier otra cosa, 429. Siempre con
 * Retry-After.
 */
export function rateLimitedResponse(
  body: unknown,
  limit: { retryAfter: number; message: string }
): Response {
  const headers = {
    "Cache-Control": "no-store",
    "Retry-After": String(limit.retryAfter)
  }
  const message =
    typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as { id?: unknown; method?: unknown })
      : null

  if (
    message?.method === "tools/call" &&
    (typeof message.id === "string" || typeof message.id === "number")
  ) {
    return Response.json(
      { jsonrpc: "2.0", id: message.id, result: toolError(limit.message) },
      { headers }
    )
  }

  return Response.json({ error: limit.message }, { status: 429, headers })
}
