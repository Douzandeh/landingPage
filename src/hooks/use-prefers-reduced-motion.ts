"use client";

import { useSyncExternalStore } from "react";

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getSnapshot() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/** SSR/prerender: assume motion is allowed, then hydrate with the real value. */
function getServerSnapshot() {
  return false;
}

/**
 * Shared reduced-motion gate for JS-driven motion (Lenis, GSAP timelines).
 * Motion components keep using `useReducedMotion` from `motion/react`.
 */
export function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
