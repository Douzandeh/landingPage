import { expect, test } from "@playwright/test";
import { skipPreloader } from "./helpers";

type WorkGeometry = {
  cards: number;
  counter: string | null;
  distance: number;
  start: number;
  trackLeft: number;
  pinned: string | null;
};

async function readWork(page: import("@playwright/test").Page) {
  return page.evaluate<WorkGeometry>(() => {
    const section = document.querySelector<HTMLElement>(".work-section");
    const track = document.querySelector<HTMLElement>("[data-work-track]");
    const viewport = document.querySelector<HTMLElement>(
      "[data-work-viewport]",
    );
    const spacer = section?.parentElement;
    if (!section || !track || !viewport) {
      throw new Error("Work section markup not found");
    }
    return {
      cards: document.querySelectorAll("[data-work-card]").length,
      counter:
        document.querySelector("[data-work-current]")?.textContent ?? null,
      distance: Math.max(0, track.scrollWidth - viewport.clientWidth),
      start: spacer
        ? spacer.getBoundingClientRect().top + window.scrollY
        : section.getBoundingClientRect().top + window.scrollY,
      trackLeft: track.getBoundingClientRect().left,
      pinned: section.dataset.pinned ?? null,
    };
  });
}

test.describe("selected work", () => {
  test("desktop pins the section and scrubs the cards horizontally", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Pinned horizontal scroll is desktop-only");

    await skipPreloader(page);
    await page.goto("/");
    await expect(page.locator('.work-section[data-pinned="true"]')).toBeVisible(
      { timeout: 10_000 },
    );

    const initial = await readWork(page);
    expect(initial.cards).toBe(4);
    expect(initial.counter).toBe("01");
    expect(initial.distance).toBeGreaterThan(800);

    // Scroll through most of the pinned distance: the track moves left and
    // the active counter advances to the last project.
    await page.evaluate(
      ([start, target]) => window.scrollTo(0, start + target),
      [initial.start, initial.distance * 0.98] as const,
    );
    await expect
      .poll(async () => (await readWork(page)).counter, { timeout: 5_000 })
      .toBe("04");
    // The scrub has a 1s catch-up, so wait for the track to travel too.
    await expect
      .poll(async () => (await readWork(page)).trackLeft, { timeout: 5_000 })
      .toBeLessThan(initial.trackLeft - initial.distance * 0.8);

    // Back to the start of the pin: the track returns and the counter resets.
    await page.evaluate(
      ([start]) => window.scrollTo(0, Math.max(0, start - 20)),
      [initial.start] as const,
    );
    await expect
      .poll(async () => (await readWork(page)).counter, { timeout: 5_000 })
      .toBe("01");
    // The scrub has a 1s catch-up, so wait for the track to return too.
    await expect
      .poll(async () => (await readWork(page)).trackLeft, { timeout: 5_000 })
      .toBeGreaterThan(initial.trackLeft - 80);
  });

  test("compact viewports stack the cards without pinning", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "Only runs in the mobile project");

    await skipPreloader(page);
    await page.goto("/");
    await expect(page.locator(".work-section")).toBeVisible();
    await page.waitForTimeout(500);

    const layout = await page.evaluate(() => {
      const section = document.querySelector<HTMLElement>(".work-section")!;
      const cards = Array.from(
        document.querySelectorAll<HTMLElement>("[data-work-card]"),
      );
      const track = document.querySelector<HTMLElement>("[data-work-track]")!;
      return {
        pinned: section.dataset.pinned ?? null,
        tops: cards.map((card) => Math.round(card.getBoundingClientRect().top)),
        translateX: new DOMMatrixReadOnly(getComputedStyle(track).transform)
          .m41,
      };
    });

    expect(layout.pinned).toBeNull();
    expect(layout.tops).toHaveLength(4);
    for (let i = 1; i < layout.tops.length; i += 1) {
      expect(layout.tops[i]).toBeGreaterThan(layout.tops[i - 1]);
    }
    expect(Math.abs(layout.translateX)).toBeLessThan(1);
  });
});

test.describe("selected work (reduced motion)", () => {
  test.use({ reducedMotion: "reduce" });

  test("falls back to the stacked list with no pin or horizontal movement", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Desktop fallback check");

    await page.goto("/");
    await expect(page.locator(".work-section")).toBeVisible();
    await page.waitForTimeout(500);

    const layout = await page.evaluate(() => {
      const section = document.querySelector<HTMLElement>(".work-section")!;
      const cards = Array.from(
        document.querySelectorAll<HTMLElement>("[data-work-card]"),
      );
      const track = document.querySelector<HTMLElement>("[data-work-track]")!;
      return {
        pinned: section.dataset.pinned ?? null,
        tops: cards.map((card) => Math.round(card.getBoundingClientRect().top)),
        translateX: new DOMMatrixReadOnly(getComputedStyle(track).transform)
          .m41,
      };
    });

    expect(layout.pinned).toBeNull();
    expect(layout.tops).toHaveLength(4);
    for (let i = 1; i < layout.tops.length; i += 1) {
      expect(layout.tops[i]).toBeGreaterThan(layout.tops[i - 1]);
    }
    expect(Math.abs(layout.translateX)).toBeLessThan(1);
  });
});
