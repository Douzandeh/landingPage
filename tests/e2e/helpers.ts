import { expect, type Page } from "@playwright/test";

export const PRELOADER_SESSION_KEY = "portfolio:preloader-seen";
export const THEME_STORAGE_KEY = "theme";
export const DARK_CANVAS = "rgb(10, 10, 12)";
export const LIGHT_CANVAS = "rgb(241, 237, 228)";

/**
 * Pre-mark the preloader as seen so a test can start on the page immediately.
 * Must be called before `page.goto`.
 */
export async function skipPreloader(page: Page) {
  await page.addInitScript((key) => {
    try {
      window.sessionStorage.setItem(key, "1");
    } catch {
      // Storage can be unavailable in hardened contexts.
    }
  }, PRELOADER_SESSION_KEY);
}

/**
 * Preset a stored theme before the document loads, exercising the pre-paint
 * inline script exactly like a returning visitor.
 */
export async function presetTheme(page: Page, theme: "dark" | "light") {
  await page.addInitScript(
    ([key, value]) => {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        // Storage can be unavailable in hardened contexts.
      }
    },
    [THEME_STORAGE_KEY, theme] as const,
  );
}

/** Wait until React has hydrated and the hero intro has settled. */
export async function waitForHero(page: Page) {
  await expect(page.locator("[data-hero-eyebrow]")).toBeVisible();
  await page.waitForFunction(() => {
    const eyebrow = document.querySelector("[data-hero-eyebrow]");
    const line = document.querySelector("[data-hero-line]");
    if (!eyebrow || !line) return false;
    return (
      Number(getComputedStyle(eyebrow).opacity) > 0.99 &&
      Number(getComputedStyle(line).opacity) > 0.99
    );
  });
}

/** Page background colour currently painted on `<body>`. */
export async function canvasColor(page: Page) {
  return page.evaluate(() => getComputedStyle(document.body).backgroundColor);
}
