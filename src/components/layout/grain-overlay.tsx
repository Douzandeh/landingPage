/**
 * Film-grain overlay: a tiled, desaturated fractal-noise SVG at --grain-opacity.
 * Fixed, non-interactive, and sits above page chrome but below the preloader.
 */
const grainSvg =
  "<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>";

const grainBackground = `url("data:image/svg+xml,${encodeURIComponent(grainSvg)}")`;

export function GrainOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] opacity-[var(--grain-opacity)] mix-blend-overlay"
      style={{ backgroundImage: grainBackground }}
    />
  );
}
