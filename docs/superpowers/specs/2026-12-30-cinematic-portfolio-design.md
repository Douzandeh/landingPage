# Cinematic Dark Studio — Portfolio Landing Page Design

Date: 2026-12-30
Status: Draft — awaiting user approval
Selected approach: **A — Cinematic Dark Studio**

## Intent

A single-page English portfolio landing page that acts as a showcase piece: the site itself proves the owner's design, motion, and WebGL craft. It targets potential clients, employers, and peers who land on it. Success means a memorable first impression, buttery 60fps scroll-driven animation, a dark/light theme switch with a soft reveal animation, and a polished experience on mobile and with `prefers-reduced-motion`.

## Goals / Non-goals / Anti-goals

### Goals
- Cinematic, "award-site" feel: dark-first art direction, oversized typography, signature WebGL moment in the hero, purposeful motion.
- Smooth scrolling (Lenis) synced with GSAP ScrollTrigger, without breaking native expectations.
- Preloader that gates real readiness (fonts, images, WebGL scene) and flows into the hero intro.
- Dark ↔ light theme toggle with a circular reveal wave from the toggle; persisted; no flash on load.
- Works responsively (mobile-first), keyboard accessible, honors `prefers-reduced-motion`.
- Fast enough: no layout shift, lazy-loaded heavy libs, 60fps animations.

### Non-goals
- Multi-page site, blog, CMS, backend, auth, e-commerce, database.
- Real project case-study pages (project cards may link to placeholder anchors/external URLs).
- A fully editable content system; copy lives in typed data files.

### Anti-goals
- Generic template look.
- Fake preloader delay; loader that blocks for no reason.
- Janky/cheap motion, mismatched easings, animations competing for attention.
- Ignoring `prefers-reduced-motion` or keyboard users.
- Layout shift, flash of wrong theme (FOUC), heavy initial JS blocking first paint.
- Scroll-jacking that hides content from users who don't scroll, or breaks keyboard focus.

## Users & Content

- Language: English.
- Persona: a **confirmed fictional placeholder identity** (designer/creative developer) with a name, role, short bio, stats, and **4 sample projects** (title, year, tags, description, image). All content lives in data files and is easy to swap for real content later. Swapping content later must not require component rewrites.
- **Visual assets (confirmed):** generated in-house — abstract/graphic project covers, About visual, and OG image are created by us (image generation + code-driven art). No stock photos, no hand-supplied files, no third-party licensing. Asset dimensions/weights are chosen to fit the performance budgets.

### Section order
1. **Preloader** (overlay, not a section)
2. **Hero** — name/role, oversized display type, tagline, CTA(s), available badge, scroll cue, WebGL signature object
3. **Selected Work** — 4 projects; pinned horizontal scroll on desktop, stacked vertical on mobile; image mask reveals, hover interactions
4. **About + Skills** — short bio, visual, stats, infinite marquee of skills/tools
5. **Process** — pinned scroll story: Discover → Design → Build → Polish
6. **Testimonials** — 2–3 placeholder quotes (lightweight; can be dropped if unwanted)
7. **Contact CTA** — large "Let's build something" with magnetic CTA, email + social links
8. **Footer** — small print, back-to-top

## Constraints

- Stack: Next.js (App Router) + TypeScript + Tailwind CSS v4, ESLint, Turbopack defaults from `create-next-app`.
- Animation stack: GSAP (+ `@gsap/react`, ScrollTrigger, SplitText, Flip), Lenis, Motion (`motion/react`), Three.js via `@react-three/fiber` + `@react-three/drei`.
- Workspace `landingPage` contains only agent skill files and this design doc before Phase 0; **the git repo is initialized (`main`, no commits yet) with remote `origin` connected** (user-managed, GitHub `Douzandeh/landingPage`).
- **User executes all git operations manually** (branch, issue, commit, PR). For every phase I provide: branch name, issue title/body, conventional commit message(s), and PR title/body. **Explicit permission is required before each phase.**
- BMad setup answers **confirmed** and applied in Phase 0: `core-tools.design_system` = empty for now (set to this project's design-system doc after Phase 1), `founder.record_folder` = `{project-root}/company`, `method.repo_topology` = `monorepo`.
- No real backend; contact is `mailto:` / external links.

## Approaches Considered

- **A — Cinematic Dark Studio (chosen):** dark-first cinematic art direction, signature WebGL hero object, pinned horizontal work showcase, custom cursor, grain. Maximum wow; aligns with the request for very eye-catching animation + Three.js + preloader + dark mode.
- **B — Kinetic Typography Playground:** playful, type-driven motion, Three.js as garnish. Lighter and faster, but less of a "jaw-drop" 3D moment.
- **C — Minimal Editorial with Precise Motion:** restrained, content-first, one WebGL accent. Timeless and fast, but less eye-catching than requested.

## Design

### Tooling split (avoid overlap)

| Tool | Responsibility |
|---|---|
| **GSAP + ScrollTrigger + `useGSAP`** | Scroll-driven timelines, pin/scrub, parallax, SplitText reveals, hero/preloader intro timeline, theme color tween on WebGL uniforms |
| **Lenis** | Smooth scroll; driven by GSAP ticker (`autoRaf: false`), synced via `lenis.on('scroll', ScrollTrigger.update)` and `gsap.ticker.lagSmoothing(0)` |
| **Motion (`motion/react`)** | Micro-interactions: hover/tap, theme toggle icon, magnetic buttons, menu, small enter/exit animations; `useReducedMotion` |
| **Three.js (R3F + Drei)** | Hero signature WebGL object and theme-aware lighting/colors; optional subtle accents only |
| **Tailwind v4 + CSS variables** | Styling and theme tokens via `@theme` / `data-theme` |

Rule: GSAP and Motion never animate the same property of the same element.

### Art direction & design tokens (finalized in Phase 1)

- Dark-first: obsidian/near-black base, bone/paper light theme ("daylight studio" inversion), monochrome base with **one high-voltage accent** (direction: electric chartreuse or warm amber — final value in Phase 1).
- Typography: oversized expressive display typeface + clean grotesque body + mono labels, loaded via `next/font`; all English.
- Texture: subtle film grain / noise overlay, vignette, thin hairline borders.
- Motion tokens: shared easing curves and durations (e.g., signature ease, micro duration, section duration) defined once as CSS/JS tokens.
- Motion principles: one signature moment per section; transform/opacity only; consistent stagger; restrained in-between; tiered reduced-motion fallbacks.

### Preloader

- Full-screen dark overlay with large wordmark/name, counter 0→100, progress line; exits via masked slide/curtain.
- **Real loading gate — hero-critical assets only:** `document.fonts.ready`, above-the-fold images/posters decoded, and the WebGL scene/assets ready (or a bounded timeout). **Below-the-fold images (project images, About visual) stay lazy and never gate the loader.** Progress reflects real readiness; a short minimum display (~1.2s) avoids a jarring flash; a safety cap (e.g., ~6s) prevents stalling.
- **WebGL timeout/fallback:** if the cap expires or WebGL is unsupported, the hero keeps the static fallback **for that visit** — no late-mount crossfade (keeps the loader/WebGL state machine simple).
- Scroll locked during preloader (`overflow: hidden` + Lenis stopped); page renders underneath, so no layout shift after exit.
- One continuous GSAP timeline: preloader exit → hero reveal.
- Reduced motion: instant skip or simple fade.
- Repeat visits in the same session: shortened/skipped show (one full show per session).

### Theme system & animated toggle

- Default theme: **dark always on first visit, regardless of OS `prefers-color-scheme`** (art direction); stored choice in `localStorage` wins on later visits; inline `<head>` script sets `data-theme` before paint (no FOUC).
- Tokens as CSS variables; Tailwind consumes them. WebGL palette/lighting read from theme and tween on switch.
- Toggle button in header: accessible label, `aria-pressed`, animated icon with Motion.
- **Transition:** **feathered circular wave** from the toggle centre via View Transitions API (`document.startViewTransition` + animated `mask-size`/`mask-position` on `::view-transition-new(root)`; `clip-path: circle()` when softness is `0`). Style (`circle` / `wipe` / `fade`) and edge softness are configured through `THEME_REVEAL` in `src/lib/theme-reveal.ts`; timing uses `--duration-reveal` + `--ease-signature`. Browsers without View Transitions: Web Animations veil fallback with the same keyframes. Reduced motion: instant switch.

### Hero + WebGL signature

- Full-viewport hero: oversized display headline (name/role), tagline, primary/secondary CTA, availability badge, scroll cue.
- WebGL object: a signature **liquid chrome / glass form** reacting to pointer and scroll (morph + rotation), theme-aware colors, grain overlay. Client-only, lazy-loaded (`next/dynamic`, `ssr: false`), Suspense fallback (static poster/gradient), DPR capped (`dpr={[1, 1.75]}`), paused when offscreen/hidden tab.
- No WebGL / low-power fallback: static poster or CSS gradient composition with the same layout.
- Three.js Next.js config: `transpilePackages: ['three']`; `@react-three/fiber` v9 (React 19).

### Selected Work

- 4 projects from typed data (title, year, tags, description, image, link).
- Desktop: pinned horizontal scroll (ScrollTrigger pin + scrub through Lenis); image mask reveal; hover scale/tilt and label.
- Mobile **and `prefers-reduced-motion`**: vertical stacked cards with simple reveals; no pinning, no horizontal scrub (same single stacked layout serves both).
- Custom cursor follower ("View") only as progressive enhancement (Phase 8 polish).

### About + Skills

- Bio, abstract/portrait visual, 3 stats (years, projects, clients), infinite marquee of tools/skills.

### Process

- Pinned scroll story with 4 steps (Discover, Design, Build, Polish), progress line, each step revealing as scroll advances; falls back to stacked reveal on mobile/reduced motion.

### Testimonials

- 2–3 placeholder quotes in simple cards with reveal; lightweight, droppable.

### Contact CTA + Footer

- Large headline, magnetic CTA / mailto link, social links, footer with small print, back-to-top.

### Accessibility

- Semantic landmarks (`header`, `main`, `section` with labelled headings, `footer`), skip link, visible focus states, keyboard-operable toggle and links, AA contrast in both themes.
- Tiered reduced-motion: no preloader animation, native scroll (Lenis off), static WebGL poster, reveals become instant/short fades.

### Performance

- Only `transform`/`opacity` animations; `will-change` used sparingly and removed.
- Heavy libs lazy-loaded (Three.js/R3F/Drei only for hero); GSAP plugins registered once in a client boundary.
- `next/font` + `next/image` (AVIF/WebP), font subsetting.
- Targets are measured **from navigation through to the post-preloader hero reveal** (loader included; the ~1.2s minimum is the only intentional delay; safety cap ~6s): no CLS; hero reveal within ~2.5s on desktop broadband with hero-critical assets ready; Lighthouse ≥ 90 desktop performance measured on the loaded page; smooth 60fps on a mid-range laptop.
- The preloader shell itself (HTML/CSS/minimal JS) must paint FCP < 1s and must not wait on below-the-fold assets.

### SEO

- Metadata (title, description), Open Graph/Twitter cards with static OG image, `sitemap.xml`, `robots.txt`, JSON-LD (Person/ProfilePage).

### Architecture sketch

```
src/ (or root) app/
  layout.tsx          — fonts, theme inline script, metadata, providers
  page.tsx            — section composition
  globals.css         — tokens, @theme, base styles
components/
  layout/             — Header, Footer, ThemeToggle, SmoothScroll
  sections/           — Hero, SelectedWork, About, Process, Testimonials, Contact
  webgl/              — HeroScene, fallback poster
  ui/                 — Button, Marquee, RevealText, MagneticButton, Cursor
lib/                  — gsap setup, motion tokens, project data, types
hooks/                — useReducedMotion wrapper, useMediaQuery
```

### Testing & delivery

- Playwright: preloader completion, theme toggle + persistence + no FOUC, reduced-motion mode, horizontal work section, visual snapshots.
- Vitest: utilities/hooks where logic exists.
- GitHub Actions CI (lint, typecheck, build, tests); deploy target Vercel (user account/remote to confirm in Phase 0).

## Phases (each = one branch / Issue / PR; permission asked before each)

| # | Phase | Branch | Output |
|---|---|---|---|
| 0 | Project setup | `chore/project-setup` | BMad setup with confirmed answers; `create-next-app` (TS, Tailwind v4, ESLint, App Router); install GSAP/Lenis/Motion/Three deps; folder structure |
| 1 | Design direction & tokens | `docs/design-direction` | Finalized palette, fonts, spacing, motion tokens in a design doc + `@theme` tokens |
| 2 | Layout shell & base components | `feat/layout-shell` | Header/Footer/Container/Section/Button primitives, responsive, token-based |
| 3 | Dark mode + animated transition | `feat/dark-mode` | Theme provider, CSS vars, no-FOUC inline script, circular reveal + fallback, accessible toggle |
| 4 | Smooth scroll + motion foundation | `feat/smooth-scroll` | Lenis + ScrollTrigger sync, reduced-motion gates, shared hooks/tokens |
| 5 | Hero layout + intro | `feat/hero` | Hero composition, GSAP intro timeline, CTAs; static visual placeholder |
| 6 | WebGL signature scene | `feat/webgl-hero` | R3F liquid chrome/glass object, pointer/scroll reaction, theme-aware colors, fallback, perf guards |
| 7 | Preloader | `feat/preloader` | Real loading gate, counter, exit → hero continuous timeline, session behavior, reduced-motion |
| 8 | Scroll-driven sections | `feat/scroll-sections` | Selected Work (pinned horizontal), About/Marquee, Process, Testimonials, Contact/Footer reveals |
| 9 | Micro-interactions & polish | `feat/micro-interactions` | Magnetic CTA, cursor follower, hover/tap states, timing/easing polish |
| 10 | Performance, a11y, SEO | `perf/a11y-seo` | Lighthouse pass, metadata/OG/sitemap, reduced-motion & keyboard audit |
| 11 | Testing, CI, deploy | `chore/qa-deploy` | Playwright/Vitest suites, GitHub Actions, Vercel deployment |

## Left to the Builder

- Exact token values (colors, type scale, easing numbers) and final WebGL material/form.
- Component-level implementation details, file names, state management for theme/session.
- Copy polish for placeholder persona/projects.
- CI/Vercel configuration details.

## Calls Settled in Builder Review (my call, correct me if you disagree)

- **Performance metrics** include the preloader period; the preloader shell still paints fast (FCP < 1s) and waits only on hero-critical assets.
- **Reduced motion + Selected Work:** pinned horizontal scroll is replaced by the stacked vertical layout (same as mobile) — no pin, no scrub.
- **Preloader gate:** hero-critical assets only; WebGL timeout/unsupported → permanent static fallback for that visit.
- **First-visit theme:** dark regardless of OS `prefers-color-scheme`; stored choice wins afterwards.

## Resolved Decisions (user answers, 2026-12-30)

- **Assets:** generated in-house abstract/graphic visuals (project covers, About visual, OG image) — no stock, no supplied files.
- **Content:** fictional persona + 4 sample projects.
- **BMad setup defaults:** confirmed — `design_system` = empty (filled after Phase 1), `record_folder` = `{project-root}/company`, `repo_topology` = `monorepo`.
- **Git flow:** user creates branch/issue/commit/PR manually from the exact names and texts I provide for each phase. Repo initialized on `main` with `origin` remote connected.

## Git & PR Convention

- Branch: `<type>/<short-kebab-name>` off `main` (e.g. `docs/design-direction`, `feat/dark-mode`).
- Commit messages: Conventional Commits (`<type>(<scope>): <summary>`), one commit per logical change.
- One Issue per phase (title + short body with scope/acceptance), one PR per phase linking the issue; PR title matches conventional style; PR body: summary, what changed, test plan, `Closes #<issue>`.
