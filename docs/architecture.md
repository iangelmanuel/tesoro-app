# Arquitectura

Guía de cómo se organiza el código de Tesoro: dónde va cada archivo, en qué
dirección van las dependencias y qué reglas hacen cumplir ESLint, TypeScript
y los tests. Nace de [SPEC 54](../specs/54-code-organization-foundation-guide-lint-and-tests.md).
Sirve para quien llega nuevo y para quien ya conoce el proyecto y quiere
saber dónde poner algo.

El producto está en [`producto.md`](producto.md), la interfaz en
[`ui.md`](ui.md) y el servidor MCP en [`mcp.md`](mcp.md). Los comandos y las
convenciones generales, en [`CLAUDE.md`](../CLAUDE.md).

## Mapa del repo

```text
app/                 Solo rutas (App Router): páginas, layouts, loading,
                     Route Handlers y archivos de metadata
src/
├── libs/            Utilidades genéricas: fechas, formato, cn, SEO,
│                    clientes de Supabase
├── config/          Datos: SITE, textos de ayuda, atajos, tutoriales
├── components/
│   ├── ui/          Primitivas de shadcn sobre Base UI (código nuestro)
│   ├── forms/       Campos de formulario y FormDialog
│   ├── charts/      Tarjeta, contenedor, tooltip y leyenda de Recharts
│   ├── dashboard/   Shell y piezas compartidas del dashboard, por rol
│   ├── site/        Header y footer de las páginas públicas
│   ├── brand/       Logo
│   ├── seo/         <JsonLd />
│   └── theme/       ThemeProvider
├── features/<área>/ Cada área del producto: datos, lógica y UI propia
├── hooks/           Hooks genéricos entre features
├── content/         Textos largos (legales)
├── styles/          globals.css: Tailwind y tokens
├── testing/         Apoyo de Vitest: stub de server-only y fixtures
└── types/           database.ts, generado por Supabase
supabase/            config.toml y migraciones versionadas
scripts/             Scripts de mantenimiento (assets de marca, demo)
specs/               Specs de implementación, uno por cambio
docs/                Producto, UI, MCP y esta guía
```

`src/components/dashboard/` se parte por rol:

| Carpeta          | Qué tiene                                                                   |
| ---------------- | --------------------------------------------------------------------------- |
| `shell/`         | Aside, header, título, menú de cuenta, tabs de espacio, tema por espacio    |
| `sidebar/`       | Primitiva del aside (columna, estaciones, ancho ajustable)                  |
| `quick-actions/` | La lista única de acciones rápidas y su menú del header                     |
| `command/`       | Paleta de comandos (⌘K / Ctrl+K)                                            |
| `shortcuts/`     | Atajos de teclado y su hoja de ayuda                                        |
| `mobile/`        | Hoja de acciones y barra inferior del teléfono                              |
| `hide-amounts/`  | Ocultar cifras: contexto y botón                                            |
| `feedback/`      | Estados vacíos, ayudas (i) y tonos de estado                                |
| `data/`          | Cifras y listas: `Amount`, `StatCard`, tablas, superficies, selector de mes |
| `overlays/`      | Panel de detalle y confirmación de borrado                                  |

## Capas y dirección de dependencias

De abajo arriba. Cada capa importa solo de las de abajo:

1. **`src/libs` y `src/config`.** La base. No importan de `src/components`,
   `src/features` ni `app/`.
2. **`src/components/ui`.** Solo importa de `src/libs`, de hooks genéricos de
   `src/hooks` y de otros archivos de `ui/`.
3. **`src/components/{forms,charts,dashboard,site,brand,seo,theme}`.**
   Importan de las capas de abajo. **Excepción documentada:** `dashboard/` y
   `forms/` pueden importar de `src/features` para componer el shell (las
   acciones rápidas abren diálogos de features) y los selectores (cuentas y
   categorías se crean desde el campo).
4. **`src/features/*`.** Importan de todo lo anterior y de otras features.
5. **`app/`.** Solo rutas: compone features. Nada en `src/` importa de
   `app/`.

ESLint hace cumplir con `no-restricted-imports` por zonas
(`eslint.config.mjs`) las fronteras de las capas 1, 2 y 5: `src/libs` y
`src/config` no importan de `features` ni de `components`; `components/ui`
no importa de `features` ni de otras carpetas de `components` (sí de
`src/hooks` genéricos, como `use-is-mobile` en `sonner.tsx`); y nada en
`src/` importa de `app/`. La capa 3 todavía depende de la revisión del PR.
Además:

- `exceljs` solo se importa desde `src/features/exports/workbook/`;
- `pdfmake`, `html-to-pdfmake` y `jsdom`, solo desde
  `src/features/exports/pdf/`;
- `@heroui/*`, `react-aria`, `react-aria-components` e
  `@internationalized/date` están prohibidos (se retiraron en SPEC 53).

En la config plana de ESLint, un bloque posterior de `no-restricted-imports`
reemplaza al anterior para los archivos que coinciden. Por eso cada zona se
arma con `restrictImports()`, que repite siempre las restricciones globales.
Una zona nueva se agrega igual.

## Anatomía de una feature

Una carpeta por área en `src/features/<área>/`. Archivos canónicos (no todos
existen en cada feature):

| Archivo                       | Rol                                                                                                    |
| ----------------------------- | ------------------------------------------------------------------------------------------------------ |
| `schemas.ts`                  | Esquemas Zod de entrada (formularios, MCP)                                                             |
| `types.ts`                    | Tipos de la feature                                                                                    |
| `constants.ts`                | Constantes en `UPPER_SNAKE_CASE`                                                                       |
| `queries.ts` / `*-queries.ts` | Lecturas. Empiezan con `import "server-only"`                                                          |
| `service.ts` / `*-service.ts` | Escrituras compartidas entre las actions y el MCP. Empiezan con `import "server-only"`                 |
| `actions.ts` / `*-actions.ts` | `"use server"`, delgadas: validar → `requireWritableWorkspace` → servicio → revalidar                  |
| `calculations.ts` y otros     | Lógica pura, sin I/O, con su `*.test.ts` al lado                                                       |
| `components/`                 | UI de la feature. Cada componente que carga datos exporta su `…Skeleton` en el mismo archivo (SPEC 51) |

Una feature grande parte sus lecturas y actions por sección o destino, no por
tamaño: `exports/` lee con `movement-export-queries.ts`,
`personal-export-queries.ts` y `business-export-queries.ts`; `imports/` tiene
una action por destino (`transaction-import-actions.ts`,
`debt-entry-import-actions.ts`…). En `mcp/tools/` va un archivo por tool.

Los servicios devuelven `ServiceResult<T>` (`features/workspaces/service-result.ts`):
`{ ok: true, … }` o `{ ok: false, error?, fieldErrors? }`. Así la action lo
convierte en estado de formulario y el MCP en `needs_input` o error.

## Flujo de un dato

### Escritura: registrar un movimiento

```text
TransactionDialog → TransactionForm (cliente, components/transaction-form.tsx)
  └─ useTransactionForm → useActionState(createTransaction)
       (valores iniciales y prellenados: transaction-form-values.ts, puro)
       └─ transactions/actions.ts  "use server"
            1. readFormValues + createTransactionSchema (Zod) → errores al formulario
            2. requireWritableWorkspace(workspace_id)    → dueño y sin marca de borrado
            3. createTransactionRecord(supabase, …)      → transactions/service.ts
                 ├─ enlaces a gasto e ingreso fijo        → transaction-links.ts
                 ├─ errores de Postgres → de formulario   → transaction-errors.ts
                 └─ Supabase con la sesión del usuario: RLS decide qué se puede
            4. revalidateWorkspacePages(workspace)       → workspaces/revalidate.ts
```

El MCP llama al mismo `createTransactionRecord` con el cliente del agente:
la regla de negocio vive una sola vez, en el servicio.

### Lectura: la página de Movimientos

```text
app/dashboard/personal/transactions/page.tsx   (servidor)
  └─ <Suspense> → TransactionsContent
       1. await searchParams → parseTransactionFilters
       2. getPersonalWorkspace, getTransactions, getTransactionTotals…
          (transactions/queries.ts, con server-only; cada fila de la vista
          ledger_entries pasa por toLedgerEntry, de ledger-entry.ts)
       3. transactionsScope(filters), previousTotalsOrNull(…)  (lógica pura)
       4. compone TransactionsTotals, TransactionsTable…
          (la tabla ordena con use-transactions-table.ts y ledger-rows.ts)
```

La página solo lee params, llama queries y compone. Un cálculo que no sea
composición va a un módulo de la feature, con su test.

## Servidor y cliente

- **`server-only`** en `queries.ts`, servicios y `src/libs/supabase/server.ts`:
  si un componente cliente los importa, el build falla. Si un cliente
  necesita una función pura que vive en `queries.ts`, esa función se mueve a
  un módulo propio de la feature.
- **`"use client"` lo más abajo posible** en el árbol: la página y las
  tarjetas que solo leen datos son de servidor; el cliente empieza en el
  componente que necesita estado o eventos.
- Funciones que llaman componentes de servidor no van en archivos
  `"use client"`.
- Las lecturas dinámicas (`searchParams`, `cookies`, la sesión, `todayISO()`)
  van dentro de un `Suspense` (`cacheComponents` de Next).
- **Sesión (SPEC 56a):** en el camino de lectura del dashboard, la única
  lectura de sesión es `getSessionUser` (`src/features/account/session.ts`,
  `getUser()` con `cache()`): una sola ida a Supabase Auth por request. Las
  queries que necesitan el usuario la llaman en vez de su propio `getUser()`.
  El proxy (`src/libs/supabase/proxy.ts`) usa `getClaims()`, que verifica el
  JWT con las claves públicas sin ir al servidor de auth, y solo decide
  redirecciones. Las escrituras validan la sesión con su propio `getUser()`
  y el MCP valida su Bearer en `features/mcp/auth.ts`.
- **Consultas de lectura (SPEC 56a):** columnas explícitas, nunca
  `select("*")`; las consultas independientes van en `Promise.all` (o en
  componentes hermanos con su `Suspense`); los hijos de una lista (movimientos
  de cada deuda, aportes de cada meta) se piden en una sola consulta con
  `.in()`, no una por fila; y los límites van en la consulta (`.limit()`,
  `.range()`), no cortando en JS. Los datos de usuario no se cachean entre
  requests. Método y cifras en [`rendimiento.md`](rendimiento.md).
- **React Compiler (SPEC 56b):** `reactCompiler: true` en `next.config.ts`
  memoiza los componentes y hooks cliente. No se agregan `memo()`,
  `useMemo` ni `useCallback` nuevos para rendimiento; los que ya existen
  se quedan. El compilador salta un componente que rompe las reglas de
  React (reglas `react-hooks` de `eslint-config-next`): se corrige el
  componente, no se suprime la regla, porque un `eslint-disable` de
  `react-hooks` también lo deja sin compilar (para dependencias que no
  deben disparar un efecto, `useEffectEvent`). `"use no memo"` solo para
  un componente que no tenga arreglo sin cambiar comportamiento, y siempre
  con un comentario del motivo. Hoy no hay ninguno; `use-export-form.ts` y
  `file-step.tsx` quedan sin compilar porque usan `try/finally`, que el
  compilador aún no soporta.
- **Carga diferida (SPEC 56b):** lo que no se usa al entrar (gráficas,
  formularios de diálogo, paleta, calendario, arrastre) se carga con
  `lazyWithPreload` y su skeleton. Patrón en
  [`ui.md`](ui.md#carga-diferida-spec-56b).
- **Servidor o cliente (SPEC 57):** una tarjeta o lista de solo lectura va
  en el servidor si así nace. Pasar al servidor una que hoy es cliente solo
  conviene si lo que ahorra en hidratación pesa más que el HTML que suma al
  payload RSC: un componente de servidor viaja con todas sus clases, uno
  cliente solo con sus props. Las filas de tabla (`ui/table.tsx`) y los ítems
  de recomendación no compensaron (+3,4 a +5,9 kB en `/dashboard/personal`).
  Lo que más rinde es **no montar lo que no se ve**:
  - los diálogos se montan la primera vez que se abren (`useOpenedOnce`);
  - lo propio de una pantalla, solo en esa pantalla (`useViewport`);
  - el cuerpo de los Sheets se difiere.
- **Qué viaja en el layout del dashboard (SPEC 57):**
  - las preferencias que el primer render ya respeta: cifras ocultas,
    tutoriales terminados, atajos y la cookie `tesoro-viewport`;
  - el usuario y las empresas del aside;
  - los espacios de los accesos rápidos, con sus categorías, cuentas y
    `historyStart`.

  Lo que solo usan los formularios no viaja en el layout: metas, deudas,
  cobros, gastos fijos sin pagar e ingresos fijos. Se pide al abrir el
  formulario o se precarga con su disparador.

- **Lecturas que se piden desde el cliente (SPEC 57):** con un Route
  Handler `GET` (`app/api/quick-actions/form-data/route.ts`), no con una
  server action. Una action siempre re-renderiza el router y Next las
  ejecuta de una en una; un `GET` no hace ninguna de las dos cosas. Igual
  que las actions, valida la sesión (401 sin ella), lee con RLS y responde
  `Cache-Control: no-store`. La consulta vive en un módulo con
  `server-only` (`quick-actions/form-data-query.ts`).

## Nombres

- Identificadores en **inglés**; comentarios, JSDoc, UI y docs en
  **español**.
- Archivos en **kebab-case** (ESLint: `unicorn/filename-case`; los
  segmentos dinámicos de Next como `[workspaceId]` quedan exentos).
- Componentes en **PascalCase**; hooks en `use-*.ts` exportando `useX`.
- Booleanos con `is` / `has` / `can` / `should`.
- Handlers internos `handleX`; props de evento `onX`.
- **Dos funciones exportadas no comparten nombre si hacen cosas distintas.**
  Ejemplo: `listMonths` (lista de meses) y `countMonths` (cuántos meses), en
  vez de dos `monthsBetween`.
- `import { type X, y }`: los tipos se importan con `type` en línea
  (`consistent-type-imports`).

## Dónde va el código compartido

- **Genérico** (fechas, formato, matemática, `cn`): `src/libs/`.
  `src/libs/format.ts` es el único lugar con `Intl.NumberFormat` /
  `DateTimeFormat` para la UI de `src/components/`.
- **Lógica de dominio que usan dos features:** la exporta la feature dueña y
  la otra la importa. Ejemplo: `revalidateWorkspacePages` y `ServiceResult`
  son de `features/workspaces/`, porque hablan de espacios.
- **No hay carpeta `shared/`:** se vuelve un cajón de sastre.
- **Se extrae a la tercera repetición**, no antes.

## Hooks

Los de una sola feature viven junto a sus componentes
(`features/<área>/components/use-*.ts`). Los genéricos entre features, en
`src/hooks/`:

- `use-is-mobile.ts`: corte móvil del dashboard (`< 768 px`);
- `use-opened-once.ts` (`useOpenedOnce`, SPEC 57): si un diálogo controlado
  ya se abrió. El diálogo se monta desde entonces y queda montado (anima el
  cierre y conserva su estado);
- `use-action-toast.ts` (`useActionToast`): corre una server action que
  devuelve `{ error }` en una transición y avisa con toast de éxito o de
  error; un `onSuccess` opcional corre tras el éxito (cerrar un Sheet). Lo
  usan los hooks de acciones de cada feature (`useAccountAction`,
  `useGoalAction`, `useRecurringExpenseActions`…) y el borrado de filas de
  Movimientos.

Al partir un componente grande, su estado y sus efectos van a un hook
`use-<padre>.ts` en la misma carpeta (`use-transactions-table.ts`,
`use-transaction-form.ts`, `use-transactions-filters.ts`).

## Sin barrels

No hay `index.ts` que reexporte: se importa del archivo que define. Un barrel
esconde de dónde viene cada cosa y mezcla en un import lo de servidor con lo
de cliente.

## Tamaño

**400 líneas** (sin blancos ni comentarios) es la alerta: ESLint avisa con
`max-lines` en warning. Exentos `src/types/database.ts` (generado) y
`src/config/**` (datos). Para partir un archivo:

1. subcomponentes en la misma carpeta;
2. estado y efectos en un hook `use-*.ts`;
3. lógica pura a un módulo con su test.

## Comentarios y JSDoc

- **JSDoc en español** en todo export de `src/libs`, en los servicios y en
  los cálculos, y en las props públicas de `forms/`, `charts/` y
  `dashboard/`.
- Se documenta **el porqué** y la referencia al spec (`SPEC 41`), no lo que
  el código ya dice.
- No se pone JSDoc en todo export: es ruido que se desactualiza.

## Tests

- **Vitest**, solo lógica pura (`pnpm test`, `pnpm test:watch`).
- Archivos `*.test.ts` **junto al módulo**, no en una carpeta aparte: así se
  mueven con él.
- Entorno `node`, alias `@` y `server-only` cambiado por un stub
  (`vitest.config.mts`, `src/testing/server-only-stub.ts`).
- **Antes de mover o cambiar un cálculo, un test de caracterización** fija lo
  que hace hoy (con salidas medidas, no supuestas). Si el test sigue verde
  después, el refactor no cambió el comportamiento.
- Las filas de ejemplo salen de `src/testing/fixtures.ts` (filas de BD y
  de queries, como `debtFixture` o `accountFixture`) y de
  `src/testing/score-fixtures.ts` (insumos y resúmenes del score). Cada
  constructor trae valores neutros y completos, sin cast: si la fila gana una
  columna, `tsc` lo avisa. El test pasa solo los campos que le importan.
- Los textos de `Intl` llevan espacio duro (U+00A0): en los tests se escribe
  como `String.fromCharCode(0xa0)` para que se vea.
- Por ahora no hay tests de componentes ni de navegador.

## Glosario dominio ↔ código

| En la UI y los docs                                                    | En el código                                                                      |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Espacio Personal / Empresa                                             | `workspace`, `type: "personal" \| "business"`                                     |
| Movimiento                                                             | `transaction` (tabla `transactions`)                                              |
| Entrada / Salida                                                       | `income` / `expense` (`transaction_type`)                                         |
| Traspaso                                                               | `transfer` (tabla `transfers`)                                                    |
| Cuenta (efectivo, banco…)                                              | `account` (`account_kind`)                                                        |
| Ajuste de saldo                                                        | `account_adjustments`                                                             |
| Categoría                                                              | `category`                                                                        |
| Presupuesto                                                            | `budget`                                                                          |
| Gasto fijo                                                             | `recurring_expense`; su cuota del mes, `recurring_occurrences`                    |
| Ingreso fijo                                                           | `recurring_income`; cada cobro, `recurring_income_occurrences` y sus asignaciones |
| Meta de ahorro                                                         | `savings_goal`; el aporte, `goal_contribution`                                    |
| Deuda: tarjeta, préstamo                                               | `debt` con `kind: "credit_card" \| "loan"`                                        |
| Me deben (cuenta por cobrar)                                           | `debt` con `kind: "receivable"`                                                   |
| Pago y abono (pago extra) / compra o avance / cuota de manejo / ajuste | `debt_entry` con `kind: "payment" \| "advance" \| "fee" \| "adjustment"`          |
| Score de salud financiera                                              | `score` (Personal) y `business-score` (Empresa)                                   |
| Recomendación                                                          | `recommendation` (descartadas en `dismissed_recommendations`)                     |
| Importar un extracto                                                   | `import` (tabla `imports`, `import_target`)                                       |
| Agente de IA conectado                                                 | MCP (`mcp_connections`, `mcp_operations`)                                         |

## Receta: agregar una feature nueva

1. Escribe el spec en `specs/` y llévalo a "Aprobado".
2. Si hay datos nuevos: migración en `supabase/migrations/` con RLS y
   políticas explícitas con las funciones de conjunto (SPEC 56a):
   `workspace_id = any (array(select public.owned_workspace_ids()))` para
   leer y `... writable_workspace_ids()` para escribir. Así Postgres arma el
   conjunto una vez por consulta (InitPlan) en vez de evaluar
   `is_workspace_owner(workspace_id)` por fila. Cada llave foránea lleva su
   índice. Lleva también las cuatro políticas restrictivas de agente
   (`<tabla>_agent_select` / `_insert` / `_update` / `_delete` con
   `mcp_agent_allowed`, SPEC 58); `round_2_hardening.test.sql` falla si
   faltan. Agrega la tabla a la matriz de
   `supabase/tests/rls_workspace_access.test.sql` y corre `supabase test db`;
   luego `supabase db push` y regenera `src/types/database.ts`.
3. Crea `src/features/<área>/` con `schemas.ts` y `types.ts`.
4. Lecturas en `queries.ts` y escrituras en `service.ts`, los dos con
   `import "server-only"`.
5. `actions.ts` delgadas: validar, `requireWritableWorkspace`, servicio,
   `revalidateWorkspacePages`.
6. Cálculos puros en su módulo, con `*.test.ts` al lado.
7. UI en `components/`, con su `…Skeleton` y las piezas de
   `src/components/` (`StatCard`, `EmptyState`, `FormDialog`…).
8. La página en `app/` solo lee params, llama queries y compone, con
   `buildMetadata` y su `loading.tsx`.
9. Rutas y textos de marca en `SITE`; ayudas en `src/config/help.ts`.
10. Si el agente debe poder usarla, la tool del MCP reusa las queries y el
    servicio (ver [`mcp.md`](mcp.md)).
11. Si es costosa o se puede repetir en masa (un Route Handler que genera
    archivos, una action que importa), lleva rate limit: un ámbito nuevo en
    `src/config/rate-limits.ts` y en la lista de `consume_rate_limit`
    (migración), y `consumeRateLimit(supabase, "<ámbito>")` antes del
    trabajo. El Route Handler responde `tooManyRequests`, la action devuelve
    el mensaje por `error` (ver [`seguridad.md`](seguridad.md#rate-limiting)).
12. Si carga algo de un origen externo (script, imagen, fuente, API), agrega
    el origen a la CSP en `src/libs/security-headers.ts` y a su test.
13. Actualiza `docs/producto.md`, `docs/ui.md` si aplica y el `CHANGELOG.md`.

## Lista de chequeo de PR

- [ ] `pnpm check` sin errores
- [ ] `pnpm eslint` sin errores (los warnings de `max-lines` se anotan)
- [ ] `pnpm prettier:check` sin cambios pendientes
- [ ] `pnpm test` pasa, con tests para la lógica pura nueva
- [ ] `pnpm build` termina
- [ ] Lockfile sincronizado (`pnpm install --frozen-lockfile`)
- [ ] Sin imports que crucen capas al revés ni barrels nuevos
- [ ] Nada pesado que no se use al entrar en el JS inicial (`pnpm next analyze`)
- [ ] Cada `"use no memo"` lleva un comentario con el motivo
- [ ] Un origen externo nuevo está en la CSP (`security-headers.ts`)
- [ ] Una ruta o action costosa nueva lleva su rate limit
- [ ] `supabase test db` pasa si cambió el esquema
- [ ] `docs/` y `CHANGELOG.md` actualizados si aplica
