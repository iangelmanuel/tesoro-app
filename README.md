<div align="center">

# Tesoro

### Finanzas personales y empresariales claras, a partir de tus propios registros

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Licencia MIT](https://img.shields.io/badge/c%C3%B3digo-MIT-000000)](LICENSE)

**[Changelog](CHANGELOG.md)**&nbsp;•&nbsp;**[Guía de contribución](CONTRIBUTING.md)**&nbsp;•&nbsp;**[Seguridad](SECURITY.md)**

</div>

---

> [!NOTE]
> Versión `0.5.0`. La app ya cubre los espacios _Personal_ y _Empresa_ de
> punta a punta; lo que sigue está en la [Hoja de ruta](#hoja-de-ruta).

## Qué es

Tesoro es un gestor y recomendador de finanzas personales y empresariales, de
código abierto. No te pide armar tus finanzas desde cero ni conectar tu banco:
parte de los registros que tú le das (ingresos, gastos, deudas, metas) y los
convierte en un panorama limpio, fácil de entender y visualmente cuidado.

- **Gráficas claras**: ingresos, gastos, categorías y tendencias de un vistazo.
- **Recomendaciones**: sugerencias concretas a partir de tus propios
  movimientos, no consejos genéricos.
- **Score financiero**: un puntaje que resume la salud de tus finanzas y cómo
  evoluciona mes a mes.
- **Dos espacios, una cuenta**: _Personal_ (por defecto) y _Empresa_, con un
  selector en la parte superior del aside del dashboard. Si aún no tienes un
  espacio de empresa, Tesoro te invita a crearlo.

Toda la información de marca, rutas y SEO vive en un único objeto de
configuración: `src/config/site.ts` (`SITE`).

## Stack

Construido con [Next.js](https://nextjs.org/) (App Router, Cache Components y
`typedRoutes`), [React](https://react.dev/) y
[TypeScript](https://www.typescriptlang.org/) en todo el proyecto. Los estilos
son [Tailwind CSS](https://tailwindcss.com/) 4 vía `@tailwindcss/turbopack`.
Autenticación y base de datos corren sobre [Supabase](https://supabase.com/)
(Postgres + Auth), con Row Level Security para que cada usuario solo vea sus
propios datos. El SEO (metadata, Open Graph, JSON-LD, `robots.txt`,
`sitemap.xml` y `manifest.webmanifest`) se genera desde `SITE` con
`src/libs/seo.ts`. La interfaz usa [shadcn/ui](https://ui.shadcn.com/) sobre
[Base UI](https://base-ui.com/) (primitivas propias en `src/components/ui/`),
tema claro/oscuro con
[next-themes](https://github.com/pacocoursey/next-themes), gráficas con
[Recharts](https://recharts.org/) y validación con [Zod](https://zod.dev/).
El tema usa neutros negros y grises azulados con un primario por espacio:
neutro fuera del dashboard, emerald en Personal y naranja en Empresa.

## Estructura

```text
app/                      Rutas (App Router) y archivos de metadata
├── (auth)/               /sign-in y /sign-up
├── auth/callback/        Callback de OAuth
├── dashboard/            Layout con aside, /personal/... y /business
├── layout.tsx            Metadata global, viewport, JSON-LD y tema
├── manifest.ts           manifest.webmanifest
├── robots.ts             robots.txt
└── sitemap.ts            sitemap.xml
proxy.ts                  Refresca la sesión y protege /dashboard/*
src/
├── components/
│   ├── charts/           Tarjeta, contenedor, tooltip y leyenda de Recharts
│   ├── dashboard/        Shell y piezas compartidas del dashboard, por rol
│   │                     (shell/, data/, feedback/, overlays/, sidebar/…)
│   ├── forms/            Campos de formulario (texto, select, fecha) y FormDialog
│   ├── seo/              <JsonLd />
│   ├── ui/               Primitivas de shadcn sobre Base UI
│   └── theme/            ThemeProvider (next-themes)
├── config/site.ts        SITE: marca, autor, rutas, navegación, espacios y SEO
├── features/auth/        Esquemas Zod, Server Actions y formularios de auth
├── libs/
│   ├── seo.ts            buildMetadata() y builders de schema.org
│   ├── supabase/         Clientes de Supabase (navegador, servidor y proxy)
│   └── workspace-theme.ts getWorkspaceTheme(): espacio según la ruta
├── types/database.ts     Tipos generados de la base de datos
└── styles/globals.css    Tailwind, tokens del tema y primarios por espacio
supabase/                 config.toml y migraciones versionadas
docs/                     Documentación de producto, UI y arquitectura
specs/                    Specs de implementación
```

Cómo se organiza el código (capas, anatomía de una feature, nombres y
tests) está en [docs/arquitectura.md](docs/arquitectura.md).

## Empezar

Requisitos:

- **Node.js** ≥ 26.13.0
- **pnpm** ≥ 12.18.0 (el repo fija `pnpm@12.18.0` vía `packageManager`)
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

Nunca pongas la clave `service_role` ni la secreta en `.env.local` ni en
variables `NEXT_PUBLIC_*`: la app solo usa la clave publicable.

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

CI (`.github/workflows/ci.yml`) corre `check`, `eslint`, `prettier:check` y
`test` en paralelo, y un build, en cada push/PR a `main`.

### Supabase

Necesitas el [Supabase CLI](https://supabase.com/docs/guides/cli). Las
migraciones viven en `supabase/migrations/` y se aplican igual en local o en
remoto.

**Proyecto remoto** (recomendado, no necesita Docker):

```bash
supabase login
supabase link --project-ref <ref>   # el ref está en la URL del proyecto
supabase db push                    # aplica las migraciones
```

En el dashboard de Supabase, en **Authentication**:

- **Sign In / Providers → Email**: desactiva _Confirm email_ y pon
  _Minimum password length_ en `8`.
- **URL Configuration**: _Site URL_ `http://localhost:3000` y, en _Redirect
  URLs_, `http://localhost:3000/auth/callback` (y la de producción).

Después de `db push`, comprueba en el SQL Editor que el borrado programado de
cuentas quedó activo: `select * from cron.job` debe mostrar
`purge-deleted-accounts`.

**Correo.** Tesoro no envía emails por ahora (sin confirmación de registro,
recuperar contraseña ni cambio de email). Deja _Confirm email_ apagado: si
está encendido, el registro falla porque no hay sesión. Cuando se integre un
servicio de correo propio se reactivan esos flujos.

**Stack local** (requiere [Docker](https://docs.docker.com/desktop/) y bastante
RAM):

```bash
supabase start      # levanta Postgres, Auth y Studio; muestra URL y claves
supabase db reset   # reaplica las migraciones desde cero
supabase stop
```

En local, `supabase/config.toml` ya trae la confirmación de email desactivada,
el redirect a `/auth/callback` y la longitud mínima de 8. Usa la `API_URL` y la clave publicable que
imprime `supabase start` en tu `.env.local`.

### Proveedores OAuth (opcional)

Sin ellos, el registro con email y contraseña funciona igual.

1. **Google**: en [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
   crea un _OAuth client ID_ de tipo _Web application_.
2. **GitHub**: en _Settings → Developer settings → OAuth Apps_ crea una app.
3. En ambos, la URL de redirección autorizada es el callback de Supabase, no
   el de la app:
   - Remoto: `https://<ref>.supabase.co/auth/v1/callback`
   - Local: `http://127.0.0.1:54321/auth/v1/callback`
4. Remoto: pega el _client ID_ y el _secret_ en **Authentication → Sign In /
   Providers** de cada proveedor. Local: ponlos en `supabase/.env` como
   `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID`, `..._GOOGLE_SECRET`,
   `..._GITHUB_CLIENT_ID` y `..._GITHUB_SECRET`, y reinicia `supabase start`.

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
- [ ] Correos: recuperar contraseña, confirmar y cambiar email
- [ ] Filtros unificados y revisión visual en móvil

El detalle de cada módulo está en [docs/producto.md](docs/producto.md).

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
