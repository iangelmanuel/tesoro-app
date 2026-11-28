import { describe, expect, it } from "vitest"
import { RATE_LIMITS } from "@/config/rate-limits"
import type { AppSupabase } from "@/libs/supabase/types"
import { rateLimitMessage, retryAfterSeconds } from "./rate-limit"
import { consumeRateLimit, tooManyRequests } from "./service"

// Cliente falso: guarda la llamada a la RPC y responde lo que se le pida
function client(response: { data: unknown; error: unknown }) {
  const calls: { fn: string; args: unknown }[] = []
  const supabase = {
    rpc: async (fn: string, args: unknown) => {
      calls.push({ fn, args })
      return response
    }
  } as unknown as AppSupabase
  return { supabase, calls }
}

describe("retryAfterSeconds", () => {
  it("cuenta hasta la siguiente ventana alineada a epoch", () => {
    expect(retryAfterSeconds(0, 60)).toBe(60)
    expect(retryAfterSeconds(15_000, 60)).toBe(45)
    expect(retryAfterSeconds(599_500, 600)).toBe(1)
  })

  it("nunca da menos de 1", () => {
    expect(retryAfterSeconds(59_999, 60)).toBe(1)
  })
})

describe("rateLimitMessage", () => {
  it("en segundos o en minutos", () => {
    expect(rateLimitMessage(1)).toBe(
      "Demasiadas solicitudes. Intenta de nuevo en 1 segundo."
    )
    expect(rateLimitMessage(45)).toBe(
      "Demasiadas solicitudes. Intenta de nuevo en 45 segundos."
    )
    expect(rateLimitMessage(90)).toBe(
      "Demasiadas solicitudes. Intenta de nuevo en 2 minutos."
    )
    expect(rateLimitMessage(60)).toBe(
      "Demasiadas solicitudes. Intenta de nuevo en 1 minuto."
    )
  })
})

describe("consumeRateLimit", () => {
  it("pide la RPC con el ámbito y los límites de RATE_LIMITS", async () => {
    const { supabase, calls } = client({ data: true, error: null })
    expect(await consumeRateLimit(supabase, "export")).toEqual({ ok: true })
    expect(calls).toEqual([
      {
        fn: "consume_rate_limit",
        args: {
          p_scope: "export",
          p_limit: RATE_LIMITS.export.limit,
          p_window_seconds: RATE_LIMITS.export.windowSeconds
        }
      }
    ])
  })

  it("al pasarse devuelve los segundos y el mensaje", async () => {
    const { supabase } = client({ data: false, error: null })
    expect(await consumeRateLimit(supabase, "mcp", 15_000)).toEqual({
      ok: false,
      retryAfter: 45,
      message: "Demasiadas solicitudes. Intenta de nuevo en 45 segundos."
    })
  })

  it("si la RPC falla, deja pasar", async () => {
    const { supabase } = client({ data: null, error: { message: "x" } })
    expect(await consumeRateLimit(supabase, "import")).toEqual({ ok: true })
  })

  it("un rechazo de permiso (42501) no abre el cupo", async () => {
    const { supabase } = client({
      data: null,
      error: { code: "42501", message: "Un agente no usa este ámbito" }
    })
    const result = await consumeRateLimit(supabase, "export", 0)
    expect(result.ok).toBe(false)
  })
})

describe("tooManyRequests", () => {
  it("responde 429 con Retry-After y el mensaje", async () => {
    const response = tooManyRequests({ retryAfter: 30, message: "Espera" })
    expect(response.status).toBe(429)
    expect(response.headers.get("Retry-After")).toBe("30")
    expect(response.headers.get("Cache-Control")).toBe("no-store")
    expect(await response.json()).toEqual({ error: "Espera" })
  })
})
