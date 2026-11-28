import "server-only"
import { RATE_LIMITS, type RateLimitScope } from "@/config/rate-limits"
import type { AppSupabase } from "@/libs/supabase/types"
import { rateLimitMessage, retryAfterSeconds } from "./rate-limit"

export type RateLimitResult =
  { ok: true } | { ok: false; retryAfter: number; message: string }

/**
 * Cuenta una petición del usuario de `supabase` en el ámbito y dice si entra
 * en su cupo (RATE_LIMITS). La clave es auth.uid() dentro de la función, no
 * un parámetro. Si la RPC falla se deja pasar: el rate limit protege, no
 * autoriza, y RLS sigue aplicando.
 */
export async function consumeRateLimit(
  supabase: AppSupabase,
  scope: RateLimitScope,
  nowMs = Date.now()
): Promise<RateLimitResult> {
  const { limit, windowSeconds } = RATE_LIMITS[scope]
  const { data, error } = await supabase.rpc("consume_rate_limit", {
    p_scope: scope,
    p_limit: limit,
    p_window_seconds: windowSeconds
  })

  if (error || data !== false) {
    return { ok: true }
  }

  const retryAfter = retryAfterSeconds(nowMs, windowSeconds)
  return { ok: false, retryAfter, message: rateLimitMessage(retryAfter) }
}

/** Respuesta 429 de un Route Handler, con Retry-After */
export function tooManyRequests(result: {
  retryAfter: number
  message: string
}) {
  return Response.json(
    { error: result.message },
    {
      status: 429,
      headers: {
        "Cache-Control": "no-store",
        "Retry-After": String(result.retryAfter)
      }
    }
  )
}
