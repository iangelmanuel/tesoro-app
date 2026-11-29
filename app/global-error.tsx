"use client"

import { useEffect } from "react"
import * as Sentry from "@sentry/nextjs"
import { Button } from "@/components/ui/button"
import { SITE } from "@/config/site"
import "@/styles/globals.css"

// Replaces the root layout when it fails (SPEC 60): its own <html> and
// <body>, dark like the rest of the app. The error goes to Sentry (only in
// production, already scrubbed); its message never reaches the screen
export default function GlobalError({
  error,
  retry
}: {
  error: unknown
  retry: () => void
}) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <html
      lang={SITE.seo.lang}
      className="dark font-sans"
    >
      <body className="bg-background text-foreground">
        <title>{`Algo salió mal | ${SITE.info.name}`}</title>
        <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
          <h1 className="text-2xl font-semibold">Algo salió mal</h1>
          <p className="max-w-md text-muted-foreground">
            No pudimos cargar esta página. Intenta de nuevo en un momento.
          </p>
          <Button onClick={() => retry()}>Intentar de nuevo</Button>
        </main>
      </body>
    </html>
  )
}
