// A dónde va el permiso que se aprueba en /oauth/consent (SPEC 58).
//
// Con el registro dinámico de clientes, el nombre del agente lo elige quien
// lo registra. Lo que no puede falsear es a dónde vuelve la autorización: el
// redirect_uri registrado. La pantalla de consentimiento muestra su host.

/**
 * Host del redirect_uri del cliente (con puerto si lo tiene), o null si no es
 * una URL válida. Para un esquema propio de una app de escritorio
 * (claude://…) devuelve el esquema, que es lo que la identifica.
 */
export function redirectTarget(redirectUri: unknown): string | null {
  if (typeof redirectUri !== "string" || redirectUri === "") {
    return null
  }

  let url: URL
  try {
    url = new URL(redirectUri)
  } catch {
    return null
  }

  if (url.protocol === "http:" || url.protocol === "https:") {
    return url.host || null
  }
  return url.host ? `${url.protocol}//${url.host}` : url.protocol
}
