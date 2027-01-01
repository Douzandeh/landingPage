// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMediaQuery } from "@/hooks/use-media-query";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useTheme } from "@/hooks/use-theme";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import { THEME_REVEAL, revealKeyframes } from "@/lib/theme-reveal";

type Entry = { matches: boolean; listeners: Set<() => void> };

function installMatchMedia(initial: Record<string, boolean>) {
  const entries = new Map<string, Entry>();
  const entryFor = (query: string) => {
    let entry = entries.get(query);
    if (!entry) {
      entry = { matches: initial[query] ?? false, listeners: new Set() };
      entries.set(query, entry);
    }
    return entry;
  };

  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => {
      const entry = entryFor(query);
      return {
        get matches() {
          return entry.matches;
        },
        media: query,
        onchange: null,
        addEventListener: (_type: string, listener: () => void) =>
          entry.listeners.add(listener),
        removeEventListener: (_type: string, listener: () => void) =>
          entry.listeners.delete(listener),
        addListener: (listener: () => void) => entry.listeners.add(listener),
        removeListener: (listener: () => void) =>
          entry.listeners.delete(listener),
        dispatchEvent: () => true,
      } as unknown as MediaQueryList;
    }),
  });

  return {
    setMatches(query: string, matches: boolean) {
      const entry = entryFor(query);
      entry.matches = matches;
      for (const listener of entry.listeners) listener();
    },
    listenerCount(query: string) {
      return entryFor(query).listeners.size;
    },
  };
}

const REDUCED = "(prefers-reduced-motion: reduce)";

beforeEach(() => {
  delete document.documentElement.dataset.theme;
  localStorage.clear();
});

afterEach(() => {
  Reflect.deleteProperty(document, "startViewTransition");
  Object.defineProperty(window, "innerWidth", { configurable: true, value: 1024 });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: 768 });
  vi.unstubAllGlobals();
});

describe("useMediaQuery", () => {
  it("uses false during SSR, then the live match on the client", () => {
    const media = installMatchMedia({ "(min-width: 1024px)": true });
    function Probe() {
      return <span>{String(useMediaQuery("(min-width: 1024px)"))}</span>;
    }

    expect(renderToString(<Probe />)).toContain("false");

    const { result } = renderHook(() => useMediaQuery("(min-width: 1024px)"));
    expect(result.current).toBe(true);

    act(() => media.setMatches("(min-width: 1024px)", false));
    expect(result.current).toBe(false);

    act(() => media.setMatches("(min-width: 1024px)", true));
    expect(result.current).toBe(true);
  });

  it("unsubscribes when the consumer unmounts", () => {
    const media = installMatchMedia({ "(min-width: 1024px)": true });
    const { unmount } = renderHook(() => useMediaQuery("(min-width: 1024px)"));
    expect(media.listenerCount("(min-width: 1024px)")).toBe(1);
    unmount();
    expect(media.listenerCount("(min-width: 1024px)")).toBe(0);
  });
});

describe("usePrefersReducedMotion", () => {
  it("assumes motion is allowed for SSR and follows live changes", () => {
    const media = installMatchMedia({ [REDUCED]: false });
    function Probe() {
      return <span>{String(usePrefersReducedMotion())}</span>;
    }

    expect(renderToString(<Probe />)).toContain("false");

    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(false);

    act(() => media.setMatches(REDUCED, true));
    expect(result.current).toBe(true);

    act(() => media.setMatches(REDUCED, false));
    expect(result.current).toBe(false);
  });
});

describe("useTheme", () => {
  it("defaults to dark and reads the html attribute as the source of truth", () => {
    installMatchMedia({ [REDUCED]: true });
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("dark");

    document.documentElement.dataset.theme = "light";
    const { result: light } = renderHook(() => useTheme());
    expect(light.current.theme).toBe("light");
  });

  it("switches instantly under reduced motion, persists, and updates subscribers", () => {
    installMatchMedia({ [REDUCED]: true });
    const { result } = renderHook(() => useTheme());

    act(() => result.current.toggleTheme());
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(result.current.theme).toBe("light");

    act(() => result.current.setTheme("light"));
    expect(result.current.theme).toBe("light");

    act(() => result.current.toggleTheme());
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(result.current.theme).toBe("dark");
  });

  it("syncs across tabs through the storage event and ignores invalid values", () => {
    installMatchMedia({ [REDUCED]: true });
    const { result } = renderHook(() => useTheme());

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: THEME_STORAGE_KEY,
          newValue: "light",
        }),
      );
    });
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(result.current.theme).toBe("light");

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: THEME_STORAGE_KEY,
          newValue: "sepia",
        }),
      );
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "unrelated",
          newValue: "dark",
        }),
      );
    });
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(result.current.theme).toBe("light");
  });

  it("uses the View Transitions API when motion is allowed", async () => {
    installMatchMedia({ [REDUCED]: false });
    const animate = vi.fn();
    Object.defineProperty(document.documentElement, "animate", {
      configurable: true,
      writable: true,
      value: animate,
    });
    const startViewTransition = vi.fn((update: () => void) => {
      update();
      return {
        ready: Promise.resolve(),
        finished: Promise.resolve(),
        updateCallbackDone: Promise.resolve(),
        skipTransition: vi.fn(),
      };
    });
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      writable: true,
      value: startViewTransition,
    });

    const { result } = renderHook(() => useTheme());
    act(() => result.current.toggleTheme());
    await Promise.resolve();

    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(result.current.theme).toBe("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    // The reveal animation must hold its final state until the pseudo tree
    // is torn down, otherwise the soft mask flashes a small centred circle.
    expect(animate).toHaveBeenCalledWith(
      expect.any(Array),
      expect.objectContaining({
        fill: "forwards",
        pseudoElement: "::view-transition-new(root)",
      }),
    );
  });

  it("recomputes the reveal geometry when the viewport resizes mid-wave", async () => {
    installMatchMedia({ [REDUCED]: false });
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 412 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 830 });
    const setKeyframes = vi.fn();
    Object.defineProperty(document.documentElement, "animate", {
      configurable: true,
      writable: true,
      value: vi.fn(() => ({ effect: { setKeyframes } })),
    });
    let finishTransition!: () => void;
    const finished = new Promise<void>((resolve) => {
      finishTransition = resolve;
    });
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      writable: true,
      value: vi.fn((update: () => void) => {
        update();
        return {
          ready: Promise.resolve(),
          finished,
          updateCallbackDone: Promise.resolve(),
          skipTransition: vi.fn(),
        };
      }),
    });

    const origin = { x: 360, y: 36 };
    const { result } = renderHook(() => useTheme());
    act(() => result.current.toggleTheme(origin));
    await Promise.resolve();
    expect(setKeyframes).not.toHaveBeenCalled();

    // Mobile browser chrome grows the viewport after the reveal started.
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 915 });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(setKeyframes).toHaveBeenCalledTimes(1);
    expect(setKeyframes).toHaveBeenLastCalledWith(
      revealKeyframes(THEME_REVEAL, origin, { width: 412, height: 915 }),
    );

    await act(async () => {
      finishTransition();
      await finished;
      await Promise.resolve();
    });
    window.dispatchEvent(new Event("resize"));
    expect(setKeyframes).toHaveBeenCalledTimes(1);
  });

  it("still applies the theme if the transition promise rejects", async () => {
    installMatchMedia({ [REDUCED]: false });
    Object.defineProperty(document.documentElement, "animate", {
      configurable: true,
      writable: true,
      value: vi.fn(),
    });
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      writable: true,
      value: vi.fn((update: () => void) => {
        update();
        return {
          ready: Promise.reject(new Error("skipped")),
          finished: Promise.resolve(),
          updateCallbackDone: Promise.resolve(),
          skipTransition: vi.fn(),
        };
      }),
    });

    const { result } = renderHook(() => useTheme());
    act(() => result.current.toggleTheme());
    await Promise.resolve();

    expect(document.documentElement.dataset.theme).toBe("light");
    expect(result.current.theme).toBe("light");
  });
});
