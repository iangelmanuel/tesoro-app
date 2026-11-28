import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js"
import { authenticateMcpRequest, jsonError } from "@/features/mcp/auth"
import { loadMcpContext } from "@/features/mcp/context"
import {
  BATCH_NOT_SUPPORTED,
  BODY_TOO_LARGE,
  isJsonRpcBatch,
  rateLimitedResponse,
  readMcpBody
} from "@/features/mcp/request-body"
import { createMcpServer, readOnlyCallResponse } from "@/features/mcp/server"
import { consumeRateLimit } from "@/features/rate-limits/service"
import { runWithSupabaseClient } from "@/libs/supabase/server"

// Endpoint MCP (SPEC 34): Streamable HTTP sin estado. POST atiende JSON-RPC
// con el Bearer del agente; GET (SSE) y DELETE (sesiones) no se usan. Todo
// pasa por RLS como el usuario del token, nunca con service_role.

function withNoStore(response: Response) {
  const headers = new Headers(response.headers)
  headers.set("Cache-Control", "no-store")
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  })
}

export async function POST(request: Request) {
  const auth = await authenticateMcpRequest(request)
  if (!auth.ok) {
    return auth.response
  }

  // El cuerpo se lee de una copia; el transporte lee el original
  const read = await readMcpBody(request)
  if (!read.ok) {
    return Response.json(BODY_TOO_LARGE, {
      status: 413,
      headers: { "Cache-Control": "no-store" }
    })
  }
  const body = read.body

  // Un lote correría varias tools con un solo cupo del rate limit
  if (isJsonRpcBatch(body)) {
    return Response.json(BATCH_NOT_SUPPORTED, {
      status: 400,
      headers: { "Cache-Control": "no-store" }
    })
  }

  // Cupo por usuario (SPEC 58). A una llamada de tool le responde el error
  // de la tool; a lo demás, 429
  const limit = await consumeRateLimit(auth.identity.supabase, "mcp")
  if (!limit.ok) {
    return rateLimitedResponse(body, limit)
  }

  const ctx = await loadMcpContext(auth.identity)

  // Solo lectura: una llamada a una escritura responde el error del spec

  const readOnly = readOnlyCallResponse(ctx, body)
  if (readOnly) {
    return readOnly
  }

  const server = createMcpServer(ctx)
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true
  })

  try {
    await server.connect(transport)
    // Las consultas de la UI que usen las tools llaman createClient(): dentro
    // de este contexto reciben el cliente del agente
    const response = await runWithSupabaseClient(ctx.supabase, () =>
      transport.handleRequest(request)
    )
    return withNoStore(response)
  } finally {
    await server.close()
  }
}

function methodNotAllowed() {
  return jsonError(405, "Usa POST.", { Allow: "POST" })
}

export const GET = methodNotAllowed
export const DELETE = methodNotAllowed
