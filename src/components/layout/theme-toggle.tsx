"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { MouseEvent } from "react";
import { MoonIcon, SunIcon } from "@/components/ui/icons";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/cn";

type ThemeToggleProps = {
  className?: string;
};

/**
 * Accessible dark-mode toggle. The circular reveal starts from the click point
 * (or the button center when activated with the keyboard).
 */
export function ThemeToggle({ className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const shouldReduce = useReducedMotion();
  const isDark = theme === "dark";

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const fromKeyboard = event.detail === 0;
    toggleTheme(
      fromKeyboard
        ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
        : { x: event.clientX, y: event.clientY },
    );
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Dark mode"
      aria-pressed={isDark}
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line text-ink transition-[color,border-color,scale] duration-[var(--duration-micro)] ease-signature hover:border-accent hover:text-accent motion-safe:active:scale-95 active:duration-[var(--duration-instant)]",
        className,
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={theme}
          aria-hidden="true"
          className="inline-flex"
          initial={shouldReduce ? false : { opacity: 0, rotate: -90, scale: 0.6 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={
            shouldReduce
              ? { opacity: 0, transition: { duration: 0 } }
              : { opacity: 0, rotate: 90, scale: 0.6 }
          }
          transition={{
            duration: shouldReduce ? 0 : 0.3,
            ease: [0.34, 1.56, 0.64, 1],
          }}
        >
          {isDark ? <MoonIcon /> : <SunIcon />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
