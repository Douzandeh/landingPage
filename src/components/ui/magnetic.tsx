"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { useEffect, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

const SPRING = { stiffness: 260, damping: 22, mass: 0.55 };

type MagneticProps = {
  children: ReactNode;
  className?: string;
  /**
   * Fraction of the pointer's offset from center that the content follows.
   * 0.3 pulls the element roughly 15% of its size when the pointer is at its
   * edge — noticeable, never enough to break the hit area.
   */
  strength?: number;
};

/**
 * Magnetic hover wrapper (Motion owns only the wrapper's `x`/`y`; the inner
 * control keeps its own CSS hover/press feedback, so no two systems animate
 * the same property of the same element). Movement springs toward the cursor
 * and settles back on leave, cancel, or blur. Touch pointers are ignored and
 * nothing moves under reduced motion; flipping the preference mid-hover
 * releases the element immediately.
 */
export function Magnetic({
  children,
  className,
  strength = 0.3,
}: MagneticProps) {
  const shouldReduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, SPRING);
  const springY = useSpring(y, SPRING);

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  useEffect(() => {
    if (shouldReduce) {
      x.set(0);
      y.set(0);
    }
  }, [shouldReduce, x, y]);

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    if (shouldReduce || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const offsetX = (event.clientX - rect.left) / rect.width - 0.5;
    const offsetY = (event.clientY - rect.top) / rect.height - 0.5;
    x.set(offsetX * rect.width * strength);
    y.set(offsetY * rect.height * strength);
  };

  return (
    <motion.div
      data-magnetic
      className={cn("inline-block will-change-transform", className)}
      style={{ x: springX, y: springY }}
      onPointerMove={handleMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
      onBlur={reset}
    >
      {children}
    </motion.div>
  );
}
