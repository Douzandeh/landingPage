import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/cn";

type TagProps = ComponentPropsWithoutRef<"span"> & {
  /** Show a small accent dot before the label (e.g. availability). */
  dot?: boolean;
};

/** Small mono chip for tags, skills, and status labels. */
export function Tag({ dot = false, className, children, ...props }: TagProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-tag border border-line bg-surface/60 px-2.5 py-1 font-mono text-label uppercase text-ink-muted",
        className,
      )}
      {...props}
    >
      {dot ? <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" /> : null}
      {children}
    </span>
  );
}
