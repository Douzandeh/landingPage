import { expect, test } from "@playwright/test";
import {
  DARK_CANVAS,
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

  test("falls back to an animated veil without View Transitions", async ({
    page,
  }) => {
    await skipPreloader(page);
    await page.goto("/");
    await waitForHero(page);

    await page.evaluate(() => {
      Object.defineProperty(document, "startViewTransition", {
        configurable: true,
        value: undefined,
      });
    });

    const toggle = page.locator('header button[aria-label="Dark mode"]');
    await toggle.click();

    // The veil paints the incoming theme over the old page until the wave completes.
    const veil = page.locator(
      'body > div[aria-hidden="true"][data-theme="light"]',
    );
    await expect(veil).toBeAttached();
    expect(
      await page.evaluate(() => document.documentElement.dataset.theme),
    ).toBe("dark");

    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset.theme))
      .toBe("light");
    await expect(veil).toHaveCount(0);

    // Toggling back must paint the veil with the dark canvas, not the inherited light one.
    await toggle.click();
    const darkVeil = page.locator(
      'body > div[aria-hidden="true"][data-theme="dark"]',
    );
    await expect(darkVeil).toBeAttached();
    expect(
      await darkVeil.evaluate((el) => getComputedStyle(el).backgroundColor),
    ).toBe(DARK_CANVAS);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset.theme))
      .toBe("dark");
    await expect(darkVeil).toHaveCount(0);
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
