import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type SectionHeadingProps = {
  /** id for the <h2> so the parent section can use aria-labelledby. */
  id?: string;
  /** Optional section number, e.g. "01". */
  index?: string;
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  className?: string;
};

/** Consistent section intro: mono eyebrow (with optional index) + display title + description. */
export function SectionHeading({
  id,
  index,
  eyebrow,
  title,
  description,
  align = "left",
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col",
        align === "center" ? "items-center text-center" : "items-start",
        className,
      )}
    >
      <p className="flex items-center gap-3 font-mono text-label uppercase text-ink-muted">
        {index ? <span className="text-accent">{index}</span> : null}
        <span aria-hidden="true" className="h-px w-6 bg-line" />
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-5 max-w-[18ch] font-display text-display-lg text-balance text-ink"
      >
        {title}
      </h2>
      {description ? (
        <p className="mt-5 max-w-copy text-base text-ink-muted md:text-lg">{description}</p>
      ) : null}
    </div>
  );
}
