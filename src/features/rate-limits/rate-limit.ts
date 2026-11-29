// Lógica pura del rate limiting (SPEC 58): cuánto falta para la siguiente
// ventana y el mensaje para el usuario. La cuenta la lleva Postgres
// (public.consume_rate_limit) con ventanas fijas alineadas a epoch.

/**
 * Segundos que faltan para que empiece la siguiente ventana fija, igual que
 * date_bin(ventana, now(), 'epoch') en Postgres. Al menos 1.
 */
export function retryAfterSeconds(nowMs: number, windowSeconds: number) {
  const elapsed = (nowMs / 1000) % windowSeconds
  return Math.max(1, Math.ceil(windowSeconds - elapsed))
}

/** Mensaje en español para quien se pasó del límite */
export function rateLimitMessage(retryAfter: number) {
  if (retryAfter < 60) {
    const unit = retryAfter === 1 ? "segundo" : "segundos"
    return `Demasiadas solicitudes. Intenta de nuevo en ${retryAfter} ${unit}.`
  }
  const minutes = Math.ceil(retryAfter / 60)
  const unit = minutes === 1 ? "minuto" : "minutos"
  return `Demasiadas solicitudes. Intenta de nuevo en ${minutes} ${unit}.`
}
