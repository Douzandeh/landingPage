type NavigatorWithHints = Navigator & {
  /** Non-standard but widely available (Chromium); 0.25–8 GB, bucketed. */
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

let webglSupported: boolean | null = null;

/** Create a throwaway context once, then release it immediately. */
function detectWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ??
      canvas.getContext("webgl") ??
      canvas.getContext("experimental-webgl");
    if (!gl) return false;
    (gl as WebGLRenderingContext)
      .getExtension("WEBGL_lose_context")
      ?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Whether this device/browser can mount the WebGL hero scene at all.
 * Cached for the lifetime of the page: probing creates a real GL context.
 */
export function isWebGLSupported(): boolean {
  if (typeof document === "undefined") return false;
  if (webglSupported === null) webglSupported = detectWebGL();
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
