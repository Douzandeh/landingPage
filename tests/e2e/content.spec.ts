import { expect, test } from "@playwright/test";
import { skipPreloader, waitForHero } from "./helpers";

test.describe("demo content integrity", () => {
  test.beforeEach(async ({ page }) => {
    await skipPreloader(page);
    await page.goto("/");
    await waitForHero(page);
  });

  test("uses the studio brand instead of a personal name in the hero", async ({
    page,
  }) => {
    const title = page.locator("#hero-title");
    await expect(title).toContainText("After");
    await expect(title).toContainText("Hours");
    await expect(title).not.toContainText("Adrian");
    await expect(page.locator("header")).not.toContainText("Adrian");
  });

  test("project cards are display-only and do not navigate anywhere", async ({
    page,
  }) => {
    const cards = page.locator("[data-work-card]");
    await expect(cards).toHaveCount(4);
    await expect(page.locator("[data-work-card] a")).toHaveCount(0);
    await expect(page.locator("[data-work-link]")).toHaveCount(0);
    await expect(page.locator('a[href*="adrianvale.studio"]')).toHaveCount(0);

    const firstCard = cards.first();
    await firstCard.scrollIntoViewIfNeeded();
    const popupPromise = page.waitForEvent("popup", { timeout: 500 }).catch(() => null);
    await firstCard.locator("article").click({ force: true });
    expect(await popupPromise).toBeNull();
    expect(new URL(page.url()).pathname).toBe("/");
  });

  test("social names and email are not links", async ({ page }) => {
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    await expect(page.locator('a[href^="http"]')).toHaveCount(0);

    const contact = page.locator("#contact");
    await expect(contact.getByText("hello@adrianvale.studio")).toBeVisible();
    await expect(
      contact.locator('a:has-text("hello@adrianvale.studio")'),
    ).toHaveCount(0);
    for (const label of ["GitHub", "LinkedIn", "Instagram", "Dribbble"]) {
      await expect(contact.locator("li", { hasText: label })).toHaveCount(1);
      await expect(contact.locator(`a:has-text("${label}")`)).toHaveCount(0);
      await expect(page.locator("footer a", { hasText: label })).toHaveCount(0);
    }
  });

  test("footer keeps the requested copyright and credits Hossein Douzandeh", async ({
    page,
  }) => {
    const footer = page.locator("footer");
    await expect(footer).toContainText(
      "© 2026 Adrian Vale. All rights reserved.",
    );
    await expect(footer).toContainText("Hossein Douzandeh");
  });

  test("ships an installable standalone PWA manifest", async ({ page }) => {
    await expect(page.locator('link[rel="manifest"]')).toHaveCount(1);
    const href = await page
      .locator('link[rel="manifest"]')
      .getAttribute("href");
    expect(href).toBeTruthy();
    const response = await page.request.get(href!);
    expect(response.ok()).toBe(true);
    const manifest = await response.json();
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/");
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
  });
});
