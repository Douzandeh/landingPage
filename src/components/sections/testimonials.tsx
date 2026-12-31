import { Reveal } from "@/components/scroll/reveal";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { testimonials } from "@/lib/content";
import { STAGGER } from "@/lib/motion";

/**
 * 04 — Testimonials: three lightweight quote cards that rise in with a small
 * stagger. Droppable without touching the rest of the page.
 */
export function Testimonials() {
  return (
    <Section
      id="testimonials"
      aria-labelledby="testimonials-title"
      className="border-t border-line"
    >
      <SectionHeading
        id="testimonials-title"
        index="04"
        eyebrow="Testimonials"
        titleLines={["Kind words,", "on the record."]}
      />

      <div className="mt-12 grid gap-4 md:mt-16 md:grid-cols-3 md:gap-6">
        {testimonials.map((testimonial, index) => (
          <Reveal
            key={testimonial.name}
            as="figure"
            y={28}
            delay={index * STAGGER.base}
            className="flex flex-col justify-between gap-8 rounded-card border border-line bg-surface/60 p-6 md:p-8"
          >
            <blockquote className="text-base leading-relaxed text-ink md:text-lg">
              &ldquo;{testimonial.quote}&rdquo;
            </blockquote>
            <figcaption className="flex items-center gap-3 border-t border-line pt-6">
              <span
                aria-hidden="true"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-canvas font-mono text-label uppercase text-accent"
              >
                {testimonial.initials}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ink">
                  {testimonial.name}
                </span>
                <span className="mt-0.5 block text-sm text-ink-muted">
                  {testimonial.role}
                </span>
              </span>
            </figcaption>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
