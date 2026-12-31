"use client";

import { motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import { useMediaQuery } from "@/hooks/use-media-query";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

const CURSOR_QUERY = "(hover: hover) and (pointer: fine)";
const SPRING = { stiffness: 420, damping: 34, mass: 0.45 };
const REST = { active: false, label: "View", pressed: false };

type CursorState = typeof REST;

/**
 * "View" cursor follower for project cards — progressive enhancement only.
 * Mounts for fine pointers with motion allowed (never on touch or under
 * reduced motion). Elements opt in with `data-cursor="View"`; while active,
 * `html[data-custom-cursor="true"]` hides the native cursor over those targets
 * and the Work label chip yields to the follower.
 */
export function CursorFollower() {
  const finePointer = useMediaQuery(CURSOR_QUERY);
  const prefersReducedMotion = usePrefersReducedMotion();
  const enabled = finePointer && !prefersReducedMotion;

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const springX = useSpring(x, SPRING);
  const springY = useSpring(y, SPRING);
  const [state, setState] = useState<CursorState>(REST);

  useEffect(() => {
    if (!enabled) return;

    const root = document.documentElement;
    root.dataset.customCursor = "true";

    const targetOf = (node: EventTarget | null) =>
      node instanceof Element
        ? node.closest<HTMLElement>("[data-cursor]")
        : null;

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      x.set(event.clientX);
      y.set(event.clientY);
    };
    const onOver = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const target = targetOf(event.target);
      if (!target) return;
      x.set(event.clientX);
      y.set(event.clientY);
      const label = target.dataset.cursor || "View";
      setState((prev) =>
        prev.active && prev.label === label ? prev : { ...prev, active: true, label },
      );
    };
    const onOut = (event: PointerEvent) => {
      const target = targetOf(event.target);
      if (!target) return;
      const next = event.relatedTarget;
      if (next instanceof Node && target.contains(next)) return;
      setState((prev) => (prev.active ? { ...prev, active: false } : prev));
    };
    const onDown = () =>
      setState((prev) =>
        prev.active && !prev.pressed ? { ...prev, pressed: true } : prev,
      );
    const onUp = () =>
      setState((prev) => (prev.pressed ? { ...prev, pressed: false } : prev));
    const onLeave = () =>
      setState((prev) =>
        prev.active || prev.pressed
          ? { ...prev, active: false, pressed: false }
          : prev,
      );

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerout", onOut);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("blur", onLeave);
    root.addEventListener("pointerleave", onLeave);

    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOut);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("blur", onLeave);
      root.removeEventListener("pointerleave", onLeave);
      delete root.dataset.customCursor;
    };
  }, [enabled, x, y]);

  if (!enabled) return null;

  const { active, label, pressed } = state;

  return (
    <motion.div
      aria-hidden="true"
      data-cursor-follower
      data-active={active ? "true" : "false"}
      className="pointer-events-none fixed left-0 top-0 z-[55] will-change-transform"
      style={{ x: springX, y: springY }}
    >
      <motion.div
        className="-translate-x-1/2 -translate-y-1/2"
        initial={false}
        animate={{
          opacity: active ? 1 : 0,
          scale: active ? (pressed ? 0.88 : 1) : 0.45,
        }}
        transition={{ type: "spring", stiffness: 420, damping: 30, mass: 0.5 }}
      >
        <span className="flex size-20 items-center justify-center rounded-full bg-ink font-mono text-label uppercase tracking-[0.14em] text-canvas">
          {label}
        </span>
      </motion.div>
    </motion.div>
  );
}
