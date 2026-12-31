# Cinematic Dark Studio — Design Direction & Tokens

Status: Active — Phase 1
Source spec: `docs/superpowers/specs/2026-12-30-cinematic-portfolio-design.md`
Token source of truth: `src/app/globals.css`
Font source of truth: `src/app/layout.tsx`

## Concept

A studio seen two ways: **after hours** (dark, default) and **in daylight** (light). The page behaves like a film still — one lit subject (the WebGL form) against a quiet, dark frame, oversized display typography, hairline rules, and grain. The accent is **tungsten**: the warm practical light of a film set, not neon.

- **Dark (default):** obsidian canvas, bone ink, tungsten amber.
- **Light ("Daylight Studio"):** bone-paper canvas, near-black ink, deeper burnt tungsten (keeps AA text contrast).
- One accent, used sparingly: the single lit moment, primary CTA, active/selected states.
- No decorative gradients; texture comes from grain and hairlines.

## Palette

### Dark (default) — `:root`

| Token | Value | Usage |
|---|---|---|
| `--canvas` | `#0a0a0c` | page background (obsidian) |
| `--surface` | `#121216` | panels, cards |
| `--surface-raised` | `#1b1b21` | hovered/raised panels |
| `--ink` | `#f2eee3` | primary text (bone) |
| `--ink-muted` | `#a39e93` | secondary text |
| `--ink-faint` | `#8a857b` | tertiary text (AA floor, ~5.4:1) |
| `--line` | `rgba(242, 238, 227, 0.14)` | hairline borders, dividers |
| `--accent` | `#ffb25c` | tungsten — CTA, live/active, highlights |
| `--accent-strong` | `#ffc88a` | accent hover / lit state |
| `--on-accent` | `#1a1206` | ink on accent surfaces |
| `--grain-opacity` | `0.08` | film grain overlay |

### Light ("Daylight Studio") — `[data-theme="light"]`

| Token | Value | Usage |
|---|---|---|
| `--canvas` | `#f1ede4` | bone-paper background |
| `--surface` | `#e7e2d6` | panels, cards |
| `--surface-raised` | `#faf8f2` | raised panels |
| `--ink` | `#171613` | primary text |
| `--ink-muted` | `#5e594f` | secondary text (~5.9:1) |
| `--ink-faint` | `#6e685f` | tertiary text (~4.7:1) |
| `--line` | `rgba(23, 22, 19, 0.14)` | hairline borders, dividers |
| `--accent` | `#a64b08` | burnt tungsten — AA text on paper (~5:1) |
| `--accent-strong` | `#843a05` | accent hover / pressed |
| `--on-accent` | `#fff8ee` | ink on accent surfaces |
| `--grain-opacity` | `0.06` | film grain overlay |

Theme is switched with `data-theme="dark" | "light"` on `<html>` (default: dark). Tailwind `dark:` maps to `[data-theme="dark"]` via `@custom-variant`.

## Typography

| Role | Family | Token | Notes |
|---|---|---|---|
| Display | **Bricolage Grotesque** (variable) | `font-display` | hero + section titles, tight tracking, weights 500–700 |
| Body | **Manrope** (variable) | `font-sans` | body copy, UI, buttons |
| Mono | **JetBrains Mono** (variable) | `font-mono` | counters, years, small data — sparingly |

All loaded with `next/font/google` (`display: "swap"`, latin subset).

### Type scale

| Utility | Token | Size | Line height | Tracking | Use |
|---|---|---|---|---|---|
| `text-display-xl` | `--text-display-xl` | `clamp(3.5rem, 12.5vw, 12rem)` | 0.86 | -0.045em | hero headline only |
| `text-display-lg` | `--text-display-lg` | `clamp(2.75rem, 7vw, 6.5rem)` | 0.9 | -0.035em | section titles, contact CTA |
| `text-display-md` | `--text-display-md` | `clamp(2rem, 4.2vw, 3.75rem)` | 0.96 | -0.03em | sub-sections, project titles |
| `text-display-sm` | `--text-display-sm` | `clamp(1.5rem, 2.6vw, 2.25rem)` | 1.05 | -0.02em | card/lead titles |
| `text-label` | `--text-label` | `0.6875rem` | 1.2 | 0.14em | mono labels, counters |

Body copy uses Tailwind's default scale (`text-base`/`text-lg`), line length ≤ `max-w-copy` (~65–70ch). Avoid all-caps paragraphs; use mono labels sparingly and only where the content is genuinely sequential or numeric.

## Layout & Surface

| Token | Value | Utility / use |
|---|---|---|
| `--container-page` | `90rem` | `max-w-page` — outer content width |
| `--container-copy` | `42rem` | `max-w-copy` — prose measure |
| `--spacing-gutter` | `clamp(1.25rem, 4vw, 2.5rem)` | `px-gutter` — page side padding |
| `--spacing-section` | `clamp(6rem, 12vw, 11rem)` | `py-section` — vertical section rhythm |
| `--radius-tag` | `0.375rem` | pills/tags (with `rounded-pill` or `rounded-full` for circles) |
| `--radius-card` | `1.25rem` | project cards, media frames |
| `--radius-panel` | `2rem` | large panels, CTA block |

Surface rules:
- Hairlines are 1px `border-line`; no heavy drop shadows.
- Film grain: fixed, non-interactive SVG `feTurbulence` overlay at `--grain-opacity` (implemented in Phase 2 layout shell).
- Imagery is generated in-house (abstract/graphic) and follows the obsidian / bone / tungsten palette.
- Radius is hierarchical: tags < cards < panels; not one radius for everything.

## Motion

Easing tokens (Tailwind `ease-*` utilities; also usable as CSS vars):

| Token | Value | Use | GSAP equivalent |
|---|---|---|---|
| `--ease-signature` | `cubic-bezier(0.16, 1, 0.3, 1)` | reveals, theme wave, preloader exit, hero intro — the default outward motion | `expo.out` |
| `--ease-swift` | `cubic-bezier(0.65, 0, 0.35, 1)` | two-way morphs, layout moves | `power2.inOut` |
| `--ease-spring` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | micro-interactions: hover/tap, icon toggles | `back.out(1.6)` |

Duration tokens (plain CSS vars on `:root`; not Tailwind utilities):

| Token | Value | Use |
|---|---|---|
| `--duration-instant` | `120ms` | hover/press feedback, color snaps |
| `--duration-micro` | `240ms` | buttons, toggles, small UI |
| `--duration-ui` | `420ms` | menus, overlays, theme icon morph |
| `--duration-reveal` | `900ms` | text/image mask reveals, theme reveal wave |
| `--duration-cinematic` | `1400ms` | preloader exit, hero signature sequence |

Stagger tokens: `--stagger-tight: 60ms`, `--stagger-base: 90ms`, `--stagger-loose: 140ms`.

Motion principles:
- Animate `transform` and `opacity` only; never layout properties.
- One signature moment per section; keep the in-between quiet.
- Scroll-driven scenes use GSAP ScrollTrigger synced with Lenis (Phase 4).
- Reduced motion is tiered: no preloader animation, native scroll, static WebGL poster, instant/short-fade reveals.
- Theme switch: feathered circular wave from the toggle centre (`--duration-reveal`, `--ease-signature`); style and edge softness live in `src/lib/theme-reveal.ts`.

## Using the tokens

- Colors: `bg-canvas`, `bg-surface`, `bg-surface-raised`, `text-ink`, `text-ink-muted`, `text-ink-faint`, `border-line`, `bg-accent`, `text-accent`, `text-on-accent`, `bg-accent-strong`.
- Type: `font-display text-display-xl`, `font-sans`, `font-mono text-label`.
- Motion: `ease-signature`, `duration-[var(--duration-reveal)]`.
- Focus: global `:focus-visible` = 2px `--accent` outline, 3px offset. Selection = `--accent` background, `--on-accent` text.

## Accessibility

- Body copy uses `text-ink` / `text-ink-muted`; `text-ink-faint` is the AA floor (~4.7:1 light, ~5.4:1 dark) — do not go lighter for text.
- Accent-as-text passes on both themes (dark ≈ 11:1, light ≈ 5:1); on light paper use `bg-accent text-on-accent` rather than accent-on-canvas text at small sizes.
- Never rely on color alone for state; pair with shape/label/icon.
