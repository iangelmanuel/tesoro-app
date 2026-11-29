# Instalación

Cómo dejar Tesoro corriendo con tu propio proyecto de Supabase: variables de
entorno, base de datos, autenticación y proveedores OAuth. El arranque rápido
(`git clone` → `pnpm dev`) está en el [README](../README.md#getting-started); la
organización del código, en [`architecture.md`](architecture.md).

## Variables de entorno

Copia `.env.example` a `.env.local` y llena las claves de Supabase.

| Variable                               | Para qué sirve                                      |
| -------------------------------------- | --------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                 | URL pública: canonical, Open Graph, sitemap y OAuth |
| `NEXT_PUBLIC_SUPABASE_URL`             | URL del proyecto de Supabase                        |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave publicable de Supabase (protegida por RLS)    |
| `SUPABASE_AUTH_EXTERNAL_*`             | Credenciales OAuth para el stack local (solo CLI)   |

- `NEXT_PUBLIC_SITE_URL` es `http://localhost:3000` en desarrollo y la URL de
  producción en el despliegue.
- La URL y la clave publicable salen de **Project Settings → API** en el
  [dashboard de Supabase](https://supabase.com/dashboard), o de lo que
  imprime `supabase start` en local.
- Las `SUPABASE_AUTH_EXTERNAL_*` solo las lee el CLI (de `supabase/.env` o
  del entorno). Nunca llevan el prefijo `NEXT_PUBLIC_`.

Nunca pongas la clave `service_role` ni la secreta en `.env.local` ni en
variables `NEXT_PUBLIC_*`: la app solo usa la clave publicable.

## Supabase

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
el redirect a `/auth/callback` y la longitud mínima de 8. Usa la `API_URL` y
la clave publicable que imprime `supabase start` en tu `.env.local`.

El checklist del panel de Supabase para producción está en
[`security.md`](security.md#checklist-del-panel).

## Proveedores OAuth (opcional)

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

## Protección de rama (sugerencia)

En un fork propio conviene marcar como obligatorios, en **Settings →
Branches** de GitHub, los checks del CI sobre `master`: `quality (check)`,
`quality (eslint)`, `quality (prettier:check)`, `quality (test)`, `audit` y
`build`. No se automatiza desde el repo.
