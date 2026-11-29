import { type Page, test as base, expect } from "@playwright/test"

/**
 * Console errors that come from the test environment, not from the app.
 * Speed Insights loads `/_vercel/speed-insights/script.js`, which only exists
 * on Vercel: under `pnpm start` it answers 404.
 */
const ENVIRONMENT_NOISE = [/\/_vercel\//]

type PageProblems = {
  /** Console errors and CSP violations seen so far on the page. */
  problems: string[]
}

function isNoise(text: string, url: string) {
  return ENVIRONMENT_NOISE.some(
    (pattern) => pattern.test(url) || pattern.test(text)
  )
}

/** Collects console errors, uncaught errors and CSP violations of a page. */
async function watchPage(page: Page, problems: string[]) {
  page.on("console", (message) => {
    if (message.type() !== "error") {
      return
    }
    const { url } = message.location()
    if (!isNoise(message.text(), url)) {
      problems.push(`console: ${message.text()} (${url})`)
    }
  })
  page.on("pageerror", (error) => {
    problems.push(`pageerror: ${error.message}`)
  })

  // The browser fires `securitypolicyviolation` on the document; it is
  // forwarded to the test through an exposed function
  await page.exposeFunction("__reportCspViolation", (detail: string) => {
    problems.push(`csp: ${detail}`)
  })
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      const report = (
        window as unknown as { __reportCspViolation: (d: string) => void }
      ).__reportCspViolation
      report(`${event.violatedDirective} blocked ${event.blockedURI}`)
    })
  })
}

export const test = base.extend<PageProblems>({
  problems: async ({ page }, provide) => {
    const problems: string[] = []
    await watchPage(page, problems)
    await provide(problems)
  }
})

export { expect }
