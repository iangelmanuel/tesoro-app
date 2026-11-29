import type { Tone } from "@/components/dashboard/feedback/tone"

/**
 * Score bands (docs/product.md, "Bands, change and history") for the landing:
 * score-visual.tsx's gauge and score-section.tsx's legend. A module without
 * "use client" so both the server and the client can read it.
 */
export const SCORE_BANDS: {
  label: string
  from: number
  to: number
  tone: Tone
  color: string
}[] = [
  {
    label: "Débil",
    from: 0,
    to: 39,
    tone: "danger",
    color: "var(--destructive)"
  },
  {
    label: "Regular",
    from: 40,
    to: 59,
    tone: "warning",
    color: "var(--warning)"
  },
  { label: "Bueno", from: 60, to: 79, tone: "info", color: "var(--balance)" },
  {
    label: "Excelente",
    from: 80,
    to: 100,
    tone: "success",
    color: "var(--income)"
  }
]
