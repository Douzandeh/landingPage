"use client";

import { useCallback, useSyncExternalStore } from "react";
import { THEME_EVENT, THEME_STORAGE_KEY, isTheme, type Theme } from "@/lib/theme";
import {
  THEME_REVEAL,
  isSoftCircle,
  parseCssDuration,
  revealKeyframes,
  softRevealMask,
  type ThemeRevealConfig,
  type ThemeRevealOrigin,
  type ThemeRevealViewport,
} from "@/lib/theme-reveal";

export type ThemeOrigin = ThemeRevealOrigin;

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

/** Read a design token (e.g. "--duration-reveal") from :root with a fallback. */
function readCssToken(name: string, fallback: string) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

function readDurationToken(name: string, fallbackMs: number) {
  return parseCssDuration(readCssToken(name, `${fallbackMs}ms`), fallbackMs);
}

/** Tracks the newest View Transitions run so an aborted one cannot clear shared state. */
let revealToken = 0;
let fallbackInProgress = false;

/**
 * Fallback for browsers without the View Transitions API: a fixed, aria-hidden
 * veil painted in the next theme's canvas colour and revealed with the same
 * Web Animations keyframes. No animation library is loaded on this path.
 */
function fallbackReveal(
  next: Theme,
  origin: ThemeRevealOrigin,
  viewport: ThemeRevealViewport,
  duration: number,
  easing: string,
  config: ThemeRevealConfig,
) {
  if (fallbackInProgress) return;
  if (typeof Element.prototype.animate !== "function") {
    applyTheme(next);
    return;
  }
  fallbackInProgress = true;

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
  ].join(";");

  if (isSoftCircle(config)) {
    const mask = softRevealMask(config.softnessPx);
    veil.style.setProperty("-webkit-mask-image", mask);
    veil.style.setProperty("mask-image", mask);
    veil.style.setProperty("-webkit-mask-repeat", "no-repeat");
    veil.style.setProperty("mask-repeat", "no-repeat");
  }

  document.body.appendChild(veil);

  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    applyTheme(next);
    veil.remove();
    fallbackInProgress = false;
  };

  try {
    const animation = veil.animate(revealKeyframes(config, origin, viewport), {
      duration,
      easing,
      fill: "forwards",
    });
    animation.finished.then(finish, finish);
  } catch {
    finish();
  }
}

function transitionTheme(next: Theme, origin?: ThemeOrigin) {
  if (getSnapshot() === next) return;

  // Reduced motion: switch instantly.
  if (prefersReducedMotion()) {
    applyTheme(next);
    return;
  }

  const viewport: ThemeRevealViewport = {
    width: window.innerWidth,
    height: window.innerHeight,
  };
  const center: ThemeRevealOrigin = origin ?? {
    x: viewport.width / 2,
    y: viewport.height / 2,
  };
  const duration = readDurationToken("--duration-reveal", 900);
  const easing = readCssToken(
    "--ease-signature",
    "cubic-bezier(0.16, 1, 0.3, 1)",
  );
  const config = THEME_REVEAL;

  // No View Transitions support: Web Animations veil fallback.
  if (typeof document.startViewTransition !== "function") {
    fallbackReveal(next, center, viewport, duration, easing, config);
    return;
  }

  const root = document.documentElement;
  const token = ++revealToken;
  const soft = isSoftCircle(config);

  if (soft) {
    // CSS in globals.css reads this attribute to attach the radial mask to
    // ::view-transition-new(root); the feather length is injected as a token.
    root.dataset.themeReveal = "soft";
    root.style.setProperty(
      "--theme-reveal-feather",
      `${Math.max(0, config.softnessPx)}px`,
    );
  } else {
    delete root.dataset.themeReveal;
  }

  const transition = document.startViewTransition(() => {
    applyTheme(next);
  });

  transition.ready
    .then(() => {
      if (revealToken !== token) return;
      root.animate(revealKeyframes(config, center, viewport), {
        duration,
        easing,
        // Keep the final mask/clip state applied after the animation ends.
        // Without `forwards`, the soft mask snaps back to `mask-size: auto`
        // (a small centred circle) for the frame between the animation
        // finishing and the View Transition tearing down its pseudo tree.
        fill: "forwards",
        pseudoElement: "::view-transition-new(root)",
      });
    })
    .catch(() => {
      // Transition was skipped (e.g. a newer toggle started); the theme change still applied.
    });

  transition.finished
    .finally(() => {
      if (revealToken !== token) return;
      delete root.dataset.themeReveal;
    })
    .catch(() => {
      // `finished` rejects only if a newer transition skipped this one.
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
