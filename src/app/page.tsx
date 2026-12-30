import { Hero } from "@/components/sections/hero";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { Tag } from "@/components/ui/tag";
import { siteConfig } from "@/lib/site";

// The hero is final (Phase 5). The sections below are still placeholders and
// are replaced by the real scroll-driven sections in Phase 8.

const firstName = siteConfig.name.split(" ")[0];

const projectPlaceholders = ["01", "02", "03", "04"];

const skills = [
  "Art Direction",
  "Motion Design",
  "WebGL / Three.js",
  "GSAP",
  "React & Next.js",
  "Typography",
  "Brand Systems",
  "Creative Prototyping",
];

const processSteps = [
  {
    step: "01",
    title: "Discover",
    description:
      "We frame the story, the audience, and what success looks like before a single pixel moves.",
  },
  {
    step: "02",
    title: "Design",
    description:
      "Art direction, type, and interaction are shaped together into one coherent visual system.",
  },
  {
    step: "03",
    title: "Build",
    description:
      "Clean, accessible front-end code with motion engineered to hold 60fps on real devices.",
  },
  {
    step: "04",
    title: "Polish",
    description:
      "Timing, easing, performance, and the tiny details that make the work feel inevitable.",
  },
];

export default function Home() {
  return (
    <>
      <Hero />

      <Section id="work" aria-labelledby="work-title" className="border-t border-line">
        <SectionHeading
          id="work-title"
          index="01"
          eyebrow="Selected Work"
          title="Work that moves."
          description="Four projects where strategy, design, and motion meet — each built to be felt as much as seen."
        />
        <div className="mt-14 grid gap-4 sm:grid-cols-2">
          {projectPlaceholders.map((number) => (
            <div
              key={number}
              className="flex aspect-[4/3] items-end rounded-card border border-line bg-surface p-6"
            >
              <span className="font-mono text-label uppercase text-ink-faint">
                Project {number}
              </span>
            </div>
          ))}
        </div>
      </Section>

      <Section id="about" aria-labelledby="about-title" className="border-t border-line">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-end lg:gap-16">
          <SectionHeading
            id="about-title"
            index="02"
            eyebrow="About"
            title="A director's eye. An engineer's hands."
          />
          <div>
            <p className="max-w-copy text-base leading-relaxed text-ink-muted md:text-lg">
              I&apos;m {firstName} — a designer and creative developer working at the
              intersection of art direction and front-end engineering. I help studios and
              ambitious brands turn ideas into digital experiences with a point of view:
              considered typography, deliberate motion, and performance that never gets in
              the way.
            </p>
            <ul className="mt-8 flex flex-wrap gap-2" aria-label="Skills and tools">
              {skills.map((skill) => (
                <li key={skill}>
                  <Tag>{skill}</Tag>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section id="process" aria-labelledby="process-title" className="border-t border-line">
        <SectionHeading
          id="process-title"
          index="03"
          eyebrow="Process"
          title="From first spark to final polish."
        />
        <ol className="mt-14 grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {processSteps.map((item) => (
            <li key={item.step} className="bg-canvas p-6 lg:p-8">
              <span className="font-mono text-label text-accent">{item.step}</span>
              <h3 className="mt-4 font-display text-display-sm text-ink">{item.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {item.description}
              </p>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="contact" aria-labelledby="contact-title" className="border-t border-line">
        <div className="flex flex-col items-start gap-10 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            id="contact-title"
            index="04"
            eyebrow="Contact"
            title="Have a story worth telling?"
            description="Currently booking select projects for 2026. Tell me what you're building."
          />
          <Button href={`mailto:${siteConfig.email}`} size="lg" className="shrink-0">
            {siteConfig.email}
            <span
              aria-hidden="true"
              className="transition-transform duration-[var(--duration-micro)] ease-signature group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            >
              ↗
            </span>
          </Button>
        </div>
      </Section>
    </>
  );
}
