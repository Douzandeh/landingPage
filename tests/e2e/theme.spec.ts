import { expect, test } from "@playwright/test";
import {
  LIGHT_CANVAS,
  presetTheme,
  skipPreloader,
  waitForHero,
} from "./helpers";

test.describe("theme", () => {
  test("defaults to dark on a first visit", async ({ page }) => {
    await skipPreloader(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const state = await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      stored: window.localStorage.getItem("theme"),
    }));
    expect(state.theme).toBe("dark");
    expect(state.stored).toBeNull();
  });

  test("applies a stored light theme before hydration (no FOUC)", async ({
    page,
  }) => {
    await presetTheme(page, "light");
    await skipPreloader(page);

    // Block app JS chunks (but keep CSS): only the inline pre-paint script
    // can set the theme before paint.
    await page.route("**/_next/static/chunks/**", (route) => {
      const isScript = /\.js(\?|$)/.test(new URL(route.request().url()).pathname);
      return isScript ? route.abort() : route.continue();
    });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const state = await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      background: getComputedStyle(document.body).backgroundColor,
      hydrated: Boolean(document.querySelector("[data-hero-eyebrow]")),
    }));
    expect(state.theme).toBe("light");
    expect(state.background).toBe(LIGHT_CANVAS);
  });

  test("toggles, persists across reloads, and restores dark", async ({
    page,
  }) => {
    await skipPreloader(page);
    await page.goto("/");
    await waitForHero(page);

    const toggle = page.locator('header button[aria-label="Dark mode"]');
    await expect(toggle).toHaveAttribute("aria-pressed", "true");

    await toggle.click();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset.theme))
      .toBe("light");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(
      await page.evaluate(() => window.localStorage.getItem("theme")),
    ).toBe("light");

    // Persisted choice survives a reload and is applied before paint.
    await page.reload({ waitUntil: "domcontentloaded" });
    expect(
      await page.evaluate(() => document.documentElement.dataset.theme),
    ).toBe("light");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");

    await toggle.click();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset.theme))
      .toBe("dark");
    expect(
      await page.evaluate(() => window.localStorage.getItem("theme")),
    ).toBe("dark");
  });

  test("toggle is keyboard operable", async ({ page }) => {
    await skipPreloader(page);
    await page.goto("/");
    await waitForHero(page);

    const toggle = page.locator('header button[aria-label="Dark mode"]');
    await toggle.focus();
    await page.keyboard.press("Enter");

    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset.theme))
      .toBe("light");

    await page.keyboard.press("Space");
    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset.theme))
      .toBe("dark");
  });
});
