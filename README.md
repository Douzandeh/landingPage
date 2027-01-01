# After Hours — Cinematic Portfolio

A production-grade, single-page portfolio for a fictional design studio (**After Hours**). It is built as a showcase piece: a dark-first cinematic art direction, a preloader that gates real readiness, a liquid-chrome WebGL hero, scroll-driven pinned sections, a dark/light theme switch with a feathered circular wave, and an installable PWA with mobile fullscreen — all keyboard-accessible and fully reduced-motion aware.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · GSAP (ScrollTrigger) · Lenis · Motion · Three.js via `@react-three/fiber` · Vitest · Playwright.

> **Showcase content:** The studio, projects, testimonials, and all image assets are fictional and generated in-house. There is no backend, CMS, auth, or contact form — the site is fully static/prerendered and can be swapped with real content by editing typed data files. Demo-only content (project cards, social names, and the email address) is intentionally **display-only** and not linked to dead destinations. Site design and development by **Hossein Douzandeh**. See [Customizing content](#customizing-content).

---

## Contents

- [Overview](#overview)
- [Tech stack](#tech-stack)
- [Quick start](#quick-start)
- [Scripts](#scripts)
- [Architecture](#architecture)
  - [Rendering model](#rendering-model)
  - [Runtime layers & state](#runtime-layers--state)
  - [Motion ownership](#motion-ownership)
  - [Scroll system](#scroll-system)
  - [Preloader gate](#preloader-gate)
  - [Hero WebGL pipeline](#hero-webgl-pipeline)
  - [Theme system](#theme-system)
  - [Design tokens](#design-tokens)
  - [Accessibility](#accessibility)
  - [Performance](#performance)
  - [SEO & metadata](#seo--metadata)
- [Project structure](#project-structure)
- [Page composition](#page-composition)
- [Customizing content](#customizing-content)
- [Testing](#testing)
- [CI/CD & deployment](#cicd--deployment)
- [Engineering conventions](#engineering-conventions)
- [Troubleshooting](#troubleshooting)
- [Credits & license](#credits--license)
- [Documentation](#documentation)

---

## Overview

The page is one continuous story about a studio seen two ways: **After Hours** (dark, default) and **Daylight Studio** (light). The visible experience is composed of:

| Layer | What the visitor sees |
| --- | --- |
| **Preloader** | Full-screen opening title with a real progress counter. It waits for fonts, above-the-fold images, and the WebGL scene, then lifts as one continuous transition into the hero intro. Shown once per browser session and skipped entirely under reduced motion. |
| **Hero** | Oversized studio wordmark, tagline, CTAs, availability badge, scroll cue, and the liquid-chrome visual: a pre-rendered poster on first paint that upgrades to a live WebGL scene when the device can afford it. |
| **Selected Work** | Four display-only project cards. On desktop the section pins and scrubs horizontally with a progress rail and 01/04 counter; on mobile and reduced motion it becomes a stacked list. |
| **About + Skills** | Bio, studio visual with scroll parallax, three count-up stats, and an infinite skills marquee that pauses on hover/focus. |
| **Process** | A pinned four-step scroll story (Discover → Design → Build → Polish) on desktop, stacked steps elsewhere. |
| **Testimonials** | Three lightweight quote cards with staggered reveals; easy to remove or replace. |
| **Contact + Footer** | Display-only email and social names, site index, copyright line, back-to-top. |

The implementation is designed around a few hard constraints:

- **No flash of wrong theme** (FOUC) and **no layout shift** (CLS) from first paint through the post-preloader reveal.
- **Fast first contentful paint** even with Three.js on the page — the WebGL scene is held back until after FCP and lazy-loaded as its own chunk.
- **The page works without JavaScript enhancements.** Content is server-rendered, readable, and visible; motion and WebGL are layers on top.
- **Motion is never a requirement.** Every animated behavior has a documented mobile/reduced-motion/no-WebGL fallback.
- **One owner per animated property.** GSAP, Motion, CSS, and R3F each have a defined lane and never compete for the same property on the same element.

---

## Tech stack

| Area | Technology | Role in this project |
| --- | --- | --- |
| Framework | **Next.js 16.5.3** (App Router) | Server-rendered shell, metadata routes, `next/font`, `next/image`, `next/dynamic` |
| UI runtime | **React 19.3.1**, **TypeScript 5** (strict) | Server Components by default, Client Components at interactive leaves |
| Styling | **Tailwind CSS 4.3.3** + CSS custom properties | Token-driven utilities via `@theme` / `@theme inline`, dark variant bound to `data-theme` |
| Scroll & timelines | **GSAP 3.15.1**, `ScrollTrigger`, `@gsap/react` | Preloader/hero timeline, pinned scenes, reveals, parallax, count-ups, WebGL theme color tweens |
| Smooth scroll | **Lenis 1.3.32** | Smooth wheel/anchor scrolling while motion is allowed, driven by the GSAP ticker |
| Micro-interactions | **Motion 15.0.4** (`motion/react`) | Menu overlay, theme icon, magnetic CTA, custom cursor follower |
| 3D | **three 0.188.0**, **@react-three/fiber 9.8.2** | Lazy-loaded hero canvas and a local `ChromeMaterial` shader (no Drei, no runtime PMREM bake) |
| Utilities | `clsx`, `tailwind-merge` | `cn()` class merging |
| Unit tests | **Vitest 5.1.2**, **jsdom 31**, **@testing-library/react 16** | Logic-heavy modules, hooks, pre-paint scripts, store state machine, token parity |
| E2E tests | **@playwright/test 1.66.1** | Production-build checks for preloader, theme, reduced motion, pinned work, accessibility, visuals |
| Quality | **ESLint 10** (`eslint-config-next`), `tsc --noEmit` | Static checks in CI |
| Delivery | **GitHub Actions**, **Vercel** | CI on PR/push; zero-config Vercel deployment |

Key configuration lives in `next.config.ts` (`transpilePackages: ["three"]`, AVIF/WebP image formats, Tailwind Turbopack loader) and `package.json` (`engines.node >= 22.12.0`).

---

## Quick start

Requires **Node.js ≥ 22.12** (Node 24 recommended — see `.nvmrc`; CI uses Node 24) and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

No environment variables are required. For a production check locally:

```bash
npm run build
npm run start
```

> The E2E suite runs against the production server (`next start`), not the dev server. Run `npm run build` before `npm run test:e2e`.

---

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (`eslint-config-next` core-web-vitals + TypeScript) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` / `npm run test:unit` | Run Vitest unit tests once |
| `npm run test:unit:watch` | Vitest watch mode |
| `npm run test:e2e` | Playwright E2E suite against the production server on port 3000 |

---

## Architecture

### Rendering model

The application uses the Next.js App Router with **Server Components as the default**. Only interactive leaves opt into `"use client"`.

```text
src/app/layout.tsx   (Server Component — document shell)
├─ <head>
│   ├─ THEME_INIT_SCRIPT       → sets html[data-theme] before first paint
│   ├─ PRELOADER_INIT_SCRIPT   → sets html[data-preloader] before first paint
│   └─ <noscript> style        → hides the preloader shell when JS is unavailable
├─ <SmoothScroll>              (Client — owns the Lenis instance)
│   ├─ skip link → #main
│   ├─ <Header />              (Server)  → ThemeToggle, MobileMenu (Client)
│   ├─ <main id="main" tabIndex={-1}>
│   │   └─ page.tsx            (Server)  → Hero, SelectedWork, About, Process, Testimonials, Contact
│   ├─ <Footer />              (Server with client Reveal children)
│   ├─ <GrainOverlay />        (Server; fixed SVG noise)
│   ├─ <CursorFollower />      (Client; progressive enhancement)
│   └─ <Preloader />           (Client; overlay + gate state machine)
```

`src/app/page.tsx` is a Server Component. It composes the six sections, builds the JSON-LD graph with `getProfilePageJsonLd()`, escapes `<` as `\u003c`, and injects it as `application/ld+json`.

**Server Components:** `RootLayout`, `Header`, `Footer`, `Testimonials`, `Contact`, `HeroPoster`, `GrainOverlay`, and the UI primitives that do not need state.

**Client Components:** `SmoothScroll`, `Preloader`, `Hero`, `HeroVisual`, `HeroScene` (lazy), `SelectedWork`, `About`, `Process`, `ThemeToggle`, `MobileMenu`, `CursorFollower`, `Magnetic`, `Reveal`, and `MaskedLines`.

Content is imported directly from typed modules (`src/lib/site.ts`, `src/lib/content.ts`) by both server and client components. There is no content API and no prop drilling from the page; everything is statically analyzable and prerendered.

Other rendering details:

- Fonts are loaded with `next/font/google` as variable fonts with `display: "swap"` and `subsets: ["latin"]` — Bricolage Grotesque (`--font-bricolage`), Manrope (`--font-manrope`), JetBrains Mono (`--font-jetbrains-mono`).
- `html` is rendered with `data-theme="dark"` and `suppressHydrationWarning`, because the pre-paint theme script may change `data-theme` before React hydrates.
- Images use `next/image` with fixed aspect ratios, `sizes`, `placeholder="blur"`, and base64 previews from `src/lib/image-blur.ts`. Below-the-fold images are lazy by default and never gate the preloader.
- `Metadata`, `Viewport`, `robots.ts`, and `sitemap.ts` are generated from `siteConfig` on the server.

### Runtime layers & state

There is **no global state library**. Three browser-side systems outlive individual components, so each is exposed as a small module-level external store consumed with `useSyncExternalStore`:

| External system | Store location | Consumers | Why it is external |
| --- | --- | --- | --- |
| **Preloader gate** | `src/lib/preloader.ts` | `Preloader`, `Hero`, `HeroVisual` | The overlay, hero intro, and WebGL visual live in separate subtrees. They exchange readiness signals, lifecycle phase, and the hero's paused timeline. |
| **Theme** | `src/lib/theme.ts` + `src/hooks/use-theme.ts` | `ThemeToggle`, `HeroVisual`, any subscriber | The source of truth is `html[data-theme]`, which the pre-paint script sets before React exists. Changes are broadcast via a custom `portfolio:themechange` event and cross-tab `storage` events. |
| **Lenis instance** | `src/components/layout/smooth-scroll.tsx` | `Preloader` (`stop`/`start`), `SelectedWork` (keyboard focus scrolling) | Lenis is a browser-only singleton created after hydration; it must be shared without putting a non-serializable object into React state or context. |

Each store publishes a **server snapshot** so SSR output is deterministic and hydration matches the prerendered HTML: theme `"dark"`, preloader `loading` with no readiness flags, Lenis `null`, media queries `false`. The real browser value is delivered in the subscribing render after hydration.

Media preferences are live subscriptions, not one-time reads:

- `useMediaQuery(query)` (`src/hooks/use-media-query.ts`) subscribes to `matchMedia` change events via `useSyncExternalStore`.
- `usePrefersReducedMotion()` (`src/hooks/use-prefers-reduced-motion.ts`) is the shared reduced-motion gate for JS motion (Lenis, GSAP timelines). Motion components use `useReducedMotion` from `motion/react`.
- GSAP scroll scenes use `gsap.matchMedia()` directly, so pinning, parallax, and count-ups are created and reverted as media conditions change — no React state is required for viewport transitions.

Flow of a first visit at a glance:

```text
HTML stream + inline head scripts
        │
        ├─ html[data-preloader="active"] → scroll locked by CSS before paint
        ├─ html[data-theme="dark" | stored value]
        │
        ▼
React hydrates
        ├─ Preloader starts gate: fonts + hero images + scene status
        ├─ Hero registers paused intro timeline with the preloader store
        ├─ SmoothScroll creates Lenis (unless reduced motion)
        ├─ HeroVisual waits for first-contentful-paint, then lazy-loads WebGL scene
        │
        ▼
Gate ready (and min display elapsed) → curtain exit + hero intro (one GSAP timeline)
        │
        ▼
html[data-preloader="done"], overlay unmounts, Lenis is free to scroll
```

### Motion ownership

The project deliberately splits motion work across a small set of tools (GSAP, Motion, CSS, R3F, and the View Transitions / Web Animations theme reveal). The rule is simple: **no two systems animate the same property of the same element.**

| Concern | Owner | Primary files | Notes |
| --- | --- | --- | --- |
| Smooth scroll position | **Lenis**, driven by GSAP ticker | `src/components/layout/smooth-scroll.tsx` | `autoRaf: false`, `lerp: 0.1`, `lenis.on("scroll", ScrollTrigger.update)`, `gsap.ticker.lagSmoothing(0)` |
| Scroll scenes, pins, scrubs, reveals, parallax, count-ups | **GSAP + ScrollTrigger** via `useGSAP` | `Hero`, `Preloader`, `SelectedWork`, `Process`, `About`, `Reveal`, `MaskedLines` | Scoped selectors, `gsap.matchMedia()` contexts, cleanup/revert built in |
| WebGL per-frame animation | **R3F `useFrame`** | `src/components/webgl/hero-scene.tsx` | Material time, pointer/scroll smoothing, orbit, mesh transforms |
| WebGL theme color transitions | **GSAP** | `src/components/webgl/hero-scene.tsx` | Tweens `THREE.Color` values on the material, satellite, and ring |
| Theme reveal | **View Transitions API**, Web Animations fallback | `src/hooks/use-theme.ts`, `src/lib/theme-reveal.ts` | Feathered circular wave from the toggle centre; configurable circle / wipe / fade |
| Micro-interactions, overlay enter/exit | **Motion** (`motion/react`) | `MobileMenu`, `ThemeToggle`, `Magnetic`, `CursorFollower` | `AnimatePresence`, springs, motion values, `useReducedMotion` |
| Hover/press states, marquee loop | **CSS transitions / keyframes** | Components + `src/app/globals.css` | Mostly `transform`, `opacity`, `color`; gated with `motion-safe` / `motion-reduce` |

Examples of the ownership boundary in practice:

- `Magnetic` moves only its outer wrapper's `x`/`y` with Motion; the inner `Button` keeps its own CSS hover/press scale and color transitions.
- A Work card's tilt is GSAP (`quickTo` on the media element) while the hover scale on the image is a CSS transition. They target different elements/properties.
- The theme fallback creates a separate `aria-hidden` veil element animated with the Web Animations API (no GSAP import on this path); both reveal paths share the same keyframe builders from `src/lib/theme-reveal.ts`.
- WebGL material colors are initialized once by React and then owned by GSAP so theme switches tween from the current color instead of snapping.

### Scroll system

`src/lib/gsap.ts` registers `ScrollTrigger` once in the browser and sets `ScrollTrigger.config({ ignoreMobileResize: true })` so mobile URL-bar resizes do not refresh and repin scenes mid-scroll.

`SmoothScroll` wraps the app and creates **one** Lenis instance only when motion is allowed (it checks both the hook snapshot and live `matchMedia` to cover the first effect run after hydration). It:

1. Creates `new Lenis({ autoRaf: false, lerp: 0.1 })`.
2. Subscribes to `scroll` and calls `ScrollTrigger.update()`.
3. Adds a GSAP ticker callback that converts GSAP seconds to Lenis milliseconds (`instance.raf(time * 1000)`).
4. Intercepts same-page left clicks on `a[href^="#"]` (ignoring modified clicks, `defaultPrevented`, and empty hashes), scrolls through Lenis over `1.2s`, focuses a `tabindex` target without jumping, and updates the URL hash with `pushState`.
5. Refreshes `ScrollTrigger` after `document.fonts.ready` in case webfont metrics settle after the first measurement.
6. Destroys Lenis, removes listeners/tickers, and clears the published instance on cleanup.

Under `prefers-reduced-motion: reduce`, no Lenis instance exists and native scrolling, native anchor jumps, and `scroll-padding-top` on `<html>` take over.

**Pinned scenes** use `gsap.matchMedia()` with queries from `src/lib/scroll.ts`:

- `PIN_QUERY` — `(min-width: 1024px) and (prefers-reduced-motion: no-preference)`
- `COMPACT_MOTION_QUERY` — `(max-width: 1023px) and (prefers-reduced-motion: no-preference)`
- `MOTION_OK_QUERY` — `(prefers-reduced-motion: no-preference)`

**Selected Work (`src/components/sections/selected-work.tsx`)**

- In `PIN_QUERY`, JS sets `data-pinned="true"` on the section. The CSS in `globals.css` keys the pinned layout off that attribute, so the default markup is the stacked list; JS only opts in when the scene is active.
- The timeline pins the section, translates the track by `track.scrollWidth - viewport.clientWidth`, drives a scale-X progress bar, and updates the `01/04` counter from ScrollTrigger progress. `scrub: 1`, `anticipatePin: 1`, `invalidateOnRefresh: true` keep it responsive and correct after resize.
- Images reveal with a mask-like `yPercent`/`scale`/opacity tween as the section approaches. Pointer tilt uses `gsap.quickTo` on mouse pointers only.
- Keyboard accessibility: focusing an off-screen card (e.g. via Tab) calculates the pin progress that centers it and scrolls there through Lenis, so pinned content never traps keyboard focus outside the viewport.
- In `COMPACT_MOTION_QUERY`, the same cards get simple per-card reveals.
- Under reduced motion (or no JS), no pin, no scrub, no transform: the markup is the vertical stacked list.

**Process (`src/components/sections/process.tsx`)**

- In `PIN_QUERY`, the section pins for `window.innerHeight * steps * 0.75` pixels and scrubs a four-step story: each title slides out of/into its clip mask, steps cross-transition, and a rail, markers, and `01/04` counter track progress.
- In `COMPACT_MOTION_QUERY` and under reduced motion, the steps render as a static stacked list with simple reveals.

**Reveals (`src/components/scroll/reveal.tsx`)**

- `Reveal` and `MaskedLines` are one-shot viewport reveals that animate only `opacity`, `y`, and `yPercent`. Text is present and visible in SSR markup; GSAP is only wired inside `MOTION_OK_QUERY`, so reduced motion leaves the content untouched.

### Preloader gate

The preloader is not a fake delay. It is a small state machine with real readiness signals, a minimum display time, and bounded failure behavior.

**States**

| Layer | Values |
| --- | --- |
| `html[data-preloader]` (pre-paint + CSS) | `active`, `revealing`, `done`, `skip` |
| Store phase (`src/lib/preloader.ts`) | `loading`, `revealing`, `done`, `skipped` |
| Scene status | `idle`, `pending`, `ready`, `fallback` |

**Lifecycle**

1. **Before first paint** — `PRELOADER_INIT_SCRIPT` runs in `<head>`. If the visitor prefers reduced motion or `sessionStorage["portfolio:preloader-seen"] === "1"`, it sets `data-preloader="skip"` and returns. Otherwise it marks the session key, sets `data-preloader="active"`, and arms a `12s` watchdog. Any storage/script error falls through to `"done"`.
2. **CSS shell** — `html[data-preloader="active"]` locks scrolling with `overflow: hidden !important` and paints the reserved scrollbar gutter dark (`scrollbar-gutter: stable` on `<html>` prevents a width shift when it unlocks). `skip` and `done` hide `[data-preloader-overlay]` before paint. The `<noscript>` style hides the overlay and releases scroll if JS never runs.
3. **Gate** — the mounted `Preloader` starts its masked entrance animation and collects three signals:
   - `document.fonts.ready` → weight `0.30`
   - above-the-fold, non-lazy images decoded (`waitForHeroImages`) → weight `0.20`
   - WebGL scene status from `HeroVisual` (`ready` or `fallback`) → weight `0.50`
   
   If the scene is permanently unavailable (`fallback`), the remaining two signals share the full bar. Progress never reaches 100 until the gate opens; while waiting it is capped at 99 and incomplete progress at 97. Below-the-fold/lazy images never gate the loader.
4. **Minimum display** — `PRELOADER_MIN_DURATION` (`1200ms`) ensures the opening title is not a flash even if assets are ready earlier.
5. **Safety cap** — `PRELOADER_MAX_DURATION` (`6000ms`) opens the gate with whatever is ready. If the WebGL scene still was not ready, `expireSceneForVisit()` marks it `fallback` + `sceneTimedOut`; `reportSceneStatus` ignores any late readiness, so the hero keeps the **static poster for the rest of that visit** (no late-mount crossfade).
6. **Exit + hero handoff** — when the gate opens, the counter tweens to 100 and `startExit()` builds one GSAP master timeline: overlay content lifts/fades, the curtain slides up (`yPercent: -100`), and the hero's paused intro timeline (`registerHeroIntro`) is inserted at `HERO_INTRO_OFFSET` (`0.3s`) and played. Curtain exit and hero reveal are a single continuous timeline. Lenis is stopped while `loading` and started when the phase reaches `revealing`; the CSS scroll lock is released when the attribute becomes `done`.
7. **Completion** — `onComplete` sets `data-preloader="done"` and phase `done`; the `Preloader` component returns `null`, unmounting the overlay.
8. **Skip path** — on a repeat visit in the same tab session or with reduced motion, the store phase becomes `skipped`, the overlay never animates, Lenis is never stopped, and the hero plays its intro immediately (or not at all under reduced motion). The session key is per-tab `sessionStorage`; a reload in the same tab skips, while a new tab/session shows the preloader once.
9. **Live preference change** — if reduced motion is toggled while loading or revealing, the effect immediately sets `data-preloader="done"` and calls `skipPreloader()`, tearing down the gate and timeline.

The inline `12s` watchdog only exists as a last resort if the app bundle never hydrates; the React gate's `6s` cap handles the normal "assets slow/failed" path.

### Hero WebGL pipeline

The hero visual is designed so that first paint is cheap, the 3D chunk is optional, and failure always degrades to the same layout.

**1. SSR and first paint — static poster**

`HeroVisual` renders `HeroPoster`: a decorative `aspect-square` element whose artwork is a pre-rendered in-house image set via CSS `image-set()` — AVIF first, WebP fallback, separate dark/light variants switched by `[data-theme="light"]` (`.hero-poster-art` in `globals.css`). The image is a single decode instead of layered CSS gradients, SVG strokes, and spinning arcs. The corner captions (`Fig. 01`, `Liquid Chrome`) live in `HeroVisual` and stay fixed while the visual crossfades.

**2. Hydration and capability gates**

- `useHydrated()` uses `useSyncExternalStore` with a server snapshot of `false` and client snapshot of `true`, avoiding hydration mismatch and setState-in-effect.
- `canUseWebGLHero()` (`src/lib/webgl.ts`) rejects:
  - `prefers-reduced-motion: reduce`
  - `navigator.connection.saveData`
  - `navigator.deviceMemory <= 1`
  - missing `WebGLRenderingContext` / `WebGL2RenderingContext`
  
  The WebGL API probe is a cheap property check cached for the session (it does not create a throwaway GL context, which would warm the GPU process during hydration). The real R3F context creation is what can fail; an error boundary and a `webglcontextlost` listener catch that.
- `HeroVisual` reports `pending`/`ready`/`fallback` to the preloader store. If the gate's cap already expired, `showScene` stays false and the poster remains.

**3. Deferred mount after FCP**

Creating a GL context and warming the shader cache can keep the GPU process busy for hundreds of milliseconds and delay FCP if it runs before the first compositor frame. `HeroVisual` waits for a `first-contentful-paint` entry via `PerformanceObserver` (`buffered: true`) or a `1200ms` fallback timer, then mounts the scene. The poster and preloader shell paint immediately; the scene loads behind them.

**4. Lazy chunk and R3F canvas**

`HeroScene` is loaded with `next/dynamic(..., { ssr: false, loading: () => null })`, so Three.js and R3F exist only in that client chunk. The `<Canvas>` is transparent over the hero backdrop with:

- `dpr={[1, 1.75]}`
- camera `[0, 0, 7.5]`, `fov: 35`, `near: 0.1`, `far: 40`
- `frameloop={active && canRender ? "always" : "never"}`
- a custom `gl` factory that sets `renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production"` (synchronous shader info-log checks block the main thread on a cold cache; real failures still fall back via the error boundary/context loss)

`active` is `inView && !document.hidden`, driven by an `IntersectionObserver` on the visual slot and a `visibilitychange` listener. The render loop stops when the hero scrolls out of view or the tab is hidden.

**5. Scene graph and readiness**

`ChromeScene` (`src/components/webgl/hero-scene.tsx`) renders:

- a noise-displaced `icosahedronGeometry` (radius `1.5`, detail `32`) using `ChromeMaterial`
- an orbital torus ring (`torusGeometry`) and an accent satellite sphere on an elliptical orbit

Shader compilation is asynchronous: `gl.compileAsync(scene, camera)` links every program using `KHR_parallel_shader_compile` where available, with a `4s` safety timer. `canRender` flips only when compilation resolves, so the canvas does not force a synchronous link on its first draw. The scene reports `onReady` after **3 rendered frames**, ensuring the studio map and first chrome frame are actually on screen.

**6. The liquid-chrome material**

`ChromeMaterial` (`src/components/webgl/chrome-material.ts`) is a local `ShaderMaterial` subclass — Drei was removed so there is no heavy material dependency and no runtime environment prefilter:

- **Vertex shader:** 3D simplex noise (Ashima Arts / Stefan Gustavson, MIT) displaces vertices by `position * (noise * uDistort² + uRadius)`, passing world normal and world position to the fragment shader.
- **Studio map:** instead of a network HDR or PMREM bake, a `1024×512` `CanvasTexture` is painted once per theme from the active CSS palette tokens (`--poster-highlight`, `--accent`, `--poster-mid`, `--poster-deep`) and a per-theme `LIGHTING` preset. It paints a ceiling → horizon → floor gradient, warm accent pool, key highlight, rim wrap-around, and a contrast band for the light theme.
- **Fragment shader:** reflects the view vector and samples the equirectangular studio map three ways — a sharp lobe (`bias 0.9`), a soft, heavily blurred lobe (`bias 3.4`) for the body of the chrome, and a secondary sheen lobe using a bent normal (`+0.22, 0.3, 0.0`) blended by Fresnel. Result is tinted by `uTint`, scaled by `uIntensity`, shaded slightly toward the silhouette, then through Three's tonemapping/colorspace chunks.
- **Runtime properties:** `color`, `time`, and `distort` accessors write to the `THREE.Color`/uniforms, which lets GSAP tween theme colors and `useFrame` drive noise and energy without re-creating the material.

**7. Per-frame behavior**

Inside `useFrame` (`dt` clamped to `0.1s`, smoothing `1 - exp(-dt * 3.2)` for frame-rate independence):

- `material.time = elapsedTime * 1.1` drives the liquid morph.
- Pointer position is tracked across the whole window (touch pointers ignored) and smoothed; it tilts/rotates the root group and adds gentle idle sway.
- Scroll progress (`clamp(scrollY / innerHeight, 0, 1)`) is smoothed and sinks, rolls (`rotation.z`), and shrinks the object as the hero leaves.
- `material.distort` lerps toward a base value plus pointer energy and scroll progress.
- The satellite travels along its orbit ellipse.

**8. Theme, crossfade, fallback, cleanup**

- On a theme switch, the studio texture is repainted from the new CSS tokens, `material.setEnvironment(texture, intensity)` swaps it in, and GSAP tweens the blob tint, satellite accent, and ring color over `DURATION.cinematic` using `EASE.swift`. Textures, materials, and tweens are disposed/killed in effect cleanups.
- When ready, the poster and canvas crossfade over `--duration-reveal`; on `transitionend` the poster unmounts so its CSS layers stop doing compositing work. Until ready (or on failure) the poster stays visible underneath.
- A scene error or `webglcontextlost` calls `handleFailure`, sets `failed`, reports `fallback`, and keeps the poster for the visit. R3F calls `gl.forceContextLoss()` on unmount, so the context-loss listener checks an `aliveRef` after a microtask, ignoring intentional teardown (for example, toggling reduced motion on) and allowing the scene to mount again later.
- If reduced motion is enabled live, `HeroVisual` stops rendering the scene and returns to the poster. If it is disabled again and capability checks pass, the scene can mount again.

### Theme system

**Default and persistence**

- Dark is the default on a first visit, **regardless of the OS `prefers-color-scheme`**, as an art-direction decision.
- `THEME_INIT_SCRIPT` in `<head>` reads `localStorage["theme"]` and, only if it is `"light"` or `"dark"`, sets `html[data-theme]` before first paint. Errors (blocked storage, etc.) are swallowed.
- `src/app/layout.tsx` renders `<html data-theme="dark" suppressHydrationWarning>`. `color-scheme` is set per theme so form controls and scrollbars match.
- The `useTheme` store reads `document.documentElement.dataset.theme`, writes `localStorage` (inside try/catch), dispatches `portfolio:themechange` for the current tab, and listens for `storage` events so other tabs follow along.

**Animated switch**

`toggleTheme(origin?)` → `transitionTheme(next, origin)` in `src/hooks/use-theme.ts`:

1. If the theme is unchanged, do nothing.
2. If reduced motion is preferred, apply instantly.
3. Otherwise, the origin is the **centre of the toggle button** (`getBoundingClientRect()`), for pointer and keyboard activation alike, so the wave always reads as coming from the control that triggered it.
4. Reveal style and softness come from `THEME_REVEAL` in `src/lib/theme-reveal.ts` (`{ style: "circle", softnessPx: 28 }`). `style` can be `"circle"`, `"wipe"` (diagonal sweep), or `"fade"`; `softnessPx` is the constant-width feathered edge of the circular wave (`0` gives a crisp circle). Duration and easing are read from `--duration-reveal` (`900ms`) and `--ease-signature` (`cubic-bezier(0.16, 1, 0.3, 1)`). `parseCssDuration()` handles both `ms` and `s` serialisations of computed custom properties (`"900ms"` vs `"0.9s"`).
5. If `document.startViewTransition` exists:
   - call `startViewTransition(() => applyTheme(next))`
   - once `transition.ready` resolves, animate `::view-transition-new(root)` with Web Animations keyframes built by `revealKeyframes()` over `--duration-reveal` / `--ease-signature`
   - crisp circle: `clip-path: circle(0px at x y)` → `circle(farthestCornerRadius at x y)`; wipe: diagonal `polygon()`; fade: `opacity: 0 → 1`
   - soft circle: `html[data-theme-reveal="soft"]::view-transition-new(root)` receives a `radial-gradient` mask in `globals.css`, and the animation grows `mask-size` / `mask-position` around the origin. The radius overshoots by the feather width so the farthest corner is fully opaque at 100%.
   - `globals.css` disables the default View Transitions cross-fade and layers old/new roots (`z-index: 1` / `2`) for a clean reveal. A run token makes sure an aborted transition cannot clear the state of the newer one during rapid toggles.
   - **Viewport changes mid-wave:** mobile browser chrome can change `innerHeight` while the wave is running (URL bar collapsing, entering fullscreen on the first tap, rotation). A `resize` listener calls `KeyframeEffect.setKeyframes()` with geometry recomputed for the live `innerWidth`/`innerHeight` (both the View Transition animation and the Web Animations veil), so the mask still covers the bottom edge instead of leaving the old theme visible in a strip until the transition snaps. The listener is removed when the reveal settles.
6. If View Transitions is unavailable: append a fixed, `aria-hidden`, `pointer-events-none` veil carrying `data-theme={next}` (so `var(--canvas)` resolves to the **next** theme — dark tokens therefore also exist under `[data-theme="dark"]`, not only `:root`), animate it with the same keyframes via `Element.animate()`, then apply the theme and remove the veil when the animation finishes. If the Web Animations API is also unavailable, apply the theme instantly. A click during a running fallback reveal is ignored until it settles.
7. The icon swap is a Motion `AnimatePresence mode="wait"` rotation/scale animation that respects `useReducedMotion`. The button exposes `aria-label="Dark mode"` and `aria-pressed={isDark}`.

The WebGL scene receives `theme` from `useTheme()` and responds as described in the [Hero WebGL pipeline](#hero-webgl-pipeline), so canvas colors, lighting, studio map, and ring stay in sync with CSS tokens.

### Design tokens

`src/app/globals.css` is the source of truth. Colors are plain CSS custom properties on `:root, [data-theme="dark"]` (dark — the `[data-theme="dark"]` selector lets the fallback veil resolve dark tokens on a nested element) and `[data-theme="light"]`, then mapped into Tailwind with `@theme inline`; `@custom-variant dark` binds Tailwind's `dark:` variant to `data-theme="dark"`.

| Token | Dark — “After Hours” | Light — “Daylight Studio” | Usage |
| --- | --- | --- | --- |
| `--canvas` | `#0a0a0c` | `#f1ede4` | Page background |
| `--surface` | `#121216` | `#e7e2d6` | Cards, panels |
| `--surface-raised` | `#1b1b21` | `#faf8f2` | Raised/hovered panels |
| `--ink` | `#f2eee3` | `#171613` | Primary text |
| `--ink-muted` | `#a39e93` | `#5e594f` | Secondary text |
| `--ink-faint` | `#8a857b` | `#686157` | Tertiary labels, meta |
| `--line` | `rgba(242, 238, 227, 0.14)` | `rgba(23, 22, 19, 0.14)` | Hairline borders |
| `--accent` | `#ffb25c` | `#9b4305` | Tungsten accent: CTAs, active states, highlights |
| `--accent-strong` | `#ffc88a` | `#843a05` | Accent hover / pressed |
| `--on-accent` | `#1a1206` | `#fff8ee` | Text/icons on accent surfaces |
| Poster tokens | `--poster-highlight: #f4efe2`, `--poster-mid: #2b2b35`, `--poster-deep: #08080b` | `--poster-highlight: #ffffff`, `--poster-mid: #ddd5c4`, `--poster-deep: #9c927f` | Hero poster + WebGL studio map fallback |

> The light `--ink-faint` and `--accent` values in `globals.css` are slightly darker than the original palette notes in `docs/design/design-direction.md` so small labels and accent text clear AA contrast on `--surface` and tinted chips. Treat `globals.css` as authoritative if the two ever differ.

**Typography** — three variable fonts via `next/font`:

- Display: **Bricolage Grotesque** → `font-display`, used for the hero name and section titles (`text-display-xl` … `text-display-sm` are fluid `clamp()` scales with tight tracking and line-height below 1).
- Body: **Manrope** → `font-sans`.
- Labels/numerals: **JetBrains Mono** → `font-mono text-label` (`0.6875rem`, `0.14em` tracking, uppercase).

**Layout** — `max-w-page` (`90rem`), `max-w-copy` (`42rem`), `px-gutter` (`clamp(1.25rem, 4vw, 2.5rem)`), `py-section` (`clamp(6rem, 12vw, 11rem)`), `h-header` (`4.5rem`), radii `rounded-tag` / `rounded-card` / `rounded-panel`. `scroll-padding-top: var(--spacing-header)` keeps anchor targets clear of the sticky header.

**Motion** — durations and staggers are CSS variables on `:root`, mirrored for JS in `src/lib/motion.ts` (a unit test keeps them in sync):

| Role | CSS token | JS constant | GSAP ease |
| --- | --- | --- | --- |
| Hover/press snap | `--duration-instant: 120ms` | `DURATION.instant` | — |
| Buttons, toggles | `--duration-micro: 240ms` | `DURATION.micro` | — |
| Menus, overlays | `--duration-ui: 420ms` | `DURATION.ui` | — |
| Text/image reveals, theme wave | `--duration-reveal: 900ms` | `DURATION.reveal` | `EASE.signature` (`expo.out`) |
| Preloader exit, hero | `--duration-cinematic: 1400ms` | `DURATION.cinematic` | `EASE.swift` (`power2.inOut`) |
| Staggers | `--stagger-tight/base/loose`: `60 / 90 / 140ms` | `STAGGER.tight/base/loose` | — |

CSS easings: `--ease-signature: cubic-bezier(0.16, 1, 0.3, 1)`, `--ease-swift: cubic-bezier(0.65, 0, 0.35, 1)`, `--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1)`. Motion principles: animate `transform` and `opacity` only, one signature moment per section, consistent stagger, and quiet in-between states.

### Accessibility

Accessibility is treated as part of the rendering architecture, not a checklist applied at the end.

- **Semantics & landmarks:** `<header>`, labelled `<nav>` regions, `<main id="main" tabIndex={-1}>`, `<section aria-labelledby="…">` with matching heading IDs, `<footer>`, and one `<h1>` in the hero. Projects use `<article>`/`<ul>` and are intentionally display-only (no dead links); testimonials use `<figure>`/`<blockquote>`/`<figcaption>`.
- **Skip link:** first focusable element; becomes visible on focus (`focus:not-sr-only`) and jumps to `<main>`, which is focusable with `tabIndex={-1}` and `outline-none` to avoid a redundant focus ring.
- **Focus visibility:** global `:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }`. Focus styling is never removed without an equivalent replacement.
- **Keyboard operation:** native `<button>` and in-page `<a>` elements throughout (skip link, nav, section CTAs, back-to-top, theme toggle, mobile menu, theme transitions). Demo-only project cards, social names, and the email address are plain text, so keyboard users never land on controls that do nothing.
- **Mobile menu (`MobileMenu`):** `role="dialog"`, `aria-modal="true"`, labelled; opens with focus on Close; traps Tab/Shift+Tab within focusable elements; closes on Escape, on link selection, or when the viewport reaches `48rem`; locks body scroll (`overflow: hidden`); restores focus to the previously focused element (or the trigger); the panel carries `data-lenis-prevent`; enter/exit via Motion respects `useReducedMotion`.
- **Pinned Work + keyboard:** focusing a card scrolls the pinned scene to center it (via Lenis, or native `scrollTo` when Lenis is absent), so the desktop horizontal layout never hides focused content outside the clipped viewport.
- **Theme toggle:** real button with `aria-pressed`, keyboard activation uses the button center as the reveal origin, and the icon is `aria-hidden`.
- **Decorative content:** hero visual/poster, grain overlay, cursor follower, marquee duplicate copy, decorative numerals/arrows are `aria-hidden` where they do not add information. The marquee is exposed as a labelled group with one non-duplicated list.
- **Contrast:** light-theme `--ink-faint` and `--accent` were darkened specifically so small text clears 4.5:1 on both `--canvas` and `--surface` (including accent-tinted chips); `on-accent` contrast stays above 6:1. State is never communicated by color alone.
- **Pause/stop:** the marquee pauses on hover and `:focus-within`; the cursor follower and magnetic hover effects are opt-in enhancements only.
- **Reduced motion (tiered):**

| Feature | Under `prefers-reduced-motion: reduce` |
| --- | --- |
| Preloader | Skipped before first paint by the head script; no overlay, no scroll lock |
| Smooth scroll | No Lenis instance; native scrolling and native anchor jumps |
| Hero intro | No intro timeline; content stays in its natural visible state |
| Work / Process | No pin, no scrub, no horizontal translation; stacked layouts with no GSAP scenes |
| Reveals / parallax / count-ups | Not created (`MOTION_OK_QUERY` contexts absent); SSR content remains visible |
| WebGL hero | Never mounted; static poster stays |
| Marquee | Static wrapped list, duplicate removed, no keyframe loop |
| Cursor follower / magnetic | Follower not mounted; magnetic movement disabled |
| Theme switch | Instant, no circular reveal or wipe |
| Mobile menu / theme icon | Animation removed or reduced to a near-instant state change |

Live preference changes are observed through `matchMedia` subscriptions and GSAP `matchMedia` contexts, not just read once at load. For example, enabling reduced motion mid-session tears down Lenis, reverts GSAP contexts, skips an active preloader, and switches the hero back to the poster.

### Performance

The performance work is concentrated on the critical path — first paint, the preloader gate, and the jump from poster to WebGL:

- **Static shell first.** HTML, CSS, fonts, and the preloader shell are server-rendered. The head scripts are tiny inline IIFEs with no dependencies.
- **WebGL is optional and late.** Three.js/R3F live in a separate dynamically imported chunk, mounted only when capability checks pass and after FCP, behind a preloader that can proceed without it. Context creation never delays first paint.
- **No heavy 3D runtime work.** Drei is not used. The hero uses a local `ShaderMaterial` and a `1024×512` painted `CanvasTexture` sampled directly; there is no external HDR download and no runtime PMREM environment prefilter. Shader programs are linked with `compileAsync` (with a 4s failsafe) and the canvas stays at `frameloop="never"` until compilation completes. `debug.checkShaderErrors` is disabled in production.
- **Bounded GPU cost.** DPR is capped at `[1, 1.75]`; the render loop pauses when the hero leaves the viewport or the tab is hidden; the poster (and its CSS work) unmounts as soon as the crossfade finishes.
- **Pre-rendered hero poster.** The first-paint visual is a single AVIF/WebP image decode instead of layered CSS gradients, SVG filters, and spinning arcs, keeping the GPU process free for the first frame.
- **Images.** `next/image` serves AVIF/WebP (`next.config.ts`), uses responsive `sizes`, blur placeholders from `image-blur.ts`, and fixed aspect-ratio containers/hidden overflow. Intrinsic dimensions are stored in `content.ts`.
- **Fonts.** `next/font/google` self-hosts at build time, uses variable fonts with `display: "swap"`, and limits subsets to `latin`. `ScrollTrigger.refresh()` runs after `fonts.ready` for accurate pin measurements.
- **No layout shift.** The scrollbar gutter is reserved (`scrollbar-gutter: stable`) so locking/unlocking scroll does not change page width; fixed-size media and fixed header height prevent image/font-driven reflow. The preloader sits above already-rendered content, so its exit reveals the page in place.
- **Animation hygiene.** Animations stay on `transform`/`opacity`; `will-change: transform` is used sparingly (the horizontal Work track, cursor follower, and magnetic wrapper); GSAP contexts revert and dispose on cleanup; Lenis and listeners are destroyed on unmount.
- **Last recorded audit.** The Phase 10 local production audit recorded **Lighthouse desktop 99 / 100 / 100 / 100** and **CLS 0**. Scores depend on hardware, network, extensions, and content, so treat these as a baseline and re-run Lighthouse after meaningful changes.

### SEO & metadata

- **Root metadata (`src/app/layout.tsx`)** is generated from `siteConfig`: title template, description, application name, authors/creator, keywords, canonical `/`, robots `index, follow`, Open Graph (`website`, `en_US`, 1200×630 `/og-image.jpg`), Twitter `summary_large_image`, Apple web-app metadata, and the touch icon. `viewport` sets `colorScheme: "dark light"` and `themeColor: "#0a0a0c"`.
- **PWA (`src/app/manifest.ts`, `public/icons/`)**: emits `/manifest.webmanifest` with `display: "standalone"`, `start_url: "/"`, dark `theme_color`/`background_color`, and 192/512/maskable icons, so an installed site opens without the browser URL bar. `MobileFullscreen` (`src/components/layout/mobile-fullscreen.tsx`) additionally requests fullscreen once per mobile session on the first tap, where the browser supports it (Android Chrome); iOS Safari ignores the request and relies on the installed PWA.
- **JSON-LD (`src/lib/structured-data.ts`)** builds a schema.org `@graph` with `ProfilePage`, `WebSite`, and `Person` (name, role, image, location, `knowsAbout` skills — no dead email/social links). `page.tsx` serializes it and replaces `<` with `\u003c` to prevent script breakout.
- **Sitemap (`src/app/sitemap.ts`)** emits the single canonical URL (sections are in-page anchors) with `lastModified`, `changeFrequency: "monthly"`, and priority `1`.
- **Robots (`src/app/robots.ts`)** allows all user agents and points to `${siteConfig.url}/sitemap.xml` with the host set.
- **Content structure:** one `<h1>`, labelled sections with descriptive headings, descriptive `alt` text for project and About images, and meaningful link text for every in-page anchor.
- **Domain changes:** update `siteConfig.url` in `src/lib/site.ts` (it drives canonical, OG URL, JSON-LD IDs/URLs, sitemap, and robots) and replace `public/og-image.jpg` if branding changes.

---

## Project structure

```text
.
├─ .github/
│  └─ workflows/
│     └─ ci.yml                     # checks + e2e jobs (Node 24, npm cache)
├─ docs/
│  ├─ design/
│  │  └─ design-direction.md        # art direction, palette, type, motion rationale
│  └─ superpowers/
│     └─ specs/
│        └─ 2026-12-30-cinematic-portfolio-design.md   # full product/technical spec
├─ public/
│  ├─ og-image.jpg                  # 1200×630 Open Graph / Twitter image
│  └─ images/
│     ├─ about-studio.jpg           # About visual
│     ├─ hero-poster-dark.avif/.webp
│     ├─ hero-poster-light.avif/.webp
│     └─ work-01.jpg … work-04.jpg  # project covers
├─ src/
│  ├─ app/
│  │  ├─ favicon.ico
│  │  ├─ globals.css                # tokens, @theme, base, preloader/shell CSS, pinned layouts, poster art
│  │  ├─ layout.tsx                 # fonts, metadata, head scripts, global shell, overlays
│  │  ├─ manifest.ts                # PWA manifest (standalone display, icons)
│  │  ├─ page.tsx                   # section composition + JSON-LD
│  │  ├─ robots.ts                  # /robots.txt
│  │  └─ sitemap.ts                 # /sitemap.xml
│  ├─ components/
│  │  ├─ layout/
│  │  │  ├─ footer.tsx              # footer navigation, display-only socials, copyright
│  │  │  ├─ grain-overlay.tsx       # fixed SVG feTurbulence film grain
│  │  │  ├─ header.tsx              # sticky top bar
│  │  │  ├─ mobile-fullscreen.tsx   # first-tap fullscreen request on mobile
│  │  │  ├─ mobile-menu.tsx         # dialog overlay, focus trap, scroll lock
│  │  │  ├─ preloader.tsx           # gate UI, progress counter, exit timeline
│  │  │  ├─ smooth-scroll.tsx       # Lenis store, GSAP ticker/ScrollTrigger sync, anchor handling
│  │  │  ├─ theme-toggle.tsx        # accessible toggle + button-centre reveal origin
│  │  │  └─ wordmark.tsx            # studio wordmark link
│  │  ├─ scroll/
│  │  │  └─ reveal.tsx              # Reveal + MaskedLines primitives
│  │  ├─ sections/
│  │  │  ├─ hero.tsx                # hero layout + paused intro timeline
│  │  │  ├─ selected-work.tsx       # pinned horizontal Work / stacked fallback
│  │  │  ├─ about.tsx               # bio, parallax visual, stats count-up, marquee
│  │  │  ├─ process.tsx             # pinned Process story / stacked fallback
│  │  │  ├─ testimonials.tsx        # quote cards
│  │  │  └─ contact.tsx             # display-only email pill + social names
│  │  ├─ ui/
│  │  │  ├─ button.tsx              # token-based button/anchor variants
│  │  │  ├─ container.tsx           # page-width wrapper
│  │  │  ├─ cursor-follower.tsx     # "View" cursor follower (progressive)
│  │  │  ├─ icons.tsx               # Moon/Sun/utility icons
│  │  │  ├─ magnetic.tsx            # Motion magnetic hover wrapper
│  │  │  ├─ marquee.tsx             # CSS skills marquee + reduced-motion list
│  │  │  ├─ section-heading.tsx     # index/eyebrow/title/description block
│  │  │  ├─ section.tsx             # section wrapper primitive
│  │  │  └─ tag.tsx                 # pill/tag primitive
│  │  └─ webgl/
│  │     ├─ chrome-material.ts      # local ShaderMaterial (noise vertex + chrome fragment)
│  │     ├─ hero-poster.tsx         # static poster div
│  │     ├─ hero-scene.tsx          # R3F Canvas, ChromeScene, studio texture, compileAsync
│  │     └─ hero-visual.tsx         # capability gates, FCP deferral, crossfade/fallback
│  ├─ hooks/
│  │  ├─ use-media-query.ts         # live matchMedia subscription
│  │  ├─ use-prefers-reduced-motion.ts
│  │  └─ use-theme.ts               # theme store + reveal orchestration/fallback
│  └─ lib/
│     ├─ cn.ts                      # clsx + tailwind-merge
│     ├─ content.ts                 # projects, about, stats, skills, process, testimonials
│     ├─ gsap.ts                    # browser-only ScrollTrigger registration/config
│     ├─ image-blur.ts              # base64 blur placeholders (generated from artwork)
│     ├─ motion.ts                  # JS mirror of CSS duration/stagger/ease tokens
│     ├─ preloader-script.ts        # server-safe constants + pre-paint inline script
│     ├─ preloader.ts               # gate store, readiness signals, hero intro handoff
│     ├─ scroll.ts                  # gsap.matchMedia query strings
│     ├─ site.ts                    # global site config/persona/nav/socials
│     ├─ structured-data.ts         # schema.org ProfilePage graph
│     ├─ theme.ts                   # theme types + pre-paint inline script
│     ├─ theme-reveal.ts            # reveal config + geometry/WAAPI keyframes + duration parsing
│     └─ webgl.ts                   # WebGL capability/cost gates
├─ tests/
│  ├─ e2e/
│  │  ├─ helpers.ts                 # theme/preloader presets for tests
│  │  ├─ accessibility.spec.ts      # skip link, focus outlines, menu trap/Escape/return
│  │  ├─ preloader.spec.ts          # first visit gate, unmount, session/reload skip
│  │  ├─ reduced-motion.spec.ts     # skipped preloader, poster only, no pins/Lenis/cursor, live toggle
│  │  ├─ theme.spec.ts              # default, stored pre-paint theme, toggle, persistence, keyboard
│  │  ├─ visual.spec.ts             # hero + work snapshots (reduced motion, deterministic poster)
│  │  └─ visual.spec.ts-snapshots/  # win32 pixel baselines
│  └─ unit/
│     ├─ cn.test.ts
│     ├─ hooks.test.tsx             # useMediaQuery, usePrefersReducedMotion, useTheme
│     ├─ motion.test.ts             # JS motion tokens vs globals.css
│     ├─ preloader-script.test.ts   # session/reduced-motion skip, watchdog, storage failures
│     ├─ preloader-store.test.ts    # readiness, scene status/fallback, phase transitions, timer
│     ├─ structured-data.test.ts    # JSON-LD graph shape/values
│     ├─ theme.test.ts              # stored theme script + fallbacks
│     ├─ theme-reveal.test.ts       # reveal geometry, keyframes, mask math, duration parsing
│     └─ webgl.test.ts              # feature probe cache + live gates
├─ .nvmrc                           # Node 24
├─ eslint.config.mjs
├─ next.config.ts
├─ package.json / package-lock.json
├─ playwright.config.ts
├─ tsconfig.json
└─ vitest.config.mts
```

**Where to look first**

| If you want to change… | Start here |
| --- | --- |
| Studio brand, contact details, nav, socials, copyright, production URL | `src/lib/site.ts` |
| PWA manifest, icons, mobile fullscreen | `src/app/manifest.ts`, `public/icons/`, `src/components/layout/mobile-fullscreen.tsx` |
| Projects, bio, stats, skills, process steps, testimonials | `src/lib/content.ts` |
| Colors, typography, spacing, shell/pin/poster CSS | `src/app/globals.css` (rationale in `docs/design/design-direction.md`) |
| Motion durations/easings for JS | `src/lib/motion.ts` (keep in sync with CSS) |
| Preloader behavior/readiness | `src/lib/preloader.ts`, `src/lib/preloader-script.ts`, `src/components/layout/preloader.tsx` |
| Hero 3D visuals, shader, studio lighting | `src/components/webgl/` |
| Hero WebGL eligibility/deferral/fallback | `src/components/webgl/hero-visual.tsx`, `src/lib/webgl.ts` |
| Pinning/scroll scenes | `src/components/sections/selected-work.tsx`, `process.tsx`, `src/lib/scroll.ts` |
| Scroll/anchor behavior | `src/components/layout/smooth-scroll.tsx` |
| Theme transition or persistence | `src/hooks/use-theme.ts`, `src/lib/theme-reveal.ts`, `src/lib/theme.ts`, `src/components/layout/theme-toggle.tsx` |
| Metadata, sitemap, robots, JSON-LD | `src/app/layout.tsx`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/lib/structured-data.ts` |
| Tests and CI | `tests/`, `vitest.config.mts`, `playwright.config.ts`, `.github/workflows/ci.yml` |

---

## Page composition

| Order | Element | File | Desktop (motion allowed) | Mobile / reduced motion |
| --- | --- | --- | --- | --- |
| — | **Preloader** (overlay) | `components/layout/preloader.tsx` | Masked name intro, real counter, curtain exit handing off to hero intro | Skipped before paint; no overlay |
| 0 | **Header** (sticky) | `components/layout/header.tsx` | Wordmark, inline nav, theme toggle | Wordmark, theme toggle, Menu button → full-screen dialog |
| 1 | **Hero** (top of page; `<h1>`, no section id) | `components/sections/hero.tsx` | Paused GSAP intro played by preloader; poster upgrades to WebGL after FCP | Reduced motion: no intro, poster only |
| 2 | **Selected Work** (`#work`) | `components/sections/selected-work.tsx` | Pinned horizontal scrub, progress bar, counter, tilt, focus-aware scrolling | Stacked cards; per-card reveals only when motion allowed |
| 3 | **About + Skills** (`#about`) | `components/sections/about.tsx` | Parallax studio image, count-up stats, infinite CSS marquee | No parallax/count-up under reduced motion; static wrapped skills list |
| 4 | **Process** (`#process`) | `components/sections/process.tsx` | Pinned four-step scrub story with rail/markers/counter | Stacked steps; reveals only when motion allowed |
| 5 | **Testimonials** (`#testimonials`) | `components/sections/testimonials.tsx` | Staggered reveals | Static visible cards |
| 6 | **Contact** (`#contact`) | `components/sections/contact.tsx` | Reveal + display-only email pill and social names (not links) | Reveal only |
| 7 | **Footer** | `components/layout/footer.tsx` | Wordmark, nav index, display-only socials, copyright line, back-to-top | Same, responsive grid |
| — | **Global overlays** | `grain-overlay.tsx`, `cursor-follower.tsx`, `mobile-fullscreen.tsx` | Grain at `--grain-opacity`; "View" follower on opt-in fine pointers | Grain stays; follower not mounted on touch/reduced motion; first tap requests fullscreen on supported mobile browsers |

The hero's "Scroll to explore" link, header nav, footer nav, and footer "Back to top" all target section/`#top` anchors and are handled by the Lenis anchor interceptor when smooth scrolling is active.

---

## Customizing content

The site is built so content changes do not require component rewrites. Content is typed and imported directly.

### 1. Site-wide identity — `src/lib/site.ts`

`siteConfig` drives metadata, JSON-LD, hero copy, header/footer links, contact CTA, and the preloader wordmark:

```ts
export const siteConfig = {
  name: "After Hours", // studio brand, split across two lines in hero/preloader
  role: "Designer & Creative Developer",
  url: "https://adrianvale.studio", // production origin: canonical, OG, sitemap, JSON-LD
  email: "hello@adrianvale.studio", // display-only text (no mailto link)
  location: "Lisbon",
  copyright: "© 2027 Hossein Douzandeh. All rights reserved.",
  hero: { tagline, availability, volume },
  nav: [{ label, href }, …],
  socials: ["GitHub", "LinkedIn", "Instagram", "Dribbble"], // display-only names
} as const;
```

Changing `name` automatically updates the split two-line wordmark in the preloader and hero, the metadata title, JSON-LD, footer, and the header wordmark (which renders `siteConfig.name` plus an accent full stop). `copyright` is a fixed display string shown in the footer (not derived from the current year). Update `url` when attaching a custom domain, and replace the icons in `public/icons/` if the brand mark changes.

### 2. Sections content — `src/lib/content.ts`

- `projects` — 4 entries with `slug`, `title`, `year`, `tags`, `description`, and `image { src, alt, width, height, blurDataURL }`. Work cards are display-only (no external links). The `01/04` counter and horizontal pin distance are data-driven from `projects.length`.
- `about` — bio paragraphs and the studio visual (`src`, `alt`, dimensions, blur placeholder).
- `stats` — value/suffix/label for the three count-up stats.
- `skills` — items rendered in the About marquee.
- `processSteps` — step number, title, description, and outputs. The Process pin height and counter derive from `processSteps.length`.
- `testimonials` — quote, name, role, initials. The desktop grid is `md:grid-cols-3`, so keep three entries or adjust that class.

Editorial section headings and eyebrow copy (for example “Work that moves.”, “A director's eye. An engineer's hands.”, contact description) live inline in their section components rather than in `content.ts`.

### 3. Images and social assets

- **Project covers / About visual:** place replacements in `public/images/` and update the corresponding `src`, `alt`, `width`, and `height` in `content.ts`. `next/image` handles responsive AVIF/WebP generation.
- **Blur placeholders:** `src/lib/image-blur.ts` holds tiny base64 JPEG previews keyed by image (`work-01` … `work-04`, `about-studio`). These are generated from the artwork — regenerate/replace them to match new images instead of hand-editing the base64 by hand, and keep the keys in sync with `content.ts`.
- **Hero poster:** `public/images/hero-poster-{dark,light}.{avif,webp}` are referenced by `.hero-poster-art` and `[data-theme="light"] .hero-poster-art` in `globals.css`. Replace both formats for both themes if you want a new first-paint visual. The live WebGL object is independent of these files; keep its palette tokens in sync if you change the theme colors.
- **Open Graph image:** `public/og-image.jpg` is a static 1200×630 image. Replace it when branding changes; the alt text is built in `layout.tsx`.

### 4. Theme and motion tokens

- Colors, spacing, type scale, radii, easing, and durations live in `src/app/globals.css`. If you change a color or accent, also check `readHeroPalette()` fallbacks in `src/components/webgl/hero-scene.tsx` (it reads CSS tokens first, with hardcoded fallbacks) and the poster tokens so the static fallback matches the live scene.
- **Theme reveal:** edit `THEME_REVEAL` in `src/lib/theme-reveal.ts` to switch between the `"circle"`, `"wipe"`, and `"fade"` styles or to tune `softnessPx` (the feathered edge width; `0` = crisp circle). Its timing uses `--duration-reveal` and `--ease-signature`. If you change `softnessPx` to `0`, the soft-mask CSS rule is simply unused.
- If you change JS-driven durations/easings, update both `globals.css` and `src/lib/motion.ts`; `tests/unit/motion.test.ts` exists to catch drift. Keep new text combinations at AA contrast, especially on `--surface` and tinted accent chips.
- Fonts are wired in `src/app/layout.tsx` (`next/font`) and mapped to `--font-display`, `--font-sans`, `--font-mono` inside `@theme inline` in `globals.css`.

### 5. Links, PWA and forms

There is no backend or form handler. Only real, working destinations are linked: header/footer/mobile nav anchors, hero CTAs (`#work`, `#contact`), "Scroll to explore", "Back to top", the skip link, and the wordmark (`/`). Demo-only content — project cards, the "Elsewhere" social names (in the contact section and footer), and the email address (contact section and mobile menu) — is intentionally rendered as plain, non-clickable text so no visitor lands on a dead page, 404 profile, or broken `mailto:`. When real destinations exist, turn them back into `<a>` elements (and restore `href` fields in `siteConfig.socials` / `content.ts` if you want them data-driven). Adding a real contact form would be a new feature: handle submission server-side or via a hosted form endpoint — the current architecture is static/prerendered by design.

**Fullscreen on mobile.** Mobile browsers do not let a page hide the URL bar in a normal tab on load. Two layers cover it:

1. **Installed PWA** — `src/app/manifest.ts` declares `display: "standalone"`, so adding the site to the home screen opens it full screen without browser chrome. `public/icons/` holds the 192, 512, maskable 512, and Apple touch icons; `layout.tsx` sets `appleWebApp` metadata and the legacy `apple-mobile-web-app-capable` meta.
2. **First-tap fullscreen** — `src/components/layout/mobile-fullscreen.tsx` listens for the first `click` on a coarse-pointer viewport (`max-width: 768px`) and calls `document.documentElement.requestFullscreen({ navigationUI: "hide" })` once per session (guarded by `sessionStorage["portfolio:fullscreen-attempted"]`). Android Chrome enters fullscreen; iOS Safari does not support fullscreen on the root element and simply ignores the call. Users can always leave fullscreen with the browser's back/swipe gesture.

### 6. If you add a Content-Security-Policy

The root document intentionally uses two inline `<head>` scripts (`THEME_INIT_SCRIPT`, `PRELOADER_INIT_SCRIPT`) and one inline JSON-LD script. If you introduce a CSP, allow those (hashes or nonces) so theme and preloader behavior keep working before hydration.

---

## Testing

The test strategy is split by cost and confidence:

- **Vitest unit tests** cover logic that is easy to get subtly wrong and expensive to debug through a browser.
- **Playwright E2E tests** run against a production build and verify the integrated behaviors users depend on: preloader gate, theme persistence without FOUC, reduced-motion fallbacks, pinned Work scrolling, and keyboard accessibility.
- **Visual snapshots** lock the deterministic states (reduced-motion poster hero and stacked Work) on Windows.

### Unit tests — Vitest

Configuration: `vitest.config.mts` — `@` alias to `src`, `include: ["tests/unit/**/*.test.{ts,tsx}"]`, default `environment: "node"`, `restoreMocks: true`. Hook tests that need DOM opt in with a `// @vitest-environment jsdom` docblock and use `@testing-library/react`.

| File | Coverage focus |
| --- | --- |
| `preloader-script.test.ts` | Pre-paint script: session skip, reduced-motion skip, watchdog behavior, setup-failure fallback, reduced-motion query parity |
| `preloader-store.test.ts` | Readiness signals, scene status/fallback rules, timed-out visit, phase transitions, hero intro handoff, above-the-fold image gate |
| `webgl.test.ts` | Cached WebGL probe, live reduced-motion/data-saver/device-memory gates |
| `theme.test.ts` | Theme init script: stored light/dark, invalid values, storage exceptions |
| `theme-reveal.test.ts` | Farthest-corner radius, wipe polygon, soft mask gradient, circle/wipe/fade keyframes, CSS duration parsing (`ms`/`s`) |
| `structured-data.test.ts` | ProfilePage/WebSite/Person graph shape, IDs, URLs, skills; no dead email/social links |
| `motion.test.ts` | JS duration/stagger/ease tokens stay in sync with `globals.css` |
| `cn.test.ts` | Conditional classes + Tailwind conflict merging |
| `hooks.test.tsx` | `useMediaQuery`, `usePrefersReducedMotion`, `useTheme` (storage, events, cross-tab sync) |

Run with `npm test` / `npm run test:unit`, or `npm run test:unit:watch` while iterating.

### E2E tests — Playwright

Configuration: `playwright.config.ts`.

- Test directory `tests/e2e`, `fullyParallel: true`, `forbidOnly` in CI, retries `2` in CI, workers `2` in CI.
- Projects: `desktop-chromium` (Desktop Chrome, viewport `1350×940`) and `mobile-chromium` (Pixel 7 device profile).
- `webServer`: `npm run start -- --port 3000`, `reuseExistingServer: !process.env.CI`, timeout `120s`. Playwright waits for `http://localhost:3000`; it does **not** build the app for you.
- Locale `en-US`, timezone `UTC`; trace on first retry; screenshot only on failure.
- `expect.timeout: 10s`; `toHaveScreenshot` uses `maxDiffPixelRatio: 0.01` and `animations: "disabled"`.
- Snapshot path template includes project and platform: `{testDir}/{testFilePath}-snapshots/{arg}-{projectName}-{platform}{ext}`.

| Spec | What it verifies |
| --- | --- |
| `preloader.spec.ts` | First-visit overlay shows and gates, then unmounts; repeat/reload in the same session skips it |
| `theme.spec.ts` | Dark default; stored light theme applied before hydration (no FOUC, JS chunks blocked while CSS stays); toggle, persistence, keyboard operation; Web Animations veil fallback without View Transitions |
| `content.spec.ts` | Studio brand in the hero; project cards and social/email content are display-only and never navigate; footer copyright line; installable standalone PWA manifest |
| `mobile-fullscreen.spec.ts` | Mobile only: one fullscreen request on the first tap (`navigationUI: "hide"`) and none on desktop |
| `reduced-motion.spec.ts` | Skipped preloader; static poster with no WebGL; no pins, Lenis, marquee animation, or custom cursor; reveals remain visible; live reduced-motion toggle both ways |
| `work.spec.ts` | Desktop pinned horizontal track travel and counter; compact stacked layout; reduced-motion stacked fallback |
| `accessibility.spec.ts` | Skip link target, visible focus outlines, mobile menu focus trap / scroll lock / Escape / focus return |
| `visual.spec.ts` | Hero snapshots for dark/light × desktop/mobile and the Work section in reduced-motion dark mode (deterministic poster, no WebGL) |

**Running locally**

```bash
npm run build
npm run test:e2e
```

Locally Playwright drives your installed Google Chrome via `channel: "chrome"` so no browser download is needed. To use Playwright's bundled Chromium instead:

```bash
npx playwright install chromium
PW_CHANNEL=chromium npm run test:e2e
```

CI sets `CI=true`, which makes `localChannel` undefined so Playwright uses the bundled Chromium installed by `npx playwright install --with-deps chromium`.

**Visual snapshots**

Baselines live in `tests/e2e/visual.spec.ts-snapshots/` and are captured on Windows (`win32`) with installed Chrome. Font rasterization and scrollbar metrics differ across platforms, so `visual.spec.ts` is skipped on non-`win32` platforms unless `VISUAL_BASELINES` is set. Refresh them intentionally after UI changes:

```bash
npx playwright test visual --update-snapshots
```

Review the updated PNGs before committing. On another platform, set `VISUAL_BASELINES=1` to run/refresh there, but do not mix baselines from different platforms in one commit.

---

## CI/CD & deployment

### GitHub Actions (`.github/workflows/ci.yml`)

Triggers: pull requests, pushes to `main`, and manual `workflow_dispatch`. Concurrency cancels superseded runs per workflow+ref; permissions are `contents: read`; `NEXT_TELEMETRY_DISABLED=1`.

| Job | Runs on | Steps |
| --- | --- | --- |
| **checks** — “Lint, typecheck & unit tests” | `ubuntu-latest`, timeout 15 min | `actions/checkout@v7` → `actions/setup-node@v7` (Node 24, npm cache) → `npm ci` → `npm run lint` → `npm run typecheck` → `npm run test:unit` |
| **e2e** — “Production build & E2E (Playwright)” | `ubuntu-latest`, timeout 25 min, `needs: checks` | checkout + setup-node (Node 24) → `npm ci` → `npx playwright install --with-deps chromium` → `npm run build` → `npm run test:e2e` → upload `playwright-report/` + `test-results/` as an artifact on failure (7-day retention) |

The visual snapshot spec is skipped on Linux CI by design, so CI does not fail on platform-specific pixel diffs. The rest of the suite runs across both the desktop and mobile projects, with device-appropriate test skips inside specs (for example, pinned Work assertions are desktop-only).

### Deploy on Vercel

The repository is intentionally zero-config for Vercel — there is no `vercel.json` and no custom deploy workflow or secrets. Next.js is auto-detected.

1. Push the repository to GitHub.
2. In Vercel: **Add New → Project → Import** the repository.
3. Keep the defaults — Framework `Next.js`, build `next build`, Node 24 — and deploy. No environment variables are required.
4. Every pull request gets a Preview deployment; merges to `main` deploy to Production automatically.

After attaching a custom domain, update `siteConfig.url` in `src/lib/site.ts` (and re-generate `public/og-image.jpg` if branding changes) so canonical URLs, Open Graph, sitemap, robots, and JSON-LD all use the production origin.

---

## Engineering conventions

- **Keep the server boundary clean.** Add `"use client"` only to the smallest component that needs state, effects, browser APIs, or animation. Metadata, JSON-LD, fonts, and content composition stay in Server Components.
- **Respect the motion ownership matrix.** Before animating a property, check which system already owns it on that element. Do not animate the same property with GSAP and Motion (or Motion and CSS) simultaneously.
- **Animate transforms and opacity.** Avoid layout-triggering properties. Use the shared tokens in `globals.css` / `src/lib/motion.ts`; do not invent one-off durations or easings that drift from the system. Keep CSS and JS motion tokens in sync.
- **Always implement the reduced-motion path.** New scroll scenes should use `gsap.matchMedia()` with `MOTION_OK_QUERY` / `PIN_QUERY` / `COMPACT_MOTION_QUERY` (or an equivalent `usePrefersReducedMotion` gate) and keep SSR content visible and usable. Test live preference flips when behavior changes.
- **Clean up external resources.** `useGSAP` contexts must revert; `matchMedia` contexts must be reverted; Lenis must be destroyed; R3F textures, materials, and GSAP color tweens must be disposed/killed in effect cleanups.
- **Preserve SSR/first paint invariants.** Theme- and preloader-critical state is set by head scripts before React; keep server snapshots deterministic. Do not introduce layout shifts: reserve dimensions, keep the scrollbar gutter stable, and avoid mounting heavy GPU work before FCP.
- **Accessibility is part of done.** Use semantic elements, label controls, keep focus visible, manage focus in overlays, and verify with keyboard and reduced-motion tests. Fixed/pinned scenes must remain keyboard-reachable.
- **Add tests where they pay off.** Pure logic, scripts, stores, token parity, and feature gates belong in Vitest; integrated browser behaviors and regressions belong in Playwright. Update visual baselines only for intentional UI changes and review them.
- **Content lives in data files.** Prefer extending `siteConfig` / `content.ts` types and data over hardcoding copy across components.
- **Next.js 16 note.** This project targets Next.js 16, whose APIs and conventions can differ from older releases. Before changing framework-level code, consult the bundled docs in `node_modules/next/dist/docs/`.

---

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `npm run test:e2e` fails to connect or shows stale UI | The Playwright config starts `npm run start`, which serves an existing `.next` build. Run `npm run build` first and stop any stale server on port 3000. Locally `reuseExistingServer` is enabled, so a leftover process can be reused unintentionally. |
| Playwright cannot launch a browser locally | By default local runs use installed Google Chrome (`channel: "chrome"`). Install Chrome, or run `npx playwright install chromium` and then `PW_CHANNEL=chromium npm run test:e2e`. |
| E2E tests fail on a non-Windows machine | Only the visual snapshot spec is platform-gated; other specs should pass. If a visual baselines mismatch occurs, it is expected on non-`win32`; baselines are Windows-specific. Refresh deliberately with `npx playwright test visual --update-snapshots` (or set `VISUAL_BASELINES=1` to run on another platform). |
| Hero shows the still poster instead of the 3D scene | Expected when `prefers-reduced-motion: reduce` is active, data saver is on, `navigator.deviceMemory <= 1`, WebGL is unavailable, the scene errored or lost its context, or the preloader's 6s cap expired before the scene was ready. Headless/CI browsers often fall back by design. |
| Theme flashes on load | The pre-paint theme script depends on inline scripts and `localStorage`. If storage is blocked, dark remains the default. If you add a CSP, allow the inline scripts. |
| Pinned sections do not pin | Pinning only exists at `min-width: 1024px` with `prefers-reduced-motion: no-preference`. Below that, under reduced motion, or without JS, the stacked layout is the intended fallback. ScrollTrigger is refreshed after fonts load. |
| Unit tests fail on `motion.test.ts` | A duration, stagger, or easing was changed in only one place. Update both `src/app/globals.css` and `src/lib/motion.ts` (and the matching GSAP ease strings). |
| Preloader stays visible in a local check | Check the console for a hydration/runtime error, confirm JavaScript is enabled and inline scripts are not blocked, and remember the session flag `portfolio:preloader-seen` in `sessionStorage` means a reload in the same tab skips it. Clearing site data or opening a new tab restores the first-visit view. |

---

## Credits & license

- **Content:** After Hours (studio brand), the projects, testimonials, and all visual assets are in-house showcase material. No stock photography or third-party assets are bundled.
- **Design & development:** Hossein Douzandeh.
- **Fonts:** Bricolage Grotesque, Manrope, and JetBrains Mono, served via `next/font/google`; each is distributed under the SIL Open Font License 1.1.
- **3D simplex noise:** the GLSL implementation in `src/components/webgl/chrome-material.ts` is adapted from Ashima Arts / Stefan Gustavson (MIT).
- **Libraries:** Next.js, React, Tailwind CSS, GSAP, Lenis, Motion, Three.js, and testing tools retain their respective licenses.
- **License:** no license file is included in this repository. Add an explicit license before distributing or reusing the code.

---

## Documentation

- **Design direction & tokens:** `docs/design/design-direction.md` — concept, palette, typography, layout, motion rationale, accessibility notes.
- **Product & technical specification:** `docs/superpowers/specs/2026-12-30-cinematic-portfolio-design.md` — goals, anti-goals, architecture sketch, preloader/theme/WebGL section specs, resolved decisions, phase history.
- **Token source of truth:** `src/app/globals.css` (if design notes and CSS disagree on a value, the CSS plus its contrast comments win).
- **This README:** setup, architecture, testing, CI, deployment, and customization guide.
