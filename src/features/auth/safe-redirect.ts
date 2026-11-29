import { SITE } from "@/config/site"

// Origen ficticio para resolver `next` igual que lo harán `new URL` y el router.
const INTERNAL_ORIGIN = "http://internal.invalid"

// Caracteres de control (incluye tab, LF y CR, que el parser de URL descarta)
// y la barra invertida, que el parser trata como `/`.
const UNSAFE_CHARACTERS = /[\u0000-\u001F\u007F\\]/

/**
 * Devuelve `next` solo si es una ruta interna, para evitar open redirects.
 * No basta con mirar el prefijo: el parser WHATWG quita tabs y saltos de
 * línea antes de leer la URL, así que se rechazan los caracteres de control
 * y se comprueba que el valor resuelto siga en el mismo origen. Devuelve la
 * forma ya normalizada (ruta + query + hash). Si no, devuelve el dashboard.
 */
export function safeRedirectPath(next: unknown): string {
  if (
    typeof next !== "string" ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    UNSAFE_CHARACTERS.test(next)
  ) {
    return SITE.routes.dashboard
  }

  const url = new URL(next, INTERNAL_ORIGIN)
  if (url.origin !== INTERNAL_ORIGIN) return SITE.routes.dashboard

  // Los segmentos `.` y `..` (también `%2e`) se resuelven al normalizar:
  // `/.//evil.com` queda en `//evil.com`, que el navegador lee como otro
  // host. Lo que se devuelve se vuelve a mirar ya normalizado.
  const path = `${url.pathname}${url.search}${url.hash}`
  if (path.startsWith("//") || UNSAFE_CHARACTERS.test(path)) {
    return SITE.routes.dashboard
  }

  return path
}
