# Producto

Visión y alcance de Tesoro. Este documento describe **qué** se construye; el
**cómo** se decide al implementar cada módulo.

## Principios

- **Parte de tus registros**: Tesoro no exige configurar nada desde cero ni
  conectar un banco. Cada gráfica, recomendación y score se calcula a partir de
  los movimientos que el usuario registra.
- **Claridad antes que cantidad**: pocas métricas, bien explicadas y bien
  presentadas.
- **Privacidad por defecto**: cada usuario solo ve sus datos (RLS en Supabase).
- **Código abierto**: licencia MIT, desplegable por cualquiera.

## Mapa de rutas

| Ruta                             | Qué es                                      | Indexable |
| -------------------------------- | ------------------------------------------- | --------- |
| `/`                              | Landing                                     | Sí        |
| `/legal/[slug]`                  | Privacidad (`privacy`) y Términos (`terms`) | Sí        |
| `/sign-in`                       | Inicio de sesión                            | Sí        |
| `/sign-up`                       | Registro                                    | Sí        |
| `/auth/callback`                 | Callback de OAuth (Google, GitHub)          | No        |
| `/account-deleted`               | Cuenta en periodo de gracia del borrado     | No        |
| `/dashboard`                     | Redirige a `/dashboard/personal`            | No        |
| `/dashboard/account`             | Redirige a `/dashboard/account/general`     | No        |
| `/dashboard/account/general`     | Perfil, avatar y email                      | No        |
| `/dashboard/account/security`    | Contraseña y borrar cuenta                  | No        |
| `/dashboard/account/privacy`     | Ocultar cifras                              | No        |
| `/dashboard/account/preferences` | Moneda                                      | No        |
| `/dashboard/personal/...`        | Espacio Personal (requiere sesión)          | No        |
| `/dashboard/business`            | Redirige a la empresa o estado vacío        | No        |
| `/dashboard/business/[id]/...`   | Espacio de una empresa                      | No        |

Las rutas viven en `SITE.routes` y la navegación de los espacios en
`SITE.navigation.personal` y `SITE.navigation.business`, agrupadas en "Día a
día", "Tu plan" / "Tu operación" y "Entiende tu dinero" / "Entiende tu
negocio" (SPEC 31). Empresa usa `segment`, que se agrega a
`/dashboard/business/[id]`. `robots.ts` bloquea `/dashboard/`, `/api/` y
`/auth/`, y `proxy.ts` exige sesión en `/dashboard/*`. Los slugs van en inglés
(`/transactions`, `/recurring`, `/recurring-income`, `/budgets`, `/goals`, `/debts`,
`/reports`, `/recommendations`); la UI, en español. Cada empresa vive en
`/dashboard/business/[id]/...`, para que la URL refleje el espacio activo.

## Landing

Presenta el producto y lleva a crear cuenta. Vive en el grupo `app/(public)/`,
cuyo layout pone el header y el footer públicos en `/` y `/legal/*` (no en
auth ni en el dashboard).

Secciones, en orden (`src/features/landing/components/`), rediseñadas en
SPEC 24:

1. **Hero**: el slogan como `<h1>`, un texto corto, CTA "Crear cuenta" y "Ver
   la demo" (ancla a `#demo`) y la lista "Gratis · Sin conectar bancos ·
   Código abierto (MIT)". Desde SPEC 40 es una banda oscura en los dos temas,
   en una columna, sobre un video de ambiente (`public/videos/hero.*`): tomas
   de stock con licencia libre (manos con billetes, una libreta, recibos, un
   pequeño negocio) en un loop de 15 s con tinte verde de marca, sin texto ni
   caras. El video vende la idea, no muestra la app (para eso está la
   demo). El póster es el primer pintado; con reduced motion, ahorro de
   datos o sin JS solo se ve el póster. Créditos en
   [creditos-media.md](creditos-media.md).
2. **Demo** (`#demo`): el video principal (`SITE.landing.demo`) en
   `demo-player.tsx`. Póster hasta que el usuario pulsa play, sin autoplay y
   con `preload="none"`. JSON-LD `VideoObject` con `buildVideoSchema()`.
3. **Funciones** (`#funciones`): recorrido con pestañas (`feature-tour.tsx`)
   y el clip grande de la función elegida (`SITE.landing.clips`, unido a
   `SITE.features` por el título). "Código abierto" no tiene clip: lo cuenta su
   sección.
4. **Score** (`#score`, rediseñado en SPEC 40): a la izquierda
   `LandingScoreVisual`, un score de ejemplo (78, "Bueno") como cifra grande;
   a la derecha una barra que suma 100 y los 7 factores con su peso, sin
   descripciones ni rangos (eso se explica en el dashboard). Los pesos son
   constantes de presentación copiadas de [Factores y pesos](#factores-y-pesos);
   si cambian allí, se cambian en `score-section.tsx`. Las bandas (para el
   chip del ejemplo) viven en `score-bands.ts`.
5. **Personal y Empresa**: `SITE.workspaces.types` lado a lado, cada uno
   con su color real (`--workspace-personal`, `--workspace-business`) y su
   estructura como el aside del dashboard: los grupos de
   `SITE.navigation.personal` y `SITE.navigation.business` (SPEC 40).
6. **Código abierto** (`#open-source`): repositorio, issues y `CONTRIBUTING`
   como enlaces de texto, para no competir con "Crear cuenta".
7. **Cierre**: isotipo, slogan y CTA, como el final del video.

- Los videos (`public/videos/`) muestran la app real grabada con datos de
  ejemplo y la nota "Datos de ejemplo". El ejemplo del score también usa
  datos ficticios y lo dice. El video del hero es material de stock, no la
  app.
- En claro, las páginas públicas (`app/(public)/`) van sobre blanco puro
  (`data-surface="site"`); el gris de `--background` es del dashboard y la
  auth.
- **Header**: `Logo`, `SITE.navigation.main` en una pastilla al centro, el
  enlace a GitHub con sus estrellas y los botones de sesión. Las páginas
  públicas van siempre en claro, sin selector de tema (SPEC 40); el tema se
  elige en el dashboard.
  Es transparente arriba y gana fondo al hacer scroll. Los botones son una isla
  en `<Suspense>` que lee la sesión con `getClaims()`; el fallback es el
  estado sin sesión ("Iniciar sesión" y "Crear cuenta") y con sesión muestra
  "Abrir Tesoro". Así `/` sigue prerenderizada (PPR). En móvil, los enlaces,
  los botones y GitHub van en un `Drawer`.
- **Estrellas de GitHub**: `getRepoStars()` (`src/libs/github.ts`) las pide
  en el servidor con `"use cache"` y `cacheLife("hours")`. Si la API falla, el
  enlace se muestra sin número.
- **Footer**: `Logo`, slogan, legales, repositorio, issues, seguridad,
  "Invítame un café" (`SITE.support`), redes de `SITE.social`, licencia,
  versión y "Hecho por" `SITE.author`.
- La landing no hace peticiones a dominios externos desde el navegador: sin
  analítica ni cookies de terceros; los videos se sirven desde el propio sitio
  y las estrellas se resuelven en el servidor.

### Páginas legales

`/legal/privacy` y `/legal/terms` salen de una sola ruta
`app/(public)/legal/[slug]/page.tsx`, con `generateStaticParams` desde
`SITE.legal`. Un slug desconocido responde 404.

- El contenido vive en TSX (`src/content/legal/privacy.tsx` y `terms.tsx`):
  una descripción para la metadata y una lista de secciones (`id`, `title`,
  `content`). `LegalDocument` pinta título, "Última actualización", índice con
  anclas y cuerpo.
- `SITE.legal[].updatedAt` se cambia a mano cada vez que cambia un texto.
- La URL se arma con `legalHref(slug)`, nunca a mano.
- Responsable: Angel De La Torre, persona natural en Colombia. Marco: Ley 1581
  de 2012 y Decreto 1377 de 2013. Edad mínima: 18 años.
- `/sign-up` muestra bajo el formulario "Al crear tu cuenta aceptas los
  Términos y Condiciones y la Política de Privacidad". No hay checkbox ni se
  guarda la versión aceptada.

## Marca

- **Isotipo** (SPEC 50): monograma T sobre una retícula de 64 × 64. El asta
  son dos barras que suben, como una gráfica; la alta sostiene el travesaño.
  Dos paths, sin cuadro ni fondo. Versiones: **tinta** (`mark.svg`, el
  foreground claro `#151820`; en la UI, `currentColor`) y **color**
  (`mark-color.svg`, la misma T en `#059669`). `app/icon.svg` sale de
  `mark-color.svg`.
- **Wordmark**: "Tesoro" en paths propios, sobre Inter Bold con una T
  geométrica sin remates y el espaciado corregido a mano. No depende de la
  fuente de la UI.
- **Color de marca**: en la UI, `--brand` (emerald-500, `#10b981`), igual en
  claro y oscuro. Los assets generados usan `BRAND_HEX` (`#059669`,
  emerald-600) del script, que da ≥ 3:1 sobre blanco y sobre oscuro; SPEC 51
  re-afina los dos. Para texto
  pequeño se usa la utilidad `text-brand` (`--brand` mezclado con el
  foreground), que cumple contraste AA en claro y oscuro.
- **Primario de la UI** (`--primary`), según dónde estés:
  - **Neutro** fuera de los espacios (landing, auth, legales, cuenta y el
    estado vacío de Empresa): casi negro en claro, casi blanco en oscuro.
  - **Emerald** en `/dashboard/personal/**` (emerald-600 en claro, un emerald
    menos saturado en oscuro, `oklch(70% .15 162.5)`).
  - **Naranja** en `/dashboard/business/[id]/**` (orange-600 en claro, un naranja
    menos saturado en oscuro, `oklch(72% .18 48)`).
  - Sobre emerald y naranja el texto es oscuro: el blanco no da AA.
  - Lo decide la ruta: `WorkspaceThemeRoot` (layout del dashboard) pinta un
    marcador `data-workspace` y `globals.css` cambia el primario con
    `:has()`. Ningún componente recibe un color por props.
  - Los overlays de Base UI (diálogos, menús, hojas) se montan dentro de ese
    contenedor (`PortalContainerProvider`), así también toman el primario.
- **Neutros**: negros y grises azulados (fondo, superficie, bordes, texto y
  texto atenuado), con AA en claro y oscuro. En claro, tarjetas blancas sin
  borde sobre un gris suave, con sombra en dos capas (`--surface-shadow`,
  `--overlay-shadow`). En oscuro, fondo más profundo y neutro (≈ `#07080a`,
  mismo matiz que el claro), niveles de superficie más separados y la
  elevación sale de un brillo superior de 1 px más una sombra difusa, sin
  bordes.
- **Componente** `Logo` (`src/components/brand/logo.tsx`): isotipo y
  wordmark inline en paths, con variante solo isotipo (`variant="mark"`),
  tamaños `default` y `lg`, y `tone` (`"ink"` por defecto, `"color"`). Si
  cambia `mark.svg`, se actualiza también aquí.

### Assets

`pnpm brand:assets` (`scripts/generate-brand-assets.mjs`, con sharp) genera
desde los SVG fuente de `assets/brand/`:

| Archivo                              | Fuente                        | Tamaño     |
| ------------------------------------ | ----------------------------- | ---------- |
| `public/opengraph-image.png`         | `opengraph.svg`               | 1200×630   |
| `public/brand/logo.png`              | `logo.svg`                    | 512×512    |
| `public/apple-touch-icon.png`        | `mark-color.svg` sobre blanco | 180×180    |
| `public/icons/icon-192.png`          | `mark-color.svg` sobre blanco | 192×192    |
| `public/icons/icon-512.png`          | `mark-color.svg` sobre blanco | 512×512    |
| `public/icons/icon-maskable-512.png` | `mark-color.svg` al 80 %      | 512×512    |
| `app/favicon.ico`                    | `mark-color.svg`              | 16, 32, 48 |
| `app/icon.svg`                       | `mark-color.svg`              | 64×64      |
| `workbook/logo-data.ts` (Excel)      | `mark-color.svg`              | 128×128    |
| `pdf/brand-data.ts` (PDF)            | `mark-color.svg`              | SVG        |

- El color de marca de toda la salida es `BRAND_HEX` del script: los SVG
  fuente se dibujan con `SOURCE_BRAND_HEX` y el script lo cambia al generar.
  Los íconos que no admiten transparencia van sobre `ICON_BACKGROUND`
  (blanco).

- Los textos de `logo.svg` y `opengraph.svg` van convertidos a trazos, así el
  rasterizado no depende de las fuentes del sistema.
- El `.ico` se arma en el script con PNG embebidos, sin dependencias extra.
- La salida se commitea; el CI no corre el script. Es determinista: correrlo
  dos veces da los mismos bytes.

## Autenticación

Supabase Auth con tres métodos:

- **Email y contraseña**: registro con nombre, email y contraseña (mínimo 8
  caracteres). No se pide confirmar el email (ver abajo).
- **Google** y **GitHub** (OAuth), con callback en `/auth/callback`. El nombre
  y el avatar salen del proveedor.

Al registrarse, por cualquier método, el usuario recibe automáticamente su
perfil y su espacio _Personal_. Quien ya tiene sesión y entra a `/sign-in` o
`/sign-up` va directo al dashboard; quien no la tiene y entra al dashboard va a
`/sign-in?next=<ruta>` y vuelve a esa ruta al iniciar sesión.

**Sin correos por ahora**: Tesoro no envía emails (confirmación de registro,
recuperar contraseña ni cambio de email). Se quitaron mientras se elige un
servicio de correo propio, y el proyecto de Supabase debe tener _Confirm email_
apagado. El email de la cuenta se ve en Perfil, solo lectura.

Queda para un spec futuro recuperar contraseña, confirmar email, cambiar email y el magic link.

## Modelo de datos

Las migraciones viven en `supabase/migrations/`. Toda tabla con datos de
usuario tiene RLS.

| Tabla                       | Qué guarda                                                                                                                                                                                                                               | RLS (cliente)                                             |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `profiles`                  | Un perfil por usuario: `full_name`, `avatar_url`, `currency` (COP por defecto), `hide_amounts` (SPEC 22)                                                                                                                                 | `select` y `update` del propio perfil                     |
| `workspaces`                | Espacios del usuario: `type` (`personal` / `business`), `name` y `deletion_requested_at` (solo Empresa)                                                                                                                                  | `select`; `insert` y `update (name)` de Empresa           |
| `business_profiles`         | Datos de una empresa, 1:1 con su espacio: `tax_id` (NIT opcional) y `sector`                                                                                                                                                             | `select`, `insert`, `update`                              |
| `categories`                | Categorías de ingreso o gasto: del sistema (`workspace_id` null) o propias, con `scope` (`personal` / `business`)                                                                                                                        | `select`, `insert` y `update`                             |
| `transactions`              | Movimientos: `type`, `amount`, `occurred_on`, `category_id`, `description`, `note`, `occurred_time` y `day_position` (SPEC 19), `account_id` opcional y, en Empresa, `counterparty` e `invoice_ref`                                      | `select`, `insert`, `update`, `delete`                    |
| `accounts`                  | Cuentas y métodos de pago: `name` (único por espacio), `kind` (`cash` / `bank` / `wallet` / `other`), `icon`, `color`, `opening_balance`, `opening_balance_on`, `archived_at`                                                            | `select`, `insert`, `update`                              |
| `transfers`                 | Traspasos entre cuentas propias: `from_account_id`, `to_account_id` (distintas), `amount` > 0, `occurred_on`, `note`                                                                                                                     | `select`, `insert`, `update`, `delete`                    |
| `account_adjustments`       | Ajustes de saldo de "Actualizar saldo": `account_id`, `amount` ≠ 0 (> 0 sube el saldo), `occurred_on`, `note`                                                                                                                            | `select`, `insert`, `update`, `delete`                    |
| `recurring_expenses`        | Gastos fijos: `name`, `amount`, `category_id`, `frequency`, día y mes de pago, vigencia, `is_active`                                                                                                                                     | `select`, `insert`, `update`, `delete`                    |
| `recurring_incomes`         | Ingresos fijos (SPEC 30, solo Personal): `name`, `amount`, `category_id`, `account_id` opcional, `frequency`, días y mes de pago, vigencia, `is_active`                                                                                  | `select`, `insert`, `update`, `delete`                    |
| `budgets`                   | Presupuesto por categoría de gasto y mes (`month` = primer día), único por categoría y mes                                                                                                                                               | `select`, `insert`, `update`, `delete`                    |
| `savings_goals`             | Metas de ahorro: `name`, `target_amount`, `target_date` opcional, `icon`, `color`, `status`                                                                                                                                              | `select`, `insert`, `update`                              |
| `goal_contributions`        | Aportes (`amount` > 0) y retiros (`amount` < 0) de una meta, con `occurred_on` y `note`                                                                                                                                                  | `select`, `insert`, `update`, `delete`                    |
| `dismissed_recommendations` | Recomendaciones ocultas: `rule`, `entity_key` y `month` en que se ocultaron, únicas por los tres                                                                                                                                         | `select`, `insert`, `delete`                              |
| `tutorial_progress`         | Tutoriales guiados completados (SPEC 27): una fila por `user_id` y `section`, con `completed_at`. Sin fila = pendiente                                                                                                                   | `select`, `insert`, `update`, `delete` del propio usuario |
| `imports`                   | Importaciones: `target` (destino), `filename`, `sheets`, `status` (`completed` / `undone`), `stats`, `undone_at`. Las filas importadas llevan `import_id` en `transactions`, `recurring_expenses`, `debt_entries` o `goal_contributions` | `select` (solo escriben las RPC)                          |

- Cada usuario tiene **un solo** espacio Personal (índice único parcial) y
  hasta `business_workspace_limit()` empresas (hoy 1).
- El trigger `on_auth_user_created` (función `handle_new_user`, `security
definer`) crea el perfil y el espacio Personal al insertar en
  `auth.users`. Por eso el cliente no tiene políticas de `insert` ni `delete`.
- Los datos de cada módulo (movimientos, metas, deudas…) cuelgan de
  `workspace_id`. Sus políticas RLS usan la función
  `is_workspace_owner(workspace_id)` (`security invoker`), y el trigger
  reutilizable `set_updated_at()` mantiene `updated_at`.
- Las políticas de escritura de movimientos, categorías, cuentas, traspasos,
  ajustes y `business_profiles` usan `is_workspace_writable(workspace_id)`:
  dueño **y** sin marca de borrado. Ver [Espacio Empresa](#espacio-empresa-1).

## Cuenta, privacidad y ocultar cifras (SPEC 22)

`/dashboard/account` se divide en secciones con un aside interno
(`SITE.account.sections`; añadir una es una línea ahí y su ruta):

| Sección      | Ruta                             | Contenido                                    |
| ------------ | -------------------------------- | -------------------------------------------- |
| General      | `/dashboard/account/general`     | Perfil, avatar y email (solo lectura)        |
| Seguridad    | `/dashboard/account/security`    | Contraseña y zona de peligro (borrar cuenta) |
| Privacidad   | `/dashboard/account/privacy`     | Interruptor de ocultar cifras                |
| Preferencias | `/dashboard/account/preferences` | Moneda y tutoriales (SPEC 27)                |

**Ocultar cifras**: un botón de ojo en el header de todo el dashboard (y el
interruptor de Privacidad, que comparte su estado) reemplaza saldos y totales
por `***`, para mirar la app en público.

- Se guarda en `profiles.hide_amounts` (un solo valor por usuario): aplica a
  Personal, a Empresa y a todos sus dispositivos. Se lee en el servidor, así
  que el primer render ya sale oculto.
- **Se oculta**: saldos de cuentas, patrimonio, deuda total, KPIs, totales de
  Resumen, Reportes, Flujo de caja, Presupuestos, Metas y Deudas, y los
  valores de las gráficas (etiquetas, ejes, tooltips y su tabla para lectores
  de pantalla).
- **Se ve siempre**: el monto de cada fila de Movimientos, los diálogos y
  formularios de edición, y los montos individuales de Gastos fijos, aportes,
  entradas y pagos de deuda.
- La máscara no deja pasar el número al DOM ni al lector de pantalla
  (`aria-label="Monto oculto"`).
- Las recomendaciones del score arman textos con montos en el servidor y aún
  no respetan este ajuste.

## Tutoriales guiados (SPEC 27)

Cada sección de Personal tiene un recorrido paso a paso con
[Driver.js](https://driverjs.com) que enseña lo que se puede hacer en ella.

| Sección         | Clave             | Ruta                                  |
| --------------- | ----------------- | ------------------------------------- |
| Resumen         | `summary`         | `/dashboard/personal`                 |
| Movimientos     | `transactions`    | `/dashboard/personal/transactions`    |
| Cuentas         | `accounts`        | `/dashboard/personal/accounts`        |
| Gastos fijos    | `recurring`       | `/dashboard/personal/recurring`       |
| Presupuestos    | `budgets`         | `/dashboard/personal/budgets`         |
| Metas           | `goals`           | `/dashboard/personal/goals`           |
| Deudas          | `debts`           | `/dashboard/personal/debts`           |
| Reportes        | `reports`         | `/dashboard/personal/reports`         |
| Recomendaciones | `recommendations` | `/dashboard/personal/recommendations` |

- **Arranque automático:** al entrar a una sección cuyo tutorial no está
  completado, el recorrido arranca solo tras el primer render. Espera a que
  no haya un diálogo u hoja abierta (por ejemplo, la hoja de acciones rápidas
  que se autoabre en móvil) y a que la página termine de cargar.
- **Terminar** (último paso) lo marca completado y no vuelve a arrancar solo.
  **Cerrar a medias** (X, Escape o clic fuera) no lo marca: arranca de nuevo
  en la próxima visita a esa sección.
- **Repetir:** el botón `?` del header (solo en las 9 secciones) arranca el
  tutorial de la sección actual aunque esté completado. En **Cuenta ›
  Preferencias**, la tarjeta **Tutoriales** lista las 9 secciones con su
  estado (Completado / Pendiente), **Ver de nuevo** (navega a la sección y lo
  arranca) y **Reiniciar todos** (borra el progreso).
- **Escritorio y móvil:** cada paso puede ser solo de escritorio o solo de
  móvil (`< 768 px`). En móvil se resaltan la barra inferior, el botón `+` y
  los filtros en hoja, no el aside.
- Un paso cuyo elemento no está en pantalla (lista vacía, sin archivadas,
  otra pestaña) se omite y el recorrido sigue.
- **Accesibilidad:** foco atrapado en el popover, botones Anterior /
  Siguiente / Terminar, contador "Paso 2 de 6" y Escape para cerrar. Con
  `prefers-reduced-motion`, sin animación ni scroll suave.
- **Progreso:** tabla `tutorial_progress`, una fila por sección completada
  (sin fila = pendiente). Se lee en el layout del dashboard y llega por
  contexto, sin consulta por página. Reiniciar es un `delete`. Al agregar
  tutoriales de Empresa se amplía el `check` de `section` con una migración.
- Driver.js se descarga solo al arrancar un tutorial; no está en el bundle
  inicial del dashboard.

## Dashboard

Layout con **aside** de navegación. En la parte superior del aside hay un
selector tipo tab para cambiar de espacio:

- **Personal** (por defecto): siempre existe, con su estructura completa.
- **Empresa**: si el usuario no tiene uno, el dashboard muestra un estado vacío
  que lo invita a crear su espacio de empresa. Con una empresa,
  `/dashboard/business` redirige a ella.

Los espacios están definidos en `SITE.workspaces`.

### Espacio Personal

- Resumen: balance, entradas vs. salidas del mes, score
- Movimientos: entradas y salidas con categorías, más traspasos y ajustes
- Cuentas: saldo de efectivo, bancos y billeteras
- Presupuestos por categoría y gastos fijos
- Metas de ahorro
- Deudas
- Reportes y gráficas
- Recomendaciones

### Espacio Empresa

- Resumen: entradas, salidas y utilidad del mes, más los últimos 5
  movimientos
- Movimientos: entradas y salidas, con cliente o proveedor y factura
- Cuentas: las mismas de Personal, dentro de la empresa
- Flujo de caja, Reportes y Recomendaciones (próximamente, SPEC 11)
- Ajustes: nombre, NIT, sector y eliminar la empresa

### Llegar a cualquier acción (SPEC 51)

La meta: llegar a cualquier acción sin buscarla. Hay cuatro caminos y todos
leen la misma lista de acciones del espacio activo.

- **Un clic desde el header:** "Registrar movimiento" y "Más" (traspaso,
  pagar deuda, aportar a meta, cobro de Me deben, importar, categorías,
  verificar, tema y ocultar cifras). Empresa no tiene deudas, metas ni
  importación. En el teléfono, la hoja de acciones rápidas muestra la misma
  lista.
- **Una búsqueda: paleta de comandos.** Se abre con ⌘K / Ctrl+K, con
  "Buscar o ejecutar" del header o desde la hoja del teléfono. Tiene tres
  grupos:
  - **Acciones**: la lista de arriba, con su atajo a la derecha;
  - **Ir a**: todas las pantallas del espacio activo y las de Cuenta, con su
    atajo G + letra;
  - **Tus datos**: cuentas, deudas y metas activas del espacio, por nombre.
    Se cargan la primera vez que se abre la paleta (con RLS, solo las del
    espacio y del usuario) y quedan en memoria hasta cambiar de espacio.
    Elegir una deuda o meta abre su panel de detalle; una cuenta lleva a
    Cuentas.
- **Un atajo de teclado:**
  - `⌘K` / `Ctrl+K`: paleta;
  - `N`: nuevo movimiento; `T`: traspaso; `?`: hoja con todos los atajos;
  - `G` y luego una letra (máximo 1 s entre teclas) va a una pantalla.
    Personal: `R` Resumen, `M` Movimientos, `C` Cuentas, `I` Ingresos fijos,
    `F` Gastos fijos, `P` Presupuestos, `E` Metas, `D` Deudas, `O` Reportes,
    `S` Recomendaciones. Empresa: `R` Resumen, `M` Movimientos, `C` Cuentas,
    `F` Flujo de caja, `A` Ajustes.
  - No se disparan escribiendo en un campo ni con un diálogo, panel o menú
    abierto. Se apagan en **Cuenta → Preferencias → Atajos de teclado**
    (por navegador, cookie `tesoro-shortcuts`); `⌘K` / `Ctrl+K` sigue
    activo. Pedido por WCAG 2.1.4.
- **Un clic derecho desde una fila:** el menú contextual muestra las mismas
  acciones que el botón ⋯ de la fila; en pantalla táctil, con una pulsación
  de 500 ms. Las pantallas lo adoptan al migrarse a shadcn (SPEC 52 y 53).

Fuera de alcance por ahora: buscar movimientos sueltos en la paleta y atajos
configurables por el usuario.

## Movimientos y categorías

Página `/dashboard/personal/transactions`. Los movimientos son la materia prima
de gráficas, presupuestos, metas, deudas y score.

### Vocabulario (SPEC 47)

Un solo vocabulario en Personal y Empresa: **Entrada** (dinero que llega) y
**Salida** (dinero que sale), más **Traspaso** entre cuentas propias. En la
base de datos siguen siendo `income` y `expense`. No cambian **Gasto fijo** e
**Ingreso fijo** (módulos y entidades), los tipos **Pago** y **Abono** de una
deuda ni los textos de pagar algo concreto ("Pago de tarjeta", "Día de
pago", pagar un gasto fijo). Los botones genéricos dicen **Registrar
movimiento**. El MCP sigue con income/expense e ingreso/gasto. Cada campo de
formulario lleva un (?) con su ayuda (`FIELD_HELP`, ver `docs/ui.md`).

### Movimientos

- Tipo (`income` / `expense`), monto, fecha, categoría, descripción (1 a 120
  caracteres) y nota opcional (hasta 500).
- Montos en `numeric(14, 2)`, mayores que 0 y hasta 999.999.999.999,99. La UI
  de COP los muestra sin decimales con `Intl.NumberFormat("es-CO")`, y el
  formulario acepta el formato `1.500.000` o `1500000,50`.
- Fechas `date`. Se permiten fechas futuras. "Hoy" y "mes actual" se
  calculan siempre en `America/Bogota`. La hora es opcional (ver "Hora, orden
  del día y Verificar").
- Se crean y editan en un diálogo, y se eliminan con confirmación. Al editar se
  puede cambiar el tipo; eso limpia la categoría.
- El botón "Registrar movimiento" del header abre el mismo diálogo desde
  cualquier página del espacio, y **Movimiento rápido** de la hoja **+** del
  teléfono abre el mismo (SPEC 30). En Personal, al registrar, los tabs son
  **Salida**, **Entrada**, **Traspaso**, **Gasto fijo**, **Deuda** (pagos y
  avances), **Me deben** (cobros, SPEC 39) y **Meta** (aportes y retiros),
  en ese orden (SPEC 41: el gasto fijo se registra más que la deuda). En
  Empresa:
  **Entrada**, **Salida** y **Traspaso**. Traspaso solo aparece con dos
  cuentas o más. El tab Entrada de Personal empieza con el select
  [Ingreso fijo](#select-ingreso-fijo). Aporte a meta sigue también en el
  menú Más, igual que **Cobro de Me deben**, que abre el diálogo en el tab
  **Me deben**.
- El menú **Más** del header, en Personal y Empresa, abre **Categorías** y
  **Verificar movimientos** desde cualquier página, aunque el espacio aún no
  tenga movimientos.
- Todo select de Categoría o Cuenta termina con **+ Crear categoría** /
  **+ Crear cuenta**: crea sin salir del formulario y deja la nueva elegida.
  La categoría nueva toma el tipo del formulario.

### Movimientos vinculados (SPEC 26)

Todo movimiento que viene de una deuda, una meta o un gasto fijo se edita y
elimina desde Movimientos (escritorio y móvil). Cada fila abre el diálogo de
su origen, que valida igual que al registrar y recalcula el saldo:

| Fila en Movimientos                  | Editar abre                          | Eliminar                                              |
| ------------------------------------ | ------------------------------------ | ----------------------------------------------------- |
| Pago, abono o avance de tarjeta      | Diálogo del pago o avance            | `deleteEntry`                                         |
| Aporte o retiro de meta (gris)       | Diálogo del aporte                   | `deleteContribution`                                  |
| Pago de préstamo o cobro de Me deben | Diálogo del pago (el abono manda)    | `deleteEntry`: borra abono y movimiento               |
| Ingreso de un avance (SPEC 36)       | Diálogo del avance (el avance manda) | `deleteEntry`: borra avance e ingreso                 |
| Pago de gasto fijo                   | Diálogo del movimiento (tipo fijo)   | `deleteTransaction`: la ocurrencia vuelve a pendiente |
| Ingreso o gasto suelto               | Diálogo del movimiento               | `deleteTransaction`                                   |

- No se cambia la deuda, la meta ni el gasto fijo de un pago: se elimina y se
  registra de nuevo. Las cuotas de manejo no aparecen en Movimientos.
- Un monto que deja la deuda en negativo se rechaza con el error en el campo.
- Un movimiento con abono enlazado solo se edita desde el diálogo del pago:
  `updateTransaction` y `deleteTransaction` responden "Este movimiento es un
  pago de deuda: edítalo desde su diálogo de pago".
- La migración `realign_debt_entries_with_transactions` alinea con su
  movimiento (monto, fecha y hora) los abonos que quedaron desfasados antes de
  SPEC 26. Los que violan un trigger se reportan y quedan igual.
- Una fila que no se puede arrastrar (sola en su día o con búsqueda) no se
  registra en dnd-kit: deshabilitada, recibía `aria-disabled` y la tabla de
  entonces le quitaba los clics, así que su menú no abría.

### Duplicar movimientos (SPEC 49)

**Duplicar** abre el diálogo de **crear** prellenado con los datos de un
movimiento. No escribe nada: el usuario revisa, cambia lo que quiera y
guarda con el mismo flujo, validaciones y toast que al crear. Cancelar no
crea nada y el original no cambia.

- **Se copia:** tipo, monto, categoría, cuenta, descripción, nota y
  contraparte (Empresa). En deudas, además, el tipo (pago, abono, compra,
  avance o cuota de manejo) y las cuotas de una compra o avance.
- **No se copia:** la fecha (va hoy), la hora (vacía), el n.º de factura
  (vacío) y el orden dentro del día. En deudas tampoco la categoría: crear
  asigna la de siempre.
- **Cuenta o categoría archivada:** el campo queda vacío y el usuario elige
  otra (`activeAccountId`).
- **Nunca se paga dos veces el mismo periodo:**

  | Original                   | El duplicado                                                                                          |
  | -------------------------- | ----------------------------------------------------------------------------------------------------- |
  | Pago de gasto fijo         | Paga la primera ocurrencia sin pagar posterior a la del original (`nextUnpaidOccurrence`)             |
  | Cobro de ingreso fijo      | Lleva el mismo ingreso fijo y se reparte con la regla de SPEC 38 (periodo abierto más antiguo)        |
  | Cobro de Me deben mensual  | Abre **Una cuota** con la cuota pendiente siguiente a la última que cubrió (`nextPendingInstallment`) |
  | Pago de préstamo o tarjeta | Pago nuevo de la misma deuda; con la cuota del ciclo cubierta, un aviso que no bloquea                |

  En gasto fijo e ingreso fijo la descripción nombra el periodo que se paga
  ("Pago Arriendo · diciembre"), no el del original. El Me deben prellena el
  monto con lo que le falta a esa cuota.

- **Sin periodo pendiente** (el fijo terminó, todo está cubierto o el Me
  deben no tiene cuotas): en el Sheet Duplicar no aparece; en Movimientos la
  acción responde con un toast y no abre el diálogo. El periodo destino de
  Movimientos se resuelve en el servidor (`loadTransactionDuplicate`,
  `loadReceivableDuplicate`); los pagos de deuda se leen con
  `loadDebtEntryEditor(id, { cycle: true })`.
- **No aparece:** en ajustes de cuenta o de deuda (se corrigen con
  **Actualizar saldo**), en deudas o metas que no están activas y en espacios
  marcados para borrar.

### Fecha, descripción y cuenta al pagar (SPEC 41)

Aplica al pagar un gasto fijo (tab Gasto fijo, **Marcar como pagado** de
Próximos pagos y del Sheet), al recibir un ingreso fijo (**Recibir** y el
select del tab Ingreso), al pagar una tarjeta o préstamo (tab Deuda, Sheet y
**Más → Movimiento de deuda**) y al cobrar Me deben.

- **Fecha:** hoy (`America/Bogota`), no el vencimiento. El pago real ocurre
  hoy; la ocurrencia o cuota que se paga sigue siendo la elegida y guarda su
  vencimiento aparte (`recurring_due_on`, asignaciones). Se puede cambiar.
  Editar un pago guardado conserva su fecha.
- **Descripción:** `{Verbo} {nombre} · {periodo}`, editable. En el pago de
  una deuda y el cobro de Me deben, la **nota** del historial se prellena con
  el mismo texto (en una tarjeta es el único texto del pago); una compra o
  avance arranca sin nota. En gasto fijo e ingreso fijo la nota va vacía.
  Verbo: **Pago** (gasto fijo y deuda), **Ingreso** (ingreso fijo) y
  **Cobro** (Me deben). El periodo es el de la cuota que se paga, no el de
  hoy, y sin año: la fecha del movimiento ya lo dice y el mes basta para
  distinguir cada cuota (`src/libs/payment-description.ts`):

  | Cuota                                    | Periodo                                                                       |
  | ---------------------------------------- | ----------------------------------------------------------------------------- |
  | Mensual                                  | `noviembre`                                                                   |
  | Quincenal (día ≤ 15 / ≥ 16)              | `1.ª quincena de noviembre` / `2.ª quincena de noviembre`                     |
  | Anual                                    | el mes de la cuota: `marzo`                                                   |
  | Semanal, diaria o cada N días            | `8 nov`                                                                       |
  | Varias cuotas                            | `septiembre a noviembre`, `noviembre a enero`, `1 a 29 nov`, `29 dic a 5 ene` |
  | Sin frecuencia, cobro único, abono extra | sin periodo: `Pago {nombre}`                                                  |
  - **Recibir** describe las ocurrencias abiertas hasta la fila; el select
    del tab Ingreso, la más antigua abierta.
  - **Me deben:** Una cuota usa su mes; Varios meses, el rango de la vista
    previa; un cobro único, sin periodo.
  - **Deuda:** el pago del ciclo usa el mes de la cuota vencida o de la
    próxima sin cubrir; un abono extra o un ciclo ya cubierto, sin periodo.
    Una tarjeta no crea movimiento, así que no lleva descripción.
  - Si el usuario cambia la descripción, se guarda lo que escribió. Las RPC
    `record_debt_payment` y `record_receivable_collection` reciben
    `p_description` (null = texto de siempre).

- **Cuenta por defecto:** gastos fijos y deudas tienen `account_id` opcional
  ("Cuenta por defecto (opcional)", SPEC 48), igual que los ingresos
  fijos. Al pagar se prellena si sigue activa; archivada no se prellena y
  borrada queda en null (`on delete set null (account_id)`) sin borrar el
  origen. Sin cuenta, el campo queda vacío.

### Categorías

- **Del sistema** (fijas, visibles para todos, no editables ni ocultables):
  - Ingresos: Salario, Freelance, Otros ingresos.
  - Gastos: Vivienda, Comida, Transporte, Salud, Educación, Ocio, Servicios,
    Compras, Otros gastos.
- **Propias** por espacio: crear, renombrar, cambiar icono y color, archivar y
  restaurar, desde el Sheet "Categorías" del menú Más (o la hoja de acciones
  rápidas en el teléfono). También se crean desde cualquier select de
  Categoría. El tipo no cambia después de crearlas.
- No se borran (FK `on delete restrict`, sin política `delete`): los
  movimientos históricos nunca pierden su categoría.
- Nombre único por espacio y tipo, sin distinguir mayúsculas.
- Icono de un set curado (`CATEGORY_ICONS`) y color de una paleta fija
  (`CATEGORY_COLORS`), guardados como claves.
- Una categoría archivada no aparece al crear movimientos. Sus movimientos la
  conservan, se puede guardar un movimiento que ya la tenía, y en el filtro
  aparece al final como "(archivada)".
- El trigger `check_transaction_category` garantiza en la BD que la categoría
  tenga el mismo tipo que el movimiento y sea del sistema o del mismo espacio.

### Hora, orden del día y Verificar

Para que el historial de Tesoro se pueda cuadrar contra el extracto del banco
(SPEC 19):

- **Hora opcional (`occurred_time`, tipo `time`)** en movimientos, traspasos,
  ajustes de cuenta, pagos y avances de deuda, ajustes de deuda y aportes o
  retiros de meta.
  - Es la hora local del usuario (`America/Bogota`), sin conversión de zona.
  - Es informativa: no ordena, no filtra y no cambia ningún saldo. Sin hora, la
    app se comporta igual que antes.
  - Un gasto fijo pagado hereda la hora del movimiento que lo paga. Editar el
    pago de un préstamo o una cuenta por cobrar copia la hora al movimiento
    enlazado (trigger `sync_debt_entry_transaction`).
  - No llevan hora los presupuestos, la plantilla del gasto fijo, las fechas
    objetivo y de vencimiento, ni las filas del asistente de importación.
  - Se muestra como `2:30 p. m.` donde se muestra la fecha del evento, solo si
    existe.
- **Orden manual dentro del día (`day_position`)**.
  - Las filas de un mismo `occurred_on` se ordenan por `day_position`, luego
    `created_at desc` e `id`. Una fila nueva entra con 0 y queda arriba de su
    día.
  - Cada fila lleva un asa de arrastre (⋮⋮) sutil, a la izquierda de la
    fecha. Al arrastrar, una tarjeta con el texto de la fila sigue al puntero,
    las filas se reordenan en vivo con animación, las del mismo día se resaltan
    como zona de soltado y el resto se atenúa. Soltar sobre otro día no hace
    nada y `Esc` cancela.
  - Funciona con mouse, con el dedo (en el teléfono, manteniendo presionada el
    asa un instante, así el scroll de la tabla sigue funcionando) y con teclado
    (`Enter` o `Espacio` en el asa, flechas para mover, `Enter` para soltar,
    `Esc` para cancelar). No hay botones de flechas.
  - Mover nunca cambia la fecha y no existe la acción de mover a otro día. El
    asa no aparece con la búsqueda de texto activa; con filtros de tipo,
    categoría o cuenta sí.
  - Se reordena toda la lista unificada: también traspasos, ajustes, pagos de
    tarjeta, avances y aportes con cuenta.
  - La RPC `move_ledger_entry` (`security invoker`) reasigna `1..n` a todo el
    día del espacio en una sola transacción y rechaza filas de otro día. Cambiar
    la fecha de una fila reinicia su `day_position` a 0 (trigger
    `reset_day_position`).
  - El arrastre usa [dnd-kit](https://dndkit.com) (`@dnd-kit/react`).
- **Orden en los paneles laterales (SPEC 45).** El mismo arrastre (asa,
  vista previa, resaltado y teclado) funciona en las listas de los paneles
  de la derecha:
  - **Deudas y Me deben**: el historial de la deuda se reordena dentro del
    mismo día (`move_debt_entry`, solo filas de esa deuda).
  - **Metas**: aportes y retiros del mismo día (`move_goal_contribution`).
  - **Ingresos fijos**: los cobros del mismo día dentro de una ocurrencia
    (son movimientos: `move_ledger_entry`).
  - **Categorías**: las propias activas, dentro de su tipo
    (`categories.position`, `move_category`). Los selects siguen ese orden;
    una categoría nueva va al final y las del sistema no se reordenan.
  - Estas RPC renumeran `1..n` solo el grupo de la lista: el orden relativo
    de esas filas se respeta en Movimientos y el resto del día no cambia.
  - Los **gastos fijos** no se reordenan: cada periodo tiene un solo pago y
    su fecha la fija el calendario.
- **Verificar movimientos.** El botón **Verificar** de la barra de Movimientos
  abre una modal de solo lectura (hoja a pantalla completa en móvil) con todo el
  historial, sin filtro mensual y con el mismo orden que la tabla.
  - Carga de 50 en 50 con "Cargar más".
  - En Personal tiene un selector de cuenta; con una cuenta elegida, un
    traspaso muestra su signo respecto de esa cuenta.
  - Cada fila lleva fecha y hora, cuenta, monto, descripción y nota. Flecha verde
    ↑: entrada, avance de tarjeta y retiro de meta. Flecha roja ↓: salida, pago
    de tarjeta y aporte a meta. Flecha gris ⇄: traspaso y ajuste.
  - No marca filas como verificadas ni importa extractos.

### Tabla, filtros y totales

- Tabla paginada por URL, 20 por página, ordenada por `occurred_on desc,
day_position asc, created_at desc, id`.
- Totales (entradas, salidas y balance) de todo el periodo filtrado, calculados
  en Postgres con la RPC `transaction_totals` (`security invoker`).
- Filtros en la URL; cambiar uno vuelve a la página 1:

| Parámetro  | Valores                         | Por defecto                    |
| ---------- | ------------------------------- | ------------------------------ |
| `month`    | `YYYY-MM` o `all`               | mes actual en `America/Bogota` |
| `type`     | `income`, `expense`, `transfer` | sin filtro                     |
| `category` | uuid                            | sin filtro                     |
| `account`  | uuid o `none`                   | sin filtro                     |
| `q`        | texto (descripción y nota)      | sin filtro                     |
| `page`     | entero ≥ 1                      | `1`                            |

- La búsqueda es `ilike` sobre descripción y nota, sin distinguir mayúsculas y
  escapando `%` y `_`.
- Estados vacíos: sin ningún movimiento, una invitación a registrar el primero;
  con filtros sin resultados, "No hay movimientos con estos filtros" y un
  enlace para limpiarlos (o ver todos los meses, si solo se filtra por mes).

## Resumen y reportes

Páginas `/dashboard/personal` (Resumen) y `/dashboard/personal/reports`
(Reportes). Convierten los movimientos en tarjetas, gráficas y tablas.

### Reglas de agregación

- Todo total se calcula en Postgres con funciones RPC `security invoker`, que
  respetan RLS. Con un espacio ajeno devuelven ceros o vacío, y `anon` no las
  puede ejecutar.
  - `monthly_totals(workspace, from, to)`: ingresos, gastos y número de
    movimientos por mes. Rellena con ceros los meses sin movimientos.
  - `category_totals(workspace, from, to, type)`: total y número de
    movimientos por categoría en un rango de fechas inclusivo, ordenado por
    total descendente. Incluye las categorías archivadas.
  - `workspace_balance(workspace)`: ingresos menos gastos de toda la historia.
- Mes calendario en `America/Bogota`. Los movimientos con fecha futura cuentan
  en el mes de su fecha, igual que en Movimientos.
- Colores: cada categoría usa en las gráficas el mismo color que su badge
  (`CATEGORY_CHART_COLORS`, variables `--category-*`, al menos 3:1 contra la
  superficie en claro y oscuro). Ingresos en emerald, gastos en rose y balance
  en sky: `--income`, `--expense` y `--balance` dan al menos 4.5:1 como texto.
  "Otras" usa el gris de texto secundario.
- Cada gráfica tiene `aria-label`, una tabla `sr-only` con sus datos y tooltip
  navegable con teclado.

### Métricas del Resumen

Siempre sobre el mes actual. "Anterior" es el mes anterior completo. El título
de la página es el saludo del header ("Buenas tardes, Angel").

| KPI              | Cálculo                                        | Badge de variación                        |
| ---------------- | ---------------------------------------------- | ----------------------------------------- |
| Ingresos del mes | Total del mes                                  | % vs. anterior; subir es bueno            |
| Gastos del mes   | Total del mes                                  | % vs. anterior; subir es malo             |
| Balance del mes  | Ingresos − gastos                              | % vs. anterior; subir es bueno            |
| Saldo acumulado  | Ingresos − gastos de toda la historia, con (i) | % vs. el saldo al cierre del mes anterior |

- Sin movimientos en el mes anterior, o con base 0, no hay badge. El color del
  badge depende del significado, no del signo (`StatCard`, `docs/ui.md`).
- Debajo, en orden:
  1. Ingresos vs. gastos de los últimos 6 meses (incluido el actual), con el
     balance de esos meses como cifra principal; al lado, la columna con
     "Salud financiera" (score con (i), banda, variación y 3
     recomendaciones) y "Saldo en cuentas" (total y las 4 cuentas de mayor
     saldo).
  2. Los últimos 5 movimientos, con enlace a Movimientos.
  3. "Próximos pagos", "Presupuestos en riesgo", "Metas de ahorro" y "Deudas"
     (con (i) en la utilización), dos por fila (ver
     [Gastos fijos y presupuestos](#gastos-fijos-y-presupuestos)).
- En SPEC 14 salieron del Resumen, por "claridad antes que cantidad":
  - la dona por categoría (en Reportes quedan el top 5 y la tabla);
  - la tasa de ahorro, que pasa a las KPI de Reportes;
  - el gasto promedio diario, la proyección de gasto, la categoría de mayor
    gasto y el conteo de movimientos del mes.

### Periodos de Reportes

Periodo y tipo viven en la URL, así un enlace se puede compartir y recargar:

| Parámetro | Valores                                     | Por defecto              |
| --------- | ------------------------------------------- | ------------------------ |
| `period`  | `month`, `quarter`, `year`, `range`         | `month`                  |
| `value`   | `YYYY-MM`, `YYYY-Qn` o `YYYY` según periodo | periodo actual en Bogotá |
| `from`    | `YYYY-MM-DD` (solo `range`)                 | —                        |
| `to`      | `YYYY-MM-DD` (solo `range`)                 | —                        |
| `type`    | `expense`, `income`                         | `expense`                |

- Cualquier valor inválido cae a su valor por defecto. Un rango con fechas
  inválidas, `from > to` o más de 24 meses muestra un aviso y cae al mes
  actual.
- Arriba, 4 KPI del periodo con badge de variación contra el periodo anterior
  equivalente (los N meses previos, o los mismos días antes en un rango):
  ingresos, gastos, balance y tasa de ahorro (en Empresa, margen), esta con
  su (i) y la variación en puntos.
- La tendencia siempre agrupa por mes (barras de ingresos y gastos, línea de
  balance) y no cambia con el tipo. Muestra al menos los 6 meses que terminan
  en el periodo elegido, para que un mes o un trimestre no quede en 1–3
  barras.
- El toggle Gastos/Ingresos cambia el top 5 en barras horizontales y la
  tabla resumen, lado a lado. Desde SPEC 14 no hay dona en Reportes: repetía
  los mismos totales por categoría.
- La tabla muestra por categoría el total, el % del total del tipo (redondeado
  para que sume 100), el número de movimientos y el promedio por movimiento.
  Cada fila abre Movimientos filtrado por categoría y tipo, en ese mes si el
  periodo es un mes o en todos los meses si no.
- Estados vacíos: sin ningún movimiento, una invitación a registrar el primero;
  periodo sin movimientos, "No hay movimientos en este periodo"; tipo sin
  datos, "No hay gastos/ingresos en este periodo".

## Gastos fijos y presupuestos

Son dos pantallas separadas, las dos de la planificación del mes: lo que se
debe pagar y lo que se quiere gastar como máximo.

- **Gastos fijos:** `/dashboard/personal/recurring`, con el parámetro `month`
  (SPEC 37). Va primero en el aside.
- **Presupuestos:** `/dashboard/personal/budgets`, con el parámetro `month`.
- `/dashboard/personal/budgets?tab=recurring` redirige a Gastos fijos
  (compatibilidad con enlaces antiguos).
- **En el teléfono (`< 768 px`)** las dos comparten la entrada de la barra
  inferior, que abre Gastos fijos, y un selector **Gastos fijos |
  Presupuestos** arriba cambia de ruta. Desde 768 px el selector se oculta.

| Parámetro | Valores   | Por defecto                    |
| --------- | --------- | ------------------------------ |
| `month`   | `YYYY-MM` | mes actual en `America/Bogota` |

- En Presupuestos, un valor inválido cae a su valor por defecto. Todos los
  meses, pasados y futuros, se pueden ver y editar.
- En Gastos fijos, `month` va del mes del `starts_on` más antiguo de los
  gastos fijos al mes actual. Un valor inválido, futuro o anterior cae al
  límite más cercano.

### Gastos fijos

- Nombre (1 a 60 caracteres), monto (mismas reglas que movimientos), categoría
  de gasto activa, frecuencia `monthly` o `yearly`, día de pago (1 a 31), mes
  de pago (solo anuales), fecha de inicio y fecha de fin opcional (≥ inicio).
- Se pueden pausar y reanudar. Uno pausado no aparece en Próximos pagos (de
  ningún mes), en los atrasados ni en el comprometido de los presupuestos, y
  su Sheet no lista periodos: la RPC solo calcula gastos activos.
- Al eliminarlo, sus pagos se conservan en Movimientos con el enlace en `null`
  (`on delete set null` + trigger `check_transaction_recurring`).
- Las ocurrencias no se guardan: las calcula la RPC
  `recurring_occurrences(workspace, from, to)` con su pago, si existe.

Reglas de vencimiento:

| Frecuencia | Vencimiento                                   | Ejemplo                                       |
| ---------- | --------------------------------------------- | --------------------------------------------- |
| `monthly`  | `day_of_month` de cada mes                    | día 31 en noviembre → 30 de noviembre         |
| `yearly`   | `day_of_month` de `month_of_year` de cada año | 29 de febrero en 2027 → 28 de febrero de 2027 |

- Si el día no existe en el mes, el vencimiento cae en el último día del mes.
- La primera ocurrencia es el primer vencimiento ≥ `starts_on` y la última, el
  último ≤ `ends_on`.

Estado de una ocurrencia (fechas en `America/Bogota`):

| Estado   | Condición                  | Color  |
| -------- | -------------------------- | ------ |
| Pagado   | tiene movimiento enlazado  | verde  |
| Atrasado | pendiente y `due_on < hoy` | rojo   |
| Hoy      | pendiente y `due_on = hoy` | ámbar  |
| Próximo  | pendiente y `due_on > hoy` | neutro |

- **Próximos pagos** tiene un navegador de mes (`‹ mes ›`, `?month`). El
  siguiente se deshabilita en el mes actual y el anterior en el mes del
  gasto fijo más antiguo. En otro mes, el título dice "Pagos de <mes>".
  - **Mes actual:** todas sus ocurrencias y todas las impagas anteriores,
    desde el inicio de cada gasto (sin tope de meses), en orden de
    vencimiento.
  - **Mes anterior:** todas sus ocurrencias, pagadas (con "Pagado el
    <fecha>" y el monto pagado) e impagas (**Atrasado**).
  - Arriba de la lista, "Pagado $ X de $ Y": lo pagado y lo esperado de las
    ocurrencias que vencen en el mes elegido (los atrasados de meses
    anteriores no cuentan en el mes actual).
  - Un mes pasado sin ocurrencias dice "Sin pagos en este mes".
  - Los anuales aparecen solo en el mes de su vencimiento.
- **Atrasados:** si hay ocurrencias impagas de meses anteriores al actual, la
  fila de acciones muestra "N atrasados · $ Z" (`getOverdueSummary`), que
  lleva a `?month=` del atraso más antiguo.
- **Sheet del gasto fijo:** un clic en la fila de la lista lo abre (el ⋮
  sigue abriendo su menú). Trae el monto, la frecuencia, la categoría, la
  vigencia, **Editar**, **Pausar/Reanudar** y **Eliminar**, "Pagado en
  <año>" y "Atrasado a la fecha", y los periodos desde `starts_on` hasta el
  mes actual, el más reciente primero (un periodo por mes o, en los anuales,
  por año). Cada fila tiene estado, vencimiento y, si se pagó, fecha y monto
  del pago; las impagas tienen **Marcar como pagado**. Muestra los últimos 12
  y **Ver más** suma 12. Se recarga tras registrar un pago desde él. En el
  teléfono es una hoja inferior. El estado se calcula, no se guarda.
- **Marcar como pagado** abre el diálogo de movimiento prellenado (gasto,
  monto, categoría, fecha de hoy, descripción "Pago {nombre} · {periodo}" y
  cuenta por defecto; ver
  [Fecha, descripción y cuenta al pagar](#fecha-descripción-y-cuenta-al-pagar-spec-41)).
  La ocurrencia pagada sigue siendo la elegida. El monto se
  puede cambiar antes de guardar; si la categoría está archivada queda vacía
  con un aviso. Nada se crea sin confirmar.
- El pago es un movimiento con `recurring_expense_id` y `recurring_due_on`.
  Un índice único impide pagar dos veces la misma ocurrencia ("Este pago ya
  está registrado"). Borrar el movimiento devuelve la ocurrencia a pendiente.
  Editarlo desde Movimientos conserva el enlace, y debe seguir siendo un
  gasto: cambian monto, fecha, hora, cuenta, categoría y nota, y la
  ocurrencia (`recurring_due_on`) sigue pagada.

### Presupuestos

- Monto por categoría de gasto y mes, sin categorías de ingreso ni archivadas.
  El total del mes es la suma de las categorías.
- La RPC `budget_progress(workspace, month)` devuelve por categoría el
  presupuesto, el **gastado** (gastos del mes, futuros incluidos) y el
  **comprometido** (ocurrencias pendientes de gastos fijos que vencen en el
  mes). También devuelve las categorías con gastos y sin presupuesto.
- Tarjetas: presupuestado, gastado (solo categorías con presupuesto) y
  restante = presupuestado − gastado, en rojo si es negativo.
- Cada fila tiene una barra con el gastado sólido y el comprometido rayado.

| Gastado / presupuestado | Etiqueta         | Color  |
| ----------------------- | ---------------- | ------ |
| < 80 %                  | —                | neutro |
| 80 % – 99 %             | Cerca del límite | ámbar  |
| ≥ 100 %                 | Excedido         | rojo   |

- El porcentaje se trunca: nunca dice 80 % antes de llegar al umbral.
- El comprometido no cambia el estado. Si gastado + comprometido llega al
  80 %, la fila dice "Con pagos pendientes llegarías al X %".
- **Copiar del mes anterior** solo crea los presupuestos que faltan
  (`on conflict do nothing`), omite categorías archivadas y nunca pisa montos
  ya definidos.
- **Sin presupuesto** lista las categorías con gastos en el mes y sin
  presupuesto, con un botón "Presupuestar".

### Widgets del Resumen

- **Próximos pagos:** hasta 5 ocurrencias pendientes, atrasadas primero
  (de cualquier mes anterior), con "Marcar como pagado".
- **Presupuestos en riesgo:** hasta 5 presupuestos del mes actual con gastado
  ≥ 80 %, de mayor a menor porcentaje.
- Ambos con enlace "Ver todos" a su tab.

### Seguridad

- RLS en `recurring_expenses` y `budgets` con `is_workspace_owner`.
- El trigger `check_expense_category` exige una categoría de gasto del sistema
  o del mismo espacio. `check_transaction_recurring` exige que un pago tenga
  fecha de vencimiento, sea un gasto y enlace un gasto fijo del mismo espacio.
- Las RPC son `security invoker` y solo las ejecuta `authenticated`. Con un
  espacio ajeno devuelven vacío.

## Ingresos fijos (SPEC 30 y 38)

Página `/dashboard/personal/recurring-income`, en el aside justo después de
Gastos fijos (ícono `CalendarPlus`). Solo existe en Personal: Empresa ya
tiene Ventas.

- Un ingreso fijo es algo que entra a tus cuentas de forma repetida: salario,
  arriendo recibido, el rendimiento semanal de una inversión, un proyecto.
- Campos: nombre (1 a 60 caracteres), monto esperado (mismas reglas que
  movimientos), categoría de ingreso activa, cuenta por defecto opcional,
  frecuencia, los datos de esa frecuencia, fecha de inicio y fecha de fin
  opcional (≥ inicio).
- El formulario pide solo los campos de la frecuencia elegida y muestra un
  resumen en vivo: "Cada sábado · $ 50.000", "Cada 14 días desde el 3 nov",
  "Los días 15 y 30 de cada mes" (más "hasta el …" con fecha de fin).
- Se pueden pausar y reanudar. Uno pausado no aparece en **Próximos
  ingresos** ni en el select **Ingreso fijo**.
- Al eliminarlo, sus ingresos se conservan en Movimientos con el enlace en
  `null` y sus asignaciones se borran. Si se borra la cuenta por defecto,
  queda en `null`.

| Frecuencia     | Pide                                   | Vencimiento                                    |
| -------------- | -------------------------------------- | ---------------------------------------------- |
| `weekly`       | `day_of_week` (ISO: 1 lunes … 7 dom.)  | ese día de cada semana                         |
| `biweekly`     | `day_of_month` y `second_day_of_month` | los dos días de cada mes (por defecto 15 y 30) |
| `monthly`      | `day_of_month`                         | ese día de cada mes                            |
| `yearly`       | `day_of_month` y `month_of_year`       | ese día y mes de cada año                      |
| `daily`        | nada                                   | todos los días desde `starts_on`               |
| `every_n_days` | `interval_days` (2 a 90)               | cada N días contados desde `starts_on`         |
| `none`         | nada                                   | sin ocurrencias (proyectos, inversiones)       |

- Al elegir **Semanal** se propone el día de la semana de la fecha de inicio.
- El segundo día de un quincenal debe ser mayor que el primero.
- Un día del mes que no existe cae en el último día (30 → 28 o 29 de
  febrero; 31 → 30 de abril). Si los dos días caen en la misma fecha, cuenta
  una sola ocurrencia.
- Las ocurrencias no se guardan: las calcula `recurring_income_dates` (y
  `incomeDueDates` en TS, con la misma regla). La RPC
  `recurring_income_occurrences(workspace, from, to)` las devuelve (solo
  activos y con calendario) con `received_amount` = suma de sus
  asignaciones. También devuelve las ocurrencias con asignaciones cuya fecha
  ya no calza con el calendario actual (cambió la frecuencia o los días):
  siguen saliendo en su fecha.

### Cobros y asignaciones

- Un cobro es **un solo** ingreso en la cuenta, aunque cubra varias
  ocurrencias. Su monto se reparte en `recurring_income_allocations` (una
  fila por ocurrencia cubierta, con lo asignado).
- **Reparto:** desde la ocurrencia no recibida más antigua de la fuente; cada
  ocurrencia recibe lo que le falta (lo esperado menos lo que otros cobros ya
  le asignaron). Lo vencido va primero; si sobra, cubre ocurrencias futuras,
  hasta 12 por delante, y nunca más allá de `ends_on`. Si aún sobra, el cobro
  se rechaza con error en el campo del monto: "El monto cubre más de 12
  ocurrencias futuras" o "El monto supera lo que falta por recibir de este
  ingreso fijo".
- El servidor reparte (`allocate_income_receipt`) y es el que manda. Un
  trigger de `transactions` lo llama al crear un ingreso enlazado y al
  cambiar su monto, tipo o fuente, en la misma transacción: si el reparto
  falla, el movimiento no se guarda. Sirve igual para la app, el MCP y el
  importador. `allocateOldestFirst` (`src/libs/allocate.ts`) aplica la misma
  regla en el cliente solo para la vista previa.
- `allocate_income_receipt` bloquea la fuente (`for update`): dos cobros a la
  vez no reparten sobre lo mismo.
- Fuentes **Sin fecha fija:** el ingreso se enlaza a la fuente, sin
  asignaciones.

Estado de una ocurrencia (fechas en `America/Bogota`):

| Estado    | Condición                                 | Tono    |
| --------- | ----------------------------------------- | ------- |
| Recibido  | lo asignado suma lo esperado o más        | success |
| Abonado   | algo asignado, pero menos que lo esperado | warning |
| De hoy    | sin asignaciones y `due_on = hoy`         | warning |
| Pendiente | sin asignaciones y `due_on > hoy`         | neutro  |
| Atrasado  | sin asignaciones y `due_on < hoy`         | danger  |

Una ocurrencia abonada muestra "Recibió $ X de $ Y · Falta $ Z".

### Página

Misma estructura que Gastos fijos (SPEC 37):

- **Navegador de mes** (`MonthNav`, `?month=YYYY-MM`): no va más allá del mes
  actual ni antes del `starts_on` más antiguo de los ingresos con calendario.
  El título es "Próximos ingresos" en el mes actual e "Ingresos de <mes>" en
  los demás.
- **Mes actual:** las ocurrencias del mes y todas las no recibidas o abonadas
  de meses anteriores, desde el inicio de cada fuente (sin tope de meses).
  **Mes anterior:** todas las ocurrencias de ese mes con su estado.
- "Recibido $ X de $ Y" del mes elegido (lo recibido de más en una ocurrencia
  no cuenta por encima de lo esperado).
- "N atrasados · $ Z" (`OverdueIndicator`) en la cabecera: ocurrencias de
  meses anteriores no recibidas o abonadas y lo que les falta. Lleva al mes
  de la más antigua.
- Las fuentes **Diaria** y **Cada N días** van en una fila resumen por fuente
  ("Diario · 18 de 30 días · Falta $ Z", más "N pendientes de meses
  anteriores" en el mes actual); su nombre abre el Sheet. Las demás van una
  fila por ocurrencia.
- **Recibir** aparece en toda ocurrencia no recibida o abonada (también en
  la fila resumen). Abre el diálogo de movimiento en el tab Ingreso con la
  fuente, su categoría, la cuenta por defecto (si sigue activa), el nombre
  como descripción y, como monto, lo que falta de **todas** las ocurrencias
  abiertas hasta la de la fila. Todo es editable; la fecha es hoy.
- **Sin fecha fija** lista las fuentes `none` con lo recibido en el mes y en
  el año, sin estados.
- Con cifras ocultas, los montos de la página, la vista previa y el Sheet
  muestran `***`.

### Sheet por ingreso fijo

Un clic en la fila de la lista de fuentes (o en el nombre de una fila
resumen) abre `RecurringIncomeSheet` (derecha en escritorio, hoja inferior en
móvil):

- datos (categoría, frecuencia, cuenta, vigencia) y **Editar**, **Pausar** /
  **Reanudar** y **Eliminar**;
- "Recibido en <año>" (asignado a ocurrencias de este año) y "Por cobrar a la
  fecha" (lo que falta de las vencidas o de hoy);
- ocurrencias desde `starts_on` hasta hoy más la próxima, la más reciente
  primero: fecha, estado, lo recibido y los movimientos que la cubren
  (descripción, fecha y lo asignado). **Recibir** en las abiertas (no en una
  fuente pausada);
- 12 por página (31 en la diaria) y **Ver más**.

### Select "Ingreso fijo"

- Es el primer campo del tab Ingreso del diálogo de movimiento, solo en
  Personal. Vale **Otro ingreso** por defecto (sin enlace, como antes) y
  lista los ingresos fijos activos.
- Al elegir uno se prellenan monto esperado, categoría, cuenta por defecto y
  descripción ("Ingreso {nombre} · {periodo}" de la ocurrencia abierta más
  antigua, SPEC 41), solo en los campos vacíos o que aún tienen el valor
  prellenado antes.
- **Vista previa** bajo el monto, con el mismo reparto que hará el servidor:
  "Cubre sáb 1 nov, sáb 8 nov · Abona $ 20.000 a sáb 15 nov" (con más de 3
  fechas: "18 ocurrencias, del sáb 1 nov al mié 18 nov"), o el error si
  sobra. Las ocurrencias que necesita llegan en `IncomeSourceOption`
  (`periods`, `futureLimited`), también en el cargador de acciones rápidas.
- Al guardar, el toast dice a qué ocurrencias se aplicó.
- **Editar** desde Movimientos:
  - sin cambiar el select se conserva el enlace; si cambia el monto, se
    reparte de nuevo desde la ocurrencia no recibida más antigua, sin contar
    lo que ya tenía asignado ese movimiento (la vista previa lo tiene en
    cuenta);
  - otro ingreso fijo re-enlaza y reparte en él;
  - **Otro ingreso**, o pasar el movimiento a gasto, quita el enlace y borra
    sus asignaciones: las ocurrencias vuelven a su estado calculado.
- Borrar el movimiento borra sus asignaciones (cascada).
- Los ingresos enlazados cuentan como cualquier ingreso: no cambian score,
  presupuestos ni reportes.

### Seguridad

- RLS en `recurring_incomes` y `recurring_income_allocations`: `select` con
  `is_workspace_owner`; `insert`, `update` y `delete` con
  `is_workspace_writable`.
- `check_recurring_income` exige espacio Personal, categoría de ingreso del
  sistema o del mismo espacio y cuenta del mismo espacio. Los checks de la
  tabla exigen solo los campos de cada frecuencia.
- `check_transaction_recurring_income` exige que el ingreso enlazado sea de
  tipo `income` y del mismo espacio. Un movimiento no puede enlazar a la vez
  un gasto fijo y un ingreso fijo.
- `check_recurring_income_allocation` exige que el movimiento de una
  asignación sea un ingreso del mismo espacio y de la misma fuente, que la
  fuente tenga calendario y que `due_on` sea una fecha real suya
  (`is_recurring_income_due_date`). La suma de las asignaciones de un
  movimiento la cuadra `allocate_income_receipt`.
- Las RPC son `security invoker`, con `search_path` vacío, y solo las ejecuta
  `authenticated`.
- **Migración desde SPEC 30:** cada ingreso con `recurring_income_due_on` pasó
  a una asignación por su monto completo; luego se borraron esa columna y su
  índice único.

## Metas de ahorro

Página `/dashboard/personal/goals`. Una meta es algo para lo que el usuario
aparta dinero: un viaje, un fondo de emergencia, una compra.

- Los aportes son **independientes de los movimientos**: no cambian el
  balance, los gastos, los presupuestos ni los reportes. El diálogo de aporte
  lo dice: "Los aportes no cambian tu balance ni tus movimientos".
- Un fondo de emergencia es una meta normal, sin tipo especial.
- Las metas no se eliminan: se archivan y se pueden reactivar. La historia de
  ahorro no se pierde.

### Modelo

- **Meta:** nombre (1 a 60 caracteres), monto objetivo (mismas reglas que
  movimientos), fecha objetivo opcional, icono y color de las paletas de
  categorías, y estado `active`, `completed` o `archived`.
- La fecha objetivo debe ser posterior a hoy al crear la meta o al cambiarla.
  Al editar otros campos, una fecha ya pasada se conserva.
- **Aporte:** monto con signo en una sola tabla (`> 0` aporte, `< 0` retiro),
  fecha hasta hoy (también antes de la creación de la meta) y nota opcional de
  hasta 120 caracteres. En el formulario se elige Aporte o Retiro y el monto
  se escribe positivo.
- Los aportes se pueden editar y eliminar desde el historial, solo mientras la
  meta está activa.
- La RPC `goal_progress(workspace)` devuelve cada meta, en cualquier estado,
  con `saved` (suma de sus aportes, 0 si no tiene) y `contributions_count`.

### Cálculos

Fechas en `America/Bogota`.

| Valor                   | Cálculo                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------ |
| Progreso                | `saved / target_amount`, en porcentaje truncado. Puede pasar de 100 %                      |
| Faltante                | `max(target_amount − saved, 0)`                                                            |
| Meses restantes         | Meses desde el mes siguiente al actual hasta el de `target_date`, contando ambos; mínimo 1 |
| Aporte mensual sugerido | `faltante / meses restantes`. Solo con fecha y faltante > 0                                |
| Inicio                  | Fecha de `created_at` en `America/Bogota`                                                  |
| Esperado hoy            | `target_amount × (hoy − inicio) / (target_date − inicio)`, con tope en `target_amount`     |

- Si `target_date ≤ inicio`, el esperado es `target_amount`.
- Ejemplo: hoy 30 de octubre y fecha objetivo 15 de diciembre → 2 meses
  restantes (noviembre y diciembre). Fecha objetivo en el mes actual → 1.
- Ejemplo: "Viaje" de 3.000.000, creada el 1 de octubre con objetivo el 31 de
  marzo. El 30 de octubre, con 500.000 va "En camino" y el aporte sugerido es
  500.000 (2.500.000 / 5 meses). Con 400.000 va "En riesgo".
- Avance lineal desde la creación, sin margen. Los ahorros previos se
  registran como un primer aporte.

### Estados

| Estado    | Condición                                            | Color  |
| --------- | ---------------------------------------------------- | ------ |
| Cumplida  | `status = 'completed'`                               | verde  |
| Archivada | `status = 'archived'`                                | neutro |
| En camino | activa, con fecha y `saved ≥ esperado hoy`           | verde  |
| En riesgo | activa, con fecha y `saved < esperado hoy`           | ámbar  |
| —         | activa sin fecha: sin etiqueta, "Sin fecha objetivo" | neutro |

- Una meta activa con `target_date < hoy` y faltante > 0 está "En riesgo",
  muestra "La fecha objetivo ya pasó" y su aporte sugerido es el faltante
  completo.
- Con `saved ≥ target_amount`, una meta activa muestra "¡Lo lograste!" y
  "Marcar como cumplida" en lugar del aporte sugerido. Cumplirla es manual: un
  retiro posterior no la reabre sin que el usuario lo note.

### Transiciones

| Acción               | Desde                   | Hacia       | Efecto                 |
| -------------------- | ----------------------- | ----------- | ---------------------- |
| Marcar como cumplida | `active`                | `completed` | `completed_at = now()` |
| Archivar             | `active`, `completed`   | `archived`  | `completed_at = null`  |
| Reactivar            | `completed`, `archived` | `active`    | `completed_at = null`  |

- Las metas cumplidas y archivadas van en la sección plegable "Cumplidas y
  archivadas". No aceptan aportes y su Sheet es de solo lectura, con
  "Reactivar". Al reactivarlas, sus aportes siguen intactos.

### Página y Resumen

- Las metas activas se muestran en tarjetas, ordenadas por fecha objetivo (sin
  fecha al final). Cada tarjeta abre un Sheet con el resumen, "Aportar",
  "Retirar" y el historial de aportes.
- **Widget del Resumen:** "Metas de ahorro" con hasta 3 metas activas, de
  fecha más cercana primero, con barra, porcentaje, estado y "Ver todas". Como
  los widgets de Gastos fijos y presupuestos, solo aparece cuando hay
  movimientos.

### Seguridad

- RLS en `savings_goals` y `goal_contributions` con `is_workspace_owner`. Sin
  política `delete` en `savings_goals`: no hay forma de eliminar una meta desde
  el cliente.
- `goal_contributions` tiene `workspace_id` con FK compuesta
  `(goal_id, workspace_id)` a la meta: un aporte siempre es del mismo espacio
  que su meta.
- Trigger `check_goal_contribution` (`before`): la meta debe estar activa (en
  `delete`, la fila vieja), el aporte no cambia de meta y su fecha es ≤ hoy.
  Bloquea la fila de la meta para serializar aportes concurrentes.
- Trigger `check_goal_balance` (`after`): la suma de la meta nunca queda
  negativa tras un retiro, una edición o un borrado ("No puedes retirar más de
  lo ahorrado").
- `goal_progress` es `security invoker` y solo la ejecuta `authenticated`.

## Tarjetas de crédito y deudas

Página `/dashboard/personal/debts`, con dos tabs en la URL: **Debo**
(`?tab=debts`, por defecto) y **Me deben** (`?tab=receivables`). Un valor
inválido de `tab` cae a Debo.

- Tres tipos en una sola tabla: **tarjeta de crédito**, **préstamo** y
  **cuenta por cobrar** (lo que le deben al usuario). El tipo no cambia tras
  crear la deuda.
- Las compras con tarjeta son gastos al comprar (Movimientos). Por eso
  **pagar la tarjeta no crea un movimiento**: contaría el mismo consumo dos
  veces. El diálogo de pago de tarjeta lo dice. Con cuenta, el pago mueve
  capital entre la cuenta y la tarjeta (ver "Pagos desde cuentas").
- Un pago de préstamo puede crear un gasto en la categoría de sistema
  "Deudas", y un abono de cuenta por cobrar un ingreso en "Cobros". La
  descripción del movimiento se prellena y es editable (SPEC 41); si llega
  vacía, la RPC usa "Pago <nombre>" / "Abono <nombre>". La casilla viene
  marcada por defecto; se desmarca para cargar pagos antiguos sin inflar los
  gastos.
- Tarjetas y préstamos tienen una **cuenta por defecto** opcional
  (`debts.account_id`, SPEC 41) que se prellena al registrar un pago.
- El **Pago** de tarjeta o préstamo prellena el monto con lo que falta de la
  cuota del ciclo (la vencida o la próxima sin cubrir). Sin cuota pendiente
  o sin pago mínimo queda vacío; **Abono** y **Compra** arrancan vacíos. Lo
  que escriba el usuario se respeta al cambiar de tab.
- Las cuentas por cobrar también tienen **cuenta por defecto** opcional
  (`debts.account_id`): se elige al crearlas o editarlas y se prellena como
  "Cuenta que recibe" al cobrar, si sigue activa.
- Las deudas no se eliminan: se marcan como pagadas, se archivan y se
  reactivan. La historia de pagos no se pierde.

### Modelo

- **Tarjeta:** nombre, entidad opcional, saldo inicial (≥ 0), cupo, día de
  pago, y opcionales tasa con su tipo, pago mínimo, día de corte y cuota de
  manejo con su día de cobro (ver "Cuota de manejo").
- **Préstamo:** nombre, entidad opcional, saldo inicial (> 0), cuota, tasa
  (obligatoria, 0 permitido) con su tipo, día de pago, y opcionales monto
  original y plazo en meses (informativos).
- **Cuenta por cobrar:** nombre y deudor opcional, sin tasa ni proyección.
  Dos tipos de cobro (`schedule`), que se eligen al crear y no cambian:
  - **Una vez** (`once`): monto (> 0) y fecha esperada opcional.
  - **Mes a mes** (`monthly`): monto mensual, día de pago, fecha de inicio y
    número de cuotas opcional. Ver "Me deben mes a mes".
- **Tasa:** porcentaje con coma decimal (`28,5`), E.A. (máximo 200 %) o M.V.
  (máximo 10 %).
- **Entradas** (`debt_entries`): pagos (monto > 0) y ajustes (monto con
  signo), con fecha hasta hoy y nota opcional de hasta 120 caracteres. Un
  pago de préstamo o un abono puede enlazar su movimiento (`transaction_id`).
- **Saldo:** no se guarda. Es `saldo inicial − Σ pagos + Σ ajustes + Σ avances
  - Σ cuotas de manejo`. Así
    editar un pago viejo no descuadra nada y el historial explica cada cambio.
    El saldo nunca queda negativo ni hay saldo a favor.
- **"Actualizar saldo":** el usuario escribe el saldo real (por ejemplo, el
  del extracto) y se crea un ajuste por la diferencia. Si es 0, "El saldo ya
  es ese". Corrige compras e intereses que el saldo no sube solo.
- Editar un pago enlazado copia su monto, fecha y hora al movimiento;
  eliminarlo elimina el movimiento. El pago es la fuente de verdad: desde
  Movimientos, ese movimiento abre el diálogo del pago y eliminarlo borra los
  dos (SPEC 26). `updateTransaction` y `deleteTransaction` lo rechazan.

### Editar movimientos de una deuda (SPEC 42)

- **Un solo editor** (`DebtEntryDialog`, título **Editar movimiento**) para
  cualquier movimiento de una deuda, desde el Sheet de la deuda y desde
  Movimientos. Se guarda **como si se registrara de nuevo**: también cambia
  el tipo.
- **Tipo** (selector con una línea de ayuda por opción):
  - Tarjeta: **Pago**, **Abono** (pago extra a capital), **Compra**,
    **Avance**, **Cuota de manejo** y **Ajuste**.
  - Préstamo: **Pago**, **Abono** y **Ajuste**.
  - Me deben: **Cobro** y **Ajuste**. Una mensual solo **Cobro** (un ajuste
    viejo conserva la opción).
- **Campos según el tipo** (los que no aplican no se muestran ni se
  guardan):
  - Todos: monto, fecha, hora y nota.
  - Ajuste: **Sube | Baja** el saldo; el monto va sin signo.
  - Pago o abono de tarjeta: cuenta que paga (opcional; vive en el abono).
  - Pago o abono de préstamo, cobro de Me deben: **Registrar como gasto /
    ingreso**; con él, cuenta (obligatoria), descripción y categoría.
  - Compra: cuotas. Avance: cuenta que recibe (obligatoria), cuotas,
    descripción y categoría del ingreso.
  - Si al cambiar de tipo falta un dato obligatorio, el formulario lo dice
    ("Para guardar como avance, completa la cuenta") y el servidor marca el
    campo.
- **¿Ya lo registraste?** Si el tipo nuevo lleva movimiento (o es un pago de
  tarjeta que antes no era pago), se buscan gastos o ingresos sueltos del
  mismo monto a ±7 días (`findLinkableTransactions`). Elegir uno adopta su
  cuenta, fecha y descripción: un préstamo, Me deben o avance lo enlaza; un
  pago de tarjeta lo borra (el pago ya descuenta de la cuenta) y pasa su
  descripción a la nota. Sin candidatos no se muestra.
- Debajo, el efecto: **Saldo de la deuda: antes → después** y qué pasa con
  la cuenta (sale, entra, no toca tus cuentas o "su movimiento se elimina").
- RPC `update_debt_entry` (`security invoker`, todo por RLS) en una sola
  transacción: valida tipo, monto y cuenta; crea, reutiliza (si sigue siendo
  del mismo tipo), enlaza o borra el movimiento; guarda la cuenta del pago
  de tarjeta en el abono; las cuotas solo en compras y avances; una cuota de
  manejo automática deja de serlo al cambiar de tipo; en una mensual de Me
  deben el cobro se reparte de nuevo (SPEC 39). `check_debt_entry` ya no
  restringe el cambio de tipo: el resultado pasa por las mismas reglas y
  `check_debt_balance` revisa el saldo.
- Registrar ofrece los mismos tipos (SPEC 46): **Registrar movimiento**
  (botón del Sheet, **Más → Movimiento de deuda** y tab **Deuda**) tiene el
  select **Tipo** del editor con Pago, Abono, Compra, Avance, Cuota de manejo
  y Ajuste en tarjetas, y Pago, Abono y Ajuste en préstamos. Pago y Abono van
  por `record_debt_payment`; Compra y Avance por `record_card_advance` (el
  Avance exige la cuenta que recibe); Cuota de manejo y Ajuste (con **Sube** /
  **Baja**) se insertan sin cuenta ni movimiento (`recordDebtCharge`). Con
  saldo 0, una tarjeta igual puede registrar compras y cargos.
  **Actualizar saldo** sigue igual (el saldo real crea un ajuste por la
  diferencia).
- Una deuda pagada o archivada no permite editar. No hay edición en lote ni
  buscador libre de movimientos. El MCP edita pagos con
  `updatePaymentEntry` (sin cambio de tipo).

### Compras a cuotas y ajustes de tarjeta (SPEC 42, parte 2)

- **Compra o avance** (`kind = 'advance'`): sube el saldo de la tarjeta. Sin
  cuenta es una **compra**; con cuenta es un **avance** y entra a la cuenta
  como ingreso "Avance de tarjeta" (SPEC 36). El historial dice "Compra" o
  "Avance" según tenga cuenta. Se registra desde **Registrar movimiento → Compra** o **→ Avance**.
- **Cuotas** (`debt_entries.installments`, opcional, 1 a 48; vacío = sin
  cuotas). Solo compras y avances de tarjeta.
  - Cada compra a N cuotas aporta `monto / N` (redondeado a centavos) al
    pago de cada uno de los N ciclos siguientes a su fecha. El primer ciclo
    es el primer vencimiento posterior a la compra; con día de corte, el
    primer vencimiento posterior al primer corte que la incluye
    (`card_installment_start`, misma regla en `installmentStartMonth`).
  - **Pago del mes** de una tarjeta: `max(pago mínimo, Σ cuotas del ciclo)`;
    sin mínimo ni cuotas no hay pago del mes. `debt_overview` devuelve
    `installments_due_current` (próximo vencimiento) e
    `installments_due_previous` (el anterior, para "Vencido"). Sin compras a
    cuotas todo sigue igual. Sin intereses por cuota: la proyección usa el
    pago del mes resultante.
  - El historial muestra "a 3 cuotas · 2 de 3" (la cuota del próximo
    vencimiento) o "a 3 cuotas · pagada"; el Sheet, "Pago del mes · $ X de
    compras a cuotas".
- Editar una compra o avance (monto, fecha, hora, nota, cuotas y cuenta) o
  pasar un ajuste a compra, avance o cuota de manejo se hace en el editor
  único de arriba. `update_card_advance` sigue disponible para el MCP: con
  cuenta y sin ingreso lo crea y lo enlaza (también en los avances anteriores
  a SPEC 36); sin cuenta, la compra pierde su ingreso.
- **Gastos e ingresos fijos:** en el historial de su Sheet, cada pago o cobro
  registrado tiene **Editar** (`TransactionDialog` de ese movimiento) y
  **Eliminar** (el periodo vuelve a por pagar, o a parcial en un ingreso con
  varios cobros, SPEC 38). Es el mismo movimiento que en Movimientos.
- El check `debt_entries_transaction_kind` deja enlazar movimiento a pagos y
  avances. El de SPEC 06 solo lo permitía en pagos, así que el avance con
  ingreso de SPEC 36 no se podía guardar: la migración lo corrige y vuelve a
  convertir los avances con la cuenta en el abono.

### Ciclo de pago

Tarjetas y préstamos. Fechas en `America/Bogota`. El vencimiento de cada mes
es `due_day`; si el día no existe en el mes, cae en el último día del mes
(igual que los gastos fijos).

| Fecha  | Cálculo                                        |
| ------ | ---------------------------------------------- |
| `D_n`  | Primer vencimiento ≥ hoy (próximo vencimiento) |
| `D_b`  | Vencimiento anterior a `D_n`                   |
| `D_bb` | Vencimiento anterior a `D_b`                   |
| Ciclo  | Σ pagos con fecha en `(D_b, hoy]`              |
| Previo | Σ pagos con fecha en `(D_bb, D_b]`             |

- Ejemplo: hoy 30 de octubre y día de pago 5 → `D_n` 5 de noviembre, `D_b` 5
  de octubre, `D_bb` 5 de septiembre. Con día de pago 31 → `D_n` 31 de
  octubre; los de noviembre y febrero caen el 30 y el 28.

### Cálculos

| Valor              | Cálculo                                                                        |
| ------------------ | ------------------------------------------------------------------------------ |
| Tasa mensual `r`   | E.A.: `(1 + i/100)^(1/12) − 1`. M.V.: `i/100`. Sin tasa: 0                     |
| Pago requerido     | `min(cuota o pago mínimo, saldo)`. Tarjeta sin pago mínimo: no hay             |
| Utilización        | `saldo / cupo`, en porcentaje truncado. Puede pasar de 100 %                   |
| Utilización global | `Σ saldos / Σ cupos` de las tarjetas activas                                   |
| Deuda total        | `Σ saldo` de tarjetas y préstamos activos                                      |
| Te deben           | `Σ saldo` de cuentas por cobrar activas, sin las mensuales indefinidas         |
| Interés del mes    | `saldo × r` por deuda (en centavos); el encabezado suma las activas            |
| % pagado           | `(monto original − saldo) / monto original`, solo préstamos con monto original |
| % cobrado          | `(monto inicial − saldo) / monto inicial`                                      |

- Ejemplo: 26,82 % E.A. ≈ 2 % mensual.

### Proyección

Tarjetas y préstamos activos con saldo > 0.

- Pago `P`: la cuota del préstamo o el pago mínimo de la tarjeta. En el
  simulador "Si pagaras X al mes" del Sheet, el valor que escribe el usuario
  (no guarda nada).
- Mes a mes desde `D_n`: `interés = saldo × r` (redondeado a centavos),
  `saldo = saldo + interés − P`, hasta llegar a 0, con tope de 600 meses.
- Resultado: meses `n`, mes de pago total (mes de `D_n` + `n − 1`) e
  intereses totales. La tarjeta muestra "Terminas en octubre de 2027"; el
  Sheet, los tres valores.
- `P ≤ saldo × r`: "Con este pago la deuda no baja". Tope: "Más de 50 años".
  Tarjeta sin tasa: sin intereses, con el aviso "Sin tasa, la proyección no
  incluye intereses". Tarjeta sin pago mínimo: "Agrega el pago mínimo para
  ver la proyección" (el simulador sí funciona).
- Ejemplo: saldo 1.000.000, 2 % M.V., cuota 100.000, `D_n` 15 de noviembre
  de 2026 → 12 meses, termina en octubre de 2027, intereses `$ 127.033`.
- No usa el promedio de pagos reales ni el plazo del préstamo.

### Estados

Estado del próximo pago (tarjetas y préstamos activos con saldo > 0 y pago
requerido), evaluado en este orden:

| Estado    | Condición                                                                      | Fecha | Color  |
| --------- | ------------------------------------------------------------------------------ | ----- | ------ |
| Vencido   | ciclo previo < requerido, ciclo actual < requerido y la deuda existía en `D_b` | `D_b` | rojo   |
| Pagado    | ciclo actual ≥ requerido                                                       | `D_n` | verde  |
| Hoy       | `D_n = hoy`                                                                    | `D_n` | ámbar  |
| Pendiente | el resto                                                                       | `D_n` | neutro |

- "La deuda existía en `D_b`": su fecha de creación en `America/Bogota` ≤
  `D_b`. Una deuda recién creada no aparece vencida.
- Un pago tardío (después de `D_b`) quita el "Vencido" y cuenta para el ciclo
  actual, así que puede marcarlo "Pagado". La app no reparte pagos entre
  ciclos.
- Los **abonos extra** (`debt_entries.is_extra_payment`) no cuentan para el
  ciclo: bajan el saldo, pero el próximo pago sigue "Pendiente" hasta que se
  registra un **Pago**. Ver "Abono extra".
- Una tarjeta sin pago mínimo muestra solo la fecha, sin estado.

Utilización de una tarjeta (los umbrales siguen la referencia usual de las
centrales de riesgo):

| Rango       | Etiqueta  | Color |
| ----------- | --------- | ----- |
| < 30 %      | Saludable | verde |
| 30 % – 69 % | Moderada  | ámbar |
| ≥ 70 %      | Alta      | rojo  |

Etiquetas de la deuda:

| Estado                           | Tarjeta o préstamo | Cuenta por cobrar | Color  |
| -------------------------------- | ------------------ | ----------------- | ------ |
| `paid`                           | Pagada             | Cobrada           | verde  |
| `archived`                       | Archivada          | Archivada         | neutro |
| activa con fecha esperada pasada | —                  | Vencida           | ámbar  |
| activa con saldo 0               | Saldo en cero      | Saldo en cero     | verde  |

Una cuenta mensual indefinida nunca muestra "Saldo en cero": arranca en 0 sin
estar cobrada.

### Transiciones

| Acción             | Desde              | Hacia      | Condición | Efecto              |
| ------------------ | ------------------ | ---------- | --------- | ------------------- |
| Marcar como pagada | `active`           | `paid`     | saldo 0   | `closed_at = now()` |
| Archivar           | `active`, `paid`   | `archived` | —         | `closed_at = null`  |
| Reactivar          | `paid`, `archived` | `active`   | —         | `closed_at = null`  |

- El cierre es manual: una tarjeta en 0 se puede seguir usando. Con saldo > 0,
  "Marcar como pagada" falla con "La deuda aún tiene saldo".
- Archivar con saldo pide confirmación: "Esta deuda tiene saldo. Al
  archivarla sale de los totales y de los próximos pagos."
- Pagadas, cobradas y archivadas van en las secciones plegables "Pagadas y
  archivadas" y "Cobradas y archivadas". No cuentan en totales, utilización,
  interés, próximos pagos ni Resumen. No aceptan pagos ni ajustes y su Sheet
  es de solo lectura, con "Reactivar". Al reactivarlas, su historial sigue
  intacto.

### Página y Resumen

- **Debo:** totales (deuda total, utilización global, interés estimado del
  mes), "Próximos pagos" (vencidos primero y luego por fecha) y una tarjeta
  por deuda activa, ordenadas por próximo vencimiento.
- **Me deben:** total "Te deben" y una tarjeta por cuenta activa, ordenadas
  por fecha esperada (sin fecha al final; las mes a mes no tienen fecha
  esperada).
- Cada tarjeta abre un Sheet con el detalle, la proyección y el simulador,
  "Registrar movimiento" (o "Registrar abono"), "Actualizar saldo" y el historial
  de pagos y ajustes, editable mientras la deuda está activa.
- **Widget del Resumen:** "Deudas" con la deuda total, la utilización global
  (si hay tarjetas activas) y hasta 3 próximos pagos, vencidos primero, con
  "Ver todas". Las cuentas por cobrar no aparecen. Como los demás widgets,
  solo se muestra cuando hay movimientos.

### Me deben mes a mes (SPEC 28)

Para quien paga una cuota fija cada mes (un arriendo, una cuota acordada con
un familiar). Es una cuenta por cobrar con `schedule = 'monthly'`: hereda el
Sheet, el archivo, los cobros con cuenta, Movimientos y la edición de SPEC 26.

- **Crear:** el diálogo de cuenta por cobrar tiene tabs **Una vez | Mes a
  mes** solo al crear. Mes a mes pide nombre, deudor (opcional), **monto
  mensual** (`installment`), **día de pago** 1–31 (`due_day`), **fecha de
  inicio** (`starts_on`) y **número de cuotas** opcional (`term_months`;
  vacío = indefinida). Al editar se muestran los campos del tipo guardado; el
  tipo de cobro no cambia (`check_debt_update`).
- **Saldo:** con número de cuotas, `opening_balance = monto mensual ×
cuotas` y el saldo baja con cada cobro. Indefinida: `opening_balance = 0`,
  sin saldo total; no suma en "Te deben" ni valida saldo negativo.
- **Cuotas:** una por mes desde el mes de inicio hasta el mes siguiente al
  actual o la última cuota, lo que llegue primero. Si hay un cobro de una
  cuota posterior (un adelanto), la lista llega hasta ella. El día de pago
  cae en el último día del mes si el mes es más corto (31 → 30 de abril, 28 o
  29 de febrero).
- **Estados** (calculados en `receivable-schedule.ts`, no guardados; fechas en
  `America/Bogota`):

  | Estado    | Condición                                     | Color    |
  | --------- | --------------------------------------------- | -------- |
  | Pagada    | sus abonos suman el valor de la cuota o más   | verde    |
  | Abonada   | tiene abonos, pero suman menos que el valor   | amarillo |
  | Atrasada  | sin abonos y la fecha de pago ya pasó         | rojo     |
  | Pendiente | sin abonos y la fecha de pago es hoy o futura | neutro   |

- **Abonos parciales (SPEC 29):** una cuota admite varios abonos. Una
  abonada muestra lo abonado, lo que falta y **Abonar** (prellenado con lo
  que falta). Una abonada con la fecha de pago ya pasada cuenta como
  atrasada en el badge de la tarjeta.
- **Valor de la cuota en el tiempo (SPEC 29):** en una indefinida, el valor
  puede cambiar (sube una suscripción). `receivable_installment_history`
  guarda los valores anteriores: cada fila dice "hasta `through_period` la
  cuota valía `amount`". El valor de un mes es el de la fila con el menor
  `through_period` ≥ mes; sin fila, `installment`. Al editar el monto de una
  indefinida que empezó antes de este mes, el valor anterior se guarda hasta
  el mes pasado, así los meses ya corridos no quedan cortos.
- **Por cobrar a la fecha:** la tarjeta de una indefinida muestra lo que
  falta de las cuotas hasta el mes actual, y "Te deben" lo suma.

- **Cobrar:** ver [Cobro de Me deben](#cobro-de-me-deben-spec-39). **Marcar
  pagada** o **Abonar** en una cuota abre el cobro en **Una cuota** con esa
  cuota y lo que le falta prellenados.
- **Editar o eliminar** un cobro (desde el Historial o desde Movimientos):
  cambiar el monto lo reparte de nuevo desde la cuota no pagada más antigua;
  eliminarlo devuelve las cuotas a su estado calculado.
- **Sheet:** sección **Cuotas** (las últimas 12 y **Ver más**), con mes,
  estado, "Vence el …" o "Pagada el …" y el monto cobrado. Si una cuota
  tiene varios abonos o uno repartido, los lista: "$ 4.700 · parte de un pago
  de $ 20.000 del 12 nov". **Registrar cobro** abre el cobro; sin
  "Actualizar saldo". Con número de cuotas
  muestra el saldo, la barra de % cobrado y "N de M cuotas cobradas";
  indefinida, el monto mensual y lo cobrado en el año.
- **Tarjeta:** con número de cuotas, saldo y "Mensual"; indefinida, el monto
  mensual "al mes" y lo cobrado en el año. Además, la próxima cuota y un badge
  "N cuotas atrasadas". Sin "Actualizar saldo" en el menú.
- **Fin:** con número de cuotas, al cobrar la última el saldo llega a 0 y se
  marca como cobrada como cualquier cuenta por cobrar. Indefinida: sigue
  activa hasta que el usuario la archiva (`markDebtPaid` la rechaza).
- Con cifras ocultas, montos de tarjeta, totales y cuotas muestran `***`.
- Fuera de alcance: recordatorios, intereses o mora, cobros mensuales en
  Empresa, importar cuotas, efecto en score y recomendaciones, otras
  frecuencias y cambiar entre **Una vez** y **Mes a mes**.

### Cobro de Me deben (SPEC 39)

Un solo formulario de cobro (`receivable-collect-form.tsx`) para el tab
**Me deben** del diálogo de movimiento (solo Personal) y para el Sheet de la
cuenta por cobrar. El tab **Deuda** solo lista tarjetas y préstamos.

- **Campos:** cuenta por cobrar activa (con "Saldo $ X" o "N cuotas por
  cobrar · $ Z"; en el Sheet ya viene elegida), fecha, nota, "Registrar como
  ingreso" y la cuenta que recibe con "Quedará en" (SPEC 36). Sin cuentas
  por cobrar activas, el tab enlaza a Me deben.
- **Cobro único:** **Abono** (monto mayor que 0 y hasta el saldo) o **Pago
  completo** (el saldo, de solo lectura; la cuenta por cobrar pasa a
  pagada).
- **Mensual:** **Una cuota** (cuota no pagada, por defecto la más antigua,
  con lo que falta prellenado y editable, sin pasar de eso; menos la deja
  **Abonada**) o **Varios meses** (monto libre que se reparte desde la cuota
  no pagada más antigua con `allocateOldestFirst`).
  - Vista previa bajo el monto: "Cubre sep, oct y nov · Abona $ 4.700 a dic
    (falta $ 400)". Más de 4 meses se resumen como rango.
  - Atajos **2 meses**, **3 meses** y **6 meses** llenan el monto con lo que
    falta de esas cuotas (solo los que alcanzan).
  - Con número de cuotas, no puede pasar de lo que falta en total. Indefinida:
    cubre hasta 12 meses después del actual. Si sobra, error en el campo.
- **Un pago, un registro:** crea un solo abono y, si se marca, un solo
  ingreso ("Cobros"). Las cuotas que cubre van en `debt_entry_allocations`
  (una fila por cuota con la parte asignada). Si el cobro deja en 0 una
  cuenta con saldo total (una vez, o mensual con número de cuotas), pasa a
  pagada.
- **Servidor:** RPC `record_receivable_collection` (modos `partial`, `full`,
  `single` y `allocate`), que bloquea la cuenta por cobrar y reparte con
  `allocate_debt_entry`. `reallocate_debt_entry` reparte de nuevo un abono.
  Un trigger reparte de nuevo al cambiar el monto de un abono (desde el
  Sheet, Movimientos o el MCP) y otro, diferido, revisa al final de la
  transacción que las asignaciones sumen el monto (un abono sin
  asignaciones, como el que recrea Revertir del MCP, se reparte desde la
  cuota más antigua).
- **Menú Más:** **Cobro de Me deben** abre el diálogo en el tab **Me deben**.
- Fuera de alcance: elegir meses a mano, cambiar entre **Una vez** y **Mes a
  mes**, grupos de deudores, recordatorios, intereses, Empresa y pagos de
  varios meses en gastos fijos o deudas propias.

### Cuota de manejo

El banco cobra la cuota de manejo directamente al saldo de la tarjeta: el
usuario no pone plata de sus cuentas y la paga después, dentro del pago de la
tarjeta. Por eso Tesoro la genera sola, sin tocar cuentas.

- **Configuración:** en la tarjeta, **Cuota de manejo** (monto) y **Día de
  cobro** (1–31), opcionales y siempre juntos. Solo tarjetas: la BD rechaza
  `fee_amount` en préstamos y cuentas por cobrar. Vaciar ambos campos detiene
  los cobros.
- **Entrada `fee`:** sube el saldo de la tarjeta, nunca lleva cuenta ni
  movimiento y no cuenta como gasto: Movimientos, Reportes, Presupuestos y
  score no cambian. El historial la muestra como "Cuota de manejo ·
  automática" (`debt_entries.generated`). Se puede editar (monto, fecha, nota)
  y eliminar como cualquier entrada; la corrección no se deshace sola.
- **Job:** `pg_cron` `charge-card-fees` corre a diario a las 05:10 UTC (00:10
  en Bogotá) y llama a `charge_card_fees()`. Para cada tarjeta activa con
  cuota inserta una entrada por cada vencimiento `fee_day` posterior al
  cursor y hasta hoy, con la fecha del vencimiento. Un día inexistente en el
  mes cae en el último día del mes (31 → 30 de noviembre, 28 de febrero).
- **Cursor `fee_charged_through`:** último vencimiento ya procesado. Es lo que
  evita regenerar una cuota que el usuario borró, y recupera las pendientes si
  el job no corrió ese día. Una falla en una tarjeta no detiene las demás.
- **Nunca se cobra hacia atrás:** el cursor pasa a hoy al crear la tarjeta con
  cuota, al cambiar el monto o el día, y al reactivar una tarjeta pagada o
  archivada. La primera cuota es el primer `fee_day` posterior a hoy; los meses
  archivados no se cobran.
- El Sheet de la tarjeta muestra "Próxima cuota: 5 de diciembre · $ 22.000".
  Si el usuario ya registraba la cuota con "Actualizar saldo", debe dejar de
  hacerlo: la cuota no es retroactiva.
- Fuera de alcance: cuotas variables o escalonadas, exoneración automática,
  otros cargos (seguros, intereses: siguen por "Actualizar saldo"), cuota en
  préstamos y registro manual de una cuota.

### Seguridad

- RLS en `debts` y `debt_entries` con `is_workspace_owner`. Sin política
  `delete` en `debts`.
- `debt_entries` tiene `workspace_id` con FK compuesta `(debt_id,
workspace_id)`: una entrada siempre es del mismo espacio que su deuda.
- Trigger `check_debt_update`: el tipo de una deuda y el tipo de cobro de una
  cuenta por cobrar no cambian.
- Check `debts_kind_fields_check`: campos obligatorios y prohibidos por tipo y
  tipo de cobro (SPEC 28). Tarjetas y préstamos no llevan `schedule` ni
  `starts_on`.
- Cobro mensual (SPEC 28 y 39): las cuotas que cubre un abono van en
  `debt_entry_allocations` (RLS con `is_workspace_owner` /
  `is_workspace_writable`). `check_debt_entry_allocation` solo las admite en
  abonos de una cuenta mensual del mismo espacio, día 1, no anteriores al
  mes de inicio ni posteriores a la última cuota. Un trigger diferido exige
  que sumen el monto del abono. `check_debt_balance` no valida saldo en las
  indefinidas. `debt_entries.period_on` se borró en SPEC 39 tras migrar cada
  abono a una asignación por su monto completo.
- `receivable_installment_history` (SPEC 29): valores anteriores de la cuota,
  solo en mensuales indefinidas (trigger
  `check_receivable_installment_history`), un valor por mes de corte, RLS con
  `is_workspace_owner` / `is_workspace_writable`.
- Trigger `check_debt_entry` (`before`): la deuda debe estar activa (en
  `delete`, la fila vieja), la entrada no cambia de deuda ni de tipo, la fecha
  es ≤ hoy, y un movimiento enlazado es un gasto de un préstamo o un ingreso
  de una cuenta por cobrar del mismo espacio. Una tarjeta nunca tiene
  movimiento. Quitar el enlace al borrar el movimiento se permite aunque la
  deuda no esté activa. Bloquea la fila de la deuda para serializar pagos
  concurrentes.
- Trigger `check_debt_balance` (`after`, en `debt_entries` y en
  `debts.opening_balance`): el saldo nunca queda negativo.
- Trigger `sync_debt_entry_transaction`: el pago manda sobre su movimiento.
- `debt_overview` y `record_debt_payment` son `security invoker` y solo las
  ejecuta `authenticated`. `record_debt_payment` crea el movimiento y el pago
  en una sola transacción.
- Cuota de manejo (SPEC 17): `check_debt_entry` acepta `fee` solo en tarjetas y
  con monto > 0, y un check de tabla impide cuenta o movimiento en una
  `fee`. `charge_card_fees()` es `security definer` (inserta entradas de todos
  los espacios) y no se concede a `anon` ni `authenticated`: solo la ejecuta
  `pg_cron`. Los campos de cuota los protege la RLS de `debts`.

## Cuentas y traspasos

Página `/dashboard/personal/accounts` (ítem "Cuentas" del aside). Dice de
dónde sale la plata: efectivo, bancos y billeteras como Nequi.

### Cuentas

- Nombre (1 a 40 caracteres, único por espacio sin distinguir mayúsculas),
  tipo, ícono y color (los del picker de categorías) y saldo inicial, que
  puede ser negativo.
- **Fecha del saldo inicial** (`opening_balance_on`, opcional, no futura): el
  saldo inicial solo cuenta en saldos a esa fecha o posteriores. Los
  movimientos anteriores se suman igual. Vacía, el saldo inicial aplica antes
  de cualquier movimiento (comportamiento anterior). Se edita en el diálogo de
  la cuenta.
- Cada espacio, nuevo o existente, trae la cuenta "Efectivo" con saldo 0
  (trigger `seed_workspace_accounts` y backfill).
- Se archivan y restauran, no se borran. Una cuenta archivada sale de los
  `select`, pero sus movimientos la conservan.

| `kind`   | Etiqueta          | Ícono      | Color     |
| -------- | ----------------- | ---------- | --------- |
| `cash`   | Efectivo          | `banknote` | `emerald` |
| `bank`   | Banco             | `landmark` | `blue`    |
| `wallet` | Billetera digital | `wallet`   | `violet`  |
| `other`  | Otra              | `wallet`   | `slate`   |

### Saldo

El saldo no se guarda: se calcula con la RPC `account_balances`.

```text
saldo = opening_balance             (si opening_balance_on es nulo o ya llegó)
      + Σ ingresos − Σ gastos           (transactions con esa account_id)
      + Σ traspasos entrantes − Σ salientes
      + Σ ajustes
```

La RPC `account_balance_at(p_account_id, p_on)` (`security invoker`) aplica las
mismas reglas con todas las filas de `occurred_on ≤ p_on`, incluidas las
entradas de deudas y los aportes a metas con cuenta. Devuelve `null` si la
cuenta no existe o la RLS no la deja ver. `account_balances` también devuelve
`opening_balance_on`.

- **Saldo a hoy:** solo filas con `occurred_on ≤ hoy` (`America/Bogota`). Es
  el que se muestra, en rojo si es negativo.
- **Con lo programado:** todas las filas. Aparece solo si difiere.
- El saldo puede ser negativo: un sobregiro o un movimiento olvidado es real.
- "Actualizar saldo" pide el saldo real y crea un ajuste por
  `saldo real − saldo a hoy` con fecha de hoy. Si la diferencia es 0, no crea
  nada ("El saldo ya coincide").
- Los movimientos sin cuenta no cuentan en ningún saldo.

### Conciliar una cuenta

Botón **Conciliar** en la tarjeta de cada cuenta (Personal y Empresa). Sirve
para cuadrar la cuenta con el saldo real de un banco o billetera a una fecha.

- El usuario escribe el **saldo real** y la **fecha** (hoy por defecto, no
  futura). El diálogo muestra el **saldo calculado por Tesoro** a esa fecha
  (se recalcula al cambiar la fecha) y la **diferencia** = real − calculado,
  con signo (verde si es positiva, rojo si es negativa).
- **Crear ajuste** inserta en `account_adjustments` un ajuste por la
  diferencia, con `occurred_on` = la fecha elegida, nota "Conciliación con
  saldo real", sin hora y al final del día (`day_position` = la mayor del día
  - 1). La diferencia se **recalcula en el servidor**; la del cliente solo se
    muestra. No corrige `opening_balance`: el ajuste es visible y se borra desde
    Movimientos como cualquier otro. No hay tabla de conciliaciones.
- Diferencia 0: "La cuenta ya cuadra", el botón queda deshabilitado y el
  servidor rechaza crear un ajuste de 0.
- **Aviso** (no bloquea): si la diferencia absoluta supera el 5 % del saldo
  calculado **o** $ 50.000, se muestra "Probablemente faltan movimientos por
  registrar". Los umbrales son `SITE.reconciliation.warnPercent` y
  `warnAmount`. Se usa "o" porque el 5 % de un saldo cercano a 0 es casi 0.
- Con una fecha pasada, el saldo a esa fecha queda en el real, pero el saldo
  de hoy se mueve por los movimientos posteriores (lo explica el (i) del
  diálogo).
- Escribe con `requireWritableWorkspace`: una cuenta de otro usuario o de un
  espacio marcado para borrar no se puede conciliar.

### Aviso de saldo negativo

Una cuenta activa de tipo `wallet` o `bank` con saldo a hoy < 0 muestra un
aviso en su tarjeta ("Saldo negativo: probablemente faltan movimientos") con
acceso directo a **Conciliar**. `cash` y `other` quedan fuera. La condición es
`isNegativeAccount` (`src/features/accounts/negative-balance.ts`) y la usan
también las recomendaciones `negative_account` de Personal y Empresa.

### Cuenta en movimientos

- El formulario de movimiento tiene un `select` "Cuenta" opcional ("Sin
  cuenta" por defecto). Al editar un movimiento de una cuenta archivada, la
  cuenta se muestra como "(archivada)" y se puede guardar sin cambiarla.
- El pago de un préstamo o el abono de una cuenta por cobrar con "Registrar
  como gasto/ingreso" acepta una cuenta para el movimiento que crea.

### Traspasos y ajustes

- Un traspaso mueve plata entre dos cuentas propias distintas. Se crea desde
  Cuentas o Movimientos, y se edita y elimina desde Movimientos.
- Traspasos y ajustes viven en sus propias tablas: **no son ingreso ni gasto**
  y no afectan Resumen, Reportes, Presupuestos ni el score.
- Movimientos los muestra en la misma lista paginada, leyendo la vista
  `ledger_entries`, con estilo neutro: "Nequi → Efectivo" (monto sin signo) y
  "Ajuste de saldo · Nequi" (monto con signo, solo eliminar). Los totales del
  encabezado solo suman movimientos.
- `?account=<id>` muestra los movimientos y ajustes de la cuenta y los
  traspasos donde es origen o destino. `?account=none` muestra solo
  movimientos sin cuenta. `?type=transfer` muestra solo traspasos y ajustes.

### Resumen

- Tarjeta "Saldo en cuentas": suma de los saldos a hoy de las cuentas
  activas, con enlace a Cuentas.

### Pagos desde cuentas

Al pagar un gasto fijo, una deuda o una tarjeta, o al aportar a una meta, el
usuario elige de qué cuenta sale la plata. Es siempre opcional: "Sin cuenta"
significa que el pago fue por fuera de las cuentas registradas, no toca
ningún saldo y el historial dice "Fuera de cuentas". Los pagos y aportes
anteriores a este cambio se muestran así y los saldos no cambian.

**Qué se mueve en cada caso**

| Operación                  | Dónde queda la cuenta                 | Efecto en la cuenta | Crea fila en `transactions`      |
| -------------------------- | ------------------------------------- | ------------------- | -------------------------------- |
| Gasto (incluye gasto fijo) | `transactions.account_id`             | baja                | sí (es un gasto)                 |
| Pago de préstamo           | movimiento enlazado (casilla marcada) | baja                | sí (gasto "Deudas")              |
| Abono de cuenta por cobrar | movimiento enlazado (casilla marcada) | sube                | sí (ingreso "Cobros")            |
| Pago de tarjeta            | `debt_entries.account_id`             | baja                | no                               |
| Avance de tarjeta          | movimiento enlazado (SPEC 36)         | sube                | sí (ingreso "Avance de tarjeta") |
| Aporte a una meta          | `goal_contributions.account_id`       | baja                | no                               |
| Retiro de una meta         | `goal_contributions.account_id`       | sube                | no                               |

Pagos de tarjeta, aportes y retiros mueven capital: **no son ingreso ni
gasto**, igual que los traspasos. Reportes, Presupuestos y score dan los
mismos números antes y después de registrarlos con cuenta. El avance de
tarjeta con cuenta es la excepción desde SPEC 36: es un ingreso.

**Fórmulas de saldo** (siempre calculadas, nunca guardadas)

```text
saldo deuda  = saldo inicial − Σ pagos + Σ ajustes + Σ avances
saldo cuenta = (fórmula de Cuentas)
             − Σ pagos de tarjeta con cuenta
             + Σ avances de tarjeta con cuenta en la entrada (solo antiguos)
             − Σ aportes de metas con cuenta   (un retiro es negativo y suma)
```

El avance con cuenta suma a la cuenta por su ingreso, que ya entra en la
fórmula de Cuentas. La rama de avances con `debt_entries.account_id` solo
cubre los antiguos que la migración de SPEC 36 no pudo convertir.

`debt_overview`, `check_debt_balance` y `score_balances` suman los avances al
saldo de la deuda; `account_balances` y `account_monthly_balances` suman los tres
orígenes nuevos.

**Avance de tarjeta** (SPEC 16 y 36)

- Solo en tarjetas (la BD lo rechaza en préstamos y cuentas por cobrar). El
  diálogo de pago tiene los tabs **Pago**, **Abono** y **Avance**.
- Sube el saldo de la tarjeta. No lleva traspaso. Una comisión o interés
  propio del avance se corrige con "Actualizar saldo".
- **Con cuenta es un ingreso** (SPEC 36): `record_card_advance` crea, en la
  misma transacción, un ingreso en la cuenta elegida (categoría de sistema
  **Avance de tarjeta**, descripción "Avance <tarjeta>", monto, fecha y hora
  del avance) y la entrada `advance` enlazada por `transaction_id`, sin
  `account_id`. El ingreso suma en Resumen, Reportes, gráficas, exportes y
  score como cualquier ingreso. Decisión del usuario: para él es dinero nuevo
  en su cuenta; si molesta en el score, otro spec puede excluir la categoría.
- **Sin cuenta** solo sube la deuda y no crea movimiento: no entró dinero a
  una cuenta registrada.
- El avance manda sobre su ingreso, como en préstamos y cuentas por cobrar
  (SPEC 26): editarlo desde la tarjeta copia monto, fecha y hora al ingreso
  (`sync_debt_entry_transaction`) y eliminarlo borra los dos.
- La migración `card_advance_as_income` convirtió los avances anteriores con
  cuenta: cada uno recibió su ingreso y la cuenta pasó al movimiento, sin
  cambiar saldos. Los que no se pudieron convertir (tarjeta pagada o
  archivada) siguen como fila gris de capital.

**Abono extra** (SPEC 26)

- Un abono es plata que el usuario mete a la tarjeta o al préstamo fuera de
  la cuota del mes. Es un pago (`kind = 'payment'`) con
  `is_extra_payment = true`: baja el saldo, cuenta en `paid_total` y lleva
  cuenta y traspaso igual que un pago.
- **No cubre el pago del ciclo:** `debt_overview` lo excluye de
  `paid_current_cycle` y `paid_previous_cycle`. El estado del próximo pago no
  pasa a "Pagado" por un abono.
- Tab **Abono** en el diálogo de pago de tarjetas (Pago · Abono · Avance) y
  préstamos (Pago · Abono), en todos los accesos: botón de la deuda, **Más →
  Movimiento de deuda**, hoja de acciones del móvil y tab **Deuda** del diálogo de
  movimiento. Al editar un pago se puede pasar de Pago a Abono y al revés.
- En una cuenta por cobrar no aplica: todo lo que entra ya es un abono y no
  hay ciclo. La BD (`record_debt_payment`) y las actions lo rechazan.
- El historial, Movimientos y el toast lo llaman "Abono" ("Abono a tarjeta" en
  la fila gris). El movimiento de un abono a préstamo se describe "Abono
  <deuda>".

**Sección de cuenta** (`PaymentAccountSection`)

1. **Sin cuenta** (por defecto): fuera de las cuentas.
2. **Con cuenta**: `select` de cuentas activas y, debajo, su saldo a hoy.
3. **Con traspaso**: `Switch` "Traspasar fondos antes", visible con cuenta
   elegida y al menos otra cuenta activa. Trae "Desde" (por defecto la de
   mayor saldo, con su saldo) y el monto del traspaso (por defecto el del
   pago, editable). La fecha del traspaso es la del pago.

Si el saldo de la cuenta elegida es menor al pago, el diálogo avisa "Nequi
tiene $ 50.000. Faltan $ 250.000" y el switch arranca encendido. Solo avisa:
el saldo negativo sigue permitido.

**Dirección del dinero** (SPEC 36): la prop `direction` dice si el dinero
sale (`"out"`, por defecto) o entra (`"in"`) a la cuenta. Usan `"in"` los
cobros y abonos de Me deben (incluido **Marcar pagada**), el tab **Avance**
de tarjetas y el **Retiro** de metas. En `"in"` no hay faltante ni traspaso:
debajo del select dice "Nequi tiene $ 20.000. Quedará en $ 120.000" en texto
atenuado (sin monto válido, solo "Saldo de Nequi: $ 20.000"). Cada uso fija
la dirección explícita.

En préstamos y cuentas por cobrar la sección aparece solo con la casilla
"Registrar como gasto/ingreso" marcada, porque la cuenta es la del
movimiento creado. Un abono no admite traspaso (el dinero entra). En gastos,
el traspaso se ofrece en los nuevos de Personal; al editar no hay sección.

**Traspaso al pagar**

- El traspaso y el pago se guardan en una sola transacción (RPC
  `record_debt_payment`, `record_goal_contribution` y `record_transaction`):
  si el pago falla, tampoco queda el traspaso. El traspaso desde la misma
  cuenta que paga falla en el formulario y en la BD.
- Desde que se crea, el traspaso es independiente: borrar o editar el pago no
  lo toca. Se corrige en Movimientos.
- Un retiro de meta ignora el traspaso.

**Edición y borrado**

- Al editar un pago, aporte o avance solo cambian monto, fecha y nota; la
  cuenta se cambia borrando y volviendo a registrar. Cambiar el monto o la
  fecha mueve el saldo de la cuenta solo.
- El historial de deudas, metas y gastos fijos dice "Desde <cuenta>", "A
  <cuenta>" o "Fuera de cuentas". En préstamos y cuentas por cobrar sale de
  la cuenta del movimiento enlazado.

**Movimientos**

Los pagos de tarjeta y los aportes y retiros con cuenta aparecen en la lista
unificada (`ledger_entries`, kinds `debt_payment` y `goal_contribution`), en
gris y sin sumar a los totales. Se editan y eliminan desde Movimientos con el
diálogo de la deuda o la meta (SPEC 26, ver "Movimientos vinculados"). Entran
en el filtro "Traspasos" y en `?account=`.

El avance con cuenta aparece como ingreso normal (SPEC 36), con el ícono de
billete y la categoría **Avance de tarjeta**; Editar y Eliminar abren el
diálogo del avance en la tarjeta. El kind `debt_advance` solo queda para los
avances antiguos que la migración no convirtió.

### Seguridad

- RLS en `accounts`, `transfers` y `account_adjustments` con
  `is_workspace_owner`. Sin política `delete` en `accounts`.
- FK compuestas `(account_id, workspace_id)` en `transactions`, `transfers` y
  `account_adjustments`: la cuenta siempre es del mismo espacio.
- Trigger `check_account_active`: una fila nueva, o una que cambia de cuenta,
  no puede usar una cuenta archivada.
- `ledger_entries` es `security_invoker` y solo la lee `authenticated`.
  `account_balances` es `security invoker` y solo la ejecuta `authenticated`.
- Pagos desde cuentas (SPEC 16): FK compuesta `(account_id, workspace_id)` en
  `debt_entries` y `goal_contributions`, y `check_account_active` en ambas.
  `check_debt_entry` rechaza `advance` fuera de tarjetas y `account_id` fuera de
  pagos de tarjeta (SPEC 36: el avance lleva la cuenta en su ingreso, que debe
  ser `type = 'income'`). `record_card_advance`, `record_goal_contribution`
  y `record_transaction` son `security invoker` y solo las ejecuta
  `authenticated`; el traspaso interno (`create_payment_transfer`) no se expone.

## Score y recomendaciones

Página `/dashboard/personal/recommendations` y tarjeta "Salud financiera" en
el Resumen. El score resume la salud financiera del espacio Personal de 0 a
100; las recomendaciones dicen qué hacer, en qué dato se basan y enlazan a la
sección donde se resuelven.

- El score **se calcula al vuelo** y no se guarda. Todo dato tiene fecha, así
  que el histórico se reconstruye mes a mes: editar un movimiento viejo
  corrige también el histórico.
- Las sumas corren en Postgres (`score_monthly_inputs`,
  `score_weekly_activity`, `score_balances`, más `debt_overview` y
  `goal_progress`). Las curvas, el score y las reglas son funciones puras en
  `src/features/score/`.
- Las recomendaciones son **reglas fijas, sin IA**.

### Periodo de un mes

Fechas en `America/Bogota`. La **referencia** es hoy si `M` es el mes actual,
o el último día de `M` si es pasado.

| Concepto            | Definición                                                                                           |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| Ventana             | De `max(M − 2 meses, mes del primer movimiento)` a `M`, inclusive (1 a 3 meses)                      |
| Ingreso mensual     | `Σ ingresos de la ventana / meses de ventana`                                                        |
| Meses cerrados      | Los 3 meses anteriores a `M`, desde el mes del primer movimiento                                     |
| Gasto promedio      | `Σ gastos de los meses cerrados / número de meses cerrados`                                          |
| Saldos              | Al fin de `M`: saldo de cada deuda, ahorrado de cada meta y balance acumulado (`closing_balance`)    |
| Semanas de ventana  | Semanas ISO (lunes) que tocan `[max(inicio de ventana, primer movimiento), referencia]`              |
| Deudas consideradas | Tarjetas y préstamos creados ≤ fin de `M`, sin archivar hoy y no pagados antes del fin de `M`        |
| Metas consideradas  | Metas con fecha objetivo, creadas ≤ fin de `M`, sin archivar hoy y no cumplidas antes del fin de `M` |

### Datos suficientes

Un mes tiene score si la ventana tiene ingresos > 0 y el primer movimiento es
de hace al menos 30 días (contra la referencia). Si no, muestra "Sin datos
suficientes" con cada motivo: "Registra tus ingresos" o "Necesitamos 30 días
de registros (faltan N días)".

### Factores y pesos

Cada factor da de 0 a 100 puntos por interpolación lineal entre los puntos de
su curva, con tope en los extremos. Un factor sin datos se **excluye** y los
pesos de los demás se reescalan.

| Factor                  | Peso | Dato                                                       | Curva                                           | Excluido si                  |
| ----------------------- | ---- | ---------------------------------------------------------- | ----------------------------------------------- | ---------------------------- |
| Tasa de ahorro          | 25   | `(ingresos − gastos) / ingresos` de la ventana             | ≤ 0 % → 0; ≥ 20 % → 100                         | nunca                        |
| Deuda / ingresos        | 20   | `Σ pago requerido / ingreso mensual`                       | ≤ 15 % → 100; ≥ 50 % → 0. Sin deudas → 100      | nunca                        |
| Colchón                 | 15   | `max(closing_balance, 0) / gasto promedio`, en meses       | 0 → 0; ≥ 6 → 100                                | sin meses cerrados o gasto 0 |
| Presupuestos            | 15   | Presupuestos de `M` con gastado ≤ presupuesto / total      | 0 % → 0; 100 % → 100                            | sin presupuestos en `M`      |
| Utilización de tarjetas | 10   | `Σ saldos / Σ cupos` de las tarjetas consideradas          | ≤ 10 % → 100; 30 % → 75; 70 % → 25; ≥ 100 % → 0 | sin tarjetas                 |
| Metas                   | 10   | % de metas consideradas "En camino" a la referencia        | 0 % → 0; 100 % → 100                            | sin metas con fecha objetivo |
| Regularidad             | 5    | Semanas de ventana con ≥ 1 movimiento / semanas de ventana | 0 % → 0; 100 % → 100                            | nunca                        |

- **Pago requerido** por deuda: `min(cuota o pago mínimo, saldo al fin de M)`,
  como en Deudas. Una tarjeta sin pago mínimo suma 0; la utilización sí la
  mide.
- **"En camino"** usa la regla de Metas con hoy = referencia y el ahorrado al
  fin de `M`.
- **Score:** `round(Σ (peso × puntos) / Σ pesos incluidos)`.
- El **colchón** es una estimación: no hay cuentas bancarias, así que usa el
  balance acumulado (los aportes a metas no lo restan). Su dato dice "Tu
  balance cubre N meses de gastos".

Ejemplo: hoy 30 oct 2026, primer movimiento el 1 de agosto, ingresos de
4.000.000 y gastos de 3.400.000 cada mes, un préstamo con cuota de 600.000 y
movimientos todas las semanas. Ahorro 15 % → 75; deuda 15 % → 100; colchón
0,53 meses → 8,82; regularidad → 100; el resto excluido. Score
`(25 × 75 + 20 × 100 + 15 × 8,82 + 5 × 100) / 65` = **69, Bueno**.

### Bandas, variación e histórico

| Score    | Banda     | Color |
| -------- | --------- | ----- |
| 0 – 39   | Débil     | rojo  |
| 40 – 59  | Regular   | ámbar |
| 60 – 79  | Bueno     | sky   |
| 80 – 100 | Excelente | verde |

- **Variación:** score de `M` − score de `M − 1`, en puntos; "—" si el
  anterior no tiene score.
- **Histórico:** los 12 meses hasta el actual. Un mes sin datos suficientes es
  un hueco en la línea.
- **Aproximación:** cupo, cuota, pago mínimo, tasa, fecha objetivo y estado
  archivado se toman con su **valor actual**. Archivar una deuda o cambiar un
  cupo cambia también los meses pasados. No hay `archived_at` en metas ni
  deudas.

### Reglas de recomendación

Se evalúan sobre hoy y el mes actual, aunque el score esté "Sin datos
suficientes".

| Regla                 | Condición                                                                                                                                                  | Severidad | Enlace                       |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ---------------------------- |
| `deficit`             | Último mes cerrado con gastos > ingresos                                                                                                                   | alta      | Reportes de ese mes          |
| `category_growth`     | Con 3 meses completos antes del último cerrado: categoría ≥ 130 % de su promedio de esos meses y diferencia ≥ 5 % del gasto promedio de los meses cerrados | media     | Movimientos de esa categoría |
| `budget_exceeded`     | Presupuesto del mes actual con gastado ≥ 100 %                                                                                                             | alta      | Presupuestos                 |
| `goal_at_risk`        | Meta activa "En riesgo"                                                                                                                                    | media     | Metas                        |
| `high_utilization`    | Tarjeta activa con utilización ≥ 70 %                                                                                                                      | media     | Deudas                       |
| `highest_rate_first`  | ≥ 2 tarjetas o préstamos activos con saldo y tasa > 0; señala la de mayor tasa mensual                                                                     | baja      | Deudas                       |
| `overdue_payment`     | Deuda "Vencida" u ocurrencia de gasto fijo atrasada                                                                                                        | alta      | Deudas o Gastos fijos        |
| `low_cushion`         | Factor colchón incluido y < 3 meses                                                                                                                        | media     | Metas                        |
| `unbudgeted_spending` | ≥ 2 categorías con gastos en el mes actual y sin presupuesto                                                                                               | baja      | Presupuestos                 |
| `irregular_records`   | Regularidad del mes actual < 50 %, solo con datos suficientes                                                                                              | baja      | Movimientos                  |
| `negative_account`    | Billetera o banco activo con saldo a hoy < 0 (`isNegativeAccount`; `cash` y `other` no cuentan)                                                            | alta      | Cuentas                      |

- **Orden:** severidad (alta, media, baja) y luego monto descendente (déficit,
  exceso, faltante, interés…). Las 3 primeras no ocultas van al Resumen.
- **Ocultar este mes** guarda `(rule, entity_key, mes actual)` en
  `dismissed_recommendations`. La recomendación pasa a "Ocultas este mes" y
  vuelve el mes siguiente si la condición sigue. **Mostrar de nuevo** borra la
  fila. No se descartan para siempre.
- Una fila oculta cuya condición ya no se cumple no se muestra en ningún lado
  y no necesita limpieza.

### Seguridad

- RLS en `dismissed_recommendations`: `select` con `is_workspace_owner`;
  `insert` y `delete` con `is_workspace_writable` (SPEC 11); sin `update`. Un
  `check` limita `rule` a las claves de Personal y de Empresa.
- Las tres RPC del score son `security invoker` y `stable`, y solo las
  ejecuta `authenticated`. Con un espacio ajeno no devuelven datos.
- `dismissRecommendation(workspaceId, rule, entityKey)` y
  `restoreRecommendation` resuelven el espacio con `requireWritableWorkspace`
  y validan con Zod la regla contra las claves de su tipo de espacio y la
  entidad.

## Importar

Página `/dashboard/personal/import`, con entrada desde el botón "Importar" de
Movimientos y de su estado vacío, de la tab Gastos fijos de Presupuestos, de
Deudas y de Metas. No está en el aside: importar es ocasional. Importa en el
espacio Personal con **un destino por importación**: movimientos, gastos
fijos, pagos y ajustes de deudas o aportes y retiros de metas (ver
[Destinos](#destinos)).

- El archivo **se lee en el navegador** (`read-excel-file` para `.xlsx` y
  `papaparse` para `.csv`, cargadas con `import()` solo al elegir el archivo).
  Al servidor solo llegan las filas ya mapeadas. El archivo no se guarda.
- El estado del asistente vive en el cliente y se pierde al recargar.

### Formatos y límites

| Límite                | Valor                                                   |
| --------------------- | ------------------------------------------------------- |
| Formatos              | `.xlsx` (una o varias hojas) y `.csv` (una hoja)        |
| Tamaño                | 5 MB, validado antes de leer                            |
| Filas por importación | 2.000 filas con datos, sumando todas las hojas elegidas |
| Payload de la acción  | `serverActions.bodySizeLimit` en `2mb`                  |
| Delimitador del CSV   | Lo detecta `papaparse` (`,`, `;`, tabulador…)           |

### Pasos

1. **Archivo:** destino ("¿Qué vas a importar?") y zona de arrastre o
   selector. El destino se precarga con `?target=` (`transactions`,
   `recurring_expenses`, `debt_entries`, `goal_contributions`; un valor
   inválido cae a movimientos). Cambiarlo reinicia el mapeo.
2. **Tabla:** hojas con casillas, tabla detectada, ajuste de la fila de
   encabezados y de las columnas, y las primeras 5 filas.
3. **Columnas:** un `select` por campo con la sugerencia, el modo de tipo, el
   formato de fecha y el mapeo de los valores de tipo.
4. **Categorías:** cada par (tipo, valor de origen) va a una categoría
   existente, a una nueva o a "No importar". En deudas y metas este paso es
   **Deudas** o **Metas** (ver [Destinos](#destinos)).
5. **Vista previa:** contadores por estado, filtro, tabla de 100 filas por
   página con casilla y "Importar N movimientos".
6. **Resumen:** importadas, omitidas, duplicadas omitidas y con error.

### Detección de tablas

- **Encabezados:** una fila con ≥ 3 celdas de texto contiguas cuya siguiente
  fila no vacía, dentro del mismo rango, tiene una celda tipo fecha y otra
  tipo número. El rango es el tramo contiguo de celdas no vacías; una fila
  puede dar varias tablas si las separa al menos una columna vacía.
- **Fin:** 3 filas vacías seguidas en el rango, o el fin de la hoja.
- Sin detección, se usa la fila 1 con todas las columnas con datos.
- **Varias hojas:** la primera hoja marcada define la tabla y el mapeo. En las
  demás se busca una tabla con los mismos encabezados normalizados (minúsculas,
  sin tildes ni espacios sobrantes), empiece en la columna que empiece. Las que
  no coinciden se marcan "No coincide" y se excluyen.

### Mapeo

Campos: fecha, monto, tipo, ingreso, gasto, categoría, descripción, nota y
cuenta (columna Método, SPEC 08c). Las columnas sin destino se ignoran.
Encabezados que sugieren cada campo:

| Campo            | Encabezados                                        |
| ---------------- | -------------------------------------------------- |
| `date`           | fecha, date, día                                   |
| `amount`         | monto, valor, importe, amount                      |
| `type`           | tipo, salida entrada, entrada salida, movimiento   |
| `income_amount`  | ingreso, entrada, abono, crédito                   |
| `expense_amount` | gasto, salida, cargo, débito                       |
| `category`       | categoría, category, rubro                         |
| `description`    | descripción, concepto, detalle, notas, description |
| `note`           | nota, observación, comentario                      |
| `account`        | método, medio de pago, forma de pago, cuenta       |

**Tipo**, en 3 modos:

- **Columna con valores:** cada valor distinto se mapea a ingreso, gasto u
  "Omitir fila". Se sugiere entrada / ingreso / income → ingreso y salida /
  gasto / egreso / expense → gasto. Un valor sin asignar da "Tipo
  desconocido".
- **Signo del monto:** negativo → gasto, positivo → ingreso.
- **Dos columnas:** la columna con valor ≠ 0. Ambas > 0 da "Ingreso y gasto a
  la vez".

**Categorías:** cada par (tipo, valor de origen) se mapea. Se sugiere la
categoría del mismo tipo con ese nombre (sin distinguir mayúsculas ni tildes)
o una nueva con el valor de origen (máximo 40 caracteres). Sin columna de
categoría, todo va a "Otros ingresos" u "Otros gastos". Un valor vacío es el
par (tipo, "Sin categoría"). Las archivadas no aparecen como destino. Las
nuevas se crean con `receipt` / `slate` (gasto) o `coins` / `lime` (ingreso).

**Cuentas:** con la columna Método mapeada, el paso 4 agrega una sección
"Cuentas": cada valor distinto con su número de filas y un `select` con las
cuentas activas, "Crear «valor»" y "Sin cuenta". Se sugiere la cuenta con ese
nombre normalizado o una nueva (máximo 40 caracteres); un valor vacío va a
"Sin cuenta". La cuenta no omite filas. Las nuevas se crean como "Otra"
(`wallet` / `slate`) y se quedan al deshacer. Sin columna, los movimientos
quedan sin cuenta. Las filas "Traspaso" del Excel siguen yendo a "No
importar".

### Normalización por fila

| Campo       | Regla                                                                                                                                                                                                                           | Error                  |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| Fecha       | Celda fecha de Excel → componentes UTC (`read-excel-file` la entrega a las 00:00 UTC). Número entre 20.000 y 80.000 → serie de Excel. Texto → DD/MM/AAAA (por defecto), MM/DD/AAAA o AAAA-MM-DD. Entre 2000-01-01 y hoy + 1 año | "Fecha inválida"       |
| Monto       | Texto con coma y punto: el último separador es el decimal. Con uno solo, formato es-CO. Signo como `-50.000`, `50.000-` o `(50.000)`. Redondeo a 2 decimales; > 0 y ≤ 999.999.999.999,99                                        | "Monto inválido"       |
| Descripción | Recortada; vacía → valor de categoría de origen. Más de 120 caracteres se recorta con aviso                                                                                                                                     | "Falta la descripción" |
| Nota        | Opcional; más de 500 caracteres se recorta                                                                                                                                                                                      | —                      |

- Una fila **sin fecha ni monto** es vacía: no se muestra y suma en omitidas.
- Una fila con tipo "Omitir fila" o categoría "No importar" queda **omitida**
  con el motivo, aunque tenga otros errores.

### Duplicados

- Clave: `fecha | tipo | monto con 2 decimales | descripción normalizada`
  (minúsculas, sin tildes, espacios colapsados).
- Se compara contra los movimientos del rango `[min fecha, max fecha]` del
  archivo (`transactions_for_duplicates`) y contra filas anteriores del mismo
  archivo.
- Una fila duplicada queda **desmarcada** con "Posible duplicado de un
  movimiento del DD/MM/AAAA" o "Posible duplicado de la fila N (Hoja)". El
  usuario puede marcarla.

### Guardado, historial y deshacer

- `import_transactions` guarda **todo o nada**: crea la fila de `imports` con
  sus stats, las categorías y cuentas nuevas y los movimientos con
  `import_id`. Los
  `check` y el trigger `check_transaction_category` siguen aplicando.
- Stats: `read` (filas con datos), `imported`, `skipped` ("No importar",
  desmarcadas y vacías), `duplicates` (duplicadas no incluidas) y `errors`.
- El historial, bajo el asistente, muestra archivo, hojas, fecha, stats y
  estado. **Deshacer** está disponible siempre: pide confirmación con el
  número de movimientos, borra todos los del import (también los editados
  después) y lo deja "Deshecho". Las categorías creadas se quedan. Un pago de
  deuda enlazado queda sin movimiento.

### Destinos

Cada importación tiene un solo destino. Para cargar gastos fijos y aportes
del mismo archivo se corre el asistente dos veces. Las deudas y metas **no se
crean** al importar: se crean antes en su página. Sin deudas (o metas)
activas, su destino aparece deshabilitado con "Primero crea una deuda" (o
"una meta").

Fechas y montos siguen las reglas de [Normalización por
fila](#normalización-por-fila). Los campos con \* son obligatorios.

**Gastos fijos** (`recurring_expenses`, siempre activos al importar):

| Campo      | Encabezados                          | Regla                                                                                                              |
| ---------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Nombre \*  | nombre, gasto, concepto, descripción | Más de 60 caracteres se recorta con aviso. Vacío → "Falta el nombre"                                               |
| Monto \*   | monto, valor, importe, cuota         | Valor absoluto                                                                                                     |
| Categoría  | categoría, rubro                     | Mapeo igual que movimientos, solo de gasto. Sin columna → "Otros gastos"                                           |
| Frecuencia | frecuencia, periodicidad             | Cada valor → mensual, anual u "Omitir fila" (mensual / mes / monthly, anual / año / yearly). Sin columna → mensual |
| Día        | día, día de pago, vence              | Entero 1–31. Sin columna → día del inicio                                                                          |
| Mes        | mes                                  | Solo anuales: 1–12 o nombre en español. Sin valor → mes del inicio de la columna; sin eso, "Falta el mes"          |
| Inicio     | inicio, desde, fecha                 | Sin columna → primer día del mes actual                                                                            |
| Fin        | fin, hasta                           | Opcional, ≥ inicio                                                                                                 |

Hace falta mapear Día o Inicio (con uno basta).

**Deudas** (`debt_entries`) y **Metas** (`goal_contributions`):

| Campo      | Deudas                                                          | Metas                  |
| ---------- | --------------------------------------------------------------- | ---------------------- |
| Fecha \*   | fecha, date, día. No puede ser futura ("Fecha futura")          | Igual                  |
| Monto \*   | monto, valor, pago, abono                                       | monto, valor, aporte   |
| Tipo       | tipo, movimiento, concepto                                      | tipo, movimiento       |
| Deuda/Meta | deuda, tarjeta, préstamo, crédito, entidad                      | meta, objetivo, ahorro |
| Nota       | nota, descripción, detalle, observación (máximo 120 caracteres) | Igual                  |

- **Tipo**, en 3 modos:
  - **Columna con valores:** en deudas, cada valor → Pago, Cargo (ajuste que
    sube el saldo), Ajuste que baja el saldo u "Omitir fila" (pago / abono → Pago;
    compra / cargo / interés / cuota de manejo → Cargo). En metas → Aporte,
    Retiro u "Omitir fila" (aporte / ahorro / depósito → Aporte; retiro /
    saca → Retiro).
  - **Signo del monto:** negativo → Pago (o Retiro); positivo → Cargo (o
    Aporte).
  - **Todas son pagos** (o **Todos son aportes**).
- **Deuda o meta de cada fila:** con la columna, el paso 4 mapea cada valor a
  una deuda o meta activa o a "No importar" (se sugiere la del mismo nombre).
  Sin columna, se elige una para todo el archivo y el paso 4 se salta.
- Las compras con tarjeta siguen siendo **movimientos**: un Cargo sirve para
  intereses o cuotas de manejo de un extracto.
- **Saldos en la vista previa:** saldo actual → resultante de cada deuda
  (`saldo + cargos − pagos − bajas`) o meta (`ahorrado + aportes − retiros`)
  con filas marcadas. Si alguno queda < 0, "Importar" se deshabilita con "El
  saldo de «X» quedaría en −$ N".
- **Casilla "Registrar también como gasto/ingreso"**, desmarcada por defecto:
  cada pago a un préstamo crea un gasto "Pago <nombre>" en "Deudas" y cada
  abono de una cuenta por cobrar, un ingreso "Abono <nombre>" en "Cobros",
  igual que `record_debt_payment`. Solo aparece si algún pago marcado va a un
  préstamo o cuenta por cobrar; nunca en tarjetas. Se deja desmarcada si esos
  pagos ya se importaron como movimientos.

**Duplicados por destino** (desmarcados por defecto, también contra filas
anteriores del mismo archivo):

| Destino      | Clave                                         | Compara contra                                   |
| ------------ | --------------------------------------------- | ------------------------------------------------ |
| Gastos fijos | Nombre normalizado                            | Todos los gastos fijos del espacio, activos o no |
| Deudas       | Deuda, pago o ajuste, monto con signo y fecha | Entradas de esas deudas en el rango del archivo  |
| Metas        | Meta, monto con signo y fecha                 | Aportes de esas metas en el rango del archivo    |

**Guardado y deshacer:** cada destino tiene su RPC (`import_recurring_expenses`,
`import_debt_entries`, `import_goal_contributions`), todo o nada. Deudas y
metas insertan primero lo que sube el saldo, así el trigger de saldo no falla
en un estado intermedio. "Deshacer" borra las filas del destino con ese
`import_id`:

- en deudas también borra los movimientos creados con los pagos;
- en gastos fijos, los movimientos que pagaban sus ocurrencias quedan sin
  enlace;
- si la deuda o meta ya no está activa, o quedaría con saldo negativo, falla
  sin borrar nada y nombra cuál ("Reactiva la meta «Viaje» para deshacer la
  importación").

El historial muestra el destino de cada importación y la confirmación usa su
unidad ("Borrar 3 gastos fijos").

### Seguridad

- RLS en `imports`: solo `select` con `is_workspace_owner`. Sin políticas de
  escritura: el historial no se puede falsear desde el cliente.
- `import_recurring_expenses`, `import_debt_entries` e
  `import_goal_contributions` son `security definer` con `search_path = ''`,
  verifican el dueño con la función interna `create_import` (que no se
  expone) y que cada deuda o meta sea del espacio. Solo las ejecuta
  `authenticated`.
- Sus acciones revalidan con Zod y comprueban que las categorías, deudas y
  metas elegidas sean visibles y estén activas.
- `import_transactions` y `undo_import` son `security definer` con
  `search_path = ''` y verifican `is_workspace_owner` al inicio.
  `transactions_for_duplicates` es `security invoker` y también lo verifica.
  Las tres solo las ejecuta `authenticated`.
- `confirmImport` revalida con Zod las filas, las categorías y cuentas nuevas
  y los stats, y comprueba que las categorías existentes sean visibles, del
  tipo de la fila y activas, y que las cuentas existentes sean visibles y
  estén activas.

## Cuenta y perfil

`/dashboard/account`, desde "Cuenta" en el menú de usuario. Vive en el layout
del dashboard (el aside muestra el menú Personal sin ítem activo) y tiene
cuatro secciones apiladas.

### Perfil y preferencias

- **Avatar**: JPG, PNG o WebP de hasta 5 MB. El navegador lo recorta al
  centro en cuadrado y lo sube como WebP de 256×256 a
  `avatars/<user_id>/<uuid>.webp`. Queda un solo archivo por usuario.
  "Quitar foto" vacía la carpeta y vuelve a las iniciales.
- **Nombre**: de 2 a 80 caracteres, como en el registro.
- **Email**: solo lectura. El cambio de email vuelve cuando haya servicio de
  correo.
- **Moneda**: COP, USD, EUR, MXN, PEN, CLP o ARS (`SITE.currencies`). Solo
  cambia el formato: los montos guardados no se convierten. COP y CLP se
  muestran sin decimales.

### Contraseña

- Con contraseña: se pide la actual y se verifica antes de cambiarla.
- Solo OAuth (`has_password()` es `false`): "Crear contraseña" sin pedir la
  actual. La action revisa `has_password()` en el servidor.

### Borrado con periodo de gracia

1. El usuario escribe su email exacto en el diálogo de la zona de peligro.
2. Se borra su avatar (Postgres no puede borrar archivos de Storage), se marca
   la cuenta con `deletion_requested_at` en `auth.users.raw_app_meta_data` y
   se cierra la sesión. `/sign-in` muestra la fecha de borrado.
3. Durante 30 días (`SITE.accountDeletionGraceDays`) puede iniciar sesión:
   `proxy.ts` lo lleva a `/account-deleted`, con la fecha, "Restaurar cuenta"
   y "Cerrar sesión". Restaurar quita la marca; todo vuelve salvo la foto.
4. El job diario de `pg_cron` `purge-deleted-accounts` (08:00 UTC, 03:00 en
   Bogotá) borra de `auth.users` las cuentas marcadas hace más de 30 días, y
   en cascada todos sus datos.

La marca vive en `app_metadata` y no en `profiles` porque el proxy ya la recibe
en su `getUser()` y el usuario no la puede editar.

### Seguridad

- Bucket `avatars` público para leer, de 1 MB y solo `image/webp`. Sus 4
  políticas exigen que la primera carpeta sea `auth.uid()`. `setAvatar`
  además exige la ruta `<user_id>/<uuid>.webp`.
- `has_password`, `request_account_deletion` y `cancel_account_deletion` son
  `security definer`, solo tocan la fila de `auth.uid()` y solo las ejecuta
  `authenticated`. `purge_deleted_accounts` no la ejecuta ningún rol de la
  API.
- Las FK que antes eran `on delete restrict` (categorías y cuentas) son
  `on delete no action`: dentro de la cascada del borrado se revisan al final
  de la sentencia, y fuera de ella siguen bloqueando borrar una categoría o
  cuenta en uso.
- Nada usa la `service_role`.

## Espacio Empresa

El usuario crea su empresa desde el estado vacío de `/dashboard/business` y
registra en ella ventas y costos o gastos operativos. Flujo de caja, reportes,
score y recomendaciones están en
[Empresa: flujo de caja, reportes y score](#empresa-flujo-de-caja-reportes-y-score).

### Crear y editar

- Dialog "Crear empresa": nombre (2 a 60 caracteres), NIT opcional y sector.
- El NIT se valida solo por formato: 5 a 10 dígitos y dígito de verificación
  opcional (`900123456-7`), igual en Zod y en el `check` de la BD. El DV no se
  valida.
- El sector es una lista cerrada en `SITE.businessSectors`, validada con Zod
  (sin `check` en la BD): agregar uno no exige migración.
- `create_business` (RPC `security invoker`) crea el espacio y su
  `business_profiles` en una transacción. Al crear, la app lleva a
  `/dashboard/business/[id]`.
- El trigger `seed_workspace_accounts` (SPEC 08c) le crea la cuenta
  "Efectivo".
- En Ajustes se editan nombre, NIT y sector. El nombre se ve en el aside.

### Límite

- Cada usuario tiene **una** empresa. `business_workspace_limit()` devuelve
  `1` y es el único punto a cambiar con un plan premium.
- El trigger `check_business_limit` lanza "Alcanzaste el límite de empresas".
  Una empresa programada para borrar cuenta para el límite, así restaurarla
  nunca choca con otra activa.
- `SITE.businessLimit` refleja el valor en la UI. La BD es la que manda.
- Las rutas (`/dashboard/business/[id]`) y el selector de empresa del aside
  ya soportan varias. El selector solo se pinta con más de una.

### Rutas

- `/dashboard/business/[id]` lo valida su layout: un `id` ajeno, inexistente
  o del espacio Personal da 404.
- Navegación: Resumen, Movimientos, Cuentas, Flujo de caja, Reportes,
  Recomendaciones y Ajustes.
- El registro rápido del header registra en la empresa de la ruta.

### Categorías de negocio

- `categories.scope` indica a qué tipo de espacio pertenece una categoría. Las
  del sistema tienen su scope en la semilla. Las propias toman el tipo de su
  espacio por trigger (`set_category_scope`).
- Un espacio solo ve y usa las categorías de su scope: Personal no lista
  categorías de negocio, ni Empresa las personales.
  `check_transaction_category` y `check_expense_category` lo exigen en la BD.
- Semilla de negocio:
  - Ingresos: Ventas de productos, Ventas de servicios y Otros ingresos.
  - Gastos: Costo de ventas, Sueldos y honorarios, Arriendo, Servicios
    públicos, Marketing y publicidad, Transporte y logística, Software y
    herramientas, Impuestos y tasas, Comisiones bancarias y Otros gastos
    operativos.
- Las funciones que buscan categorías del sistema por nombre ("Deudas",
  "Cobros") filtran `scope = 'personal'`.

### Movimientos de Empresa

- Misma tabla, filtros, totales y paginación que Personal (SPEC 02).
- Los textos son "Venta" y "Costo o gasto".
- Campos opcionales, solo en Empresa:
  - `counterparty`: "Cliente" en ventas, "Proveedor" en costos y gastos (máx.
    80 caracteres);
  - `invoice_ref`: "N.º de factura" (máx. 40).
  - En Personal se guardan como `null` y no se muestran.
- La búsqueda de Movimientos (tabla y `transaction_totals`) también busca en
  ellos.
- Clientes y proveedores son texto libre, no entidades.

### Resumen de Empresa

Sobre el mes actual en America/Bogota. Traspasos y ajustes no son ventas ni
costos.

- Tarjeta "Salud del negocio" arriba: score, banda, variación y las 3
  recomendaciones principales no ocultas.
- Tarjetas, con `monthly_totals`:

| Tarjeta          | Cálculo                                               | Sin datos                     |
| ---------------- | ----------------------------------------------------- | ----------------------------- |
| Ventas / Costos  | Suma de ingresos / gastos; variación % vs. mes previo | variación "—" si anterior = 0 |
| Utilidad         | ventas − costos; variación como diferencia en dinero  | diferencia contra 0           |
| Margen           | utilidad / ventas × 100, puede ser negativo           | "—" si ventas = 0             |
| Saldo en cuentas | Σ `account_balances.balance` de las cuentas activas   | `$ 0`                         |

- La variación de costos usa color invertido: subir es malo.
- Barras de ventas vs. costos de los últimos 6 meses (meses vacíos en cero) y
  dona de costos y gastos por categoría del mes (top 6 + "Otras").
- Últimos 5 movimientos.
- Sin movimientos: "Registra tu primera venta" con el botón de nuevo
  movimiento.

### Borrado con periodo de gracia

- En Ajustes, "Eliminar empresa" abre un `AlertDialog` que exige escribir el
  nombre exacto. La action lo revalida en el servidor.
- `request_workspace_deletion` guarda `workspaces.deletion_requested_at`. Es
  `security definer`, idempotente y solo actúa sobre empresas propias.
- Mientras la empresa está marcada:
  - toda ruta de la empresa muestra "Esta empresa se borrará el <fecha>"
    (marca + `SITE.workspaceDeletionGraceDays`, 30 días) con "Restaurar
    empresa" (`cancel_workspace_deletion`);
  - RLS bloquea escribir en sus movimientos, categorías, cuentas, traspasos,
    ajustes y perfil (`is_workspace_writable`).
- El job diario de `pg_cron` `purge-deleted-workspaces` (08:15 UTC) corre
  `purge_deleted_workspaces()`. Borra las empresas marcadas hace más de 30
  días, en cascada a todas sus tablas.

### Seguridad

- `workspaces` tiene `insert` solo de Empresa y sin marca. El `update` es
  solo de Empresa y solo de la columna `name` (privilegio de columna): la marca
  y el `type` no los cambia el usuario. Sin política de `delete`: solo borra
  la purga.
- Personal nunca tiene marca (`check workspaces_personal_not_deleted`).
- `request_workspace_deletion` y `cancel_workspace_deletion` solo las ejecuta
  `authenticated`. `purge_deleted_workspaces` no la ejecuta ningún rol de la
  API.
- Las actions resuelven el espacio con `requireWritableWorkspace(id)`, que
  exige dueño y sin marca antes de escribir.
- Nada usa la `service_role`.

## Empresa: flujo de caja, reportes y score

Flujo de caja, Reportes y Recomendaciones de cada empresa. Todo se arma con lo
registrado: movimientos y saldos de cuentas (SPEC 08c). No hay cuentas por
cobrar ni por pagar.

### Flujo de caja

Página `/dashboard/business/[id]/cash-flow`. Usa el selector de periodo de
Reportes (mes, trimestre, año o rango de hasta 24 meses); por defecto, el año
actual.

| Columna                    | Cálculo                                                              |
| -------------------------- | -------------------------------------------------------------------- |
| Entradas                   | ventas del mes (`monthly_totals.income`), con o sin cuenta           |
| Salidas                    | costos y gastos del mes (`monthly_totals.expense`), con o sin cuenta |
| Neto                       | entradas − salidas                                                   |
| Saldo en cuentas al cierre | `account_monthly_balances` del mes                                   |

- `account_monthly_balances` suma, al fin de cada mes, las cuentas **activas
  hoy**: el saldo inicial si la cuenta se creó (en Bogotá) hasta ese día, más
  ingresos − gastos con cuenta, ± traspasos y + ajustes hasta ese día. Mismas
  reglas que `account_balances`, así que el cierre del mes actual coincide con
  "Saldo en cuentas" de la página Cuentas cuando no hay movimientos futuros.
- Traspasos y ajustes no son entradas ni salidas, pero sí mueven el saldo.
- El neto y la variación del saldo no cuadran cuando hay movimientos sin
  cuenta o ajustes. La página avisa "N movimientos del periodo no tienen
  cuenta y no mueven el saldo" con un enlace a esos movimientos.
- Gráfica de barras de entradas y salidas con línea de saldo al cierre, tabla
  mes a mes y saldo a hoy de cada cuenta activa con el total.

### Reportes de Empresa

Página `/dashboard/business/[id]/reports`: la misma de Personal (SPEC 03) con
"Ventas" y "Costos y gastos". El toggle arranca en costos y gastos y las filas
de la tabla abren los Movimientos de la empresa.

### Periodo de un mes

Mismas definiciones que el score de Personal (ventana, meses cerrados,
semanas de ventana, referencia), con ingresos = ventas y gastos = costos y
gastos. Además:

| Concepto               | Definición                                                                  |
| ---------------------- | --------------------------------------------------------------------------- |
| Costo promedio         | `Σ costos de los meses cerrados (hasta 3) / número de meses cerrados`       |
| Saldo en cuentas       | `account_monthly_balances` al fin de `M`                                    |
| Trimestre reciente     | Los 3 meses cerrados anteriores a `M`                                       |
| Trimestre previo       | Los 3 meses cerrados anteriores al trimestre reciente                       |
| Meses cerrados del año | Hasta 6 meses cerrados anteriores a `M`, desde el mes del primer movimiento |

Datos suficientes: ventas de la ventana > 0 y primer movimiento de hace al
menos 30 días. Los motivos son "Registra tus ventas" y "Necesitamos 30 días de
registros (faltan N días)".

### Factores y pesos

Se calcula al vuelo, sin `score_snapshots`, con la mecánica del score de
Personal (`src/features/score/curves.ts`): interpolación lineal con tope en
los extremos, exclusión y reescalado, bandas, variación e histórico de 12
meses. Los factores y reglas están en `src/features/business-score/`.

| Factor                  | Peso | Dato                                                           | Curva                               | Excluido si                                       |
| ----------------------- | ---- | -------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------- |
| Margen neto             | 30   | `(ventas − costos) / ventas` de la ventana                     | ≤ 0 % → 0; ≥ 20 % → 100             | nunca                                             |
| Liquidez                | 25   | `max(saldo en cuentas, 0) / costo promedio`, en meses          | 0 → 0; ≥ 3 → 100                    | sin meses cerrados o costo promedio 0             |
| Crecimiento de ventas   | 15   | `(ventas del trimestre reciente − previo) / ventas del previo` | ≤ −20 % → 0; 0 % → 50; ≥ 20 % → 100 | menos de 6 meses cerrados o ventas del previo = 0 |
| Meses con utilidad      | 15   | % de meses cerrados del año con ventas > costos                | 0 % → 0; 100 % → 100                | sin meses cerrados                                |
| Concentración de costos | 10   | % de los costos de la ventana en la categoría de mayor costo   | ≤ 30 % → 100; ≥ 70 % → 0            | costos de la ventana = 0                          |
| Regularidad             | 5    | semanas de ventana con ≥ 1 movimiento / semanas de ventana     | 0 % → 0; 100 % → 100                | nunca                                             |

- **Score:** `round(Σ (peso × puntos) / Σ pesos incluidos)`. Bandas iguales a
  Personal: Débil, Regular, Bueno y Excelente.
- **Liquidez** usa el saldo real en cuentas (saldos iniciales y ajustes
  incluidos), no el balance acumulado.
- **Crecimiento** compara trimestres cerrados: el mes en curso, parcial, haría
  caer el crecimiento cada inicio de mes.

Ejemplo: hoy 31 oct 2026, primer movimiento el 1 de abril, ventas de
9.000.000 de abril a junio y 10.000.000 de julio a octubre, costos de
8.500.000 cada mes ("Costo de ventas" 60 %), saldo en cuentas de 12.750.000 y
movimientos cada semana. Margen 15 % → 75; liquidez 1,5 meses → 50;
crecimiento +11,11 % → 77,78; meses con utilidad 6 de 6 → 100; concentración
60 % → 25; regularidad → 100. Score **69, Bueno**.

### Reglas de recomendación

Se evalúan sobre hoy y el mes actual, aunque el score esté "Sin datos
suficientes". Orden, "Ocultar este mes" y "Mostrar de nuevo" iguales a
Personal, sobre `dismissed_recommendations` de la empresa.

| Regla                  | Condición                                                                                                                            | Severidad | Enlace                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | --------- | ---------------------------------- |
| `loss_month`           | Último mes cerrado con costos > ventas                                                                                               | alta      | Reportes de ese mes                |
| `negative_account`     | Billetera o banco activo con saldo a hoy < 0 (`cash` y `other` no cuentan). Clave y condición compartidas con Personal               | alta      | Cuentas                            |
| `low_liquidity`        | Factor liquidez incluido en el mes actual y < 1 mes                                                                                  | alta      | Flujo de caja                      |
| `sales_drop`           | Con 3 meses cerrados antes del último cerrado: ventas del último cerrado ≤ 80 % de su promedio (> 0)                                 | media     | Reportes de ese mes, ventas        |
| `low_margin`           | Ventas de la ventana > 0 y margen neto de la ventana < 10 %                                                                          | media     | Reportes                           |
| `cost_growth`          | Con 3 meses completos antes del último cerrado: categoría ≥ 130 % de su promedio de esos meses y diferencia ≥ 5 % del costo promedio | media     | Movimientos de esa categoría y mes |
| `client_concentration` | Un cliente (`counterparty_totals` de las ventas de la ventana) suma ≥ 50 % de las ventas de la ventana                               | media     | Movimientos de ese cliente, ventas |
| `cost_concentration`   | Una categoría suma ≥ 50 % de los costos de la ventana                                                                                | baja      | Reportes de costos                 |
| `missing_accounts`     | Mes actual con movimientos y `(ventas + costos sin cuenta) / (ventas + costos)` ≥ 30 %                                               | baja      | Movimientos sin cuenta             |
| `irregular_records`    | Regularidad del mes actual < 50 %, solo con datos suficientes. Clave y texto compartidos con Personal                                | baja      | Movimientos                        |

- `client_concentration` agrupa clientes por `lower(btrim())`: "Café Sol" y
  "café sol " son el mismo. Otra ortografía queda separada; clientes como
  entidad van en otro spec.
- En comercio, "Costo de ventas" suele dominar los costos. Por eso la
  concentración pesa 10 y su regla es de severidad baja. Los umbrales se
  pueden revisar con datos reales.

### Aproximaciones

- El estado archivado de las cuentas se toma con su **valor actual**:
  archivar una cuenta cambia el saldo en cuentas de meses pasados. No hay
  `archived_at` histórico.
- Movimientos sin cuenta suman en ventas, costos, entradas y salidas, pero no
  en el saldo en cuentas.

### Estados vacíos

- Empresa sin movimientos: Resumen, Flujo de caja, Reportes y Recomendaciones
  muestran "Registra tu primera venta" con el botón de nuevo movimiento.
- Periodo sin movimientos: "No hay movimientos en este periodo".
- Sin recomendaciones activas: "Todo en orden por ahora".
- Score sin datos: los motivos.

### Seguridad

- `account_monthly_balances` y `counterparty_totals` son `security invoker`,
  `stable` y `search_path = ''`. Solo las ejecuta `authenticated`; con una
  empresa ajena devuelven ceros o vacío.
- Ocultar o mostrar una recomendación en una empresa marcada para borrar falla
  por RLS (`is_workspace_writable`). Una regla de Personal sobre una empresa,
  o al revés, es un error de validación y no escribe.
- Ocultar en Empresa no oculta nada en Personal: las filas son por
  `workspace_id`.

## Exportar (SPEC 32 y 33)

Desde Reportes (Personal o una empresa), el botón **Exportar** del header
descarga un libro `.xlsx`, un `.csv` o un reporte `.pdf` de un espacio. El
Excel y el CSV sirven para trabajar los datos a la manera del usuario; el PDF,
para **presentarlos** (a un contador, a la familia o a un banco) o
archivarlos. Google Sheets abre el `.xlsx` y el `.csv` con Archivo →
Importar; no hay integración con su API.

### Periodo

- **Mes**, **Trimestre**, **Año**, **Rango de meses** o **Todo el historial**
  (del primer mes con un movimiento o traspaso hasta el actual).
- Solo meses completos, del día 1 al último en `America/Bogota`. El mes actual
  va hasta hoy y su título dice "(en curso)": un movimiento con fecha futura
  no entra.
- Máximo **36 meses** por archivo en Excel y CSV, y **12 meses** en PDF, en el
  diálogo y en el servidor. Con un historial más largo, **Todo el historial**
  se deshabilita y se exporta por rangos.
- El diálogo se prellena con el periodo de Reportes; un rango por días pasa a
  los meses que contienen sus dos fechas.
- **Ocultar montos** no aplica: el archivo es del usuario y trae los montos
  reales (el diálogo lo avisa).

### Nombre del archivo

`tesoro-<espacio>-<periodo>.<ext>` (`xlsx`, `csv` o `pdf`): `personal` o el slug del nombre de la
empresa (sin tildes, máximo 40 caracteres) y `2026-10` (un mes), `2026` (enero
a diciembre) o `2026-01_2026-10` (otro rango). Ejemplo:
`tesoro-cafe-nunoa-2026.xlsx`.

### Libro `.xlsx`

Hojas en orden: **Resumen**, una por mes (`Octubre 2026`, de la más antigua a
la más reciente) y **Movimientos**.

- **Resumen:** tabla mes a mes con Ingresos, Gastos, Balance, Tasa de ahorro
  y Saldo en cuentas al cierre (en Empresa: Ventas, Costos y gastos,
  Utilidad, Margen). Cada celda es una fórmula a la hoja del mes. Totales:
  suman Ingresos, Gastos y Balance; la tasa es la del total; el saldo, el del
  último mes.
- **Hoja de mes de Personal**, secciones apiladas en vertical:
  1. Resumen del mes;
  2. Saldos por cuenta;
  3. Ingresos fijos;
  4. Gastos fijos;
  5. Presupuestos;
  6. Metas;
  7. Deudas y tarjetas;
  8. Me deben;
  9. Movimientos, con los traspasos.

  Las secciones 3 a 8 se omiten sin registros que apliquen al mes. Las 1, 2 y
  9 siempre aparecen ("Sin movimientos este mes").

- **Hoja de mes de Empresa:** Resumen del mes, Saldos por cuenta, Costos por
  categoría, Ventas, Costos y gastos y, si hubo, Traspasos.
- **Movimientos:** una tabla plana del periodo (Mes, Fecha, Hora, Tipo,
  Descripción, Categoría, Cuenta, Destino, Nota, Monto; en Empresa también
  Contraparte y Factura), con encabezado inmovilizado y autofiltro.

Reglas de los datos:

- Movimientos son ingresos, gastos y traspasos. Los traspasos no suman a
  ingresos ni gastos. Ajustes, pagos de tarjeta y aportes a metas no van en
  Movimientos, pero sí mueven **Saldos por cuenta**. Un avance con cuenta va
  como ingreso (SPEC 36).
- **Saldos por cuenta** sale de la RPC `account_balances_by_month`, con el
  mismo cálculo que el saldo de Cuentas. Inicio + entradas − salidas = cierre;
  un saldo inicial con fecha cuenta como entrada de ese día. Las cuentas
  archivadas salen si tuvieron saldo o movimientos en el periodo.
- Los estados (Pagado, Recibido, Pendiente, De hoy, Vencido, Atrasado…) son
  los mismos de cada página, con hoy en `America/Bogota`.
- Una deuda, meta o cuenta por cobrar sin saldo ni actividad en el mes, o
  cerrada antes del mes, no sale en esa hoja.
- Los totales y el Resumen del mes son fórmulas A1 (`SUM`, `SUMIFS`) con su
  valor guardado: si el usuario edita un monto, se recalcula; un visor sin
  motor de cálculo igual ve el número. Excel recalcula al abrir.
- Formato: montos `"$" #,##0` (COP sin decimales), fechas reales de Excel
  `dd/mm/yyyy`, hora como texto, porcentajes `0.0%`. Ingresos y ventas en
  verde, gastos y costos en rojo, traspasos en gris. Impresión A4 vertical,
  una página de ancho y pie "Tesoro · <hoja> · Página N de M"; en
  Movimientos, la banda y los encabezados se repiten en cada página.
- Presentación: las hojas no muestran cuadrícula, así que todo lo que no es
  una tabla queda en blanco. Cada tabla es un bloque con borde grueso del
  color del espacio y bordes finos por dentro: banda de título combinada a lo
  ancho de la tabla (texto blanco grande sobre el color del espacio),
  encabezados en un tinte claro, filas alternas en blanco y gris muy claro y
  fila de total con su propio tinte y texto oscuro en negrita. Solo se
  combinan la banda de título, el aviso "Sin movimientos este mes" y la
  cabecera de la hoja; datos y totales nunca, para que ordenar, filtrar y las
  fórmulas sigan funcionando. El ancho de cada columna se ajusta a su
  contenido, con un mínimo por tipo y un máximo.

### CSV

Las mismas filas y columnas de la hoja **Movimientos**, para Excel en es-CO:
UTF-8 con BOM, separador `;`, montos sin separador de miles (`35000`), fecha
`YYYY-MM-DD` y saltos `\r\n`. Campos con `;`, comillas o saltos van entre
comillas dobles. Una celda que empieza por `=`, `+`, `-`, `@`, tabulación o
retorno lleva un apóstrofo delante para que no se ejecute como fórmula.

Con otra configuración regional, Excel puede abrirlo en una sola columna: se
importa con Datos → Desde texto/CSV y separador `;`. Google Sheets detecta el
separador al importar.

### PDF (SPEC 33)

Un reporte para leer o imprimir, generado en el servidor con **pdfmake**. El
usuario elige **Tamaño** (A4 por defecto o Carta), **Orientación** (Vertical
por defecto u Horizontal) y **Tema**:

- **Color** (por defecto): bandas de título con el color del espacio (emerald
  en Personal, naranja en Empresa) y texto blanco, encabezados de columna con
  un tinte claro, filas alternas, ingresos y ventas en verde, gastos y costos
  en rojo, traspasos en gris. Todo par texto/fondo da AA (4.5:1).
- **Para imprimir**: sin rellenos de color. Títulos con línea debajo,
  encabezados en negrita, montos en gris oscuro con signo `+` (ingreso,
  venta) o `−` (gasto, costo; los traspasos sin signo) y gráficas en grises
  con rayado. Texto ≥ `#4b5563` sobre blanco.

Página: A4 (595 × 842 pt) o Carta (612 × 792 pt), márgenes de 40 pt a los
lados, 72 arriba y 56 abajo; tablas y gráficas toman el ancho útil. Fuente
Inter embebida (Regular, SemiBold, Bold e Italic). Metadatos: título "Tesoro ·
<Espacio> · <Periodo>", autor "Tesoro", asunto "Reporte financiero", creador
"Tesoro <versión>" e idioma `es-CO`.

Estructura, cada parte en página nueva:

1. **Portada**, sin encabezado ni pie: logo, "Reporte financiero", espacio,
   periodo ("Enero – Octubre 2026"; termina en "(en curso)" si el último mes
   es el actual), fecha de generación, una introducción y un **QR** a
   Reportes del espacio con el mismo periodo (mes, trimestre, año o rango de
   días). La página pide la sesión del dueño: el QR no expone datos.
2. **Resumen del periodo**: cuatro KPIs (Personal: Ingresos, Gastos,
   Balance, Tasa de ahorro; Empresa: Ventas, Costos y gastos, Utilidad,
   Margen) con su variación contra el periodo anterior de igual largo,
   calculada como en Reportes (la tasa y el margen en puntos, "pp"), y la
   tabla mes a mes de la hoja Resumen del Excel.
3. **Gráficas**, en SVG propio (vectoriales, texto seleccionable):
   Personal: Ingresos vs gastos por mes, Gastos por categoría (dona, top 6 +
   "Otras"), Top categorías de gasto (top 8) y Saldo en cuentas al cierre;
   Empresa: Ventas vs costos por mes, Costos por categoría, Top categorías de
   costo y Utilidad por mes (pérdidas bajo el eje). Montos abreviados ("$ 1,2
   M"). Con un solo mes, las dos gráficas por mes se cambian por una tarjeta
   "Un solo mes: compara periodos más largos para ver la tendencia."; sin
   datos, cada gráfica dice "Sin datos en este periodo".
4. **Score y recomendaciones**: el score **actual**, al día de generación
   ("Score al 7 nov 2026"), no un histórico del periodo, con su banda,
   medidor, tabla de factores (peso, dato y estado) y las recomendaciones
   activas (las ocultas este mes no salen) con el texto de la pantalla. Sin
   datos suficientes, los motivos y ningún número.
5. **Detalle por mes**, en orden cronológico, con las mismas secciones,
   columnas, omisiones y textos vacíos que las hojas de mes del Excel.
   - Movimientos de Personal en tabla compacta: en vertical Fecha,
     Descripción, Categoría, Cuenta ("Origen → Destino" en traspasos) y
     Monto; en horizontal las 9 columnas de la hoja Movimientos sin Mes.
   - Empresa no tiene tabla de Movimientos: Ventas y Costos y gastos van con
     esas mismas 5 columnas en vertical y con las 9 del Excel en horizontal;
     Traspasos, con sus 6 columnas.

Las demás páginas llevan encabezado (logo, "Tesoro · <Espacio>" y periodo,
con una línea del color del espacio) y pie ("Generado el 7 nov 2026" y
"Página N de M"; la portada cuenta como página 1). Las tablas repiten el
encabezado al saltar de página, ninguna fila se parte y una banda de título
no queda sola al final de una página.

### Seguridad

- `GET /api/export/[workspaceId]?format=xlsx|csv|pdf&from=YYYY-MM&to=YYYY-MM`
  (con PDF, además `size=a4|letter`, `orientation=portrait|landscape` y
  `theme=color|ink`; si faltan, toman el valor por defecto) lee con la sesión
  del usuario (clave publicable) y RLS, nunca con `service_role`. Sin sesión
  responde 401; un espacio ajeno o inexistente, 404; parámetros inválidos,
  más de 36 meses o más de 12 con PDF ("El PDF admite hasta 12 meses."), 400. Errores en JSON `{ error }`. Respuesta con `Cache-Control: no-store`.
- Un espacio marcado para borrar también se exporta: es la última forma de
  sacar los datos.
- `account_balances_by_month` es `security invoker`, `stable` y
  `search_path = ''`; solo la ejecuta `authenticated`.
- Las consultas paginan de 1000 en 1000: un periodo con más filas se exporta
  completo.
- `exceljs`, `pdfmake`, `html-to-pdfmake` y `jsdom` corren solo en el
  servidor; no llegan al navegador. pdfmake no lee archivos ni descarga nada:
  las fuentes y el logo van en memoria y sus políticas de acceso niegan todo.
- En el PDF, el HTML solo sirve para textos de Tesoro (introducción y
  recomendaciones) y pasa por una lista de etiquetas permitidas (`p`,
  `strong`, `em`, `ul`, `ol`, `li`, `br` y `a` con `https:` o del propio
  sitio); los valores interpolados se escapan. Notas, descripciones y nombres
  del usuario van siempre como texto plano, y todo texto de las gráficas SVG
  se escapa.

## Agentes de IA (MCP)

Desde SPEC 34 el usuario puede conectar Claude, ChatGPT, Claude Code, Cursor
u otro agente que hable MCP con una URL (`<SITE_URL>/api/mcp`). El agente
inicia sesión con la cuenta del usuario y trabaja con sus datos reales:
registra, pregunta y corrige movimientos y traspasos en Personal y Empresa.
La guía para el usuario está en `/mcp`; la técnica, en
[`docs/mcp.md`](mcp.md).

### Conectar

- El agente abre `/oauth/consent`. Sin sesión, pasa por `/sign-in` y vuelve.
  Con la cuenta marcada para borrar, va a `/account-deleted`.
- La pantalla muestra "**<Cliente>** quiere acceder a tu cuenta de Tesoro", el
  correo de la sesión, qué podrá hacer y el selector **Acceso**: **Leer y
  escribir** (por defecto) o **Solo lectura**. **Cancelar** deja al agente sin
  acceso.
- Una solicitud inválida o vencida muestra "Esta solicitud ya no es válida.
  Vuelve a conectar desde tu agente.".

### Qué puede hacer

- **Leer** (con cualquier acceso): espacios, cuentas con saldo, categorías,
  movimientos y traspasos (con filtros y paginado), resumen del mes, reporte
  de un periodo (hasta 36 meses), flujo de caja (Empresa), score con
  factores y recomendaciones, presupuestos, metas, deudas, gastos e ingresos
  fijos, lo que te deben e historial de operaciones. Presupuestos, metas,
  deudas, fijos y Me deben solo existen en Personal.
- **Escribir** (solo con **Leer y escribir**): crear, editar y borrar de 1 a
  200 movimientos o traspasos por llamada, crear categorías, poner al día una
  cuenta con un extracto y registrar pagos de deudas, cobros, gastos e
  ingresos fijos y aportes a metas (SPEC 43).
- **Crear y editar** (solo con **Leer y escribir**, SPEC 44): cuentas (en
  Personal y Empresa), deudas, Me deben, gastos e ingresos fijos, metas y
  presupuestos (solo Personal). Una entidad por llamada.
- **Revertir** una operación por su id.
- El agente ve los montos reales aunque **Ocultar montos** esté activo: es
  una preferencia visual de la app, como en la exportación.

### Reglas de escritura

- Mismas validaciones que la app (categoría del tipo correcto, cuenta activa,
  monto > 0, descripción de 1 a 120 caracteres, nota de hasta 500).
- **Todo o nada:** se validan todas las filas antes de escribir; si una
  falla no se guarda ninguna y la respuesta lista los errores por índice. Si
  algo falla a mitad de camino, se deshace lo escrito y la operación queda
  **Fallida**.
- **Vista previa:** con `dry_run` el agente muestra el antes y el después sin
  guardar.
- **Pagos de préstamo y cobros de Me deben:** el abono manda. Monto, fecha y
  hora se cambian en el abono (con las reglas del diálogo de pago) y el
  movimiento se actualiza con él; la nota va al movimiento. Tipo, categoría,
  cuenta y descripción no se cambian. Borrar el movimiento borra su abono.
- Un pago de gasto fijo sigue siendo un gasto y conserva su ocurrencia; un
  ingreso fijo conserva su enlace y, si cambia el monto, se reparte de nuevo
  entre sus ocurrencias (SPEC 38). En los movimientos que lee el agente, el
  vínculo `recurring_income` lleva `allocations` (`due_on` y monto) en vez de
  una sola fecha.
- Un espacio marcado para borrar no admite escrituras; sí lecturas.
- **Crear y editar entidades** (SPEC 44): mismas reglas que sus diálogos.
  Editar solo cambia los campos que el agente envía. Si falta un dato, un
  campo no aplica al tipo (p. ej. día de corte en un préstamo) o el nombre
  repite el de otra activa del mismo tipo, el agente pregunta antes de
  guardar. El agente no borra ni archiva entidades.

### Revertir

- Toda escritura del agente queda en el historial con el estado de cada fila
  antes y después.
- Revertir borra lo creado, recrea lo borrado con sus mismos ids y vínculos y
  devuelve lo editado. Es todo o nada: si una fila cambió después (p. ej.
  desde la app), no revierte nada y dice cuántas cambiaron.
- Revertir la creación de una cuenta, deuda, fijo, meta o presupuesto falla
  si ya tiene datos vinculados (movimientos, traspasos, pagos, aportes o
  fijos que la usan como cuenta por defecto): no borra nada y la operación
  sigue **Aplicada** para intentarlo después. Revertir una edición devuelve
  solo los campos de la entidad; sus pagos no cambian.
- Una operación se revierte una sola vez, hasta 30 días después. No hay
  rehacer. El job `purge-mcp-operations` borra las operaciones más viejas.

### Cuenta → Agentes IA

- **Tu URL de MCP** con botón **Copiar** y el enlace a `/mcp`.
- **Agentes conectados:** nombre, fecha de autorización y último uso. Por
  agente, **Leer y escribir** / **Solo lectura** (aplica en su siguiente
  llamada) y **Revocar** (con confirmación; su siguiente llamada recibe 401).
- **Historial:** las últimas 50 operaciones con fecha, agente, espacio,
  resumen y estado (**Aplicada**, **Revertida** o **Fallida**). **Revertir**
  en las aplicadas y fallidas de menos de 30 días.

### Seguridad

- OAuth 2.1 con PKCE y registro dinámico del servidor de Supabase. El token
  del agente solo sirve en `/api/mcp`; un token de sesión del navegador no.
- Todas las lecturas y escrituras pasan por RLS como el usuario; el servidor
  nunca usa `service_role`.
- **120 llamadas por minuto** por usuario (429 con `Retry-After`).
- Acceso por agente en `mcp_connections`: Supabase OAuth no tiene scopes
  propios. Un agente sin fila queda en solo lectura.
- Las descripciones y notas llegan al agente como datos: un texto malicioso
  en un movimiento podría intentar darle instrucciones. El agente solo actúa
  sobre datos del propio usuario y toda escritura se puede revertir; `/mcp`
  lo advierte.

## Specs

Tesoro se construye en 13 specs (`specs/`), cada uno sobre los anteriores. El
detalle de cada uno (objetivo, alcance, modelo y preguntas abiertas) está en
[`ROADMAP.md`](../ROADMAP.md).

1. Autenticación y layout del dashboard ✅
2. Movimientos personales y categorías
3. Resumen y reportes con gráficas
4. Gastos fijos y presupuestos
5. Metas de ahorro
6. Tarjetas de crédito y deudas
7. Score financiero y recomendaciones
8. Importar desde Excel o CSV (más 8b, gastos fijos, deudas y metas, y 8c,
   cuentas y traspasos)
9. Cuenta y perfil
10. Espacio Empresa: crear y registrar operaciones ✅
11. Empresa: flujo de caja, reportes, score y recomendaciones
12. Landing, páginas legales y assets ✅
13. Lanzamiento v1.0
