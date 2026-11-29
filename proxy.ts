import { type NextRequest, NextResponse } from "next/server"
import { SITE } from "@/config/site"
import { deletionRequestedAt } from "@/features/account/deletion"
import {
  agentSessionRejected,
  isAgentSession
} from "@/libs/supabase/agent-session"
import { updateSession } from "@/libs/supabase/proxy"

const AUTH_ROUTES: string[] = [SITE.routes.signIn, SITE.routes.signUp]

function isDashboardRoute(pathname: string) {
  return (
    pathname === SITE.routes.dashboard ||
    pathname.startsWith(`${SITE.routes.dashboard}/`)
  )
}

// Routes that require a session and an account not marked for deletion: the
// dashboard and the OAuth consent of MCP agents (SPEC 34)
function isProtectedRoute(pathname: string) {
  return isDashboardRoute(pathname) || pathname === SITE.routes.oauthConsent
}

// Redirects keeping the cookies the session refresh left
function redirectTo(url: URL, response: NextResponse) {
  const redirect = NextResponse.redirect(url)
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
  return redirect
}

export async function proxy(request: NextRequest) {
  const { response, claims } = await updateSession(request)
  const { pathname, search } = request.nextUrl

  // An MCP agent token is only valid on /api/mcp (outside this matcher)
  if (isAgentSession(claims)) {
    return agentSessionRejected()
  }

  if (!claims && isProtectedRoute(pathname)) {
    const url = new URL(SITE.routes.signIn, request.url)
    url.searchParams.set("next", `${pathname}${search}`)
    return redirectTo(url, response)
  }

  // Deletion grace period: the mark arrives in the JWT's app_metadata,
  // without another query. Requesting the deletion closes the session and
  // canceling it refreshes it, so the next JWT carries (or loses) the mark
  const isMarked =
    claims !== null && deletionRequestedAt(claims.app_metadata) !== null

  if (pathname === SITE.routes.accountDeleted) {
    if (!claims) {
      return redirectTo(new URL(SITE.routes.signIn, request.url), response)
    }
    if (!isMarked) {
      return redirectTo(new URL(SITE.routes.dashboard, request.url), response)
    }
  }

  if (isMarked && isProtectedRoute(pathname)) {
    return redirectTo(
      new URL(SITE.routes.accountDeleted, request.url),
      response
    )
  }

  if (claims && AUTH_ROUTES.includes(pathname)) {
    return redirectTo(new URL(SITE.routes.dashboard, request.url), response)
  }

  return response
}

export const config = {
  matcher: [
    // Everything but static files, image optimization, metadata and images.
    // Not the MCP (api/mcp) or the OAuth discovery (.well-known) either: they
    // don't use cookies, they authenticate with a Bearer (SPEC 34). Nor
    // Sentry's tunnel (monitoring): error events, without a session (SPEC 60)
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|manifest.webmanifest|api/mcp(?:/|$)|monitoring(?:/|$)|\\.well-known/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico)$).*)"
  ]
}
