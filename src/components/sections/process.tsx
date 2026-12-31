"use client";

import { useRef } from "react";
import { MaskedLines } from "@/components/scroll/reveal";
import { Container } from "@/components/ui/container";
import { Tag } from "@/components/ui/tag";
import { processSteps } from "@/lib/content";
import { gsap, useGSAP } from "@/lib/gsap";
import { DURATION, EASE, STAGGER, toSeconds } from "@/lib/motion";
import {
  COMPACT_MOTION_QUERY,
  PIN_QUERY,
} from "@/lib/scroll";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * 03 — Process. Desktop (motion allowed) pins the section and scrubs a
 * four-step story: each step's title slides up from its mask, the previous
 * step leaves, and a step rail + 01/04 counter follow the scroll. Mobile and
 * reduced motion get the same list as stacked steps with simple reveals.
 */
export function Process() {
  const rootRef = useRef<HTMLElement>(null);
  const total = processSteps.length;

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      mm.add(PIN_QUERY, () => {
        const steps = q("[data-process-step]") as HTMLElement[];
        const lines = q("[data-process-line]") as HTMLElement[];
        const fill = q("[data-process-progress]")[0] as
          | HTMLElement
          | undefined;
        const currentEl = q("[data-process-current]")[0] as
          | HTMLElement
          | undefined;
        const markers = q("[data-process-marker]") as HTMLElement[];
        if (steps.length !== total) return;

        root.dataset.pinned = "true";

        gsap.set(steps, { opacity: 0, yPercent: 8 });
        gsap.set(steps[0], { opacity: 1, yPercent: 0 });
        gsap.set(lines, { yPercent: 120 });
        gsap.set(lines[0], { yPercent: 0 });

        const counter = { index: -1 };
        const setActive = (index: number) => {
          if (counter.index === index) return;
          counter.index = index;
          if (currentEl) currentEl.textContent = pad(index + 1);
        };
        markers.forEach((marker, index) =>
          marker.classList.toggle("is-active", index === 0),
        );

        const timeline = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: () => `+=${Math.round(window.innerHeight * total * 0.75)}`,
            pin: root,
            scrub: 1,
            anticipatePin: 1,
            onUpdate: (self) => {
              const active = Math.min(
                total - 1,
                Math.floor(self.progress * total),
              );
              setActive(active);
              markers.forEach((marker, index) =>
                marker.classList.toggle("is-active", index === active),
              );
            },
          },
        });

        steps.forEach((step, index) => {
          const line = lines[index];
          const at = index;
          if (index > 0) {
            timeline.to(
              step,
              {
                opacity: 1,
                yPercent: 0,
                duration: 0.4,
                ease: "power2.out",
              },
              at - 0.25,
            );
            if (line) {
              timeline.to(
                line,
                {
                  yPercent: 0,
                  duration: 0.45,
                  ease: "expo.out",
                },
                at - 0.2,
              );
            }
          }
          if (index < total - 1) {
            if (line) {
              timeline.to(
                line,
                {
                  yPercent: -120,
                  duration: 0.3,
                  ease: "power2.in",
                },
                at + 0.7,
              );
            }
            timeline.to(
              step,
              {
                opacity: 0,
                yPercent: -8,
                duration: 0.3,
                ease: "power2.in",
              },
              at + 0.7,
            );
          }
        });

        if (fill) {
          timeline.fromTo(
            fill,
            { scaleX: 0 },
            { scaleX: 1, ease: "none", duration: total },
            0,
          );
        }
        setActive(0);

        return () => {
          markers.forEach((marker) => marker.classList.remove("is-active"));
          delete root.dataset.pinned;
        };
      });

      mm.add(COMPACT_MOTION_QUERY, () => {
        const steps = q("[data-process-step]") as HTMLElement[];
        steps.forEach((step) => {
          const line = step.querySelector<HTMLElement>(
            "[data-process-line]",
          );
          const fades = step.querySelectorAll<HTMLElement>(
            "[data-process-fade]",
          );
          const tl = gsap.timeline({
            scrollTrigger: { trigger: step, start: "top 82%", once: true },
          });
          if (line) {
            tl.fromTo(
              line,
              { yPercent: 120 },
              {
                yPercent: 0,
                duration: toSeconds(DURATION.reveal),
                ease: EASE.signature,
              },
            );
          }
          if (fades.length) {
            tl.fromTo(
              fades,
              { opacity: 0, y: 18 },
              {
                opacity: 1,
                y: 0,
                duration: toSeconds(DURATION.ui),
                stagger: toSeconds(STAGGER.tight),
                ease: EASE.signature,
              },
              0.1,
            );
          }
        });
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <section
      ref={rootRef}
      id="process"
      aria-labelledby="process-title"
      className="process-section relative border-t border-line bg-canvas"
    >
      <div className="process-panel py-section">
        <Container>
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-10">
            <div>
              <p className="flex items-center gap-3 font-mono text-label uppercase text-ink-muted">
                <span className="text-accent">03</span>
                <span aria-hidden="true" className="h-px w-6 bg-line" />
                Process
              </p>
              <MaskedLines
                as="h2"
                id="process-title"
                lines={["From first spark", "to final polish."]}
                className="mt-4 font-display text-display-md text-ink"
              />
            </div>
            <p
              aria-hidden="true"
              className="hidden shrink-0 items-baseline gap-1.5 font-mono text-label uppercase text-ink-faint md:inline-flex"
            >
              <span data-process-current className="text-accent">
                01
              </span>
              <span>/</span>
              <span>{pad(total)}</span>
            </p>
          </div>
        </Container>

        <Container className="process-stage mt-12">
          <ol className="process-list grid gap-10">
            {processSteps.map((step) => (
              <li
                key={step.step}
                data-process-step
                className="process-step border-t border-line pt-8"
              >
                <p
                  data-process-fade
                  className="flex items-center gap-3 font-mono text-label uppercase text-ink-muted"
                >
                  <span className="text-accent">{step.step}</span>
                  <span aria-hidden="true" className="h-px w-6 bg-line" />
                  Step {step.step}
                </p>
                <h3 className="mt-4 font-display text-display-lg text-ink">
                  <span className="-my-[0.08em] block overflow-hidden py-[0.08em]">
                    <span data-process-line className="block">
                      {step.title}
                    </span>
                  </span>
                </h3>
                <p
                  data-process-fade
                  className="mt-5 max-w-copy text-lg leading-relaxed text-ink-muted md:text-xl"
                >
                  {step.description}
                </p>
                <ul
                  data-process-fade
                  aria-label={`${step.title} outputs`}
                  className="mt-6 flex flex-wrap gap-2"
                >
                  {step.outputs.map((output) => (
                    <li key={output}>
                      <Tag>{output}</Tag>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>

          <div
            aria-hidden="true"
            className="process-rail mt-10 hidden shrink-0 flex-col gap-4"
          >
            <div className="relative h-px w-full bg-line">
              <span
                data-process-progress
                className="absolute inset-0 origin-left scale-x-0 bg-accent"
              />
            </div>
            <ol className="flex items-center justify-between gap-4 font-mono text-label uppercase">
              {processSteps.map((step) => (
                <li
                  key={step.step}
                  data-process-marker
                  className="process-marker text-ink-faint transition-colors duration-[var(--duration-ui)]"
                >
                  {step.step} {step.title}
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </div>
    </section>
  );
}
