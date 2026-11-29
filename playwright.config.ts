import { defineConfig, devices } from "@playwright/test"

const BASE_URL = "http://localhost:3000"

// End-to-end tests (SPEC 60). They run against the production build
// (`pnpm build` first) and a local Supabase (`supabase start`). One worker:
// every test shares that single database.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: BASE_URL,
    locale: "es-CO",
    timezoneId: "America/Bogota",
    trace: "retain-on-failure"
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 }
      }
    },
    {
      // Pixel 7 keeps Chromium with touch and a mobile user agent; the
      // viewport is the 390 × 844 the spec asks for (bottom bar, SPEC 20)
      name: "mobile",
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } }
    }
  ],
  webServer: {
    command: "pnpm start",
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000
  }
})
