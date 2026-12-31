import { Reveal } from "@/components/scroll/reveal";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { siteConfig } from "@/lib/site";

/**
 * 05 — Contact CTA: large masked headline, display-only email pill, and
 * display-only social names (the demo persona has no live inbox or profiles).
 */
export function Contact() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="relative isolate overflow-hidden border-t border-line py-section"
    >
      {/* Ambient accent glow — same lit moment language as the hero. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(48% 60% at 22% 72%, color-mix(in oklab, var(--accent) 16%, transparent), transparent 72%)",
        }}
      />

      <Container>
        <SectionHeading
          id="contact-title"
          index="05"
          eyebrow="Contact"
          titleLines={["Have a story", "worth telling?"]}
          description="Currently booking select projects for 2026. Tell me what you're building — I usually reply within two working days."
        />

        <div className="mt-10 grid gap-10 md:mt-12 lg:grid-cols-12 lg:items-end">
          <Reveal className="lg:col-span-7">
            <p className="inline-flex h-14 select-none items-center justify-center rounded-full bg-accent px-7 font-sans text-base font-semibold text-on-accent">
              {siteConfig.email}
            </p>
          </Reveal>

          <Reveal delay={120} className="lg:col-span-5 lg:justify-self-end">
            <p className="font-mono text-label uppercase text-ink-faint">
              Elsewhere
            </p>
            <ul
              aria-label="Elsewhere"
              className="mt-4 flex flex-wrap gap-x-6 gap-y-2"
            >
              {siteConfig.socials.map((social) => (
                <li key={social} className="text-sm text-ink-muted">
                  {social}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
