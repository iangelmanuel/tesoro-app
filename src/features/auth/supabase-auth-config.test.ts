import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

// Ajustes de Supabase Auth que sostienen la seguridad de la cuenta (SPEC 58).
// config.toml es la referencia del stack local y del checklist del panel
// (docs/seguridad.md): si uno cambia, este test lo avisa.

const config = readFileSync(
  join(process.cwd(), "supabase/config.toml"),
  "utf8"
).replace(/\r\n/g, "\n")

/** Valor de `key` dentro de la sección `[section]` de config.toml */
function setting(section: string, key: string): string | undefined {
  const header = `\n[${section}]\n`
  const start = config.indexOf(header)
  if (start === -1) return undefined
  const rest = config.slice(start + header.length)
  const end = rest.search(/^\[/m)
  const body = end === -1 ? rest : rest.slice(0, end)
  return new RegExp(`^${key}\\s*=\\s*(.+)$`, "m").exec(body)?.[1]?.trim()
}

describe("supabase/config.toml", () => {
  it("pide reautenticar para cambiar la contraseña con una sesión vieja", () => {
    // Sin esto, cualquier token del usuario (también uno de agente MCP)
    // cambia la contraseña directo en Supabase Auth, sin la actual
    expect(setting("auth.email", "secure_password_change")).toBe("true")
  })

  it("no permite vincular identidades a mano", () => {
    expect(setting("auth", "enable_manual_linking")).toBe("false")
  })
})
