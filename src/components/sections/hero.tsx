"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Tag } from "@/components/ui/tag";
import { HeroVisual } from "@/components/webgl/hero-visual";
import {
  REDUCED_MOTION_QUERY,
  usePrefersReducedMotion,
} from "@/hooks/use-prefers-reduced-motion";
import { gsap, useGSAP } from "@/lib/gsap";
import { DURATION, EASE, STAGGER, toSeconds } from "@/lib/motion";
import { registerHeroIntro, unregisterHeroIntro } from "@/lib/preloader";
import { siteConfig } from "@/lib/site";

const [firstName, ...lastNameParts] = siteConfig.name.split(" ");
const lastName = lastNameParts.join(" ");

/**
 * Full-viewport hero: oversized name, tagline, CTAs, availability badge,
 * scroll cue, and the visual slot (`HeroVisual` shows the static poster and
 * upgrades to the lazy WebGL scene when the visit allows it). The preloader
 * starts this intro timeline inside its exit master timeline.
 */
export function Hero() {
  const rootRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useGSAP(
    () => {
      // Tiered reduced motion: no intro, content stays in its natural visible
      // state. Reading matchMedia directly also covers the first effect run
      // after hydration, before the hook snapshot has settled.
      if (
        prefersReducedMotion ||
        window.matchMedia(REDUCED_MOTION_QUERY).matches
      ) {
        return;
      }

      const q = gsap.utils.selector(rootRef);
      // Built paused: the preloader adds this timeline into its exit master
      // timeline so curtain exit -> hero reveal is one continuous timeline.
      const timeline = gsap.timeline({
        paused: true,
        defaults: { ease: EASE.signature },
      });

      timeline
        .from(q("[data-hero-eyebrow]"), {
          y: 16,
          opacity: 0,
          duration: toSeconds(DURATION.ui),
        })
        .from(
          q("[data-hero-line]"),
          {
            yPercent: 120,
            duration: toSeconds(DURATION.reveal),
            stagger: toSeconds(STAGGER.base),
          },
          0.05,
        )
        .from(
          q("[data-hero-visual]"),
          {
            opacity: 0,
            scale: 0.94,
            duration: toSeconds(DURATION.cinematic),
          },
          0.2,
        )
        .from(
          q("[data-hero-fade]"),
          {
            y: 24,
            opacity: 0,
            duration: toSeconds(DURATION.reveal),
            stagger: toSeconds(STAGGER.loose),
          },
          0.3,
        )
        .from(
          q("[data-hero-meta]"),
          { opacity: 0, duration: toSeconds(DURATION.ui) },
          0.8,
        );

      // Skipped preloader (repeat visit / reduced motion): play immediately.
      if (registerHeroIntro(timeline)) {
        timeline.paused(false);
      }

      return () => unregisterHeroIntro(timeline);
    },
    // revertOnUpdate: when the preference flips to reduced motion mid-intro,
    // the old timeline is reverted (content snaps to its natural visible
    // state) instead of finishing.
    { scope: rootRef, dependencies: [prefersReducedMotion], revertOnUpdate: true },
  );

  return (
    <section
      ref={rootRef}
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[calc(100svh-var(--spacing-header))] flex-col overflow-hidden"
    >
      {/* ambient accent glow behind the visual */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(55% 55% at 78% 42%, color-mix(in oklab, var(--accent) 20%, transparent), transparent 70%)",
        }}
      />

      <Container className="flex flex-1 flex-col justify-center py-6 md:py-10 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10">
        <div className="lg:col-span-7">
          <p
            data-hero-eyebrow
            className="flex items-center gap-3 font-mono text-label uppercase text-ink-muted"
          >
            <span aria-hidden="true" className="h-px w-8 bg-accent" />
            {siteConfig.role}
          </p>

          <h1
            id="hero-title"
            className="mt-4 font-display text-display-xl text-ink md:mt-5"
          >
            <span className="-my-[0.08em] block overflow-hidden py-[0.08em]">
              <span data-hero-line className="block">
                {firstName}
              </span>
            </span>
            <span className="-my-[0.08em] block overflow-hidden py-[0.08em]">
              <span data-hero-line className="block">
                {lastName}
                <span aria-hidden="true" className="text-accent">
                  .
                </span>
              </span>
            </span>
          </h1>

          <p
            data-hero-fade
            className="mt-5 max-w-copy text-base leading-relaxed text-ink-muted md:mt-6 md:text-lg lg:text-xl"
          >
            {siteConfig.hero.tagline}
          </p>

          <div
            data-hero-fade
            className="mt-6 flex flex-wrap items-center gap-3 md:mt-8"
          >
            <Button href="#work" size="lg">
              Explore selected work
              <span
                aria-hidden="true"
                className="transition-transform duration-[var(--duration-micro)] ease-signature group-hover:translate-x-1"
              >
                →
              </span>
            </Button>
            <Button href="#contact" size="lg" variant="secondary">
              Start a project
            </Button>
          </div>

          <div data-hero-fade className="mt-6 md:mt-8">
            <Tag dot>{siteConfig.hero.availability}</Tag>
          </div>
        </div>

        <div
          data-hero-visual
          className="mx-auto mt-6 w-full max-w-[10.5rem] sm:max-w-[19rem] lg:col-span-5 lg:mt-0 lg:max-w-[29rem] lg:justify-self-end xl:max-w-[32rem]"
        >
          <HeroVisual />
        </div>
      </Container>

      <Container className="pb-6 md:pb-8">
        <div
          data-hero-meta
          className="flex items-center justify-between gap-4 border-t border-line pt-5 font-mono text-label uppercase text-ink-faint"
        >
          <a
            href="#work"
            className="group inline-flex shrink-0 items-center gap-3 whitespace-nowrap text-ink-muted transition-colors duration-[var(--duration-micro)] hover:text-ink"
          >
            <span
              aria-hidden="true"
              className="inline-flex size-7 items-center justify-center rounded-full border border-line text-ink transition-colors duration-[var(--duration-micro)] group-hover:border-accent group-hover:text-accent"
            >
              <span className="motion-safe:animate-bounce">↓</span>
            </span>
            Scroll to explore
          </a>
          <span className="whitespace-nowrap text-right">
            <span className="sm:hidden">Vol. 01</span>
            <span className="hidden sm:inline">
              {siteConfig.location} · {siteConfig.hero.volume}
            </span>
          </span>
        </div>
      </Container>
    </section>
  );
}
