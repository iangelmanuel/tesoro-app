import type { NextConfig } from "next"
import { withSentryConfig } from "@sentry/nextjs/config"
import { buildSecurityHeaders } from "./src/libs/security-headers"

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // React Compiler (SPEC 56b): memoizes client components. Those it can't
  // optimize without changing behavior carry "use no memo"
  reactCompiler: true,
  reactStrictMode: true,
  poweredByHeader: false,
  typedRoutes: true,
  // Sentry (SPEC 60): the browser only reports in Vercel's production, and it
  // learns the environment here, at build time
  env: {
    NEXT_PUBLIC_VERCEL_ENV: process.env.VERCEL_ENV ?? ""
  },
  // PDF reports (SPEC 33): bundled, pdfkit (a pdfmake dependency) loses its
  // internal `#standard-fonts/*` imports. jsdom is already external
  serverExternalPackages: ["pdfmake"],
  experimental: {
    serverActions: {
      // Importing movements (SPEC 08) sends up to 2,000 mapped rows, which
      // with the longest description and note go over the default 1 MB
      bodySizeLimit: "2mb"
    }
  },
  images: {
    formats: ["image/avif", "image/webp"]
  },
  // Landing videos (SPEC 56c): one week in the browser, without `immutable`
  // because the names carry no hash and re-encoding keeps the name
  async headers() {
    return [
      // Security headers (SPEC 58): static CSP, HSTS and the rest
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

// Sentry (SPEC 60): source maps are uploaded in Vercel's build with
// SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT (Vercel variables, never in
// the repo) and deleted afterwards, so they aren't published. Without them
// the build passes the same and uploads nothing (CI, local)
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  sourcemaps: {
    disable: !process.env.SENTRY_AUTH_TOKEN,
    deleteSourcemapsAfterUpload: true
  },
  // Errors only: the tracing and Session Replay code stays out of the bundle
  bundleSizeOptimizations: {
    excludeDebugStatements: true,
    excludeTracing: true,
    excludeReplayIframe: true,
    excludeReplayShadowDom: true,
    excludeReplayWorker: true
  },
  // Router transitions are only used for tracing, which is off
  suppressOnRouterTransitionStartWarning: true,
  // The SDK reports nothing about the build to Sentry
  telemetry: false
})
