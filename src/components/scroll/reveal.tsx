"use client";

import {
  createElement,
  useState,
  type ElementType,
  type ReactNode,
} from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/cn";
import { DURATION, EASE, STAGGER, toSeconds } from "@/lib/motion";
import { MOTION_OK_QUERY } from "@/lib/scroll";

type RevealTag =
  | "div"
  | "ul"
  | "ol"
  | "li"
  | "article"
  | "figure"
  | "p"
  | "span"
  | "section";

type RevealProps = {
  children: ReactNode;
  className?: string;
  as?: RevealTag;
  /** Animate these descendants (CSS selector inside the wrapper) instead of the wrapper. */
  selector?: string;
  /** Vertical offset in px the element rises from. */
  y?: number;
  /** Delay in ms. */
  delay?: number;
  /** Duration in ms. */
  duration?: number;
  /** Stagger between targets in ms (only with `selector`). */
  stagger?: number;
  /** ScrollTrigger start, e.g. "top 85%". */
  start?: string;
};

/**
 * One-shot scroll reveal: fades and rises its content once as it enters the
 * viewport (transform/opacity only). Content is visible in SSR markup and
 * stays untouched under `prefers-reduced-motion: reduce`.
 */
export function Reveal({
  children,
  className,
  as = "div",
  selector,
  y = 28,
  delay = 0,
  duration = DURATION.reveal,
  stagger = 0,
  start = "top 85%",
}: RevealProps) {
  const [root, setRoot] = useState<HTMLElement | null>(null);

  useGSAP(
    () => {
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK_QUERY, () => {
        const targets = selector
          ? Array.from(root.querySelectorAll<HTMLElement>(selector))
          : [root];
        if (!targets.length) return;

        gsap.fromTo(
          targets,
          { opacity: 0, y },
          {
            opacity: 1,
            y: 0,
            duration: toSeconds(duration),
            delay: toSeconds(delay),
            stagger: toSeconds(stagger),
            ease: EASE.signature,
            scrollTrigger: { trigger: root, start, once: true },
          },
        );
      });

      return () => mm.revert();
    },
    { dependencies: [root], revertOnUpdate: true },
  );

  const Tag = as as ElementType;
  return createElement(Tag, { ref: setRoot, className }, children);
}

type MaskedLinesProps = {
  /** One entry per visual line; the line slides up from behind a clip mask. */
  lines: readonly ReactNode[];
  as?: "h1" | "h2" | "h3" | "p" | "div" | "span";
  id?: string;
  className?: string;
  lineClassName?: string;
  /** Delay in ms. */
  delay?: number;
  /** Stagger between lines in ms. */
  stagger?: number;
  start?: string;
};

/**
 * Headline with per-line mask reveal (each line sits inside an overflow-hidden
 * wrapper and translates up from 120%). Server-rendered text is plain and
 * fully visible; reduced motion leaves it static.
 */
export function MaskedLines({
  lines,
  as = "h2",
  id,
  className,
  lineClassName,
  delay = 0,
  stagger = STAGGER.base,
  start = "top 85%",
}: MaskedLinesProps) {
  const [root, setRoot] = useState<HTMLElement | null>(null);

  useGSAP(
    () => {
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK_QUERY, () => {
        const targets = root.querySelectorAll<HTMLElement>("[data-mask-line]");
        gsap.fromTo(
          targets,
          { yPercent: 120 },
          {
            yPercent: 0,
            duration: toSeconds(DURATION.reveal),
            delay: toSeconds(delay),
            stagger: toSeconds(stagger),
            ease: EASE.signature,
            scrollTrigger: { trigger: root, start, once: true },
          },
        );
      });

      return () => mm.revert();
    },
    { dependencies: [root], revertOnUpdate: true },
  );

  const Tag = as as ElementType;
  return createElement(
    Tag,
    { ref: setRoot, id, className },
    lines.map((line, index) => (
      <span
        key={index}
        className="-my-[0.08em] block overflow-hidden py-[0.08em]"
      >
        <span data-mask-line className={cn("block", lineClassName)}>
          {line}
        </span>
      </span>
    )),
  );
}
