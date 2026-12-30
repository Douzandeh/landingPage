"use client";

import { useEffect, useRef } from "react";
import { useLenis } from "@/components/layout/smooth-scroll";
import {
  REDUCED_MOTION_QUERY,
  usePrefersReducedMotion,
} from "@/hooks/use-prefers-reduced-motion";
import { gsap } from "@/lib/gsap";
import { DURATION, EASE, STAGGER, toSeconds } from "@/lib/motion";
import {
  HERO_INTRO_OFFSET,
  PRELOADER_MAX_DURATION,
  PRELOADER_MIN_DURATION,
  expireSceneForVisit,
  finishPreloader,
  getPreloaderState,
  markFontsReady,
  markImagesReady,
  setPreloaderPhase,
  skipPreloader,
  subscribePreloader,
  takeHeroIntro,
  usePreloaderState,
  waitForHeroImages,
  type PreloaderState,
} from "@/lib/preloader";
import { siteConfig } from "@/lib/site";

const [firstName, ...lastNameParts] = siteConfig.name.split(" ");
const lastName = lastNameParts.join(" ");

/**
 * Full-screen dark preloader with a real loading gate.
 *
 * - Waits for `document.fonts.ready`, above-the-fold image decode, and the
 *   WebGL scene's first frames (reported through the shared preloader store),
 *   with a ~1.2s minimum display and a ~6s safety cap.
 * - If the cap expires before the scene is ready, the hero keeps its static
 *   poster for the rest of the visit (no late-mount crossfade).
 * - Exit is a curtain slide; the hero's paused intro timeline is added into
 *   the same master timeline so exit -> hero reveal is continuous.
 * - First paint is the server-rendered shell; repeat visits in the same
 *   session and reduced-motion visits are skipped before paint by the head
 *   script (see `PRELOADER_INIT_SCRIPT`).
 */
export function Preloader() {
  const rootRef = useRef<HTMLDivElement>(null);
  const numberRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const { phase } = usePreloaderState();
  const prefersReducedMotion = usePrefersReducedMotion();
  const lenis = useLenis();

  // Live reduced-motion toggle during the loading / exit: leave immediately.
  useEffect(() => {
    if (!prefersReducedMotion) return;
    const root = document.documentElement;
    if (
      root.dataset.preloader === "active" ||
      root.dataset.preloader === "revealing"
    ) {
      root.dataset.preloader = "done";
    }
    skipPreloader();
  }, [prefersReducedMotion]);

  // Scroll lock: html CSS covers the pre-paint lock, Lenis stays stopped while
  // the gate is loading and starts as soon as the curtain exit begins.
  useEffect(() => {
    if (!lenis) return;
    if (phase === "loading") lenis.stop();
    else lenis.start();
  }, [lenis, phase]);

  useEffect(() => {
    const root = document.documentElement;
    const overlay = rootRef.current;
    if (!overlay) return;

    // Repeat visit or reduced motion: the head script already hid the overlay
    // before paint (and never locked scrolling). Nothing to animate.
    if (
      root.dataset.preloader === "skip" ||
      window.matchMedia(REDUCED_MOTION_QUERY).matches
    ) {
      root.dataset.preloader = "skip";
      skipPreloader();
      return;
    }
    if (getPreloaderState().phase !== "loading") return;

    const q = gsap.utils.selector(overlay);
    const startedAt = performance.now();
    let disposed = false;
    let opened = false;
    let capped = false;
    let exitStarted = false;
    let openTimer: number | null = null;
    let capTimer: number | null = null;
    let unsubscribe: (() => void) | null = null;
    let progressTween: gsap.core.Tween | null = null;
    let master: gsap.core.Timeline | null = null;
    const counter = { value: 0 };
    const numberEl = numberRef.current;
    const barEl = barRef.current;

    const renderProgress = (value: number) => {
      const clamped = Math.max(0, Math.min(100, value));
      if (numberEl) {
        numberEl.textContent = String(Math.round(clamped)).padStart(3, "0");
      }
      if (barEl) {
        barEl.style.transform = `scaleX(${clamped / 100})`;
      }
    };

    // Entrance: masked name lines rise while the real gate loads underneath.
    const introTl = gsap.timeline({ defaults: { ease: EASE.signature } });
    introTl
      .from(q("[data-preloader-line]"), {
        yPercent: 110,
        duration: toSeconds(DURATION.reveal),
        stagger: toSeconds(STAGGER.base),
      })
      .from(
        q("[data-preloader-fade]"),
        {
          opacity: 0,
          y: 14,
          duration: toSeconds(DURATION.ui),
          stagger: toSeconds(STAGGER.tight),
        },
        0.15,
      );

    const isAllReady = (s: PreloaderState) =>
      capped ||
      (s.fontReady &&
        s.imagesReady &&
        (s.sceneStatus === "ready" || s.sceneStatus === "fallback"));

    const readyFraction = (s: PreloaderState) => {
      // Without a WebGL scene the remaining two checks share the full bar.
      const total = s.sceneStatus === "fallback" ? 0.5 : 1;
      const done =
        (s.fontReady ? 0.3 : 0) +
        (s.imagesReady ? 0.2 : 0) +
        (s.sceneStatus === "ready" ? 0.5 : 0);
      return Math.min(1, done / total);
    };

    const tweenProgress = (
      target: number,
      duration: number,
      onComplete?: () => void,
    ) => {
      progressTween?.kill();
      progressTween = gsap.to(counter, {
        value: target,
        duration,
        ease: "power2.out",
        overwrite: true,
        onUpdate: () => renderProgress(counter.value),
        onComplete,
      });
    };

    const clearTimers = () => {
      if (openTimer !== null) {
        window.clearTimeout(openTimer);
        openTimer = null;
      }
      if (capTimer !== null) {
        window.clearTimeout(capTimer);
        capTimer = null;
      }
    };

    const startExit = () => {
      if (disposed || exitStarted) return;
      exitStarted = true;
      root.dataset.preloader = "revealing";
      setPreloaderPhase("revealing");

      // One continuous timeline: curtain exit with the hero's intro added
      // partway through, so the reveal overlaps the lifting curtain.
      master = gsap.timeline({
        defaults: { ease: EASE.signature },
        onComplete: () => {
          if (disposed) return;
          root.dataset.preloader = "done";
          finishPreloader();
        },
      });
      master.to(
        q("[data-preloader-content]"),
        {
          yPercent: 22,
          opacity: 0,
          duration: toSeconds(DURATION.reveal),
          ease: EASE.swift,
        },
        0,
      );
      master.to(
        overlay,
        {
          yPercent: -100,
          duration: toSeconds(DURATION.reveal),
          ease: EASE.swift,
        },
        0.04,
      );

      const heroTimeline = takeHeroIntro();
      if (heroTimeline) {
        master.add(heroTimeline, HERO_INTRO_OFFSET);
        heroTimeline.paused(false);
      }
    };

    const openGate = () => {
      if (disposed || opened) return;
      opened = true;
      clearTimers();
      // Let the counter land on 100 before the curtain lifts.
      tweenProgress(100, toSeconds(DURATION.ui) * 0.6, startExit);
    };

    const evaluate = () => {
      if (disposed || opened) return;
      const s = getPreloaderState();
      const ready = isAllReady(s);
      const target = ready ? 99 : Math.min(readyFraction(s) * 100, 97);
      tweenProgress(target, 0.5);
      if (!ready) return;

      const remaining = Math.max(
        0,
        PRELOADER_MIN_DURATION - (performance.now() - startedAt),
      );
      if (remaining === 0) {
        openGate();
      } else if (openTimer === null) {
        openTimer = window.setTimeout(() => {
          openTimer = null;
          if (!disposed && !opened && isAllReady(getPreloaderState())) {
            openGate();
          }
        }, remaining);
      }
    };

    const teardown = () => {
      disposed = true;
      clearTimers();
      progressTween?.kill();
      // revert() restores the inline styles set by the entrance `.from()`
      // tweens; without it, a dev StrictMode remount would read those hidden
      // values as the end state of the next `.from()` and stay invisible.
      introTl.revert();
      master?.kill();
    };

    unsubscribe = subscribePreloader(() => {
      const s = getPreloaderState();
      if (s.phase === "skipped") {
        if (root.dataset.preloader !== "done") {
          root.dataset.preloader = "done";
        }
        teardown();
        unsubscribe?.();
        unsubscribe = null;
        return;
      }
      if (s.phase === "loading") evaluate();
    });

    // Watchdog: when the cap expires the visit proceeds with the poster.
    capTimer = window.setTimeout(() => {
      capTimer = null;
      if (disposed || opened) return;
      capped = true;
      expireSceneForVisit();
      markFontsReady();
      markImagesReady();
      openGate();
    }, PRELOADER_MAX_DURATION);

    // Real readiness signals: fonts, above-the-fold images, and WebGL (the
    // scene is reported by `HeroVisual` through the store).
    if (document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          if (!disposed) markFontsReady();
        })
        .catch(() => {
          if (!disposed) markFontsReady();
        });
    } else {
      markFontsReady();
    }
    void waitForHeroImages()
      .then(() => {
        if (!disposed) markImagesReady();
      })
      .catch(() => {
        if (!disposed) markImagesReady();
      });

    evaluate();

    return () => {
      unsubscribe?.();
      teardown();
    };
  }, []);

  if (phase === "done" || phase === "skipped") return null;

  return (
    <div
      ref={rootRef}
      data-preloader-overlay
      aria-hidden="true"
      // w-screen (not inset-0) so the curtain also covers the reserved scrollbar
      // gutter while the root is scroll-locked with a stable gutter.
      className="fixed inset-y-0 left-0 z-[80] flex w-screen select-none flex-col overflow-hidden bg-[#0a0a0c] text-[#f2eee3]"
    >
      <div data-preloader-content className="flex h-full flex-col">
        <div
          data-preloader-fade
          className="flex items-center justify-between gap-4 px-gutter pt-5 font-mono text-label uppercase text-[#f2eee3]/55 md:pt-6"
        >
          <span>{siteConfig.hero.volume}</span>
          <span>Loading studio</span>
        </div>

        <div className="flex flex-1 items-center px-gutter">
          <p className="font-display text-[clamp(4rem,15vw,12.5rem)] font-semibold leading-[0.84] tracking-[-0.045em]">
            <span className="-my-[0.08em] block overflow-hidden py-[0.08em]">
              <span data-preloader-line className="block">
                {firstName}
              </span>
            </span>
            <span className="-my-[0.08em] block overflow-hidden py-[0.08em]">
              <span data-preloader-line className="block">
                {lastName}
                <span aria-hidden="true" className="text-[#ffb25c]">
                  .
                </span>
              </span>
            </span>
          </p>
        </div>

        <div className="px-gutter pb-5 md:pb-7">
          <div className="flex items-end justify-between gap-6">
            <p
              data-preloader-fade
              className="max-w-[15rem] pb-1 font-mono text-label uppercase text-[#f2eee3]/55"
            >
              {siteConfig.role}
            </p>
            <p
              data-preloader-fade
              className="font-display text-[clamp(2.75rem,7vw,6rem)] font-semibold leading-none tracking-[-0.04em] tabular-nums"
            >
              <span ref={numberRef} data-preloader-number>
                000
              </span>
              <span className="text-[#ffb25c]">%</span>
            </p>
          </div>
          <div
            data-preloader-fade
            className="mt-5 h-px w-full overflow-hidden bg-[#f2eee3]/15 md:mt-6"
          >
            <div
              ref={barRef}
              data-preloader-bar
              className="h-full w-full origin-left bg-[#ffb25c]"
              style={{ transform: "scaleX(0)" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
