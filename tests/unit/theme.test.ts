import { afterEach, describe, expect, it, vi } from "vitest";
import {
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
  isTheme,
} from "@/lib/theme";

/** Run the pre-paint inline script against a minimal DOM/localStorage stub. */
function runThemeScript(stored: string | null, throwOnRead = false) {
  const dataset: Record<string, string> = {};
  const documentStub = { documentElement: { dataset } };
  const localStorageStub = {
    getItem: vi.fn((key: string) => {
      if (throwOnRead) throw new Error("storage blocked");
      return key === THEME_STORAGE_KEY ? stored : null;
    }),
  };
  vi.stubGlobal("document", documentStub);
  vi.stubGlobal("localStorage", localStorageStub);
  new Function(THEME_INIT_SCRIPT)();
  return { dataset, localStorageStub };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("isTheme", () => {
  it("accepts only dark and light", () => {
    expect(isTheme("dark")).toBe(true);
    expect(isTheme("light")).toBe(true);
    expect(isTheme("system")).toBe(false);
    expect(isTheme(null)).toBe(false);
    expect(isTheme(undefined)).toBe(false);
    expect(isTheme(1)).toBe(false);
  });
});

describe("THEME_INIT_SCRIPT", () => {
  it("leaves the server-rendered dark default alone on a first visit", () => {
    const { dataset } = runThemeScript(null);
    expect(dataset.theme).toBeUndefined();
  });

  it("applies a stored light or dark choice before paint", () => {
    expect(runThemeScript("light").dataset.theme).toBe("light");
    expect(runThemeScript("dark").dataset.theme).toBe("dark");
  });

  it("ignores stored values that are not valid themes", () => {
    expect(runThemeScript("sepia").dataset.theme).toBeUndefined();
    expect(runThemeScript("").dataset.theme).toBeUndefined();
  });

  it("fails safe when storage access throws", () => {
    expect(() => runThemeScript("light", true)).not.toThrow();
    expect(runThemeScript("light", true).dataset.theme).toBeUndefined();
  });
});
