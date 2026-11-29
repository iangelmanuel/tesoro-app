import { expect, test } from "@playwright/test"
import {
  TEST_PASSWORD,
  quietDashboard,
  signIn,
  signOut,
  signUp
} from "./helpers/session"

test.describe("sign-up and sign-in", () => {
  test.beforeEach(async ({ page }) => {
    await quietDashboard(page)
  })

  test("a new user signs up, signs out and signs back in", async ({
    page
  }, testInfo) => {
    const email = await signUp(page)
    await expect(page.locator('[data-workspace="personal"]')).toBeAttached()

    await signOut(page, testInfo)

    await signIn(page, email, TEST_PASSWORD)
    await expect(page).toHaveURL(/\/dashboard\/personal$/)
    await expect(page.locator('[data-workspace="personal"]')).toBeAttached()
  })

  test("a wrong password shows the error", async ({ page }, testInfo) => {
    const email = await signUp(page)
    await signOut(page, testInfo)

    await signIn(page, email, "not-the-password")
    // Next's route announcer is also role="alert": filter by the message
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Email o contraseña incorrectos" })
    ).toBeVisible()
    await expect(page).toHaveURL(/\/sign-in/)
  })
})
