/**
 * Media queries used with `gsap.matchMedia()` so scroll scenes react live to
 * viewport and reduced-motion changes (no React state needed).
 */

/** Motion is allowed (reveals, count-ups, marquee via CSS). */
export const MOTION_OK_QUERY = "(prefers-reduced-motion: no-preference)";

/** Desktop + motion allowed: pinned horizontal Work and pinned Process story. */
export const PIN_QUERY =
  "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";

/** Below the pin breakpoint + motion allowed: stacked layouts with simple reveals. */
export const COMPACT_MOTION_QUERY =
  "(max-width: 1023px) and (prefers-reduced-motion: no-preference)";
