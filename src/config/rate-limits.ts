// Límites de uso por usuario (SPEC 58). Un solo lugar para ajustarlos; los
// cuenta public.consume_rate_limit en Postgres, en ventanas fijas. Un ámbito
// nuevo también va en la lista de consume_rate_limit (migración) y en
// docs/seguridad.md.

export const RATE_LIMITS = {
  /** /api/mcp, por petición */
  mcp: { limit: 120, windowSeconds: 60 },
  /** /api/export/[workspaceId]: genera .xlsx, .csv o .pdf */
  export: { limit: 20, windowSeconds: 600 },
  /** Actions de importar (una por destino) */
  import: { limit: 10, windowSeconds: 600 },
  /** /api/quick-actions/form-data */
  "quick-actions-data": { limit: 60, windowSeconds: 60 }
} as const

export type RateLimitScope = keyof typeof RATE_LIMITS
