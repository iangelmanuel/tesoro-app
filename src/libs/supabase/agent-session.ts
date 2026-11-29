// Tokens de agente en la cookie de sesión (SPEC 58).
//
// El token de un agente MCP es un JWT del usuario con el claim client_id. Solo
// vale en /api/mcp (Bearer). Si alguien lo pone en la cookie de sesión, las
// rutas de la app (páginas, actions, Route Handlers) lo tratarían como el
// navegador del usuario: aprobar o revocar agentes, exportar sin cupo. El
// proxy lo rechaza antes de llegar a ellas.

/** Los claims son de un token de agente (OAuth del MCP), no del navegador */
export function isAgentSession(claims: object | null | undefined): boolean {
  const clientId = (claims as { client_id?: unknown } | null | undefined)
    ?.client_id
  return typeof clientId === "string" && clientId !== ""
}

/** Respuesta del proxy para una cookie con token de agente */
export function agentSessionRejected(): Response {
  return Response.json(
    { error: "Esta sesión es de un agente; úsala solo con el servidor MCP." },
    { status: 401, headers: { "Cache-Control": "no-store" } }
  )
}
