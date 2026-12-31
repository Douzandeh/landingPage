"use client";

import Lenis from "lenis";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import {
  REDUCED_MOTION_QUERY,
  usePrefersReducedMotion,
} from "@/hooks/use-prefers-reduced-motion";
import { gsap, ScrollTrigger } from "@/lib/gsap";

/** Anchor scrolls are time-based (Lenis' expo-out default easing). */
const ANCHOR_SCROLL_DURATION = 1.2;

// The single Lenis instance lives outside React state (it is an external
// system, created only in the browser) and is published to subscribers.
let activeLenis: Lenis | null = null;
const lenisListeners = new Set<() => void>();

function subscribeLenis(listener: () => void) {
  lenisListeners.add(listener);
  return () => {
    lenisListeners.delete(listener);
  };
}

function getLenisSnapshot() {
  return activeLenis;
}

function getLenisServerSnapshot(): Lenis | null {
  return null;
}

function publishLenis(next: Lenis | null) {
  activeLenis = next;
  for (const listener of lenisListeners) listener();
}

/**
 * The active Lenis instance, or `null` while smooth scrolling is off
 * (reduced motion, or before hydration). Used for `stop()`/`start()` and
 * programmatic scrolling in later phases.
 */
export function useLenis() {
  return useSyncExternalStore(
    subscribeLenis,
    getLenisSnapshot,
    getLenisServerSnapshot,
  );
}

function getAnchorFromEvent(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }
  const node = event.target instanceof Element ? event.target : null;
  return node?.closest<HTMLAnchorElement>('a[href^="#"]') ?? null;
}

/**
 * Lenis smooth scroll driven by the GSAP ticker and synced with ScrollTrigger.
 * Under `prefers-reduced-motion: reduce` no Lenis instance is created at all,
 * so the page keeps native scrolling. Wrap the app so its children hydrate
 * before smooth scrolling starts.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    // Guard against the first effect run after hydration, before the media
    // query snapshot has settled.
    if (
      prefersReducedMotion ||
      window.matchMedia(REDUCED_MOTION_QUERY).matches
    ) {
      return;
    }

    const instance = new Lenis({
      autoRaf: false, // driven by the GSAP ticker below
      lerp: 0.1,
    });

    const onScroll = () => ScrollTrigger.update();
    instance.on("scroll", onScroll);

    // GSAP's ticker passes seconds; Lenis expects milliseconds.
    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // In-page anchors (nav, footer, skip link): smooth scroll instead of the
    // native jump. `scroll-padding-top` on <html> keeps the sticky header from
    // covering the target heading.
    const onClick = (event: MouseEvent) => {
      const anchor = getAnchorFromEvent(event);
      if (!anchor) return;

      const hash = anchor.hash;
      if (!hash || hash === "#") return;

      const id = decodeURIComponent(hash.slice(1));
      const target = document.getElementById(id);
      if (!target) return;

      event.preventDefault();
      instance.scrollTo(target, { duration: ANCHOR_SCROLL_DURATION });
      // Keyboard and screen-reader users land on the target (e.g. the skip
      // link's <main tabindex="-1">), not back at the top of the page.
      if (target.hasAttribute("tabindex")) target.focus({ preventScroll: true });
      if (window.location.hash !== hash) {
        window.history.pushState(null, "", hash);
      }
    };
    document.addEventListener("click", onClick);

    publishLenis(instance);

    // Webfonts can settle after the first measure; re-measure pinned scenes
    // once they are ready (images use fixed aspect ratios / heights, so they
    // never shift layout).
    let disposed = false;
    document.fonts?.ready.then(() => {
      if (!disposed) ScrollTrigger.refresh();
    });

    return () => {
      disposed = true;
      document.removeEventListener("click", onClick);
      gsap.ticker.remove(tick);
      instance.destroy();
      if (activeLenis === instance) publishLenis(null);
    };
  }, [prefersReducedMotion]);

  return children;
}
