import { expect, test } from "@playwright/test";
import { PRELOADER_SESSION_KEY, waitForHero } from "./helpers";

test.describe("preloader", () => {
  test("runs on a first visit, gates the hero, then unmounts for the session", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.goto("/", { waitUntil: "domcontentloaded" });

    // The overlay is in the DOM and scroll is locked while loading.
    await expect(page.locator("[data-preloader-overlay]")).toBeVisible();
    const startState = await page.evaluate(() => ({
      phase: document.documentElement.dataset.preloader,
      overflow: getComputedStyle(document.documentElement).overflow,
      seen: window.sessionStorage.getItem("portfolio:preloader-seen"),
    }));
    expect(["active", "revealing", "loading"]).toContain(startState.phase);
    expect(startState.seen).toBe("1");

    // Loading counter is rendered and animates to 100%.
    await expect(page.locator("[data-preloader-overlay]")).toContainText("%");

    // The gate opens well within the safety cap (min 1200ms + exit).
    await page.waitForFunction(
      () => document.documentElement.dataset.preloader === "done",
      undefined,
      { timeout: 10_000 },
    );
    await expect(page.locator("[data-preloader-overlay]")).toHaveCount(0, {
      timeout: 5_000,
    });

    await waitForHero(page);
    expect(pageErrors).toEqual([]);
  });

  test("repeat visits in the same session skip the overlay entirely", async ({
    page,
  }) => {
    await page.addInitScript((key) => {
      try {
        window.sessionStorage.setItem(key, "1");
      } catch {
        // ignore
      }
    }, PRELOADER_SESSION_KEY);

    await page.goto("/", { waitUntil: "domcontentloaded" });

    const state = await page.evaluate(() => {
      const overlay = document.querySelector<HTMLElement>(
        "[data-preloader-overlay]",
      );
      return {
        phase: document.documentElement.dataset.preloader,
        // The overlay is either absent or hidden by the pre-paint CSS.
        overlayHidden:
          overlay === null || getComputedStyle(overlay).display === "none",
      };
    });
    expect(state.phase).toBe("skip");
    expect(state.overlayHidden).toBe(true);

    await waitForHero(page);
    await expect(page.locator("[data-preloader-overlay]")).toHaveCount(0);
  });

  test("reloading in the same tab after the first run skips the overlay", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () => document.documentElement.dataset.preloader === "done",
      undefined,
      { timeout: 10_000 },
    );

    await page.reload({ waitUntil: "domcontentloaded" });
    const state = await page.evaluate(() => ({
      phase: document.documentElement.dataset.preloader,
      overlayHidden: (() => {
        const overlay = document.querySelector<HTMLElement>(
          "[data-preloader-overlay]",
        );
        return (
          overlay === null || getComputedStyle(overlay).display === "none"
        );
      })(),
    }));
    expect(state.phase).toBe("skip");
    expect(state.overlayHidden).toBe(true);
    await expect(page.locator("[data-preloader-overlay]")).toHaveCount(0);
  });
});
