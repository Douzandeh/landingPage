import { Reveal } from "@/components/scroll/reveal";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Magnetic } from "@/components/ui/magnetic";
import { SectionHeading } from "@/components/ui/section-heading";
import { siteConfig } from "@/lib/site";

/**
 * 05 — Contact CTA: large masked headline, magnetic mailto CTA, and social
 * links.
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
            <Magnetic strength={0.32}>
              <Button href={`mailto:${siteConfig.email}`} size="lg">
                {siteConfig.email}
                <span
                  aria-hidden="true"
                  className="transition-transform duration-[var(--duration-micro)] ease-signature group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                >
                  ↗
                </span>
              </Button>
            </Magnetic>
          </Reveal>

          <Reveal delay={120} className="lg:col-span-5 lg:justify-self-end">
            <p className="font-mono text-label uppercase text-ink-faint">
              Elsewhere
            </p>
            <ul
              aria-label="Social links"
              className="mt-4 flex flex-wrap gap-x-6 gap-y-2"
            >
              {siteConfig.socials.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    className="group inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors duration-[var(--duration-micro)] ease-signature hover:text-accent"
                  >
                    {social.label}
                    <span
                      aria-hidden="true"
                      className="text-xs transition-transform duration-[var(--duration-micro)] ease-signature group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    >
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
