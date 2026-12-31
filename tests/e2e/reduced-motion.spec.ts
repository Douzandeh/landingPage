import { expect, test } from "@playwright/test";
import { LIGHT_CANVAS, skipPreloader } from "./helpers";

type MotionSnapshot = {
  preloader: string | undefined;
  overlay: boolean;
  canvas: boolean;
  poster: boolean;
  pinnedWork: string | null;
  pinnedProcess: string | null;
  marqueeAnimation: string;
  lenis: boolean;
  customCursor: string | null;
  hiddenReveals: number;
  heroOpacity: string;
};

async function readMotion(page: import("@playwright/test").Page) {
  return page.evaluate<MotionSnapshot>(() => {
    const q = (selector: string) => document.querySelector(selector);
    const hiddenReveals = Array.from(
      document.querySelectorAll(
        "[data-reveal], [data-hero-eyebrow], [data-hero-line], [data-hero-fade]",
      ),
    ).filter((el) => {
      const style = getComputedStyle(el);
      return style.opacity === "0" || style.visibility === "hidden";
    }).length;

    return {
      preloader: document.documentElement.dataset.preloader,
      overlay: Boolean(q("[data-preloader-overlay]")),
      canvas: Boolean(q("canvas")),
      poster: Boolean(q(".hero-poster-art")),
      pinnedWork: q(".work-section")?.getAttribute("data-pinned") ?? null,
      pinnedProcess:
        q(".process-section")?.getAttribute("data-pinned") ?? null,
      marqueeAnimation: q(".marquee-track")
        ? getComputedStyle(q(".marquee-track")!).animationName
        : "missing",
      lenis: document.documentElement.classList.contains("lenis"),
      customCursor:
        document.documentElement.dataset.customCursor ?? null,
      hiddenReveals,
      heroOpacity: q("[data-hero-eyebrow]")
        ? getComputedStyle(q("[data-hero-eyebrow]")!).opacity
        : "missing",
    };
  });
}

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("skips the preloader and keeps everything static and visible", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    // The inline script decides to skip before hydration, without marking the session.
    const early = await page.evaluate(() => {
      const overlay = document.querySelector<HTMLElement>(
        "[data-preloader-overlay]",
      );
      return {
        phase: document.documentElement.dataset.preloader,
        overlayHidden:
          overlay === null || getComputedStyle(overlay).display === "none",
        seen: window.sessionStorage.getItem("portfolio:preloader-seen"),
      };
    });
    expect(early.phase).toBe("skip");
    expect(early.overlayHidden).toBe(true);
    expect(early.seen).toBeNull();

    await expect(page.locator(".hero-poster-art")).toBeVisible();
    await page.waitForTimeout(1200); // give a late WebGL mount a chance to appear
    const state = await readMotion(page);

    expect(state.overlay).toBe(false);
    expect(state.canvas).toBe(false);
    expect(state.poster).toBe(true);
    expect(state.pinnedWork).toBeNull();
    expect(state.pinnedProcess).toBeNull();
    expect(state.marqueeAnimation).toBe("none");
    expect(state.lenis).toBe(false);
    expect(state.customCursor).toBeNull();
    expect(state.hiddenReveals).toBe(0);
    expect(state.heroOpacity).toBe("1");
  });

  test("theme toggle swaps the poster instantly while motion stays off", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator(".hero-poster-art")).toBeVisible();

    const before = await page.evaluate(() =>
      getComputedStyle(document.querySelector(".hero-poster-art")!)
        .backgroundImage.includes("hero-poster-light"),
    );
    expect(before).toBe(false);

    await page.locator('header button[aria-label="Dark mode"]').click();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset.theme))
      .toBe("light");

    const after = await page.evaluate(() => ({
      lightPoster: getComputedStyle(
        document.querySelector(".hero-poster-art")!,
      ).backgroundImage.includes("hero-poster-light"),
      canvas: Boolean(document.querySelector("canvas")),
      background: getComputedStyle(document.body).backgroundColor,
    }));
    expect(after.lightPoster).toBe(true);
    expect(after.canvas).toBe(false);
    expect(after.background).toBe(LIGHT_CANVAS);
  });

  test("motion features can be toggled live and turn off again", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Pinned layouts are a desktop-only feature");

    await skipPreloader(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator(".hero-poster-art")).toBeVisible();
    expect((await readMotion(page)).canvas).toBe(false);

    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              document.querySelector(".work-section")?.getAttribute("data-pinned") ?? null,
          ),
        { timeout: 10_000 },
      )
      .toBe("true");
    const on = await readMotion(page);
    expect(on.lenis).toBe(true);
    expect(on.marqueeAnimation).toBe("marquee");
    expect(on.customCursor).toBe("true");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect
      .poll(
        () =>
          page.evaluate(
            () => document.querySelector(".work-section")?.getAttribute("data-pinned") ?? null,
          ),
        { timeout: 10_000 },
      )
      .toBeNull();
    const off = await readMotion(page);
    expect(off.canvas).toBe(false);
    expect(off.pinnedProcess).toBeNull();
    expect(off.lenis).toBe(false);
    expect(off.marqueeAnimation).toBe("none");
    expect(off.customCursor).toBeNull();
    expect(off.hiddenReveals).toBe(0);
  });
});
