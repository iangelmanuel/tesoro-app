# SPEC 59 — Lanzamiento 1.0.0: README, CI en verde y apoyo

> **Estado:** Implementado
> **Depende de:** SPEC 24, SPEC 56c, SPEC 58
> **Fecha:** 2026-11-29
> **Objetivo:** Publicar Tesoro como 1.0.0 con un README ordenado que abre con el video demo, un CI que vuelve a salir en verde en `master` y en los PR, Buy Me a Coffee en README, repo y landing, y el tag y la Release de GitHub listos.

## Por qué existe este spec

- **El CI de `master` nunca termina en verde.** En el merge del PR #90 (run `46232123365`) pasan los cuatro jobs de `quality`, pero `audit` falla en el post-step de `actions/setup-node`: `Path Validation Error: Path(s) specified in the action for caching do(es) not exist`. Desde `setup-node` v5 la caché de pnpm se activa sola cuando `package.json` trae `packageManager` (`package-manager-cache`, por defecto `true`), y `audit` no corre `pnpm install`, así que el store no existe. Como `build` depende de `audit`, queda **saltado**: el check de build nunca aparece y el commit sale en rojo. Los 8 PR de Dependabot del 2026-11-29 fallan por lo mismo.
- **Aviso de Node 20.** `pnpm/action-setup@v4.3.0` corre sobre Node 20, ya deprecado en los runners. Dependabot ya propuso `checkout` 7.0.1 (#91), `pnpm/action-setup` 6.1.1 (#92) y `setup-node` 7.1.0 (#93), y esos tres pasan.
- **El README quedó de 0.5.0.** Dice que el CI corre en `main` (es `master`), mezcla ~100 líneas de configuración de Supabase y OAuth con la presentación, no muestra la app ni enlaza la app en producción, y no tiene la sección de reconocimiento ni la de apoyo.
- El plan de la hoja de ruta (`ROADMAP.md`, SPEC 18) metía en el lanzamiento e2e, monitoreo y analítica. Aquí entra solo la publicación: lo demás va en su propio spec.

La referencia de forma es el README de `../angel-library` (cabecera centrada con medio, frase, badges y enlaces; secciones cortas; tabla de documentación; licencias; autor). La referencia del workflow es la plantilla `angel-library.vercel.app/secrets/mynext#3-configurar-github-actions` (`quality` en matriz con `fail-fast: false`, `build` con `needs`, `pnpm/action-setup` sin `version`, `"prettier:check"` entre comillas, `NEXT_PUBLIC_*` solo en `build`), con el endurecimiento de SPEC 58 encima (SHA, `.nvmrc`, `permissions`, `audit`).

## Alcance

**Entra:**

### 1. CI en verde

- `.github/workflows/ci.yml`:
  - Job `audit`: `setup-node` con `package-manager-cache: false` (no instala dependencias, no hay qué cachear). Es el arreglo del fallo.
  - Subir las tres actions por SHA, con el tag en el comentario, a las versiones de los PR #91, #92 y #93: `actions/checkout` v7.0.1, `pnpm/action-setup` v6.1.1 y `actions/setup-node` v7.1.0. Los SHA se toman de esos PR (o de `gh api repos/<owner>/<action>/git/ref/tags/<tag>`), no se escriben de memoria. Antes de fijarlos se confirma en el changelog de cada una que no cambió algo que el workflow usa: `pnpm/action-setup` sigue leyendo `packageManager` sin `with: version`, y `setup-node` sigue aceptando `node-version-file` y `cache: pnpm`.
  - `workflow_dispatch` en `on:`, para poder correrlo a mano desde la pestaña Actions.
  - Se mantiene lo de SPEC 58: `permissions: contents: read`, `concurrency`, `ubuntu-24.04`, Node desde `.nvmrc`, `--frozen-lockfile`, matriz `check` / `eslint` / `"prettier:check"` / `test` y `build` con `needs: [quality, audit]`.
- Tras el merge, los PR #91, #92 y #93 quedan obsoletos: se cierran con un comentario que apunta al PR de este spec. Los PR de Dependabot de npm abiertos (#71–#78, #94–#98) **no** se integran aquí; con el CI arreglado se reejecutan (`@dependabot rebase`) y se revisan uno por uno después.
- Badge de estado del CI en el README: `https://github.com/iangelmanuel/tesoro-app/actions/workflows/ci.yml/badge.svg?branch=master`, enlazado a `/actions/workflows/ci.yml`.

### 2. README 1.0.0

Estructura, en este orden:

1. **Cabecera centrada** (`<div align="center">`):
   - Título `Tesoro` y la frase "Finanzas personales y empresariales claras, a partir de tus propios registros".
   - **Video demo** como medio principal (ver §3).
   - Badges: CI (nuevo), versión `1.0.0`, Next.js 16, React 19, Tailwind CSS 4, TypeScript 6, Supabase y licencia MIT (los de hoy, sin versiones inventadas: se leen de `package.json`).
   - Enlaces: **Ver la app** (`https://tesoro-app-eosin.vercel.app`) • **Documentación** (`docs/arquitectura.md`) • **Instalación** (`docs/instalacion.md`) • **Changelog** • **Contribuir**.
2. **Qué es**: el párrafo actual, más corto, y la lista de funciones: gráficas, recomendaciones, score, dos espacios, importar y exportar (Excel, CSV, PDF), servidor MCP para agentes de IA. Sin el aviso `[!NOTE]` de la versión 0.5.0.
3. **Stack**: un párrafo, como hoy, sin rutas internas que ya están en `docs/`.
4. **Empezar**: requisitos (Node ≥ 26.13.0, pnpm 12.18.0, proyecto de Supabase), el bloque `git clone` → `pnpm dev`, la tabla de variables de entorno, la tabla de comandos y una línea que manda a `docs/instalacion.md` para Supabase y OAuth. La línea de CI dice `master` (hoy dice `main`) y nombra el job `audit`.
5. **Estructura**: el árbol actual, revisado contra el repo (que no nombre carpetas que ya no existen y sume `src/features/`, `supabase/tests/` y `.github/` si faltan).
6. **Documentación**: tabla como la de angel-library con `docs/instalacion.md`, `docs/arquitectura.md`, `docs/producto.md`, `docs/ui.md`, `docs/mcp.md`, `docs/seguridad.md`, `docs/rendimiento.md`, `docs/creditos-media.md`, `DESIGN.md`, `PRODUCT.md`, `CHANGELOG.md`, `CONTRIBUTING.md` y `SECURITY.md`. Solo entran los archivos que existen.
7. **Hoja de ruta**: la lista actual con lo hecho marcado, más lo que queda fuera de 1.0.0: e2e en CI, monitoreo de errores y analítica, correos, filtros unificados.
8. **Recognition**, con el título y el badge tal cual:

   ```markdown
   ## Recognition

   [![XERJ Corpus Hub contributor](https://hub.xerj.org/contributors/iangelmanuel/badge.svg)](https://hub.xerj.org/contributors/iangelmanuel)
   ```

   más una línea en español que explica que Tesoro sirvió como contribución al XERJ Corpus Hub.

9. **Apoya el proyecto**: el botón oficial de Buy Me a Coffee (imagen de `img.buymeacoffee.com` o `cdn.buymeacoffee.com`, enlazada a `https://buymeacoffee.com/iangelmanuel`) y la estrella.
10. **Licencia**: el texto actual (MIT, conservar el aviso de copyright).
11. **Autor**: el bloque actual.
12. Pie centrado: estrella y "Hecho por Angel DM".

### 3. Video demo en el README

- GitHub no reproduce un `<video>` que apunte a un archivo del repo; sí reproduce un archivo subido a GitHub (`https://github.com/user-attachments/assets/<id>`) cuando la URL va sola en su línea.
- **Paso manual del dueño:** subir `public/videos/demo.mp4` (5,8 MB, bajo el límite de 10 MB) arrastrándolo a un comentario de un issue o al editor web del README, sin publicar el comentario, y copiar la URL `user-attachments` que genera. Se pega sola en su línea dentro de la cabecera centrada.
- Mientras esa URL no exista, y como respaldo para quien lea el README fuera de GitHub, debajo va el póster `public/videos/demo-poster.webp` (ancho 880, `alt` descriptivo) enlazado a `https://tesoro-app-eosin.vercel.app/#demo`. Nada se recodifica ni se agrega a `public/videos/`.

### 4. `docs/instalacion.md`

- Nuevo. Recibe, sin cambiar el contenido, lo que hoy está en el README bajo **Supabase** (proyecto remoto, Authentication, comprobar `cron.job`, correo, stack local) y **Proveedores OAuth**, más las variables de entorno con su explicación. El README enlaza aquí.
- Sigue el estilo de `docs/` (español, títulos cortos).

### 5. Buy Me a Coffee

- **`SITE.support`** nuevo en `src/config/site.ts`: `{ buyMeACoffee: "https://buymeacoffee.com/iangelmanuel" }`. No va en `SITE.social`, porque `SITE.social` alimenta el `sameAs` del JSON-LD (`buildAuthorSchema`) y una página de donaciones no es un perfil.
- **README**: §2.9.
- **`.github/FUNDING.yml`** nuevo con `buy_me_a_coffee: iangelmanuel`. Muestra el botón **Sponsor** en la cabecera del repo.
- **Pie de la landing** (`src/components/site/site-footer.tsx`): un enlace "Invítame un café" con el icono `Coffee` de `lucide-react`, que abre `SITE.support.buyMeACoffee` en otra pestaña (`target="_blank"`, `rel="noopener noreferrer"`). Va en el grupo de enlaces del proyecto (junto a Repositorio), con el mismo estilo, foco y área táctil de los demás. Sale en las páginas públicas, que usan ese pie; el dashboard no cambia.
- La CSP no cambia: es un enlace, no carga nada de otro origen.

### 6. Versión 1.0.0

- `package.json` → `1.0.0`; `SITE.info.version` → `"1.0.0"`.
- `CHANGELOG.md`: sección `[1.0.0] — <fecha del merge>` (en inglés, Keep a Changelog) con lo de este spec (CI fix and action bumps, README rewrite, `docs/instalacion.md`, Buy Me a Coffee, recognition) y una línea que marca 1.0.0 como la primera versión estable. Los enlaces de comparación del pie, si el archivo los tiene, suman `1.0.0`.
- `SECURITY.md`: la tabla soporta `1.0.x` y no soporta `< 1.0`; "Versión actual" pasa a 1.0.0.
- `CLAUDE.md`: "Estado: **v1.0.0**".
- `ROADMAP.md`: SPEC 18 apunta a este spec para la publicación y deja e2e, monitoreo y analítica como pendientes.
- `docs/producto.md`, si nombra la versión.

### 7. Release en GitHub

El dueño la ejecuta tras el merge (el agente no hace commits ni push). El spec deja listos, en la descripción del PR:

- Las notas en inglés, sacadas de `[1.0.0]` del CHANGELOG, más el resumen de lo que trae la app (de 0.1 a 1.0).
- Los comandos:

  ```bash
  git checkout master && git pull
  git tag -a v1.0.0 -m "Tesoro 1.0.0"
  git push origin v1.0.0
  gh release create v1.0.0 --title "Tesoro 1.0.0" --notes-file <notas.md> --latest
  ```

- Revisar que la descripción, los topics y la homepage del repo sigan vigentes (hoy lo están: homepage `https://tesoro-app-eosin.vercel.app`).

### 8. Documentación del repo en inglés

Ampliación pedida por el dueño durante la implementación. Tesoro pasa a ser un repo en inglés: la documentación, las guías para agentes y los datos del proyecto van en inglés. Lo que ve el usuario en la app (UI, páginas legales, textos de `SITE`, `help.ts`, etc.) sigue en español (`es-CO`) hasta que llegue i18n en un spec propio.

- **Se traducen a inglés**, sin cambiar el contenido técnico (rutas, comandos, nombres de código, tablas y cifras se conservan):
  - `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `ROADMAP.md` (git-ignorado: se traduce en local y no llega al repo; `docs/product.md` deja de enlazarlo).
  - `CLAUDE.md`, `PRODUCT.md`, `DESIGN.md` (`AGENTS.md` ya está en inglés).
  - Todo `docs/`.
  - Plantillas de `.github/`: `PULL_REQUEST_TEMPLATE.md` e `ISSUE_TEMPLATE/*`.
  - Los comentarios de `.github/workflows/ci.yml`.
- **Se renombran los archivos de `docs/`** a inglés, con `git mv` para conservar el historial:

  | Antes                       | Después                 |
  | --------------------------- | ----------------------- |
  | `docs/arquitectura.md`      | `docs/architecture.md`  |
  | `docs/creditos-media.md`    | `docs/media-credits.md` |
  | `docs/instalacion.md`       | `docs/installation.md`  |
  | `docs/producto.md`          | `docs/product.md`       |
  | `docs/rendimiento.md`       | `docs/performance.md`   |
  | `docs/seguridad.md`         | `docs/security.md`      |
  | `docs/mcp.md`, `docs/ui.md` | sin cambio              |

- **Enlaces:** toda referencia a un archivo o ancla renombrados se actualiza en el repo vivo: documentos, `CLAUDE.md`, `eslint.config.mjs`, comentarios y tests en `src/`. Las anclas (`docs/ui.md#carga-diferida-spec-56b`, etc.) cambian con los títulos traducidos y se actualizan igual. **No** se tocan las migraciones ya aplicadas (`supabase/migrations/`), los specs viejos ni las entradas viejas del `CHANGELOG.md`: son historial, y sus enlaces pueden quedar apuntando al nombre anterior.
- **Regla de idioma nueva en `CLAUDE.md` (Convenciones → Idioma):**
  - Inglés: documentación del repo, `CLAUDE.md`, specs nuevos (de SPEC 61 en adelante), `CHANGELOG.md`, commits, PR, issues y comentarios de código.
  - Español (`es-CO`, moneda COP): la UI y todo texto que ve el usuario, hasta i18n.
  - Los comentarios de código en español se traducen cuando se toca el archivo; este spec no barre el código.
  - Los specs 01–60 quedan en español como historial.
- El README 1.0.0 de §2 se traduce entero, con la misma estructura y orden. `## Recognition` ya estaba en inglés; la línea que lo explica pasa a inglés. Los textos visibles del pie ("Invítame un café") siguen en español porque son UI.

**Fuera de alcance (para specs futuros):**

- e2e en CI (Playwright), monitoreo de errores y analítica (resto del SPEC 18 de `ROADMAP.md`).
- Integrar los PR de Dependabot de npm.
- Dominio propio, cambios en Vercel o en Supabase de producción.
- Recodificar o regrabar videos; un GIF del demo.
- Enlace de apoyo dentro del dashboard o en el JSON-LD.
- Reglas de protección de rama (checks obligatorios): se configuran en GitHub, se anotan como sugerencia en `docs/instalacion.md` o en `CONTRIBUTING.md`, no se automatizan.
- i18n de la app (UI en varios idiomas).
- Traducir los specs 01–60 o barrer los comentarios de código en español.

## Modelo de datos

Este spec no agrega tablas ni migraciones. Solo una clave de configuración:

```ts
// src/config/site.ts
export const SITE = {
  // …
  // Apoyo al proyecto (README, FUNDING.yml y pie de la landing). No va en
  // `social`: ese objeto alimenta el `sameAs` del JSON-LD
  support: {
    buyMeACoffee: "https://buymeacoffee.com/iangelmanuel"
  }
  // …
} as const
```

```yaml
# .github/FUNDING.yml
buy_me_a_coffee: iangelmanuel
```

## Plan de implementación

1. **CI.** `package-manager-cache: false` en `audit`, subir las tres actions por SHA (verificando los SHA y los changelogs) y `workflow_dispatch`. Abrir el PR temprano para ver el run: los seis jobs (`quality` ×4, `audit`, `build`) en verde y sin avisos de Node 20.
2. **`docs/instalacion.md`.** Mover Supabase, OAuth y variables desde el README.
3. **README.** Reescribir con la estructura de §2, el póster de respaldo de §3, el badge de CI, Recognition y Apoyo.
4. **Buy Me a Coffee.** `SITE.support`, `.github/FUNDING.yml` y el enlace del pie.
5. **Versión 1.0.0.** `package.json`, `SITE.info.version`, `CHANGELOG.md`, `SECURITY.md`, `CLAUDE.md`, `ROADMAP.md` y `docs/producto.md` si aplica.
6. **Verificar.** `pnpm check`, `pnpm eslint`, `pnpm prettier:check`, `pnpm test` y `pnpm build` en local; revisar el pie en `pnpm build && pnpm start` en claro, en escritorio y en móvil; revisar el README renderizado en la rama del PR en GitHub (imágenes, badges y enlaces).
7. **Paso manual del dueño:** subir `demo.mp4` a GitHub y pegar la URL `user-attachments` en el README (§3), en el mismo PR antes del merge.
8. **Tras el merge (dueño):** confirmar el CI verde en `master`, cerrar #91–#93, pedir `@dependabot rebase` en los PR de npm, crear el tag y la Release (§7).

**Ampliación §8 (documentación en inglés), antes del merge:**

9. **Renombrar `docs/`** con `git mv` según la tabla de §8 y actualizar todas las referencias del repo vivo (documentos, `CLAUDE.md`, `eslint.config.mjs`, `src/`). Sin traducir todavía: así el diff del renombre queda aparte.
10. **Traducir la cara pública:** `README.md`, `CONTRIBUTING.md`, `SECURITY.md` y las plantillas de `.github/` (más los comentarios de `ci.yml`).
11. **Traducir las guías para agentes y de diseño:** `CLAUDE.md` (con la regla de idioma nueva), `PRODUCT.md` y `DESIGN.md`.
12. **Traducir `docs/`:** `installation`, `architecture`, `security`, `mcp`, `media-credits`, `ui`, `performance` y `product` (el más largo, al final). Al cambiar los títulos, actualizar las anclas que se usan desde otros archivos. Luego `ROADMAP.md`.
13. **Verificar de nuevo:** los comandos del paso 6, y además que no quede ningún enlace a un archivo de `docs/` renombrado ni un ancla rota en el repo vivo.

## Criterios de aceptación

- [ ] El run de CI del PR y el de `master` tras el merge terminan en verde con los seis jobs: `quality (check)`, `quality (eslint)`, `quality (prettier:check)`, `quality (test)`, `audit` y `build` (ninguno saltado). _(Pendiente: se confirma en el run del PR y en `master` tras el merge.)_
- [ ] El log de `audit` no tiene `Path Validation Error` y ningún job muestra el aviso de Node 20 deprecado. _(Pendiente: se confirma en el log del run del PR. Las tres actions corren en `node24` según su `action.yml`.)_
- [x] Las tres actions van fijadas por SHA de 40 caracteres con su tag en el comentario: `actions/checkout` v7.0.1, `pnpm/action-setup` v6.1.1 y `actions/setup-node` v7.1.0. _(SHA tomados de los PR #91–#93 y comprobados contra los tags; el de `pnpm/action-setup` es el commit del tag anotado.)_
- [x] El workflow se puede correr a mano desde Actions (`workflow_dispatch`).
- [ ] El README en GitHub abre con el video demo reproducible inline y, debajo, el póster enlazado a `/#demo`. _(Pendiente: paso manual del dueño, pegar la URL `user-attachments` en el comentario de la cabecera. El póster enlazado a `/#demo` ya está.)_
- [ ] El README tiene, en este orden, las secciones de §2, el badge de CI en verde y el badge de versión en `1.0.0`. _(Secciones y badge de versión listos; el badge de CI sale en verde cuando corra el workflow.)_
- [x] La sección `## Recognition` contiene exactamente el badge de XERJ Corpus Hub dado, y la imagen carga.
- [x] El botón de Buy Me a Coffee del README carga y abre `https://buymeacoffee.com/iangelmanuel`.
- [x] El README no dice `main` ni `0.5.0`, y todo enlace relativo apunta a un archivo que existe.
- [x] `docs/instalacion.md` existe y contiene todo lo de Supabase, OAuth y variables que salió del README.
- [ ] El repo muestra el botón **Sponsor** con Buy Me a Coffee (`.github/FUNDING.yml`). _(Pendiente: GitHub lee `FUNDING.yml` de la rama por defecto; aparece tras el merge.)_
- [x] El pie de la landing, de los legales y de `/mcp` muestra "Invítame un café", que abre `SITE.support.buyMeACoffee` en otra pestaña, con foco visible y 44 px de área táctil, sin violaciones de CSP en la consola. _(Revisado con `pnpm start` y Playwright en escritorio y móvil, tema claro.)_
- [x] El `sameAs` del JSON-LD no incluye Buy Me a Coffee.
- [x] `package.json` y `SITE.info.version` dicen `1.0.0`; `CHANGELOG.md` tiene `[1.0.0]`; `SECURITY.md` soporta `1.0.x`; `CLAUDE.md` dice v1.0.0.
- [x] `pnpm check`, `pnpm eslint`, `pnpm prettier:check`, `pnpm test` y `pnpm build` pasan en local. _(719 tests; los avisos de eslint son de `scripts/demo/`, git-ignorado.)_
- [x] La descripción del PR trae las notas de la Release en inglés y los comandos del tag y de `gh release create`.

**Ampliación §8:**

- [x] `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `ROADMAP.md`, `CLAUDE.md`, `PRODUCT.md`, `DESIGN.md`, todo `docs/` y las plantillas de `.github/` están en inglés, sin perder contenido técnico. _(`ROADMAP.md` traducido en local: está git-ignorado.)_
- [x] Los archivos de `docs/` tienen los nombres en inglés de la tabla de §8, renombrados con `git mv`.
- [x] En el repo vivo (fuera de `specs/` 01–60, `supabase/migrations/` y las entradas viejas del `CHANGELOG.md`) no queda ningún enlace a un nombre viejo de `docs/` ni a un ancla que ya no existe. _(Verificado con un script de anclas sobre todos los `.md` vivos.)_
- [x] `CLAUDE.md` trae la regla de idioma de §8: repo en inglés, UI en español hasta i18n.
- [x] La UI no cambia: los textos visibles siguen en español. _(En `src/` solo cambiaron comentarios.)_
- [x] `pnpm check`, `pnpm eslint`, `pnpm prettier:check`, `pnpm test` y `pnpm build` pasan tras la traducción. _(719 tests.)_

## Decisiones

- **Sí:** `package-manager-cache: false` en `audit` en vez de instalar dependencias ahí. `pnpm audit` solo lee el lockfile; instalar sería un minuto más por run para nada.
- **Sí:** subir las actions en este spec y no esperar a los PR de Dependabot. El aviso de Node 20 es parte de "que el CI salga bien", y los tres PR ya pasaron en verde.
- **No:** integrar los PR de npm de Dependabot en 1.0.0. Cada subida trae su riesgo y su prueba; se revisan después con el CI ya sano.
- **Sí:** conservar `.nvmrc`, SHA y `ubuntu-24.04` aunque la plantilla de angel-library use `node-version: 22`, tags y `ubuntu-latest`. Son decisiones de SPEC 58 (versión exacta, cadena de suministro) y el proyecto pide Node ≥ 26.13.
- **Sí:** el video subido a GitHub (`user-attachments`) con el póster de respaldo. Es la única forma de que GitHub lo reproduzca inline sin recodificar ni meter otro archivo pesado al repo. **No:** GIF (pesa más y se ve peor).
- **Sí:** mover la configuración de Supabase y OAuth a `docs/instalacion.md`. El README presenta el proyecto; el paso a paso vive en `docs/`, como en angel-library.
- **Sí:** `SITE.support` aparte de `SITE.social`, para que una página de donaciones no entre en el `sameAs` del JSON-LD.
- **Sí:** Buy Me a Coffee en README, `FUNDING.yml` y el pie público; **no** en el dashboard.
- **Sí:** el título `## Recognition` en inglés tal como lo dio el dueño, aunque el resto del README vaya en español.
- **No:** e2e, monitoreo y analítica en este spec. Necesitan Supabase en CI y decisiones de herramienta; van en su propio spec.
- **Sí:** el tag y la Release los ejecuta el dueño; el spec deja las notas y los comandos.
- **Sí:** documentación del repo en inglés dentro de este spec (§8), para que 1.0.0 salga ya como un repo en inglés. Decidido por el dueño durante la implementación.
- **No:** traducir los specs 01–60. Son historial; desde SPEC 61 se escriben en inglés.
- **Sí:** renombrar los archivos de `docs/` a inglés, con `git mv` y actualizando enlaces.
- **No:** barrer los comentarios de código en este spec. La regla es hacia adelante: se traducen al tocar cada archivo.
- **No:** editar migraciones ya aplicadas para corregir rutas de `docs/` en sus comentarios. Son historial versionado.

## Riesgos

| Riesgo                                                                             | Mitigación                                                                                                     |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Una versión mayor de una action cambia un input que el workflow usa                | Leer el changelog de cada una antes de fijarla; el run del PR lo confirma antes del merge.                     |
| `pnpm/action-setup` v6 deja de leer `packageManager` o choca con su versión        | Comprobar en el log del run que instala `pnpm@12.18.0`; si no, fijar `version` solo ahí y anotarlo.            |
| La URL `user-attachments` no se llega a pegar antes del merge                      | El póster enlazado a `/#demo` cubre el hueco; se pega en un PR pequeño después.                                |
| Un badge externo (XERJ, Buy Me a Coffee, shields) deja de cargar                   | Cada imagen lleva `alt` y enlace; el texto de la sección se entiende sin ella.                                 |
| Mover el setup a `docs/instalacion.md` deja enlaces viejos (`README.md#supabase`)  | Buscar `#supabase`, `#proveedores-oauth` y `#empezar` en el repo (`CONTRIBUTING.md`, `docs/`) y actualizarlos. |
| Los PR de npm siguen en rojo tras el arreglo porque su rama trae el workflow viejo | `@dependabot rebase` en cada uno para que tomen el `ci.yml` nuevo.                                             |
| Renombrar `docs/` o traducir títulos rompe enlaces y anclas                        | Renombre en un paso propio (9) con búsqueda de referencias; al final, búsqueda de nombres viejos y de anclas.  |
| La traducción pierde o cambia un dato técnico (ruta, comando, cifra, regla)        | Traducir sin resumir; conservar bloques de código, tablas y nombres; revisar el diff por archivo.              |
| Un texto de UI se traduce por error                                                | Solo se tocan archivos de documentación y comentarios; `pnpm test` y el build confirman que la UI no cambió.   |

## Lo que **no** entra en este spec

- e2e en CI, monitoreo de errores y analítica.
- Subidas de dependencias de npm.
- Dominio propio y cambios en Vercel o en Supabase de producción.
- Recodificar videos o generar un GIF.
- Apoyo dentro del dashboard o en el JSON-LD.
- Automatizar la protección de rama.

Cada uno, si llega, va en su propio spec.
