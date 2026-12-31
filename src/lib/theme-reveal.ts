/**
 * Theme-reveal configuration and pure geometry/WAAPI helpers.
 *
 * The transition itself lives in `src/hooks/use-theme.ts`. This module owns the
 * tunable art direction (which reveal style, how soft the circular wave edge
 * is) and the keyframes shared by the View Transitions path and the Web
 * Animations veil fallback, so both stay in sync.
 */

export type ThemeRevealStyle = "circle" | "wipe" | "fade";

export type ThemeRevealOrigin = { x: number; y: number };

export type ThemeRevealViewport = { width: number; height: number };

export type ThemeRevealConfig = {
  /** How the incoming theme washes over the page. */
  style: ThemeRevealStyle;
  /**
   * Feathered edge of the circular wave in pixels. `0` renders a crisp circle.
   * Only applies to the `"circle"` style.
   */
  softnessPx: number;
};

export const THEME_REVEAL: ThemeRevealConfig = {
  style: "circle",
  softnessPx: 28,
};

/** True when the circle style should use a feathered mask instead of a clip. */
export function isSoftCircle(config: ThemeRevealConfig) {
  return config.style === "circle" && config.softnessPx > 0;
}

/**
 * Parse a CSS time token into milliseconds. Computed custom properties may be
 * serialised as either `"900ms"` or `"0.9s"` depending on the engine.
 */
export function parseCssDuration(
  value: string | null | undefined,
  fallbackMs: number,
) {
  const raw = (value ?? "").trim().toLowerCase();
  const amount = Number.parseFloat(raw);
  if (!Number.isFinite(amount) || amount <= 0) return fallbackMs;
  if (raw.endsWith("ms")) return amount;
  if (raw.endsWith("s")) return amount * 1000;
  return fallbackMs;
}

/** Distance from the origin to the farthest viewport corner. */
export function fullRevealRadius(
  origin: ThemeRevealOrigin,
  viewport: ThemeRevealViewport,
) {
  return Math.hypot(
    Math.max(origin.x, viewport.width - origin.x),
    Math.max(origin.y, viewport.height - origin.y),
  );
}

/** Diagonal triangle clip-path; at progress 1 it has cleared the viewport. */
export function wipeClipPath(progress: number) {
  const reach = Math.max(0, progress) * 220;
  return `polygon(0% 0%, ${reach}% 0%, 0% ${reach}%)`;
}

/**
 * Radial-gradient mask for the feathered circle. The mask box is a square
 * centred on the origin; `closest-side` makes `100%` equal half that square.
 */
export function softRevealMask(featherPx: number) {
  const feather = Math.max(0, featherPx);
  return `radial-gradient(circle closest-side at center, #000 calc(100% - ${feather}px), transparent 100%)`;
}

/**
 * Keyframes for the reveal target (the `::view-transition-new(root)` pseudo
 * element or the fallback veil). The soft circle animates mask-size/position
 * so the feather stays a constant pixel width as the wave grows; every other
 * style animates clip-path or opacity directly.
 */
export function revealKeyframes(
  config: ThemeRevealConfig,
  origin: ThemeRevealOrigin,
  viewport: ThemeRevealViewport,
): Keyframe[] {
  if (config.style === "fade") {
    return [{ opacity: 0 }, { opacity: 1 }];
  }

  if (config.style === "wipe") {
    return [
      { clipPath: wipeClipPath(0) },
      { clipPath: wipeClipPath(1) },
    ];
  }

  const radius = fullRevealRadius(origin, viewport);

  if (isSoftCircle(config)) {
    const feather = Math.max(0, config.softnessPx);
    // Overshoot by the feather so the farthest corner is fully opaque at 100%.
    const cover = radius + feather;
    return [
      {
        maskSize: "0px 0px",
        maskPosition: `${origin.x}px ${origin.y}px`,
      },
      {
        maskSize: `${cover * 2}px ${cover * 2}px`,
        maskPosition: `${origin.x - cover}px ${origin.y - cover}px`,
      },
    ];
  }

  return [
    { clipPath: `circle(0px at ${origin.x}px ${origin.y}px)` },
    {
      clipPath: `circle(${radius}px at ${origin.x}px ${origin.y}px)`,
    },
  ];
}
