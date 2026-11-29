import { type Page, type TestInfo, expect } from "@playwright/test"

/** Test-only password: the users live in the local Supabase of the run. */
export const TEST_PASSWORD = "e2e-Password-2026"

let counter = 0

/** Unique email per test: `e2e+<timestamp>-<n>@example.com`. */
export function uniqueEmail() {
  counter += 1
  return `e2e+${Date.now()}-${counter}@example.com`
}

/** True for the `mobile` project (bottom bar and Sheets, SPEC 15 and 20). */
export function isMobile(testInfo: TestInfo) {
  return testInfo.project.name === "mobile"
}

/**
 * Keeps the dashboard's automatic overlays out of the way of the flow:
 * - the mobile quick actions sheet opens by itself on a full load (SPEC 15);
 *   the test turns its switch off, as a user can, and opens it on purpose;
 * - guided tours (SPEC 27) start on each section of a new user; Playwright
 *   closes them whenever they cover an action.
 */
export async function quietDashboard(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("tesoro:quick-sheet:auto-open:v1", "false")
  })
  // A dispatched click on "Cerrar tutorial": the popover animates in (never
  // "stable" for a real click), and Escape doesn't reach driver.js when the
  // tour opens over a dialog that has the focus
  const closeTour = page.getByRole("button", { name: "Cerrar tutorial" })
  await page.addLocatorHandler(closeTour, async () => {
    await closeTour.dispatchEvent("click")
  })
}

/** Signs up a new user with email and password; lands on Personal. */
export async function signUp(page: Page, email = uniqueEmail()) {
  await page.goto("/sign-up")
  await page
    .getByRole("textbox", { name: "Nombre", exact: true })
    .fill("Persona de prueba")
  await page.getByRole("textbox", { name: "Email", exact: true }).fill(email)
  await page
    .getByRole("textbox", { name: "Contraseña", exact: true })
    .fill(TEST_PASSWORD)
  await page.getByRole("button", { name: "Crear cuenta" }).click()
  // Sign-up creates the user, its Personal workspace and the session, then
  // goes through /dashboard: slower than the default 5 s on a cold server
  await expect(page).toHaveURL(/\/dashboard\/personal$/, { timeout: 15_000 })
  return email
}

/** Signs in with email and password. */
export async function signIn(page: Page, email: string, password: string) {
  await page.goto("/sign-in")
  await page.getByRole("textbox", { name: "Email", exact: true }).fill(email)
  await page
    .getByRole("textbox", { name: "Contraseña", exact: true })
    .fill(password)
  await page.getByRole("button", { name: "Iniciar sesión" }).click()
}

/** Opens the aside: always visible on desktop, a Sheet on mobile. */
export async function openAside(page: Page, testInfo: TestInfo) {
  if (isMobile(testInfo)) {
    await page
      .getByRole("button", { name: "Mostrar u ocultar el menú" })
      .click()
  }
}

/** Signs out from the user menu at the bottom of the aside. */
export async function signOut(page: Page, testInfo: TestInfo) {
  await openAside(page, testInfo)
  await page.getByRole("button", { name: "Menú de usuario" }).click()
  await page.getByRole("menuitem", { name: "Cerrar sesión" }).click()
  await expect(page).toHaveURL(/\/sign-in$/)
}
