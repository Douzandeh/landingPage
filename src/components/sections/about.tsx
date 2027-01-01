"use client";

import Image from "next/image";
import { useRef } from "react";
import { Reveal } from "@/components/scroll/reveal";
import { Container } from "@/components/ui/container";
import { Marquee } from "@/components/ui/marquee";
import { SectionHeading } from "@/components/ui/section-heading";
import { Tag } from "@/components/ui/tag";
import { about, skills, stats } from "@/lib/content";
import { gsap, useGSAP } from "@/lib/gsap";
import { DURATION, STAGGER, toSeconds } from "@/lib/motion";
import { MOTION_OK_QUERY } from "@/lib/scroll";
import { siteConfig } from "@/lib/site";

/**
 * 02 — About + Skills: bio, studio visual with a scroll parallax, three animated
 * stats, and an infinite skills marquee (static wrapped list under reduced motion).
 */
export function About() {
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      mm.add(MOTION_OK_QUERY, () => {
        const visual = q("[data-about-visual]")[0] as HTMLElement | undefined;
        const image = q("[data-about-image]")[0] as HTMLElement | undefined;
        if (!visual || !image) return;

        gsap.fromTo(
          image,
          { yPercent: -7 },
          {
            yPercent: 7,
            ease: "none",
            scrollTrigger: {
              trigger: visual,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );
      });

      mm.add(MOTION_OK_QUERY, () => {
        const numbers = q("[data-stat-value]") as HTMLElement[];
        numbers.forEach((el) => {
          const target = Number(el.dataset.statValue);
          if (!Number.isFinite(target)) return;
          const counter = { value: 0 };
          el.textContent = "0";
          gsap.to(counter, {
            value: target,
            duration: toSeconds(DURATION.cinematic),
            ease: "power2.out",
            snap: { value: 1 },
            scrollTrigger: { trigger: el, start: "top 90%", once: true },
            onUpdate: () => {
              el.textContent = String(Math.round(counter.value));
            },
          });
        });

        return () => {
          numbers.forEach((el) => {
            el.textContent = el.dataset.statValue ?? "";
          });
        };
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <section
      ref={rootRef}
      id="about"
      aria-labelledby="about-title"
      className="relative overflow-hidden border-t border-line py-section"
    >
      <Container>
        <SectionHeading
          id="about-title"
          index="02"
          eyebrow="About"
          titleLines={["A director's eye.", "An engineer's hands."]}
        />

        <div className="mt-12 grid gap-12 lg:mt-16 lg:grid-cols-12 lg:items-center lg:gap-16">
          <Reveal className="lg:col-span-5">
            <div
              data-about-visual
              className="relative aspect-[4/5] w-full overflow-hidden rounded-card border border-line bg-surface"
            >
              <div
                data-about-image
                className="absolute inset-x-0 -top-[10%] h-[120%]"
              >
                <Image
                  src={about.visual.src}
                  alt={about.visual.alt}
                  fill
                  sizes="(min-width: 1024px) 38vw, 100vw"
                  placeholder="blur"
                  blurDataURL={about.visual.blurDataURL}
                  className="object-cover"
                />
              </div>
              <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-4 rounded-tag border border-white/10 bg-[#0a0a0c]/70 px-3 py-2 font-mono text-label uppercase text-[#f2eee3] backdrop-blur-sm">
                <span>After hours</span>
                <span className="text-[#ffb25c]">{siteConfig.location} · 2027</span>
              </div>
            </div>
          </Reveal>

          <div className="lg:col-span-7">
            <Reveal
              selector="[data-about-copy]"
              y={24}
              stagger={STAGGER.loose}
              className="space-y-5"
            >
              {about.bio.map((paragraph) => (
                <p
                  key={paragraph.slice(0, 24)}
                  data-about-copy
                  className="max-w-copy text-base leading-relaxed text-ink-muted md:text-lg"
                >
                  {paragraph}
                </p>
              ))}
            </Reveal>

            <Reveal
              delay={120}
              y={20}
              duration={DURATION.ui}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <Tag dot>{siteConfig.hero.availability}</Tag>
              <span className="font-mono text-label uppercase text-ink-faint">
                {siteConfig.location} — working worldwide
              </span>
            </Reveal>
          </div>
        </div>

        <Reveal
          as="div"
          y={24}
          className="mt-16 grid grid-cols-3 gap-6 border-t border-line pt-8 md:mt-20 md:gap-10 md:pt-10"
        >
          {stats.map((stat) => (
            <div key={stat.label} data-stat>
              <p className="font-display text-display-md leading-none text-ink">
                <span data-stat-value={stat.value}>{stat.value}</span>
                <span aria-hidden="true" className="text-accent">
                  {stat.suffix}
                </span>
              </p>
              <p className="mt-3 font-mono text-label uppercase text-ink-faint">
                {stat.label}
              </p>
            </div>
          ))}
        </Reveal>
      </Container>

      <Marquee
        items={skills}
        label="Skills and tools"
        className="mt-16 md:mt-20"
      />
    </section>
  );
}
