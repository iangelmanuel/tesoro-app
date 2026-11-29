import { type Page, type TestInfo, expect } from "@playwright/test"
import { isMobile } from "./session"

export type MovementInput = {
  /** Tab of the movement dialog: "Salida" (expense) or "Entrada" (income). */
  tab: "Salida" | "Entrada"
  amount: string
  description: string
  /** Created with "+ Crear cuenta" when it doesn't exist yet. */
  account: string
  /** Created with "+ Crear categoría" when it doesn't exist yet. */
  category: string
}

/** Opens the movement dialog from the quick actions (header or sheet). */
export async function openMovementDialog(page: Page, testInfo: TestInfo) {
  if (isMobile(testInfo)) {
    await page
      .getByRole("navigation", { name: "Navegación principal" })
      .getByRole("button", { name: "Acciones rápidas" })
      .click()
    await page.getByRole("button", { name: "Nuevo movimiento" }).click()
  } else {
    // The header's primary action; empty states carry a button with the same name
    await page
      .getByRole("banner")
      .getByRole("button", { name: "Registrar movimiento" })
      .click()
  }
  // By name: a combobox popup is a dialog too, and stays mounted while it
  // animates closed (mobile)
  const dialog = page.getByRole("dialog", { name: "Nuevo movimiento" })
  await expect(dialog).toBeVisible()
  return dialog
}

/**
 * Picks an option of a `CreatableSelect`, or creates it from its
 * "+ Crear …" option and the dialog that opens.
 */
async function pickOrCreate(
  page: Page,
  field: string,
  createLabel: string,
  createTitle: RegExp,
  name: string
) {
  await page.getByRole("combobox", { name: new RegExp(`^${field}`) }).click()
  // The "+ Crear …" option is always there: once it shows, the list is open
  // and an existing option would show too
  const create = page.getByRole("option", { name: new RegExp(createLabel) })
  await expect(create).toBeVisible()
  const existing = page.getByRole("option", { name, exact: true })
  if (await existing.isVisible()) {
    await existing.click()
    return
  }

  await create.click()
  const createDialog = page.getByRole("dialog", { name: createTitle })
  await createDialog
    .getByRole("textbox", { name: "Nombre", exact: true })
    .fill(name)
  await createDialog.getByRole("button", { name: "Crear", exact: true }).click()
  await expect(createDialog).toBeHidden()
}

/** Records a movement from the quick actions and waits for the dialog to close. */
export async function recordMovement(
  page: Page,
  testInfo: TestInfo,
  movement: MovementInput
) {
  const dialog = await openMovementDialog(page, testInfo)
  await dialog.getByRole("button", { name: movement.tab, exact: true }).click()
  await dialog
    .getByRole("textbox", { name: "Monto", exact: true })
    .fill(movement.amount)
  await pickOrCreate(
    page,
    "Categoría",
    "Crear categoría",
    /^Nueva categoría/,
    movement.category
  )
  await pickOrCreate(
    page,
    "Cuenta",
    "Crear cuenta",
    /^Nueva cuenta$/,
    movement.account
  )
  await dialog
    .getByRole("textbox", { name: "Descripción", exact: true })
    .fill(movement.description)
  await dialog.getByRole("button", { name: "Registrar", exact: true }).click()
  await expect(dialog).toBeHidden()
}
