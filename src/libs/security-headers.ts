// Cabeceras de seguridad de toda la app (SPEC 58). Las aplica next.config.ts
// en headers(), así que este módulo no importa nada con el alias `@/`.
//
// La CSP es estática, sin nonce: un nonce por petición vuelve dinámicas todas
// las páginas y rompe cacheComponents y partialPrefetching. Por eso
// script-src lleva 'unsafe-inline': sin nonce, Next necesita sus scripts en
// línea (la carga del payload RSC) y next-themes el suyo para no parpadear.
// El resto de directivas (object-src, base-uri, frame-ancestors) va estricto.
//
// Al agregar un origen externo (un script, una imagen, una API), se agrega
// aquí y en su test (docs/arquitectura.md).

/** Avatares que Google y GitHub dejan en el perfil al registrarse */
const OAUTH_AVATAR_ORIGINS = [
  "https://lh3.googleusercontent.com",
  "https://avatars.githubusercontent.com"
]

/** Pantallas de login de los proveedores OAuth */
const OAUTH_LOGIN_ORIGINS = [
  "https://accounts.google.com",
  "https://github.com"
]

/** Script de Vercel Speed Insights en desarrollo (en producción es /_vercel) */
const SPEED_INSIGHTS_DEV_ORIGIN = "https://va.vercel-scripts.com"

type SecurityHeadersOptions = {
  supabaseUrl: string | undefined
  isDev: boolean
}

/** Origen HTTP(S) de Supabase y su equivalente WebSocket */
function supabaseOrigins(supabaseUrl: string | undefined) {
  if (!supabaseUrl) return null
  try {
    const url = new URL(supabaseUrl)
    if (url.protocol !== "https:" && url.protocol !== "http:") return null
    const socket = url.protocol === "https:" ? "wss:" : "ws:"
    return { http: url.origin, socket: `${socket}//${url.host}` }
  } catch {
    return null
  }
}

/** Content-Security-Policy de la app */
export function buildContentSecurityPolicy({
  supabaseUrl,
  isDev
}: SecurityHeadersOptions): string {
  const supabase = supabaseOrigins(supabaseUrl)
  const supabaseHttp = supabase ? [supabase.http] : []
  const supabaseSocket = supabase ? [supabase.socket] : []
  const devScripts = isDev ? ["'unsafe-eval'", SPEED_INSIGHTS_DEV_ORIGIN] : []
  const devConnect = isDev ? [SPEED_INSIGHTS_DEV_ORIGIN] : []

  const directives: [string, string[]][] = [
    ["default-src", ["'self'"]],
    ["script-src", ["'self'", "'unsafe-inline'", ...devScripts]],
    ["style-src", ["'self'", "'unsafe-inline'"]],
    [
      "img-src",
      ["'self'", "data:", "blob:", ...supabaseHttp, ...OAUTH_AVATAR_ORIGINS]
    ],
    ["font-src", ["'self'"]],
    ["media-src", ["'self'"]],
    [
      "connect-src",
      ["'self'", ...supabaseHttp, ...supabaseSocket, ...devConnect]
    ],
    ["frame-ancestors", ["'none'"]],
    ["object-src", ["'none'"]],
    ["base-uri", ["'self'"]],
    ["form-action", ["'self'", ...supabaseHttp, ...OAUTH_LOGIN_ORIGINS]]
  ]

  return directives
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ")
}

/** Cabeceras de seguridad para todas las rutas */
export function buildSecurityHeaders(options: SecurityHeadersOptions) {
  return [
    {
      key: "Content-Security-Policy",
      value: buildContentSecurityPolicy(options)
    },
    {
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload"
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=()"
    },
    // Respaldo de frame-ancestors para navegadores viejos
    { key: "X-Frame-Options", value: "DENY" }
  ]
}
