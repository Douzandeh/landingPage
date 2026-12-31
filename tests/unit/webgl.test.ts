// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type MutableNav = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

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

function setNavProp(key: "deviceMemory" | "connection", value: unknown) {
  Object.defineProperty(window.navigator, key, {
    configurable: true,
    value,
  });
}

function setWebGlConstructors(available: boolean) {
  const win = window as unknown as Record<string, unknown>;
  for (const key of ["WebGLRenderingContext", "WebGL2RenderingContext"]) {
    if (available) {
      win[key] = function WebGLStub() {};
    } else {
      delete win[key];
    }
  }
}

async function loadWebgl() {
  vi.resetModules();
  return import("@/lib/webgl");
}

beforeEach(() => {
  mockMatchMedia(false);
  setWebGlConstructors(true);
  setNavProp("deviceMemory", 8);
  setNavProp("connection", undefined);
});

afterEach(() => {
  delete (window.navigator as MutableNav).deviceMemory;
  delete (window.navigator as MutableNav).connection;
  setWebGlConstructors(false);
});

describe("isWebGLSupported", () => {
  it("is true when the browser exposes a WebGL context constructor", async () => {
    const { isWebGLSupported } = await loadWebgl();
    expect(isWebGLSupported()).toBe(true);
  });

  it("is false when neither WebGL constructor exists", async () => {
    setWebGlConstructors(false);
    const { isWebGLSupported } = await loadWebgl();
    expect(isWebGLSupported()).toBe(false);
  });

  it("caches the feature probe for the visit", async () => {
    setWebGlConstructors(false);
    const { isWebGLSupported } = await loadWebgl();
    expect(isWebGLSupported()).toBe(false);

    setWebGlConstructors(true);
    expect(isWebGLSupported()).toBe(false);
  });
});

describe("canUseWebGLHero", () => {
  it("allows the scene on capable devices with motion enabled", async () => {
    const { canUseWebGLHero } = await loadWebgl();
    expect(canUseWebGLHero()).toBe(true);
  });

  it("rejects reduced motion", async () => {
    mockMatchMedia(true);
    const { canUseWebGLHero } = await loadWebgl();
    expect(canUseWebGLHero()).toBe(false);
  });

  it("rejects data-saver connections", async () => {
    setNavProp("connection", { saveData: true });
    const { canUseWebGLHero } = await loadWebgl();
    expect(canUseWebGLHero()).toBe(false);
  });

  it("rejects low-memory devices but not devices without the hint", async () => {
    setNavProp("deviceMemory", 1);
    let webgl = await loadWebgl();
    expect(webgl.canUseWebGLHero()).toBe(false);

    setNavProp("deviceMemory", 2);
    webgl = await loadWebgl();
    expect(webgl.canUseWebGLHero()).toBe(true);

    delete (window.navigator as MutableNav).deviceMemory;
    webgl = await loadWebgl();
    expect(webgl.canUseWebGLHero()).toBe(true);
  });

  it("rejects browsers without WebGL", async () => {
    setWebGlConstructors(false);
    const { canUseWebGLHero } = await loadWebgl();
    expect(canUseWebGLHero()).toBe(false);
  });

  it("re-evaluates live checks even though the WebGL probe is cached", async () => {
    const { canUseWebGLHero } = await loadWebgl();
    expect(canUseWebGLHero()).toBe(true);

    mockMatchMedia(true);
    expect(canUseWebGLHero()).toBe(false);

    mockMatchMedia(false);
    setNavProp("connection", { saveData: true });
    expect(canUseWebGLHero()).toBe(false);
  });
});
