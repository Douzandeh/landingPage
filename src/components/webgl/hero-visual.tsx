"use client";

import dynamic from "next/dynamic";
import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { HeroPoster } from "@/components/webgl/hero-poster";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/cn";
import {
  reportSceneStatus,
  usePreloaderState,
} from "@/lib/preloader";
import type { Theme } from "@/lib/theme";
import { canUseWebGLHero } from "@/lib/webgl";

// Three/R3F are kept out of the initial bundle: the scene only downloads
// on the client, after capability and motion checks pass.
const HeroScene = dynamic(
  () => import("@/components/webgl/hero-scene").then((mod) => mod.HeroScene),
  { ssr: false, loading: () => null },
);

// Hydration flag without setState-in-effect: server snapshot is false, so the
// first client render matches the prerendered poster, then React re-renders.
const subscribeNoop = () => () => {};
const getHydrated = () => true;
const getServerHydrated = () => false;

function useHydrated() {
  return useSyncExternalStore(subscribeNoop, getHydrated, getServerHydrated);
}

class SceneErrorBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

/**
 * Mounts the poster underneath and the lazy scene above it. Once the scene has
 * rendered its first frames, the poster fades out and the canvas fades in
 * (token durations). Pauses the loop when scrolled out of view or when the
 * tab is hidden.
 */
function SceneExperience({
  theme,
  onReady,
  onFailure,
}: {
  theme: Theme;
  onReady: () => void;
  onFailure: () => void;
}) {
  const [ready, setReady] = useState(false);
  // Once the poster has finished cross-fading out, unmount it: its orbital
  // arcs keep running CSS animations, and keeping a hidden animated layer
  // around wastes compositing work for the rest of the session.
  const [posterMounted, setPosterMounted] = useState(true);
  const slotRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [hidden, setHidden] = useState(
    () => typeof document !== "undefined" && document.hidden,
  );

  useEffect(() => {
    const node = slotRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.01 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVisibilityChange = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  return (
    <div ref={slotRef} aria-hidden="true" className="absolute inset-0">
      {posterMounted ? (
        <HeroPoster
          className={cn(
            "absolute inset-0 transition-opacity duration-[var(--duration-reveal)] ease-signature",
            ready ? "opacity-0" : "opacity-100",
          )}
          onTransitionEnd={(event) => {
            if (ready && event.propertyName === "opacity") {
              setPosterMounted(false);
            }
          }}
        />
      ) : null}
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-[var(--duration-reveal)] ease-signature",
          ready ? "opacity-100" : "opacity-0",
        )}
      >
        <SceneErrorBoundary onError={onFailure}>
          <HeroScene
            theme={theme}
            active={inView && !hidden}
            onReady={() => {
              setReady(true);
              onReady();
            }}
            onFailure={onFailure}
          />
        </SceneErrorBoundary>
      </div>
    </div>
  );
}

/**
 * Hero visual slot: SSR renders the static poster; after hydration this
 * mounts the WebGL scene when the visit allows it, otherwise the poster stays
 * (reduced motion, no WebGL, data saver / very low memory). Any scene error or
 * context loss switches to the poster for the rest of the visit.
 */
export function HeroVisual({ className }: { className?: string }) {
  const hydrated = useHydrated();
  const prefersReducedMotion = usePrefersReducedMotion();
  const { theme } = useTheme();
  const { sceneTimedOut } = usePreloaderState();
  const [failed, setFailed] = useState(false);

  const canRenderScene = useMemo(
    () => hydrated && !prefersReducedMotion && canUseWebGLHero(),
    [hydrated, prefersReducedMotion],
  );
  // Preloader cap expired before the scene was ready: poster-only for this visit.
  const showScene = canRenderScene && !failed && !sceneTimedOut;

  // Hold the WebGL scene back until the browser has actually painted the
  // first frame (first-contentful-paint). Creating the GL context and warming
  // its shader cache keeps the GPU process busy for several hundred ms on a
  // cold visit; when that work is queued before the first compositor frame it
  // delays FCP past 1s even though the HTML/JS are ready. Waiting for the
  // paint timing entry lets the preloader/poster shell appear immediately
  // while the scene loads behind it. Browsers without the Paint Timing API
  // mount after a short timeout.
  const [canMountScene, setCanMountScene] = useState(false);
  useEffect(() => {
    if (!canRenderScene || canMountScene) return;
    let settled = false;
    let timer = 0;
    let observer: PerformanceObserver | null = null;
    const mount = () => {
      if (settled) return;
      settled = true;
      observer?.disconnect();
      window.clearTimeout(timer);
      setCanMountScene(true);
    };
    if (typeof PerformanceObserver !== "undefined") {
      try {
        observer = new PerformanceObserver((list) => {
          if (list.getEntries().some((e) => e.name === "first-contentful-paint")) {
            mount();
          }
        });
        observer.observe({ type: "paint", buffered: true });
      } catch {
        observer = null;
      }
    }
    timer = window.setTimeout(mount, 1200);
    return () => {
      settled = true;
      observer?.disconnect();
      window.clearTimeout(timer);
    };
  }, [canRenderScene, canMountScene]);

  const sceneMounted = showScene && canMountScene;

  // Tell the preloader gate when the scene is loading, ready, or not part of
  // this visit (no WebGL / low power / data saver / reduced motion).
  useEffect(() => {
    if (!hydrated) return;
    reportSceneStatus(showScene ? "pending" : "fallback");
  }, [hydrated, showScene]);

  const handleReady = () => reportSceneStatus("ready");
  const handleFailure = () => {
    setFailed(true);
    reportSceneStatus("fallback");
  };

  return (
    <div
      aria-hidden="true"
      className={cn("relative aspect-square w-full select-none", className)}
    >
      {sceneMounted ? (
        <SceneExperience
          theme={theme}
          onReady={handleReady}
          onFailure={handleFailure}
        />
      ) : (
        <HeroPoster />
      )}
      {/* Corner captions stay put while the poster crossfades to the canvas. */}
      <span className="pointer-events-none absolute left-0 top-0 font-mono text-label uppercase text-ink-faint">
        Fig. 01
      </span>
      <span className="pointer-events-none absolute bottom-0 right-0 font-mono text-label uppercase text-ink-faint">
        Liquid Chrome
      </span>
    </div>
  );
}
