"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Wordmark } from "@/components/layout/wordmark";
import { siteConfig } from "@/lib/site";

const EASE_SIGNATURE = [0.16, 1, 0.3, 1] as const;

/**
 * Mobile navigation: full-screen overlay with focus trap, Escape to close,
 * body scroll lock, and reduced-motion aware enter/exit. The overlay carries
 * `data-lenis-prevent` so smooth scroll does not scroll the page behind it.
 */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const shouldReduce = useReducedMotion();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);

  // Close if the viewport grows to desktop while the menu is open.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 48rem)");
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  // Focus trap, Escape, focus return, and scroll lock while open.
  useEffect(() => {
    if (!open) return;

    const panel = panelRef.current;
    const trigger = triggerRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const getFocusable = () =>
      Array.from(
        panel?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      );

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key !== "Tab") return;

      const items = getFocusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
      else trigger?.focus();
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-haspopup="dialog"
        className="inline-flex h-11 items-center gap-3 rounded-full border border-line px-4 font-mono text-label uppercase text-ink transition-[color,border-color,scale] duration-[var(--duration-micro)] ease-signature hover:border-accent hover:text-accent motion-safe:active:scale-[0.97] active:duration-[var(--duration-instant)]"
      >
        Menu
        <span aria-hidden="true" className="flex w-4 flex-col items-end gap-1">
          <span className="block h-px w-4 bg-current" />
          <span className="block h-px w-2.5 bg-current" />
        </span>
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            ref={panelRef}
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            data-lenis-prevent=""
            className="fixed inset-0 z-50 flex flex-col overscroll-contain bg-canvas"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: shouldReduce ? 0.1 : 0.32,
              ease: EASE_SIGNATURE,
            }}
          >
            <div className="flex h-header shrink-0 items-center justify-between border-b border-line px-gutter">
              <Wordmark onClick={close} />
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                className="inline-flex h-11 items-center gap-3 rounded-full border border-line px-4 font-mono text-label uppercase text-ink transition-[color,border-color,scale] duration-[var(--duration-micro)] ease-signature hover:border-accent hover:text-accent motion-safe:active:scale-[0.97] active:duration-[var(--duration-instant)]"
              >
                Close
                <span aria-hidden="true" className="relative block size-4">
                  <span className="absolute left-0 top-1/2 h-px w-4 -translate-y-1/2 rotate-45 bg-current" />
                  <span className="absolute left-0 top-1/2 h-px w-4 -translate-y-1/2 -rotate-45 bg-current" />
                </span>
              </button>
            </div>

            <nav
              aria-label="Mobile primary"
              className="flex flex-1 flex-col justify-center overflow-y-auto px-gutter py-10"
            >
              <ul className="space-y-2">
                {siteConfig.nav.map((item, index) => (
                  <motion.li
                    key={item.href}
                    initial={shouldReduce ? false : { opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: shouldReduce ? 0 : 0.55,
                      delay: shouldReduce ? 0 : 0.08 + index * 0.06,
                      ease: EASE_SIGNATURE,
                    }}
                  >
                    <a
                      href={item.href}
                      onClick={close}
                      className="group flex items-baseline gap-4 py-2 font-display text-display-md text-ink transition-[color,translate] duration-[var(--duration-micro)] ease-signature hover:text-accent motion-safe:hover:translate-x-1.5"
                    >
                      <span className="font-mono text-label text-ink-faint transition-colors group-hover:text-accent">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      {item.label}
                    </a>
                  </motion.li>
                ))}
              </ul>
            </nav>

            <div className="flex shrink-0 items-center justify-between gap-4 border-t border-line px-gutter py-6">
              <ThemeToggle />
              <a
                href={`mailto:${siteConfig.email}`}
                className="font-mono text-label uppercase text-ink-muted transition-colors hover:text-accent"
              >
                {siteConfig.email}
              </a>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
