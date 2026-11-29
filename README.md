<div align="center">

# Tesoro

### Finanzas personales y empresariales claras, a partir de tus propios registros

<!-- Video demo: pegar aquí, sola en su línea, la URL https://github.com/user-attachments/assets/<id> de public/videos/demo.mp4 (SPEC 59) -->

[<img src="public/videos/demo-poster.webp" alt="Demo de Tesoro: el resumen del espacio Personal con las entradas, salidas y balance del mes y la gráfica de entradas contra salidas de los últimos seis meses" width="880">](https://tesoro-app-eosin.vercel.app/#demo)

[![CI](https://github.com/iangelmanuel/tesoro-app/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/iangelmanuel/tesoro-app/actions/workflows/ci.yml)
[![Versión](https://img.shields.io/badge/versi%C3%B3n-1.0.0-10B981)](CHANGELOG.md)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Licencia MIT](https://img.shields.io/badge/c%C3%B3digo-MIT-000000)](LICENSE)

[**Ver la app**](https://tesoro-app-eosin.vercel.app) &nbsp;•&nbsp;
[**Documentación**](docs/arquitectura.md) &nbsp;•&nbsp;
[**Instalación**](docs/instalacion.md) &nbsp;•&nbsp;
[**Changelog**](CHANGELOG.md) &nbsp;•&nbsp;
[**Contribuir**](CONTRIBUTING.md)

</div>

---

## Qué es

Tesoro es un gestor y recomendador de finanzas personales y empresariales, de
código abierto. No te pide conectar tu banco: parte de los registros que tú le
das (ingresos, gastos, deudas, metas) y los convierte en un panorama claro.

- **Gráficas claras**: ingresos, gastos, categorías y tendencias de un vistazo.
- **Recomendaciones**: sugerencias concretas a partir de tus propios
  movimientos, no consejos genéricos.
- **Score financiero**: un puntaje que resume la salud de tus finanzas y cómo
  evoluciona mes a mes.
- **Dos espacios, una cuenta**: _Personal_ (por defecto) y _Empresa_, con su
  propio flujo de caja, ventas y costos.
- **Importar y exportar**: trae tus movimientos desde Excel o CSV y llévate
  tus reportes en Excel, CSV o PDF.
- **Servidor MCP**: conecta tu agente de IA para consultar y registrar
  movimientos con tu permiso, todo reversible.

## Stack

Construido con [Next.js](https://nextjs.org/) (App Router, Cache Components y
`typedRoutes`), [React](https://react.dev/) y
[TypeScript](https://www.typescriptlang.org/), con estilos en
[Tailwind CSS](https://tailwindcss.com/) 4. Autenticación y base de datos
corren sobre [Supabase](https://supabase.com/) (Postgres + Auth), con Row
Level Security para que cada usuario solo vea sus propios datos. La interfaz
usa [shadcn/ui](https://ui.shadcn.com/) sobre [Base UI](https://base-ui.com/),
gráficas con [Recharts](https://recharts.org/) y validación con
[Zod](https://zod.dev/).

## Empezar

Requisitos:

- **Node.js** ≥ 26.13.0
- **pnpm** 12.18.0 (el repo lo fija vía `packageManager`)
- Un proyecto de [Supabase](https://supabase.com/dashboard) (gratis)

```bash
git clone https://github.com/iangelmanuel/tesoro-app.git
cd tesoro-app
cp .env.example .env.local   # añade tus claves de Supabase
pnpm install
pnpm dev
```

La app queda disponible en `http://localhost:3000`.

| Variable                               | Para qué sirve                                      |
| -------------------------------------- | --------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                 | URL pública: canonical, Open Graph, sitemap y OAuth |
| `NEXT_PUBLIC_SUPABASE_URL`             | URL del proyecto de Supabase                        |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave publicable de Supabase (protegida por RLS)    |
| `SUPABASE_AUTH_EXTERNAL_*`             | Credenciales OAuth para el stack local (solo CLI)   |

| Comando               | Qué hace                                |
| --------------------- | --------------------------------------- |
| `pnpm dev`            | Servidor de desarrollo                  |
| `pnpm build`          | Build de producción                     |
| `pnpm start`          | Sirve el build de producción localmente |
| `pnpm check`          | Verificación de tipos (`tsc --noEmit`)  |
| `pnpm eslint`         | Lint sobre todo el proyecto             |
| `pnpm eslint:fix`     | Lint con corrección automática          |
| `pnpm prettier`       | Formatea el código                      |
| `pnpm prettier:check` | Verifica el formateo sin escribir       |
| `pnpm test`           | Tests de lógica pura con Vitest         |
| `pnpm test:watch`     | Vitest en modo watch                    |

Las migraciones, la configuración de Auth en Supabase y los proveedores
OAuth (Google y GitHub) están en [docs/instalacion.md](docs/instalacion.md).

CI (`.github/workflows/ci.yml`) corre `check`, `eslint`, `prettier:check` y
`test` en paralelo, el job `audit` (dependencias de producción) y luego el
build, en cada push y PR a `master`.

## Estructura

```text
app/                      Rutas (App Router) y archivos de metadata
├── (auth)/               /sign-in y /sign-up
├── (public)/             Landing, /legal/* y /mcp
├── api/                  Exportar, MCP y datos de los accesos rápidos
├── auth/callback/        Callback de OAuth
├── dashboard/            Layout con aside, /personal/..., /business/... y cuenta
├── oauth/consent/        Consentimiento de los agentes de IA
├── layout.tsx            Metadata global, viewport y JSON-LD
├── manifest.ts           manifest.webmanifest
├── robots.ts             robots.txt
└── sitemap.ts            sitemap.xml
proxy.ts                  Refresca la sesión y protege /dashboard/*
src/
├── components/
│   ├── charts/           Tarjeta, contenedor, tooltip y leyenda de Recharts
│   ├── dashboard/        Shell y piezas compartidas del dashboard, por rol
│   ├── forms/            Campos de formulario y FormDialog
│   ├── site/             Header y pie de las páginas públicas
│   ├── ui/               Primitivas de shadcn sobre Base UI
│   └── …                 brand/, seo/, theme/
├── config/site.ts        SITE: marca, autor, rutas, navegación, espacios y SEO
├── features/             Una carpeta por módulo (transactions, debts, mcp…)
├── libs/                 SEO, Supabase, fechas, montos y utilidades puras
├── types/database.ts     Tipos generados de la base de datos
└── styles/globals.css    Tailwind, tokens del tema y primarios por espacio
supabase/                 config.toml, migraciones y tests pgTAP (tests/)
.github/                  CI, Dependabot y plantillas de issues y PR
docs/                     Documentación de producto, UI y arquitectura
specs/                    Specs de implementación
```

## Documentación

| Documento                                          | Contenido                                       |
| -------------------------------------------------- | ----------------------------------------------- |
| [`docs/instalacion.md`](docs/instalacion.md)       | Variables, Supabase y proveedores OAuth         |
| [`docs/arquitectura.md`](docs/arquitectura.md)     | Capas, anatomía de una feature, nombres y tests |
| [`docs/producto.md`](docs/producto.md)             | Especificación de producto y del score          |
| [`docs/ui.md`](docs/ui.md)                         | Tokens, componentes y guía de la interfaz       |
| [`docs/mcp.md`](docs/mcp.md)                       | Servidor MCP para agentes de IA                 |
| [`docs/seguridad.md`](docs/seguridad.md)           | Modelo de amenazas y checklist de Supabase      |
| [`docs/rendimiento.md`](docs/rendimiento.md)       | Línea base y mediciones de rendimiento          |
| [`docs/creditos-media.md`](docs/creditos-media.md) | Créditos de videos y tomas de stock             |
| [`DESIGN.md`](DESIGN.md)                           | Sistema visual                                  |
| [`PRODUCT.md`](PRODUCT.md)                         | Usuarios, propósito, voz y principios de diseño |
| [`CHANGELOG.md`](CHANGELOG.md)                     | Historial de versiones                          |
| [`CONTRIBUTING.md`](CONTRIBUTING.md)               | Cómo contribuir                                 |
| [`SECURITY.md`](SECURITY.md)                       | Versiones soportadas y cómo reportar una falla  |

## Hoja de ruta

- [x] Base del proyecto: configuración, SEO y documentación
- [x] Landing page y páginas legales
- [x] Autenticación con Supabase (`/sign-in`, `/sign-up`, Google y GitHub)
- [x] Dashboard con aside y selector de espacio _Personal_ / _Empresa_
- [x] Registro de movimientos (ingresos, gastos, categorías, cuentas y traspasos)
- [x] Gráficas y reportes
- [x] Score financiero
- [x] Motor de recomendaciones
- [x] Importar desde Excel o CSV y exportar a Excel, CSV y PDF
- [x] Servidor MCP para agentes de IA
- [x] Auditoría de seguridad y endurecimiento (cabeceras, rate limiting)
- [x] Lanzamiento 1.0.0
- [ ] Tests e2e en CI
- [ ] Monitoreo de errores y analítica
- [ ] Correos: recuperar contraseña, confirmar y cambiar email
- [ ] Filtros unificados y revisión visual en móvil

El detalle de cada módulo está en [docs/producto.md](docs/producto.md).

## Recognition

[![XERJ Corpus Hub contributor](https://hub.xerj.org/contributors/iangelmanuel/badge.svg)](https://hub.xerj.org/contributors/iangelmanuel)

Tesoro sirvió como contribución al XERJ Corpus Hub.

## Apoya el proyecto

Si Tesoro te sirve, puedes invitarme un café o dejarle una estrella ⭐ al
repo.

[<img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Invítame un café en Buy Me a Coffee" width="217" height="60">](https://buymeacoffee.com/iangelmanuel)

## Licencia

Código bajo licencia [MIT](LICENSE). Puedes usarlo, copiarlo, modificarlo y
distribuirlo para lo que quieras — proyectos personales, educativos o
comerciales — con una sola condición: conservar el aviso de copyright que
reconoce a **Angel De La Torre (Angel DM)** como autor original.

## Autor

**Angel De La Torre** — Angel DM

- GitHub: [@iangelmanuel](https://github.com/iangelmanuel)
- LinkedIn: [@iangelmanuel](https://www.linkedin.com/in/iangelmanuel)
- X: [@iangelmanuel](https://x.com/iangelmanuel)
- Website: [angeldm.dev](https://angeldm.dev)

---

<div align="center">

Si te sirvió algo de este repo, deja una estrella ⭐

Hecho por [Angel DM](https://angeldm.dev)

</div>
