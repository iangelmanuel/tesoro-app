---
name: Tesoro
description: Tus finanzas, claras desde el primer registro.
colors:
  brand: "oklch(69.6% 0.17 162.48)"
  accent-personal: "oklch(50.8% 0.118 165.612)"
  accent-personal-bright: "oklch(72% 0.15 162.5)"
  accent-business: "oklch(55.3% 0.195 38.402)"
  accent-business-bright: "oklch(74% 0.17 48)"
  workspace-personal: "{colors.accent-personal}"
  workspace-business: "{colors.accent-business}"
  hero-accent: "oklch(0.845 0.143 164.978)"
  accent-neutral-dark: "oklch(0.985 0 0)"
  accent-neutral-light: "oklch(0.21 0.016 265)"
  on-accent: "oklch(0.99 0 0)"
  night-background: "oklch(0.125 0.003 264)"
  night-surface: "oklch(0.215 0.005 264)"
  night-surface-secondary: "oklch(0.255 0.005 264)"
  night-overlay: "oklch(0.265 0.005 264)"
  night-default: "oklch(0.29 0.005 264)"
  night-field: "oklch(0.32 0.005 264)"
  night-foreground: "oklch(0.985 0 0)"
  night-muted: "oklch(0.72 0.012 264)"
  day-background: "oklch(0.962 0.004 264)"
  site-background-day: "oklch(1 0 0)"
  site-surface-day: "oklch(0.975 0.003 264)"
  day-surface: "oklch(1 0 0)"
  day-surface-secondary: "oklch(0.967 0.004 264)"
  day-default: "oklch(0.93 0.006 264)"
  day-field: "oklch(0.952 0.006 264)"
  day-foreground: "oklch(0.21 0.016 265)"
  day-muted: "oklch(0.5 0.02 262)"
  income-day: "oklch(50% 0.12 163)"
  income-night: "oklch(60% 0.15 170)"
  expense-day: "oklch(55% 0.23 25)"
  expense-night: "oklch(66% 0.23 25)"
  balance-day: "oklch(43% 0.16 255)"
  balance-night: "oklch(67% 0.16 255)"
  success-day: "oklch(52.7% 0.154 150.069)"
  success-night: "oklch(79.2% 0.209 151.711)"
  warning-day: "oklch(55.5% 0.163 48.998)"
  warning-night: "oklch(82.8% 0.189 84.429)"
  danger-day: "oklch(54% 0.235 27.4)"
  danger-night: "oklch(70.4% 0.191 22.216)"
  danger-button-night: "oklch(57.7% 0.245 27.325)"
typography:
  display:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "4.5rem"
    fontWeight: 600
    lineHeight: 0.95
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.11
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.025em"
  body-lead:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.56
  body:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.43
  figure:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontWeight: 600
    fontFeature: "tnum"
rounded:
  chart-bar: "4px"
  field: "20px"
  card: "24px"
  pill: "9999px"
spacing:
  gutter-sm: "16px"
  gutter: "24px"
  card: "20px"
  card-lg: "32px"
  stack: "24px"
  section-sm: "80px"
  section: "96px"
  touch: "44px"
components:
  button-primary-personal:
    backgroundColor: "{colors.accent-personal}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.pill}"
  button-primary-business:
    backgroundColor: "{colors.accent-business}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.pill}"
  button-primary-public-night:
    backgroundColor: "{colors.accent-neutral-dark}"
    textColor: "{colors.night-background}"
    rounded: "{rounded.pill}"
  button-danger-night:
    backgroundColor: "{colors.danger-button-night}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.pill}"
  card-night:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.night-foreground}"
    rounded: "{rounded.card}"
    padding: "{spacing.card}"
  card-day:
    backgroundColor: "{colors.day-surface}"
    textColor: "{colors.day-foreground}"
    rounded: "{rounded.card}"
    padding: "{spacing.card}"
  field-night:
    backgroundColor: "{colors.night-field}"
    textColor: "{colors.night-foreground}"
    rounded: "{rounded.field}"
  field-day:
    backgroundColor: "{colors.day-field}"
    textColor: "{colors.day-foreground}"
    rounded: "{rounded.field}"
  chip-neutral-night:
    backgroundColor: "{colors.night-default}"
    textColor: "{colors.night-muted}"
    rounded: "{rounded.pill}"
    typography: "{typography.label}"
  tour-tab-selected-night:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.night-foreground}"
    rounded: "{rounded.card}"
    padding: "16px 20px"
---

# Design System: Tesoro

## Overview

**Creative North Star: "The chest in order" ("El cofre en orden")**

Tesoro looks like what it promises: loose records that, one by one, fall into order. It is a dark-by-default system on a near-black base, where the figures are the protagonists and everything else steps back. Surfaces carry no border; they're separated by the contrast between background and card and by a very restrained elevation (a diffuse shadow in light, a 1 px top highlight in dark). Density is medium: few metrics, well explained, with air between blocks.

Color is scarce and means something. Outside the workspaces the primary is neutral; inside, a single accent per workspace (emerald in Personal, orange in Empresa) that changes by route and never through props. Income, expenses and balance have their own tokens that work both as text and as chart series. The landing carries the same world at a larger scale, always light and on pure white: it opens with an ambient video (hands, banknotes, a notebook, a small business) in light brand green that blends into the page's white, with the large, tight headline in Atkinson Hyperlegible Next on top; further down, real videos of the app in light frames. The theme switcher only exists in the dashboard.

Motion arrives slowly and without bounce. A single curve (expo.out) governs the landing; the dashboard moves little and fast. Everything respects `prefers-reduced-motion`.

**Key Characteristics:**

- Dark by default, light available, with the same language in both themes.
- Borderless cards, large radii (24 px) and pill controls.
- A single accent per workspace; the rest is hue-264 neutral.
- Color by meaning: money and states from tokens, never from Tailwind's raw palette.
- Atkinson Hyperlegible Next everywhere (also in the PDFs), with tabular figures.
- Short motion in the app, 0.7 s reveals on the landing, a single curve.

## Colors

Cool single-hue neutrals (264), one primary per workspace and a semantic family for money and states; every text/background pair passes AA in light and dark.

### Primary

- **Personal emerald** (`accent-personal`, emerald-700): fill of primary buttons, the active tab and the Personal workspace's accents, with white text (5.22:1). It's the 700 shade on purpose: the first one that passes AA with white.
- **Bright emerald** (`accent-personal-bright`): dark mode only, for the focus ring and the accent's soft text, because the 700 doesn't contrast with the near-black background.
- **Empresa orange** (`accent-business`, orange-700) and **bright orange** (`accent-business-bright`): the same roles in the Empresa workspace.
- **Workspace color outside the dashboard** (`--workspace-personal`, `--workspace-business`): the 700 in light and the bright one in dark, as a graphic mark (≥ 3:1). Only for the landing, where Personal and Empresa are shown side by side and `--accent` doesn't work.
- **Neutral primary** (`accent-neutral-dark` / `accent-neutral-light`): the primary outside the workspaces (landing, auth, account). In dark it's near white with dark text; in light, near black with light text.

### Secondary

- **Brand emerald** (`brand`, emerald-500): the mark's color. It doesn't change with the theme or the workspace. As small text it's used mixed with the foreground (`text-brand` utility, 5.06:1 in light, 11.74:1 in dark), never pure.

### Tertiary

- **Income green, expense red and balance blue** (`income-*`, `expense-*`, `balance-*`): text ≥ 4.5:1 on surface and background, and chart series in that fixed order. On the landing, `--income` is also the accent green: the promises' bullets, link underlines, the workspaces' checks and the seven shades of the score's factor bar.
- **States** (`success-*`, `warning-*`, `danger-*`): green-700/amber-700/red in light and their 400s in dark, for chips, bars and errors. The danger button in dark uses its own fill (`danger-button-night`, red-600) with white text; `--danger` stays at red-400 for text.
- **Categories and neutral series** (`--category-*`, `--chart-1…5` in `globals.css`): 12 colors the user picks per category (500–600 shade in light, 400 in dark, ≥ 3:1) and a stepped slate series for charts without meaning.

### Neutral

- **Deep night** (`night-background`, ≈ `#07080a`): page background in dark.
- **Graphite card** (`night-surface`, ≈ `#16171a`), **mid graphite** (`night-surface-secondary`) and **overlay** (`night-overlay`): cards, inner levels and dialogs/menus, stepped so each level reads without a border.
- **Control gray** (`night-default`) and **field fill** (`night-field`): the aside's active item, neutral chips and row hover; fields are lighter than the card and the modal.
- **Text** (`night-foreground`) and **muted text** (`night-muted`, 7.06:1 on the card).
- **Gray paper** (`day-background`, `#f1f2f5`), **white card** (`day-surface`), and their `day-*` equivalents: the same structure in light, in the dashboard and auth.
- **Site white** (`site-background-day`, `#FFFFFF`) and **site card** (`site-surface-day`): the public pages in light (`data-surface="site"`). The card drops to a very soft gray to keep separating from the white, without border and with the same shadow.
- **Hero shade** (`hero-shade`): near-black green (`oklch(0.16 0.012 165)`), 55 % → 0 in the top 18 % and 92 % → 0 from the bottom up to 72 %. **Hero green** (`hero-accent`, emerald-300): the second half of the slogan on that shade.

### Named Rules

**The One Accent Rule.** Each screen has a single primary, and the route decides it: `WorkspaceThemeRoot` sets `data-workspace` and `globals.css` applies it with `:has()`. A workspace color is never passed through props nor written in a component.

**The White Text Rule.** Every colored button carries white text on a 700 shade (or red-600 for dark danger). If a new fill doesn't reach 4.5:1 with white, the fill gets darker; the text doesn't change.

**The Meaning Rule.** Income, expenses, balance and states come from their tokens (`tone.ts` for chips, bars and figures). Tailwind's raw palette (`emerald-*`, `amber-*`, `rose-*`…) is not used for interface color. An increase in expenses is painted as bad even though the number goes up.

## Typography

**Display Font:** Atkinson Hyperlegible Next (local, `--font-sans`, with `ui-sans-serif, system-ui`)
**Body Font:** Atkinson Hyperlegible Next (local, `--font-sans`, with `ui-sans-serif, system-ui`)

**Character:** A single family, weight 600 and tight tracking in titles, regular and muted in supporting text. Hierarchy comes from size and color, not from a second typeface.

### Hierarchy

- **Display** (600, `text-balance`): the hero H1 (3rem → 3.75rem → 4.5rem, line height 0.95, tracking −0.035em) and the landing's closing title (2.25rem → 3.75rem, line height 1, tracking −0.025em), which repeat the slogan.
- **Headline** (600, 1.875rem → 2.25rem, tracking −0.025em): each landing section's `<h2>` (`SectionHeading`), at most 42 rem wide, with `text-balance`.
- **Title** (600, 1.25rem): card titles on the landing; in the dashboard, the header's single `<h1>` and `CardHeading`'s `<h2>`s.
- **Body lead** (400, 1.125rem, muted): the hero subhead and section descriptions, with `text-pretty`, at most ~36 rem.
- **Body** (400, 1rem): running text.
- **Label** (500, 0.875rem): labels, chips, tabs, factor names. No sustained uppercase or open tracking.
- **Figure** (600, `tabular-nums`): amounts, KPIs, tables, axes and percentages; dates and percentages carry a non-breaking space so they don't split.

### Named Rules

**The Lone Title Rule.** A title stands on its own without a label above it: no eyebrow, no kicker, no small caps over the `<h2>`. A single `<h1>` per screen; in the dashboard the header sets it.

**The Still Figure Rule.** Every number that gets compared carries `tabular-nums`. Balances and totals go through `<Amount />` so they can be hidden.

## Layout

On the landing, each section is a full-width band with a centered 72 rem container (`max-w-6xl`), 16 px margins (24 px from 640 px) and 80 px vertical padding (96 px from 640 px); the closing goes up to 96/128 px. The hero takes the whole first screen, with the text at the bottom left (max. 56 rem) and the video behind it, blended into the white. Sections with supporting content use a two-column grid from 1024 px (score `26rem / 1fr`, with the card sticky on scroll; feature tour `21rem / 1fr`; workspaces `1fr / 1fr`) and stack on mobile. The only tinted band is the workspaces one (`--highlight` at 40 %); the rest sits on the background. The inner rhythm relies on 24 and 40 px steps between blocks.

In the dashboard, the aside on the left and the header with the single title and the quick actions. Below 768 px the aside becomes a Drawer, the bottom bar appears with [+] in the center plus the quick actions sheet, and every control measures 44 px or more (56 px for the sheet's actions). Tables scroll horizontally inside `ScrollTable` instead of turning into cards.

**Scrollbar.** Thin across the whole project, without a track, in the hue-264 neutral gray (`--scrollbar`, which lightens or darkens with the theme, and `--scrollbar-hover`).

**The Thumb Rule.** Below 768 px no touch control measures less than 44 × 44 px.

## Elevation & Depth

A hybrid and very restrained system: depth comes first from the tonal step between background, card and overlay, and then from a two-level shadow whose nature changes with the theme. In light it's a shadow tinted with the foreground (never pure black), a thin contact one and a diffuse ambient one. In dark it's a 1 px top highlight, the light falling on the top edge, plus a deep shadow. There is no stroke around any surface.

### Shadow Vocabulary

- **Card** (`--surface-shadow`; light `0 1px 2px 0 oklch(0.21 0.016 265 / 0.05), 0 6px 20px -4px oklch(0.21 0.016 265 / 0.07)`; dark `inset 0 1px 0 0 oklch(1 0 0 / 0.055), 0 8px 24px -10px oklch(0 0 0 / 0.5)`): every surface on the background, including lists, grid items, notes, the tour's active tab and landing cards.
- **Overlay** (`--overlay-shadow`; light `0 2px 6px 0 … / 0.06, 0 18px 44px -10px … / 0.16`; dark `inset 0 1px 0 0 oklch(1 0 0 / 0.08), 0 18px 44px -10px oklch(0 0 0 / 0.7)`): menus, dialogs, popovers, tooltips and the drag overlay.

### Named Rules

**The One Level Rule.** Each stack of cards carries a single shadow: what's nested inside a card is separated by tone (`--secondary`, `--highlight`, `--subtle`), not by another shadow.

**The No Halo Rule.** Light isn't painted with gradients: no radial glows, spotlights or color blobs behind the content.

## Shapes

Broad, friendly shapes, without hard edges. Cards and panels use a large radius (24 px), as do the video frame and the tour's active tab. Buttons, tabs, selects, filters, chips and the score's factor bar are pills (9999 px). Form fields go at 20 px, which at their 36–40 px height reads as a pill. Chart bars round only their top edge (4 px). Dots (bullets, legends, factors) are 6–10 px circles. The mark, a chest on a rounded square, is the only recurring silhouette.

## Components

### Buttons

Solid and round; color only appears on the primary one.

- **Shape:** pill (9999 px), `Button` / `buttonVariants` from `src/components/ui/button.tsx` (shadcn on Base UI), with `onClick` and `disabled`.
- **Primary:** filled with the route's primary and white text inside a workspace; neutral (light on dark) on the landing. On the landing it comes in size `lg` and with an arrow.
- **Hover / Focus:** darker on hover (`--primary` mixed with 12 % black), never lighter; focus ring with `--ring` (`--accent-bright` in dark). On the landing, CTAs lift 2 px on hover and compress to 97 % on press (420/30 spring).
- **Secondary:** `outline` only for the hero's secondary action ("Ver la demo"). In dashboard toolbars, `ghost` with a surface fill (`CONTROL_BUTTON`), never `outline`.
- **Danger:** in dark, red-600 with white text; destructive actions go at the end of menus.
- **Text links:** tertiary actions (open source, "Ya tengo cuenta") are links with a 2 px underline in `--income` at 40 % that fills in on hover, 44 px tall, so they don't compete with the CTA.

### Chips

- **Style:** borderless pill, 0.875rem. States from `TONE_BADGE_CLASSES` (`*-soft` with its `*-soft-foreground`, ≥ 6.3:1); `info` uses `--balance` at 15 %; neutral in `--highlight` with muted text.
- **State:** the active filter goes in `accent-soft`; inactive ones, in the surface gray.

### Cards / Containers

- **Corner Style:** 24 px.
- **Background:** `--card` on `--background`; inside, `--secondary` and `--highlight` levels.
- **Shadow Strategy:** `--surface-shadow`, a single level (see Elevation & Depth).
- **Border:** none. Never `rounded-xl border` or `border-dashed`; lists use `--border` dividers at 70 % between rows.
- **Internal Padding:** 20 px on grid items and list rows (16 × 20 px), 24–32 px on landing cards.
- **Our own pieces:** `StatCard` (KPI), `CardHeading`, `EmptyState` / `CardEmpty`, each component's `…Skeleton` and the classes in `surface.ts`.

### Inputs / Fields

- **Style:** soft fill without stroke (`--field-background`; transparent `--field-border`), 20 px radius. In dark the field is lighter than the card and the modal.
- **Focus:** focus ring; the fill doesn't change.
- **Error / Disabled:** `FieldError` inside the field, text in `--destructive`; server validation (Zod), announced with `aria-invalid` + `aria-describedby`.

### Navigation

- **Public header:** a single line, without pills or dividers: logo, navigation as muted text, GitHub with stars, "Iniciar sesión" as text and a compact "Crear cuenta" (36 px). No theme switcher: public pages are always light. Sticky: transparent and white while over the hero video (`.on-media`) and, on scroll, the page background at 70–80 % with blur and a 1 px `--border` line as a shadow (not a border, so it doesn't add height), in 300 ms.
- **Dashboard aside:** logo, Personal / Empresa tabs, navigation with the active item in `--highlight`; at the bottom only the account menu. On mobile, a Drawer plus a bottom bar with 4 destinations and [+].
- **Account menu:** header with avatar → Cuenta → Ayuda (↗, GitHub issues) → Tema → Cerrar sesión. The theme is a Claro / Oscuro pill inside the same menu (single selection, doesn't close the menu, navigable with arrow keys); the active option sits on a surface with shadow.

### Month switcher

A single `‹ month ›` pill (`MonthSwitcher`) across the whole dashboard: 44 px tall, 44 px arrows on phones and 40 px on desktop, the month as text with `aria-live`. On the page it sits on `--card`; inside a card, one level up (`--secondary`) so it doesn't get lost, to the right of the heading and full width under the title on phones.

### Detail panels

`DetailSheet`: on the right on desktop and at the bottom with a handle on phones, same width everywhere. Header with name, status (`tone.ts` chip) and the key figure (1.5rem, tabular). Body in a fixed order: summary (figures on `--secondary`) → the current action at full width → history → details → edit, pause and delete after a divider. Section titles are `label` (0.875rem, 500), without uppercase.

### Feature tour (landing)

A vertical list of tabs on the left and a large clip on the right, instead of a grid of identical cards. The active tab becomes a card (surface, 24 px, card shadow) and unfolds its description; inactive ones are just muted text. Navigable with arrow keys, Home and End.

### Video frame (landing)

The demo video and the clips live in a 16:9 frame with a 24 px radius that is light in both themes, because the videos bring their own light desktop. Player buttons are translucent white circles with blur. The demo never autoplays (`preload="none"`); clips play muted only while on screen and stay on the poster with reduced motion or data saver. The videos are in `public/videos/`, rendered with Hyperframes.

### Score (landing)

Two ideas and nothing more. On the left, the figure: a sample score at 6 rem, tabular, a muted "/ 100" and its band in a `tone.ts` chip next to "Datos de ejemplo", without a card. On the right, what it's made of: a 12 px pill bar that adds up to 100, split into seven segments of `--income` (more intense the more it weighs, from 100 to 50 %) revealed on scroll, and below it the seven factors in two columns, each with its dot in the same shade and its weight. No factor descriptions or band ranges: that detail lives in the dashboard, next to the real score.

### Workspaces (landing)

Personal and Empresa side by side, each with a dot in its real color and, below, a static replica of its aside (real groups and icons, "Resumen" active in its color at 14 %). No checks or chips.

### Hero (landing)

The whole first screen (`100svh`, minimum 38 rem), from y = 0 and behind the header. It's the landing's only dark photo: the rest stays light. From bottom to top: the poster (first frame; it's the LCP and the only thing visible with reduced motion, data saver or no JS), the 15 s looping ambient video (free stock footage in natural color, without wash, tint or vignette; no text, logo or faces; vertical crop on mobile), which settles in from 1.06 to 1 over 2.4 s, and the `hero-shade`: dark only, never white (a short band at the top for the header and a near-black green gradient rising from the bottom to a little past the middle). On top, the text in white resting at the bottom left: the slogan up to 4.5 rem with −0.035em tracking and 0.95 line height, its second half in emerald-300 (`hero-accent`); the subhead at 1.25 rem; "Crear cuenta" in white with ink text and "Ver la demo" with a white border; the promises over a translucent white line. The `.on-media` class swaps the tokens (text, primary, border, hover, focus) inside the section, and the header takes it while it's over the video (CSS with `:has`, so it's already right in the HTML). Nothing in the hero depends on JS for its size.

### Footer

Four columns: brand, Legal, Proyecto and Redes. External links (project and social) share one style: muted text, visible focus ring and 44 px per row on phones. Social links carry their 16 px brand icon (Simple Icons, `currentColor`) next to the visible name, and "Invítame un café" (SPEC 59) carries `lucide-react`'s `Coffee` icon.

### Motion

- **Landing:** a single curve, expo.out `cubic-bezier(0.16, 1, 0.3, 1)`. Reveal on entering the screen: 0.7 s from 24 px below and opacity 0; lists staggered every 80 ms; once per element. Reveals are CSS with a single `IntersectionObserver` (`data-reveal`, `data-pending`); what's visible on load is never hidden. Motion (strict `LazyMotion`, `MotionConfig reducedMotion="user"`) is kept only for the player and the feature tour. The hero video is ambience, not interface animation: it pauses off screen. With reduced motion or no JS, everything appears in its final state and the hero stays on the poster.
- **Dashboard:** 150 ms hover, overlays with `ui/`'s short transitions and charts in 400 ms; nothing with `prefers-reduced-motion: reduce`.

## Do's and Don'ts

### Do:

- **Do** separate surfaces by tone and by `--surface-shadow`, with a 24 px radius and no border.
- **Do** take the primary from the route (`data-workspace` + `:has()`), with white text on the 700 shade and `--accent-bright` for focus and soft text in dark.
- **Do** paint money and states with `--income`, `--expense`, `--balance` and `tone.ts`, in that fixed order in charts.
- **Do** verify AA (4.5:1 text, 3:1 graphics and focus) in light and dark for every new pair.
- **Do** use the expo.out curve and the timings from `reveal.tsx` on the landing, without duplicating them.
- **Do** put `tabular-nums` on every comparable figure.
- **Do** give every touch control 44 px or more below 768 px.

### Don't:

- **Don't** put eyebrows or kickers over section titles.
- **Don't** put icons in colored squares or circles as decoration for a feature.
- **Don't** sell features with a grid of identical cards; on the landing they're shown with the tab tour and a large clip. The dashboard's data grids (debts, goals, accounts) are native.
- **Don't** use radial gradients, halos or spotlights behind the content.
- **Don't** write formula headlines ("It's not X, it's Y", triads of short sentences).
- **Don't** use Tailwind's raw palette for interface color or pass workspace colors through props.
- **Don't** use `rounded-xl border`, `border-dashed` or `variant="outline"` on dashboard surfaces and toolbars.
- **Don't** play video with sound, nor autoplay the main demo; clips stop when off screen.
