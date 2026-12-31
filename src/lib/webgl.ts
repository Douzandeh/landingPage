type NavigatorWithHints = Navigator & {
  /** Non-standard but widely available (Chromium); 0.25–8 GB, bucketed. */
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

let webglSupported: boolean | null = null;

/**
 * Whether this browser exposes the WebGL APIs at all. This is a cheap feature
 * check on purpose: creating a throwaway GL context here used to spawn a second
 * context during hydration, which blocks the main thread while the GPU process
 * warms up. The R3F scene creates the real context; if that fails, its error
 * boundary reports the fallback and the static poster stays.
 */
export function isWebGLSupported(): boolean {
  if (typeof window === "undefined") return false;
  if (webglSupported === null) {
    webglSupported =
      typeof window.WebGLRenderingContext !== "undefined" ||
      typeof window.WebGL2RenderingContext !== "undefined";
  }
  return webglSupported;
}

/**
 * Whether this visit should use the WebGL hero scene instead of the static
 * poster. The reduced-motion and data-saver/low-memory checks are evaluated
 * on every call (they can change live); only the WebGL probe is cached.
 */
export function canUseWebGLHero(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  const nav = window.navigator as NavigatorWithHints;
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory <= 1) return false;
  return isWebGLSupported();
}
