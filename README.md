# Adrian Vale — Cinematic Portfolio

A single-page portfolio for a fictional designer & creative developer. Dark/light
themes, a preloader-gated hero with a WebGL liquid-chrome scene (static poster
fallback), scroll-driven sections, and a fully keyboard-accessible, reduced-motion
aware experience.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 ·
GSAP (ScrollTrigger) · Lenis · Motion · Three.js via `@react-three/fiber` ·
Vitest · Playwright.

> The persona, projects, and all image assets are fictional/in-house. Swap the
> content in `src/lib/site.ts`, `src/lib/content.ts`, and `public/images/`.

## Getting started

Requires **Node.js ≥ 22.12** (Node 24 recommended, see `.nvmrc`) and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (`eslint-config-next`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` / `npm run test:unit` | Unit tests with Vitest |
| `npm run test:unit:watch` | Vitest watch mode |
| `npm run test:e2e` | Playwright E2E suite against the production server |

## Testing

### Unit tests (Vitest)

Located in `tests/unit/`. They cover the logic that is easy to get subtly wrong:

- `preloader-script` / `theme` — the pre-paint inline scripts (session skip,
  reduced-motion skip, watchdog, stored theme, failure fallbacks).
- `preloader-store` — readiness signals, scene status/fallback rules, phase
  transitions, hero intro handoff, above-the-fold image gate.
- `webgl` — feature detection caching and live reduced-motion / data-saver /
  device-memory gates.
- `structured-data` — JSON-LD ProfilePage/WebSite/Person graph.
- `motion` — JS motion tokens stay in sync with `globals.css`.
- `cn` and hooks (`useMediaQuery`, `usePrefersReducedMotion`, `useTheme`).

### E2E tests (Playwright)

Located in `tests/e2e/` and run against `next build` + `next start`:

- `preloader.spec.ts` — first-visit gate, overlay unmount, session skip, reload skip.
- `theme.spec.ts` — dark default, stored light theme before hydration (no FOUC),
  toggle + persistence + keyboard operation.
- `reduced-motion.spec.ts` — skipped preloader, static poster (no WebGL),
  no pins/Lenis/marquee/custom cursor, visible reveals, live toggle both ways.
- `work.spec.ts` — desktop pinned horizontal scroll (track travel, counter),
  compact stacked layout, reduced-motion stacked fallback.
- `accessibility.spec.ts` — skip link, visible focus outlines, mobile menu focus
  trap / scroll lock / Escape / focus return.
- `visual.spec.ts` — screenshot snapshots of the hero (dark/light, desktop/mobile)
  and the Work section in reduced-motion mode so the poster is deterministic.

Run locally:

```bash
npm run build
npm run test:e2e
```

Locally Playwright drives your installed Google Chrome (`channel: "chrome"`) so
no browser download is needed. To use Playwright's bundled Chromium instead:

```bash
npx playwright install chromium
PW_CHANNEL=chromium npm run test:e2e
```

**Visual snapshots** are pixel baselines captured on Windows (`win32`) and are
skipped on other platforms in CI. Refresh them locally after intentional UI
changes:

```bash
npx playwright test visual --update-snapshots
```

## CI (GitHub Actions)

`.github/workflows/ci.yml` runs on every pull request, push to `main`, and
manually:

1. **checks** — `npm ci`, lint, typecheck, Vitest unit tests.
2. **e2e** — installs Playwright Chromium, builds the app, runs the Playwright
   suite, and uploads the report/artifacts on failure.

Both jobs use Node 24 with npm cache.

## Deploy on Vercel

The repo is zero-config for Vercel (Next.js is auto-detected):

1. Push the repository to GitHub.
2. In Vercel: **Add New → Project → Import** the repository.
3. Keep the defaults — Framework `Next.js`, build `next build`, Node 24 — and
   deploy. No environment variables are required.
4. Every pull request gets a Preview deployment; merges to `main` deploy to
   Production automatically.

`siteConfig.url` in `src/lib/site.ts` is the production origin used for
canonical URLs, Open Graph, sitemap, and JSON-LD. Update it (and re-generate
`public/og-image.jpg` if the branding changes) when attaching a custom domain.

## Project structure

```
src/
  app/            layout, page, globals.css, robots.ts, sitemap.ts
  components/
    layout/       header, footer, preloader, theme toggle, mobile menu, smooth scroll
    sections/     hero, selected work, about, process, testimonials, contact
    scroll/       reveal helpers
    ui/           buttons, cursor follower, magnetic wrapper, marquee, tags
    webgl/        hero scene, shader chrome material, static poster, visual wrapper
  hooks/          use-theme, use-media-query, use-prefers-reduced-motion
  lib/            site content, structured data, preloader/theme scripts, motion tokens
tests/
  unit/           Vitest suites
  e2e/            Playwright suites + visual snapshots
docs/             design spec and notes
```

## More docs

- Product/design specification: `docs/superpowers/specs/2026-12-30-cinematic-portfolio-design.md`
- Design direction: `docs/design/design-direction.md`
