import { expect, test } from "@playwright/test"
import { openAside, quietDashboard, signUp } from "./helpers/session"

test("the Empresa empty state creates a business and switches the aside", async ({
  page
}, testInfo) => {
  await quietDashboard(page)
  await signUp(page)

  await openAside(page, testInfo)
  await page
    .getByRole("navigation", { name: "Espacio" })
    .getByRole("link", { name: "Empresa" })
    .click()

  await expect(page.getByText("Aún no tienes una empresa")).toBeVisible()
  await page.getByRole("button", { name: "Crear empresa" }).click()

  const dialog = page.getByRole("dialog", { name: "Crear empresa" })
  await dialog
    .getByRole("textbox", { name: "Nombre", exact: true })
    .fill("Empresa e2e")
  await dialog.getByRole("combobox", { name: "Sector" }).click()
  await page.getByRole("option", { name: "Servicios" }).click()
  await dialog.getByRole("button", { name: "Crear empresa" }).click()

  await expect(page).toHaveURL(/\/dashboard\/business\/[^/]+/)
  await expect(page.locator('[data-workspace="business"]')).toBeAttached()

  await openAside(page, testInfo)
  const aside = page.getByRole("navigation", { name: "Espacio" })
  await expect(aside.getByRole("link", { name: "Empresa" })).toHaveAttribute(
    "aria-current",
    "page"
  )
  await expect(page.getByRole("link", { name: /Flujo de caja/ })).toBeVisible()
})
