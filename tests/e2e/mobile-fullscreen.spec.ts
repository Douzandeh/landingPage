import { expect, test } from "@playwright/test";
import { skipPreloader, waitForHero } from "./helpers";

type FullscreenCall = { tag: string; options: unknown };

async function spyOnFullscreen(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __fsCalls: FullscreenCall[] };
    w.__fsCalls = [];
    Element.prototype.requestFullscreen = function (options?: unknown) {
      w.__fsCalls.push({ tag: this.tagName, options });
      return Promise.resolve();
    };
  });
}

test.describe("mobile fullscreen", () => {
  test.beforeEach(async ({ page }) => {
    await skipPreloader(page);
    await spyOnFullscreen(page);
    await page.goto("/");
    await waitForHero(page);
  });

  test("requests fullscreen once on the first tap on mobile", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "mobile-only behaviour");
    const calls = () =>
      page.evaluate(
        () =>
          (window as unknown as { __fsCalls: FullscreenCall[] }).__fsCalls,
      );

    expect(await calls()).toHaveLength(0);

    await page.locator("[data-hero-eyebrow]").tap();
    await expect.poll(calls).toEqual([
      { tag: "HTML", options: { navigationUI: "hide" } },
    ]);

    // A second tap must not request fullscreen again.
    await page.locator("[data-hero-eyebrow]").tap();
    expect(await calls()).toHaveLength(1);
    expect(
      await page.evaluate(() =>
        sessionStorage.getItem("portfolio:fullscreen-attempted"),
      ),
    ).toBe("1");
  });

  test("does not request fullscreen on desktop", async ({ page, isMobile }) => {
    test.skip(!!isMobile, "desktop-only behaviour");
    await page.locator("[data-hero-eyebrow]").click();
    await page.waitForTimeout(150);
    const count = await page.evaluate(
      () => (window as unknown as { __fsCalls: FullscreenCall[] }).__fsCalls.length,
    );
    expect(count).toBe(0);
  });
});
