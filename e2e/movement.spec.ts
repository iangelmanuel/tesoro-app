import { expect, test } from "@playwright/test"
import { recordMovement } from "./helpers/movement"
import { quietDashboard, signUp } from "./helpers/session"

test("an expense and an income show up in Movements and in the summary", async ({
  page
}, testInfo) => {
  await quietDashboard(page)
  await signUp(page)

  const account = "Cuenta e2e"
  await recordMovement(page, testInfo, {
    tab: "Entrada",
    amount: "120000",
    description: "Salario e2e",
    account,
    category: "Salario e2e"
  })
  // The dialog's account list comes from the server: reloading waits for the
  // revalidation instead of racing it, so "Cuenta e2e" is picked, not created
  await page.reload()
  await recordMovement(page, testInfo, {
    tab: "Salida",
    amount: "45000",
    description: "Mercado e2e",
    account,
    category: "Mercado e2e"
  })

  await page.goto("/dashboard/personal/transactions")
  const contents = page.locator("#contenido")
  await expect(contents.getByText("Salario e2e").first()).toBeVisible()
  await expect(contents.getByText("Mercado e2e").first()).toBeVisible()

  // es-CO groups thousands with a dot: $ 120.000, $ 45.000 and the balance $ 75.000
  await page.goto("/dashboard/personal")
  await expect(contents.getByText(/120\.000/).first()).toBeVisible()
  await expect(contents.getByText(/45\.000/).first()).toBeVisible()
  await expect(contents.getByText(/75\.000/).first()).toBeVisible()
})
