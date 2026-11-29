"use server"

import { consumeRateLimit } from "@/features/rate-limits/service"
import { getPersonalWorkspace } from "@/features/workspaces/queries"
import { revalidatePersonalPages } from "@/features/workspaces/revalidate"
import { createClient } from "@/libs/supabase/server"
import { DEFAULT_ERROR } from "./import-errors"
import { importGoalContributionsRecord } from "./import-service"
import {
  type ConfirmGoalContributionsImportInput,
  confirmGoalContributionsImportSchema
} from "./schemas"
import type { ConfirmImportResult } from "./types"

/** Metas: guarda los aportes y retiros marcados todo o nada */
export async function confirmGoalContributionsImport(
  input: ConfirmGoalContributionsImportInput
): Promise<ConfirmImportResult> {
  const parsed = confirmGoalContributionsImportSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? DEFAULT_ERROR }
  }

  const supabase = await createClient()

  // Cupo por usuario (SPEC 58)
  const limit = await consumeRateLimit(supabase, "import")
  if (!limit.ok) {
    return { error: limit.message }
  }

  const result = await importGoalContributionsRecord(
    supabase,
    getPersonalWorkspace,
    parsed.data
  )

  if (result.error === undefined) revalidatePersonalPages()
  return result
}
