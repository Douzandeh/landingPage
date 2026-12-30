import { useSyncExternalStore } from "react";
import type { gsap } from "gsap";
import { PRELOADER_REDUCED_MOTION_QUERY } from "@/lib/preloader-script";

/**
 * Preloader gate + hero-intro handoff.
 *
 * The preloader, hero and WebGL visual live in different parts of the tree, so
 * they share this small module-level store: readiness signals from the page,
 * the loading phase, and the hero's paused intro timeline (which the preloader
 * places inside its exit master timeline so curtain exit -> hero reveal is one
 * continuous GSAP timeline).
 */

export {
  HERO_INTRO_OFFSET,
  PRELOADER_INIT_SCRIPT,
  PRELOADER_MAX_DURATION,
  PRELOADER_MIN_DURATION,
  PRELOADER_SAFETY_TIMEOUT,
  PRELOADER_SESSION_KEY,
} from "@/lib/preloader-script";

export type PreloaderPhase = "loading" | "revealing" | "done" | "skipped";
export type SceneStatus = "idle" | "pending" | "ready" | "fallback";

export type PreloaderState = {
  phase: PreloaderPhase;
  fontReady: boolean;
  imagesReady: boolean;
  sceneStatus: SceneStatus;
  /** The cap expired before the WebGL scene was ready: poster only this visit. */
  sceneTimedOut: boolean;
};

const INITIAL_STATE: PreloaderState = {
  phase: "loading",
  fontReady: false,
  imagesReady: false,
  sceneStatus: "idle",
  sceneTimedOut: false,
};

let state: PreloaderState = INITIAL_STATE;
const listeners = new Set<() => void>();

function setState(patch: Partial<PreloaderState>) {
  const next = { ...state, ...patch };
  const changed = (Object.keys(patch) as Array<keyof PreloaderState>).some(
    (key) => state[key] !== next[key],
  );
  if (!changed) return;
  state = next;
  for (const listener of listeners) listener();
}

export function subscribePreloader(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getPreloaderState() {
  return state;
}

export function getServerPreloaderState() {
  return INITIAL_STATE;
}

/** Current preloader state for client components. */
export function usePreloaderState() {
  return useSyncExternalStore(
    subscribePreloader,
    getPreloaderState,
    getServerPreloaderState,
  );
}

/** True when this visit should not show the preloader at all. */
export function preloaderShouldSkip() {
  if (typeof document === "undefined") return false;
  return (
    document.documentElement.dataset.preloader === "skip" ||
    window.matchMedia(PRELOADER_REDUCED_MOTION_QUERY).matches
  );
}

export function markFontsReady() {
  setState({ fontReady: true });
}

export function markImagesReady() {
  setState({ imagesReady: true });
}

/**
 * WebGL scene lifecycle reported by `HeroVisual`:
 * pending (chunk loading / first frames) -> ready | fallback.
 */
export function reportSceneStatus(status: SceneStatus) {
  // The cap already forced the poster for this visit: ignore late readiness.
  if (state.sceneTimedOut && status !== "fallback") return;
  // The scene already failed / is not used: never re-mount it this visit.
  if (status === "ready" && state.sceneStatus === "fallback") return;
  if (
    status === "pending" &&
    (state.sceneStatus === "ready" || state.sceneStatus === "fallback")
  ) {
    return;
  }
  setState({ sceneStatus: status });
}

/**
 * Safety cap expired while the WebGL scene was still not ready: keep the
 * static poster for the rest of the visit (no late-mount crossfade).
 */
export function expireSceneForVisit() {
  if (state.sceneStatus === "ready") return;
  setState({ sceneStatus: "fallback", sceneTimedOut: true });
}

/** Live reduced-motion toggle during the preloader: skip to the page now. */
export function skipPreloader() {
  if (state.phase === "loading" || state.phase === "revealing") {
    setState({ phase: "skipped" });
  }
}

export function setPreloaderPhase(phase: "revealing" | "done") {
  setState({ phase });
}

export function finishPreloader() {
  setState({ phase: "done" });
}

let heroIntroTimeline: gsap.core.Timeline | null = null;

/**
 * Called by the hero when it builds its paused intro timeline. Returns `true`
 * when it should play right away on its own (skipped preloader or already past
 * the loading phase); `false` means the preloader will take it and start it
 * inside the exit master timeline.
 */
export function registerHeroIntro(timeline: gsap.core.Timeline): boolean {
  heroIntroTimeline = timeline;
  if (preloaderShouldSkip()) {
    skipPreloader();
    return true;
  }
  return state.phase !== "loading";
}

export function unregisterHeroIntro(timeline: gsap.core.Timeline) {
  if (heroIntroTimeline === timeline) heroIntroTimeline = null;
}

export function takeHeroIntro() {
  const timeline = heroIntroTimeline;
  heroIntroTimeline = null;
  return timeline;
}

/**
 * Waits for above-the-fold, non-lazy images to decode. Below-the-fold images
 * (`loading="lazy"` or outside the viewport) never gate the preloader.
 */
export async function waitForHeroImages() {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  const viewportHeight = window.innerHeight || 0;
  const images = Array.from(
    document.querySelectorAll<HTMLImageElement>("img"),
  ).filter((img) => {
    if (img.loading === "lazy") return false;
    const rect = img.getBoundingClientRect();
    return rect.top < viewportHeight && rect.bottom > 0;
  });
  await Promise.all(images.map((img) => img.decode().catch(() => undefined)));
}
