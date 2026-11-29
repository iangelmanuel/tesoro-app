import { SITE } from "../src/config/site"
import { expect, test } from "./fixtures"

const PAGES = [
  { path: SITE.routes.home, heading: /./ },
  ...SITE.legal.map(({ slug, title }) => ({
    path: `${SITE.routes.legal}/${slug}`,
    heading: title
  })),
  { path: "/mcp", heading: /Conecta tu agente de IA/ }
]

test.describe("public pages", () => {
  for (const { path, heading } of PAGES) {
    test(`${path} loads without console errors or CSP violations`, async ({
      page,
      problems
    }) => {
      const response = await page.goto(path)
      expect(response?.status()).toBe(200)

      await expect(
        page.getByRole("heading", { level: 1, name: heading })
      ).toBeVisible()

      // Late scripts (analytics, lazy chunks) report after `load`
      await page.waitForLoadState("networkidle")
      expect(problems).toEqual([])
    })
  }
})
