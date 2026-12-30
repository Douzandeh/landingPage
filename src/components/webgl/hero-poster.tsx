import { cn } from "@/lib/cn";

const ARC_MASK =
  "radial-gradient(farthest-side, transparent calc(100% - 1.5px), #000 calc(100% - 1.5px))";

/**
 * Static, CSS-only hero visual: a glass/chrome orb inside an orbital frame.
 * Phase 5 placeholder for the WebGL scene and its poster/fallback later.
 * Purely decorative (`aria-hidden`); every color comes from theme tokens.
 */
export function HeroPoster({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("relative aspect-square w-full select-none", className)}>
      {/* ambient accent glow */}
      <div
        className="absolute inset-[10%] rounded-full opacity-55 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, color-mix(in oklab, var(--accent) 45%, transparent) 0%, transparent 68%)",
        }}
      />

      {/* dashed orbit */}
      <div className="absolute inset-[2%] rounded-full border border-dashed border-line" />

      {/* accent arc — slowly rotating, paused under reduced motion */}
      <div
        className="absolute inset-[6.5%] rounded-full motion-safe:animate-[spin_28s_linear_infinite]"
        style={{
          background:
            "conic-gradient(from 200deg, transparent 0deg, transparent 230deg, var(--accent) 315deg, var(--accent-strong) 350deg, transparent 360deg)",
          WebkitMaskImage: ARC_MASK,
          maskImage: ARC_MASK,
        }}
      />

      {/* thin counter-rotating arc */}
      <div
        className="absolute inset-[13%] rounded-full motion-safe:animate-[spin_44s_linear_infinite_reverse]"
        style={{
          background:
            "conic-gradient(from 20deg, color-mix(in oklab, var(--ink) 22%, transparent) 0deg, transparent 70deg)",
          WebkitMaskImage: ARC_MASK,
          maskImage: ARC_MASK,
        }}
      />

      {/* orb */}
      <div
        className="absolute inset-[16%] overflow-hidden rounded-full border border-line"
        style={{
          background: [
            "radial-gradient(circle at 31% 26%, var(--poster-highlight) 0%, transparent 28%)",
            "radial-gradient(circle at 70% 76%, color-mix(in oklab, var(--accent) 80%, transparent) 0%, transparent 50%)",
            "radial-gradient(circle at 46% 40%, var(--poster-mid) 0%, var(--poster-deep) 82%)",
          ].join(", "),
          boxShadow:
            "inset 0 0 60px 0 color-mix(in oklab, var(--poster-deep) 65%, transparent), 0 30px 90px -24px color-mix(in oklab, var(--accent) 40%, transparent)",
        }}
      >
        {/* specular highlight */}
        <div className="absolute left-[20%] top-[13%] h-[15%] w-[30%] -rotate-[24deg] rounded-full bg-[var(--poster-highlight)] opacity-60 blur-[2px]" />
        {/* inner refraction ring */}
        <div className="absolute inset-[8%] rounded-full border border-white/10" />
      </div>

      {/* orbital ellipse crossing in front */}
      <div className="absolute left-[-4%] right-[-4%] top-1/2 h-[24%] -translate-y-1/2 -rotate-[14deg] rounded-[50%] border border-line" />

      {/* satellite dot on the orbit */}
      <div className="absolute right-[4%] top-[37%] size-1.5 rounded-full bg-accent shadow-[0_0_12px_var(--accent)]" />

      {/* technical captions in the square's corners */}
      <span className="absolute left-0 top-0 font-mono text-label uppercase text-ink-faint">
        Fig. 01
      </span>
      <span className="absolute bottom-0 right-0 font-mono text-label uppercase text-ink-faint">
        Liquid Chrome
      </span>
    </div>
  );
}
