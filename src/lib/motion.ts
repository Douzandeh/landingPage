/**
 * JS mirror of the motion tokens in `src/app/globals.css` (see
 * `docs/design/design-direction.md`). CSS uses the custom properties; GSAP and
 * other JS animation code read these so both stay in sync.
 */
export const DURATION = {
  instant: 120,
  micro: 240,
  ui: 420,
  reveal: 900,
  cinematic: 1400,
} as const;

export const STAGGER = {
  tight: 60,
  base: 90,
  loose: 140,
} as const;

/** GSAP ease strings matching `--ease-*` custom properties. */
export const EASE = {
  signature: "expo.out",
  swift: "power2.inOut",
  spring: "back.out(1.6)",
} as const;

/** Convert a token duration (ms) to GSAP's seconds. */
export function toSeconds(ms: number) {
  return ms / 1000;
}
