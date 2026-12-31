// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The preloader store is a module-level singleton, so every test loads a fresh
 * copy of the module to start from the initial state.
 */
async function loadStore() {
  vi.resetModules();
  return import("@/lib/preloader");
}

function setPreloaderAttr(value: string) {
  document.documentElement.dataset.preloader = value;
}

function mockMatchMedia(matches: boolean) {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query: string) =>
      ({
        matches,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }) as unknown as MediaQueryList,
  );
}

beforeEach(() => {
  delete document.documentElement.dataset.preloader;
  mockMatchMedia(false);
});

describe("preloader store", () => {
  it("starts in the loading phase with nothing ready", async () => {
    const store = await loadStore();
    expect(store.getPreloaderState()).toEqual({
      phase: "loading",
      fontReady: false,
      imagesReady: false,
      sceneStatus: "idle",
      sceneTimedOut: false,
    });
    expect(store.getServerPreloaderState()).toEqual(store.getPreloaderState());
  });

  it("tracks readiness signals and notifies subscribers only on change", async () => {
    const store = await loadStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribePreloader(listener);

    store.markFontsReady();
    expect(store.getPreloaderState().fontReady).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    store.markFontsReady();
    expect(listener).toHaveBeenCalledTimes(1);

    store.markImagesReady();
    expect(store.getPreloaderState().imagesReady).toBe(true);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    store.markFontsReady();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("moves the scene through pending -> ready and ignores late pending reports", async () => {
    const store = await loadStore();
    store.reportSceneStatus("pending");
    expect(store.getPreloaderState().sceneStatus).toBe("pending");

    store.reportSceneStatus("ready");
    expect(store.getPreloaderState().sceneStatus).toBe("ready");

    store.reportSceneStatus("pending");
    expect(store.getPreloaderState().sceneStatus).toBe("ready");
  });

  it("keeps the poster for the visit after a fallback", async () => {
    const store = await loadStore();
    store.reportSceneStatus("fallback");
    store.reportSceneStatus("ready");
    expect(store.getPreloaderState().sceneStatus).toBe("fallback");
  });

  it("expires a slow scene to fallback and ignores late readiness", async () => {
    const store = await loadStore();
    store.reportSceneStatus("pending");
    store.expireSceneForVisit();
    expect(store.getPreloaderState()).toMatchObject({
      sceneStatus: "fallback",
      sceneTimedOut: true,
    });

    store.reportSceneStatus("ready");
    expect(store.getPreloaderState().sceneStatus).toBe("fallback");
    expect(store.getPreloaderState().sceneTimedOut).toBe(true);
  });

  it("does not expire a scene that is already ready", async () => {
    const store = await loadStore();
    store.reportSceneStatus("ready");
    store.expireSceneForVisit();
    expect(store.getPreloaderState()).toMatchObject({
      sceneStatus: "ready",
      sceneTimedOut: false,
    });
  });

  it("advances phases: loading -> revealing -> done", async () => {
    const store = await loadStore();
    store.setPreloaderPhase("revealing");
    expect(store.getPreloaderState().phase).toBe("revealing");
    store.finishPreloader();
    expect(store.getPreloaderState().phase).toBe("done");
    store.skipPreloader();
    expect(store.getPreloaderState().phase).toBe("done");
  });

  it("skips the preloader live only while it is still running", async () => {
    const store = await loadStore();
    store.skipPreloader();
    expect(store.getPreloaderState().phase).toBe("skipped");
  });

  it("skips when the html attribute already says skip", async () => {
    const store = await loadStore();
    setPreloaderAttr("skip");
    expect(store.preloaderShouldSkip()).toBe(true);
    store.skipPreloader();
    expect(store.getPreloaderState().phase).toBe("skipped");
  });

  it("skips when reduced motion is requested", async () => {
    const store = await loadStore();
    mockMatchMedia(true);
    expect(store.preloaderShouldSkip()).toBe(true);
  });

  it("hands the hero intro to the preloader, or lets it play on its own when skipped", async () => {
    const store = await loadStore();
    const timeline = { id: "hero-intro" } as never;

    expect(store.registerHeroIntro(timeline)).toBe(false);
    expect(store.takeHeroIntro()).toBe(timeline);
    expect(store.takeHeroIntro()).toBeNull();

    store.registerHeroIntro(timeline);
    store.unregisterHeroIntro(timeline);
    expect(store.takeHeroIntro()).toBeNull();

    setPreloaderAttr("skip");
    expect(store.registerHeroIntro(timeline)).toBe(true);
    expect(store.getPreloaderState().phase).toBe("skipped");
  });

  it("returns true for registerHeroIntro once loading has finished", async () => {
    const store = await loadStore();
    store.setPreloaderPhase("revealing");
    const timeline = { id: "hero-intro" } as never;
    expect(store.registerHeroIntro(timeline)).toBe(true);
  });

  it("waits only for visible, non-lazy images", async () => {
    const store = await loadStore();
    document.body.innerHTML = "";

    const mkImg = (attrs: { lazy?: boolean; top: number; bottom: number }) => {
      const img = document.createElement("img");
      if (attrs.lazy) {
        Object.defineProperty(img, "loading", { value: "lazy" });
      }
      img.decode = vi.fn().mockResolvedValue(undefined);
      img.getBoundingClientRect = () =>
        ({ top: attrs.top, bottom: attrs.bottom }) as DOMRect;
      document.body.appendChild(img);
      return img;
    };

    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 800,
    });

    const visible = mkImg({ top: 40, bottom: 400 });
    const lazy = mkImg({ lazy: true, top: 40, bottom: 400 });
    const belowFold = mkImg({ top: 900, bottom: 1300 });
    const aboveFold = mkImg({ top: -400, bottom: -10 });
    const failing = mkImg({ top: 100, bottom: 200 });
    (failing.decode as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("decode failed"),
    );

    await expect(store.waitForHeroImages()).resolves.toBeUndefined();
    expect(visible.decode).toHaveBeenCalledTimes(1);
    expect(failing.decode).toHaveBeenCalledTimes(1);
    expect(lazy.decode).not.toHaveBeenCalled();
    expect(belowFold.decode).not.toHaveBeenCalled();
    expect(aboveFold.decode).not.toHaveBeenCalled();
  });
});
