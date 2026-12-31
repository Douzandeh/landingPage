import { expect, test, type Page } from "@playwright/test";
import { presetTheme, skipPreloader } from "./helpers";

/**
 * Visual baselines are captured on Windows (win32) with the installed Chrome.
 * Font rasterisation and scrollbar metrics differ across platforms, so on CI
 * (Linux) this spec is skipped; refresh baselines locally with
 * `npx playwright test visual --update-snapshots`.
 */
test.describe("visual snapshots", () => {
  test.skip(
    process.platform !== "win32" && !process.env.VISUAL_BASELINES,
    "Visual baselines are captured on win32; set VISUAL_BASELINES=1 to refresh on another platform.",
  );

  test.use({ reducedMotion: "reduce" });

  async function openHero(page: Page, theme: "dark" | "light") {
    await presetTheme(page, theme);
    await skipPreloader(page);
    await page.goto("/", { waitUntil: "load" });
    await page.evaluate(async () => {
      await document.fonts.ready;
      const poster = document.querySelector<HTMLElement>(".hero-poster-art");
      const background = poster
        ? getComputedStyle(poster).backgroundImage
        : "";
      const match = background.match(/url\("([^"]+)"\)/);
      if (match) {
        const image = new Image();
        image.src = match[1];
        await image.decode().catch(() => undefined);
      }
    });
    await page.waitForTimeout(300);
  }

  test("hero — dark", async ({ page }) => {
    await openHero(page, "dark");
    await expect(page).toHaveScreenshot("hero-dark.png");
  });

  test("hero — light", async ({ page }) => {
    await openHero(page, "light");
    await expect(page).toHaveScreenshot("hero-light.png");
  });

  test("selected work list — dark", async ({ page, isMobile }) => {
    test.skip(isMobile, "Desktop layout snapshot");
    await openHero(page, "dark");
    await page.evaluate(() => {
      document
        .querySelector(".work-section")
        ?.scrollIntoView({ block: "start" });
    });
    // Wait for the lazy cover image in view to finish decoding.
    await page.waitForFunction(() => {
      const card = document.querySelector<HTMLElement>("[data-work-card]");
      if (!card) return false;
      return card.getBoundingClientRect().top >= 0;
    });
    await page.waitForTimeout(600);
    await expect(page).toHaveScreenshot("work-dark.png");
  });
});
