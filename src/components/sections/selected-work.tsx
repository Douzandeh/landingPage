"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type Lenis from "lenis";
import { MaskedLines } from "@/components/scroll/reveal";
import { useLenis } from "@/components/layout/smooth-scroll";
import { Container } from "@/components/ui/container";
import { Tag } from "@/components/ui/tag";
import { projects } from "@/lib/content";
import { gsap, useGSAP } from "@/lib/gsap";
import { DURATION, EASE, STAGGER, toSeconds } from "@/lib/motion";
import { COMPACT_MOTION_QUERY, PIN_QUERY } from "@/lib/scroll";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * 01 — Selected Work.
 *
 * Desktop (motion allowed): the section pins and scrubs a horizontal track
 * through Lenis. Images mask-reveal, cards tilt toward the pointer, a progress
 * bar and 01/04 counter track the scroll, and keyboard focus on an off-screen
 * card scrolls the pin to bring it into view.
 *
 * Mobile and reduced motion: the same markup falls back to one vertical
 * stacked list (the pinned layout is only applied while `[data-pinned="true"]`
 * is set by the matchMedia context).
 */
export function SelectedWork() {
  const rootRef = useRef<HTMLElement>(null);
  const lenis = useLenis();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    lenisRef.current = lenis;
  }, [lenis]);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      // Desktop: pinned horizontal scroll.
      mm.add(PIN_QUERY, () => {
        const track = q("[data-work-track]")[0] as HTMLElement | undefined;
        const viewport = q("[data-work-viewport]")[0] as
          | HTMLElement
          | undefined;
        const progressBar = q("[data-work-progress]")[0] as
          | HTMLElement
          | undefined;
        const currentEl = q("[data-work-current]")[0] as
          | HTMLElement
          | undefined;
        const cards = q("[data-work-card]") as HTMLElement[];
        if (!track || !viewport) return;

        root.dataset.pinned = "true";

        const distance = () =>
          Math.max(0, track.scrollWidth - viewport.clientWidth);
        const counter = { index: -1 };
        const setCurrent = (index: number) => {
          if (counter.index === index) return;
          counter.index = index;
          if (currentEl) currentEl.textContent = pad(index + 1);
        };
        setCurrent(0);

        // Image mask reveals as the section arrives (before the pin starts).
        gsap.fromTo(
          q("[data-work-reveal]"),
          { yPercent: 12, scale: 1.14, opacity: 0 },
          {
            yPercent: 0,
            scale: 1,
            opacity: 1,
            duration: toSeconds(DURATION.cinematic),
            ease: EASE.signature,
            stagger: toSeconds(STAGGER.loose),
            scrollTrigger: { trigger: root, start: "top 78%", once: true },
          },
        );

        const timeline = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: () => `+=${Math.max(distance(), 1)}`,
            pin: root,
            scrub: 1,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              // Matches the card that is centred (or, at the ends, the edge card).
              const active = Math.round(
                self.progress * (projects.length - 1),
              );
              setCurrent(active);
            },
          },
        });

        timeline.fromTo(
          track,
          { x: () => 0 },
          { x: () => -distance() },
          0,
        );
        if (progressBar) {
          timeline.fromTo(progressBar, { scaleX: 0 }, { scaleX: 1 }, 0);
        }

        // Pointer tilt + keyboard focus helpers.
        const cleanups: (() => void)[] = [];
        cards.forEach((card) => {
          const media = card.querySelector<HTMLElement>("[data-work-media]");
          const link = card.querySelector<HTMLElement>("[data-work-link]");
          if (!media || !link) return;

          const rotateX = gsap.quickTo(media, "rotationX", {
            duration: 0.6,
            ease: "power3.out",
          });
          const rotateY = gsap.quickTo(media, "rotationY", {
            duration: 0.6,
            ease: "power3.out",
          });
          const onMove = (event: PointerEvent) => {
            if (event.pointerType !== "mouse") return;
            const rect = media.getBoundingClientRect();
            const px = (event.clientX - rect.left) / rect.width - 0.5;
            const py = (event.clientY - rect.top) / rect.height - 0.5;
            rotateX(-py * 6);
            rotateY(px * 8);
          };
          const onLeave = () => {
            rotateX(0);
            rotateY(0);
          };
          link.addEventListener("pointermove", onMove);
          link.addEventListener("pointerleave", onLeave);
          cleanups.push(() => {
            link.removeEventListener("pointermove", onMove);
            link.removeEventListener("pointerleave", onLeave);
          });
        });

        const onFocusIn = (event: FocusEvent) => {
          const target = event.target as HTMLElement | null;
          const card = target?.closest<HTMLElement>("[data-work-card]");
          const st = timeline.scrollTrigger;
          if (!card || !st) return;

          // Undo any horizontal scroll the browser applied to the clipped viewport.
          viewport.scrollLeft = 0;

          const total = distance();
          if (total <= 0) return;

          const progress = st.progress;
          const cardRect = card.getBoundingClientRect();
          const viewportRect = viewport.getBoundingClientRect();
          const center = cardRect.left + cardRect.width / 2 + progress * total;
          const desiredX = gsap.utils.clamp(
            -total,
            0,
            viewportRect.left + viewportRect.width / 2 - center,
          );
          const targetProgress = -desiredX / total;
          const targetY = st.start + targetProgress * (st.end - st.start);
          const instance = lenisRef.current;
          if (instance) {
            instance.scrollTo(targetY, { duration: 0.7 });
          } else {
            window.scrollTo({ top: targetY, behavior: "auto" });
          }
        };
        root.addEventListener("focusin", onFocusIn);
        cleanups.push(() => root.removeEventListener("focusin", onFocusIn));

        return () => {
          cleanups.forEach((fn) => fn());
          delete root.dataset.pinned;
        };
      });

      // Below the pin breakpoint: stacked cards with simple per-card reveals.
      mm.add(COMPACT_MOTION_QUERY, () => {
        const cards = q("[data-work-card]") as HTMLElement[];
        cards.forEach((card) => {
          const reveal = card.querySelector<HTMLElement>("[data-work-reveal]");
          const meta = card.querySelector<HTMLElement>("[data-work-meta]");
          if (!reveal) return;
          const tl = gsap.timeline({
            scrollTrigger: { trigger: card, start: "top 82%", once: true },
          });
          tl.fromTo(
            reveal,
            { yPercent: 10, scale: 1.1, opacity: 0 },
            {
              yPercent: 0,
              scale: 1,
              opacity: 1,
              duration: toSeconds(DURATION.reveal),
              ease: EASE.signature,
            },
          );
          if (meta) {
            tl.fromTo(
              meta,
              { y: 20, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: toSeconds(DURATION.ui),
                ease: EASE.signature,
              },
              0.15,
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
      id="work"
      aria-labelledby="work-title"
      className="work-section relative border-t border-line bg-canvas"
    >
      <div className="work-panel py-section">
        <div className="work-head">
          <Container>
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-10">
              <div>
                <p className="flex items-center gap-3 font-mono text-label uppercase text-ink-muted">
                  <span className="text-accent">01</span>
                  <span aria-hidden="true" className="h-px w-6 bg-line" />
                  Selected Work
                </p>
                <MaskedLines
                  as="h2"
                  id="work-title"
                  lines={["Work that moves."]}
                  className="mt-4 font-display text-display-md text-ink"
                />
              </div>
              <div className="flex items-end justify-between gap-8 md:justify-end">
                <p className="max-w-sm text-sm leading-relaxed text-ink-muted md:text-base">
                  Four projects where strategy, design, and motion meet — each
                  built to be felt as much as seen.
                </p>
                <p
                  aria-hidden="true"
                  className="work-counter hidden shrink-0 items-baseline gap-1.5 font-mono text-label uppercase text-ink-faint"
                >
                  <span data-work-current className="text-accent">
                    01
                  </span>
                  <span>/</span>
                  <span>{pad(projects.length)}</span>
                </p>
              </div>
            </div>
            <div
              aria-hidden="true"
              className="work-progress mt-5 hidden h-px w-full overflow-hidden bg-line"
            >
              <span
                data-work-progress
                className="block h-full w-full origin-left scale-x-0 bg-accent"
              />
            </div>
          </Container>
        </div>

        <div
          data-work-viewport
          className="work-viewport mx-auto mt-12 w-full max-w-page px-gutter md:mt-16"
        >
          <ul data-work-track className="work-track grid gap-14 md:gap-16">
            {projects.map((project, index) => (
              <li
                key={project.slug}
                data-work-card
                className="work-card max-w-3xl"
              >
                <article className="group/card relative">
                  <div
                    data-work-media
                    className="work-media relative aspect-[4/3] overflow-hidden rounded-card border border-line bg-surface"
                  >
                    <div
                      data-work-reveal
                      className="absolute inset-0"
                    >
                      <Image
                        src={project.image.src}
                        alt={project.image.alt}
                        fill
                        sizes="(min-width: 1024px) 50vw, 100vw"
                        placeholder="blur"
                        blurDataURL={project.image.blurDataURL}
                        className="object-cover transition-transform duration-[var(--duration-cinematic)] ease-signature group-hover/card:scale-[1.05]"
                      />
                    </div>
                    <span
                      aria-hidden="true"
                      className="work-label pointer-events-none absolute bottom-4 left-4 inline-flex translate-y-2 items-center gap-2 rounded-full border border-white/15 bg-[#0a0a0c]/80 px-4 py-2 font-mono text-label uppercase text-[#f2eee3] opacity-0 backdrop-blur-sm transition-[opacity,transform] duration-[var(--duration-ui)] ease-signature group-focus-within/card:translate-y-0 group-focus-within/card:opacity-100 group-hover/card:translate-y-0 group-hover/card:opacity-100"
                    >
                      View project
                      <span className="text-[#ffb25c]">↗</span>
                    </span>
                  </div>

                  <div data-work-meta className="mt-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-mono text-label uppercase text-ink-faint">
                          <span className="text-accent">{pad(index + 1)}</span>{" "}
                          — {project.year}
                        </p>
                        <h3 className="mt-2 font-display text-display-sm text-ink transition-colors duration-[var(--duration-micro)] ease-signature group-hover/card:text-accent">
                          {project.title}
                        </h3>
                      </div>
                      <span
                        aria-hidden="true"
                        className="mt-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-line text-ink-muted transition duration-[var(--duration-ui)] ease-signature group-hover/card:border-accent group-hover/card:bg-accent group-hover/card:text-on-accent motion-safe:group-hover/card:scale-110"
                      >
                        ↗
                      </span>
                    </div>
                    <ul
                      aria-label="Disciplines"
                      className="mt-3 flex flex-wrap gap-1.5"
                    >
                      {project.tags.map((tag) => (
                        <li key={tag}>
                          <Tag>{tag}</Tag>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 line-clamp-2 max-w-md text-sm leading-relaxed text-ink-muted">
                      {project.description}
                    </p>
                  </div>

                  <a
                    data-work-link
                    data-cursor="View"
                    href={project.link}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={`View ${project.title} project (opens in a new tab)`}
                    className="absolute inset-0 z-10 rounded-card"
                  />
                </article>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
