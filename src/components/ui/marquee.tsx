import { cn } from "@/lib/cn";

type MarqueeGroupProps = {
  items: readonly string[];
  /** Marks the seamless-loop duplicate as decorative. */
  duplicate?: boolean;
};

function MarqueeGroup({ items, duplicate = false }: MarqueeGroupProps) {
  return (
    <ul
      aria-hidden={duplicate || undefined}
      className={cn(
        "flex-wrap items-center gap-x-8 gap-y-3 md:gap-x-12 motion-safe:flex-nowrap motion-safe:pr-8 md:motion-safe:pr-12",
        duplicate ? "hidden motion-safe:flex" : "flex",
        "motion-reduce:[&>li:last-child>span:last-child]:hidden",
      )}
    >
      {items.map((item) => (
        <li
          key={item}
          className="flex items-center gap-8 whitespace-nowrap md:gap-12"
        >
          <span className="font-display text-[clamp(1.5rem,3vw,2.75rem)] font-medium leading-none tracking-[-0.02em] text-ink">
            {item}
          </span>
          <span
            aria-hidden="true"
            className="text-sm leading-none text-accent md:text-base"
          >
            ✦
          </span>
        </li>
      ))}
    </ul>
  );
}

type MarqueeProps = {
  items: readonly string[];
  /** Accessible label for the list of skills/tools. */
  label: string;
  className?: string;
};

/**
 * Infinite, full-bleed skills marquee. The list is duplicated (one copy is
 * aria-hidden) and the track loops with a CSS keyframe animation; hover or
 * focus pauses it. Under reduced motion it becomes a static wrapped list with
 * the duplicate removed.
 */
export function Marquee({ items, label, className }: MarqueeProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "marquee relative flex overflow-hidden border-y border-line px-gutter py-6 motion-safe:px-0 md:py-8",
        className,
      )}
    >
      <div className="marquee-track flex w-full flex-wrap motion-safe:w-max motion-safe:flex-nowrap">
        <MarqueeGroup items={items} />
        <MarqueeGroup items={items} duplicate />
      </div>
    </div>
  );
}
