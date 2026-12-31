import type { TransitionEventHandler } from "react";
import { cn } from "@/lib/cn";

/**
 * Static hero visual: the glass/chrome orb inside its orbital frame.
 *
 * It is both the SSR first paint and the permanent fallback (reduced motion,
 * no WebGL, low power). The artwork is a pre-rendered, in-house image of the
 * original CSS/SVG orb (light + dark variants served via `image-set` as AVIF
 * with a WebP fallback; see `.hero-poster-art` in globals.css). Rendering the
 * layered gradients, SVG strokes and spinning arcs in CSS cost the GPU
 * process ~0.5s on a cold visit, pushing First Contentful Paint past 1s;
 * decoding one small image paints in a single pass.
 *
 * Purely decorative (`aria-hidden`); the corner captions live in `HeroVisual`.
 */
export function HeroPoster({
  className,
  onTransitionEnd,
}: {
  className?: string;
  onTransitionEnd?: TransitionEventHandler<HTMLDivElement>;
}) {
  return (
    <div
      aria-hidden="true"
      onTransitionEnd={onTransitionEnd}
      className={cn(
        "hero-poster-art relative aspect-square w-full select-none",
        className,
      )}
    />
  );
}
