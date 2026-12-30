import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/cn";
import { Container } from "@/components/ui/container";

type SectionProps = ComponentPropsWithoutRef<"section"> & {
  /** Classes for the inner Container (outer `className` goes on the <section>). */
  containerClassName?: string;
};

/** Semantic section with consistent vertical rhythm and a centered Container. */
export function Section({ className, containerClassName, children, ...props }: SectionProps) {
  return (
    <section className={cn("relative py-section", className)} {...props}>
      <Container className={containerClassName}>{children}</Container>
    </section>
  );
}
