import { expect, test } from "@playwright/test";
import { skipPreloader, waitForHero } from "./helpers";

test.describe("accessibility", () => {
  test("skip link is the first tab stop and moves focus to main", async ({
    page,
  }) => {
    await skipPreloader(page);
    await page.goto("/");
    await waitForHero(page);

    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return null;
      const style = getComputedStyle(el);
      return {
        text: (el.textContent ?? "").trim(),
        href: el.getAttribute("href"),
        outlineStyle: style.outlineStyle,
        outlineWidth: Number.parseFloat(style.outlineWidth),
      };
    });
    expect(focused).not.toBeNull();
    expect(focused?.text).toBe("Skip to content");
    expect(focused?.href).toBe("#main");
    expect(focused?.outlineStyle).toBe("solid");
    expect(focused?.outlineWidth).toBeGreaterThan(0);

    await page.keyboard.press("Enter");
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.id ?? null))
      .toBe("main");
    expect(await page.evaluate(() => window.location.hash)).toBe("#main");
  });

  test("interactive controls keep a visible focus outline", async ({
    page,
  }) => {
    await skipPreloader(page);
    await page.goto("/");
    await waitForHero(page);

    for (let i = 0; i < 8; i += 1) {
      await page.keyboard.press("Tab");
      const outline = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el) return null;
        const style = getComputedStyle(el);
        return {
          tag: el.tagName,
          text: (el.getAttribute("aria-label") ?? el.textContent ?? "")
            .trim()
            .slice(0, 32),
          hasOutline:
            style.outlineStyle !== "none" &&
            Number.parseFloat(style.outlineWidth) > 0,
        };
      });
      expect(outline, `tab stop #${i + 1}`).not.toBeNull();
      expect(outline?.hasOutline, `outline on ${outline?.tag}:${outline?.text}`).toBe(
        true,
      );
    }
  });

  test("mobile menu traps focus, locks scroll, and closes with Escape", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "Only runs in the mobile project");

    await skipPreloader(page);
    await page.goto("/");
    await waitForHero(page);

    const toggle = page.locator('button[aria-controls="mobile-menu"]');
    await toggle.focus();
    await page.keyboard.press("Enter");

    const dialog = page.locator('[role="dialog"][aria-label="Site menu"]');
    await expect(dialog).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(
      await page.evaluate(() => document.body.style.overflow),
    ).toBe("hidden");

    // Focus starts inside the dialog and cycles within it.
    for (let i = 0; i < 10; i += 1) {
      await page.keyboard.press("Tab");
      const inside = await page.evaluate(() => {
        const el = document.activeElement;
        return el ? Boolean(el.closest('[role="dialog"]')) : false;
      });
      expect(inside, `tab #${i + 1} stays in the dialog`).toBe(true);
    }

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(
      await page.evaluate(
        () => document.activeElement ===
          document.querySelector('button[aria-controls="mobile-menu"]'),
      ),
    ).toBe(true);
    expect(
      await page.evaluate(() => document.body.style.overflow),
    ).toBe("");
  });
});
