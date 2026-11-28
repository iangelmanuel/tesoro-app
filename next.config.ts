import type { NextConfig } from "next"
import { buildSecurityHeaders } from "./src/libs/security-headers"

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // React Compiler (SPEC 56b): memoiza los componentes cliente. Los que no
  // puede optimizar sin cambiar comportamiento llevan "use no memo"
  reactCompiler: true,
  reactStrictMode: true,
  poweredByHeader: false,
  typedRoutes: true,
  // Reportes PDF (SPEC 33): empaquetado, pdfkit (dependencia de pdfmake)
  // pierde sus imports internos `#standard-fonts/*`. jsdom ya viene externo
  serverExternalPackages: ["pdfmake"],
  experimental: {
    serverActions: {
      // Importar movimientos (SPEC 08) envía hasta 2.000 filas mapeadas,
      // que con descripción y nota máximas superan el 1 MB por defecto
      bodySizeLimit: "2mb"
    }
  },
  images: {
    formats: ["image/avif", "image/webp"]
  },
  // Videos de la landing (SPEC 56c): una semana en el navegador, sin
  // `immutable` porque los nombres no llevan hash y al re-codificar se
  // mantiene el nombre
  async headers() {
    return [
      // Cabeceras de seguridad (SPEC 58): CSP estática, HSTS y demás
      {
        source: "/:path*",
        headers: buildSecurityHeaders({
          supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
          isDev: process.env.NODE_ENV === "development"
        })
      },
      {
        source: "/videos/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400"
          }
        ]
      }
    ]
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css"
      }
    }
  }
}

export default nextConfig
