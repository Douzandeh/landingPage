"use client";

import { useCallback, useSyncExternalStore } from "react";
import { THEME_EVENT, THEME_STORAGE_KEY, isTheme, type Theme } from "@/lib/theme";

export type ThemeOrigin = { x: number; y: number };

function getSnapshot(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function getServerSnapshot(): Theme {
  return "dark";
}

function applyTheme(next: Theme) {
  document.documentElement.dataset.theme = next;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Storage can be blocked (private mode / policies); the theme still applies for this visit.
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

function subscribe(onStoreChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY || !isTheme(event.newValue)) return;
    document.documentElement.dataset.theme = event.newValue;
    onStoreChange();
  };

  window.addEventListener(THEME_EVENT, onStoreChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(THEME_EVENT, onStoreChange);
    window.removeEventListener("storage", onStorage);
  };
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Read a design token (e.g. "--duration-cinematic") from :root with a fallback. */
function readCssToken(name: string, fallback: string) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

function fullRadius({ x, y }: ThemeOrigin) {
  return Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );
}

let wipeInProgress = false;

/** Fallback for browsers without the View Transitions API: a GSAP clip-path wipe. */
async function gsapWipe(next: Theme, origin: ThemeOrigin) {
  if (wipeInProgress) return;
  wipeInProgress = true;

  try {
    const { gsap } = await import("gsap");
    const { x, y } = origin;

    // The veil carries data-theme itself, so `var(--canvas)` resolves to the NEXT theme.
    const veil = document.createElement("div");
    veil.dataset.theme = next;
    veil.setAttribute("aria-hidden", "true");
    veil.style.cssText = [
      "position:fixed",
      "inset:0",
      "z-index:70",
      "pointer-events:none",
      "background:var(--canvas)",
      `clip-path:circle(0px at ${x}px ${y}px)`,
    ].join(";");
    document.body.appendChild(veil);

    const durationMs =
      Number.parseFloat(readCssToken("--duration-cinematic", "1400ms")) || 1400;

    gsap.to(veil, {
      clipPath: `circle(${fullRadius(origin)}px at ${x}px ${y}px)`,
      duration: durationMs / 1000,
      ease: "power2.inOut",
      onComplete: () => {
        applyTheme(next);
        veil.remove();
        wipeInProgress = false;
      },
      onInterrupt: () => {
        veil.remove();
        wipeInProgress = false;
      },
    });
  } catch {
    wipeInProgress = false;
    applyTheme(next);
  }
}

function transitionTheme(next: Theme, origin?: ThemeOrigin) {
  if (getSnapshot() === next) return;

  // Reduced motion: switch instantly.
  if (prefersReducedMotion()) {
    applyTheme(next);
    return;
  }

  const center: ThemeOrigin = origin ?? {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
  };

  // No View Transitions support: GSAP clip-path wipe fallback.
  if (typeof document.startViewTransition !== "function") {
    void gsapWipe(next, center);
    return;
  }

  const duration =
    Number.parseFloat(readCssToken("--duration-cinematic", "1400ms")) || 1400;
  const easing = readCssToken("--ease-swift", "cubic-bezier(0.65, 0, 0.35, 1)");

  const transition = document.startViewTransition(() => {
    applyTheme(next);
  });

  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${center.x}px ${center.y}px)`,
            `circle(${fullRadius(center)}px at ${center.x}px ${center.y}px)`,
          ],
        },
        {
          duration,
          easing,
          pseudoElement: "::view-transition-new(root)",
        },
      );
    })
    .catch(() => {
      // Transition was skipped (e.g. a newer toggle started); the theme change still applied.
    });
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setTheme = useCallback((next: Theme, origin?: ThemeOrigin) => {
    transitionTheme(next, origin);
  }, []);

  const toggleTheme = useCallback((origin?: ThemeOrigin) => {
    transitionTheme(getSnapshot() === "dark" ? "light" : "dark", origin);
  }, []);

  return { theme, setTheme, toggleTheme };
}
