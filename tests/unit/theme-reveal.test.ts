import { describe, expect, it } from "vitest";
import {
  fullRevealRadius,
  isSoftCircle,
  parseCssDuration,
  revealKeyframes,
  softRevealMask,
  wipeClipPath,
  type ThemeRevealConfig,
} from "@/lib/theme-reveal";

const viewport = { width: 1000, height: 800 };

describe("theme reveal helpers", () => {
  it("parses CSS durations serialised as ms or seconds", () => {
    expect(parseCssDuration("900ms", 500)).toBe(900);
    expect(parseCssDuration("0.9s", 500)).toBeCloseTo(900);
    expect(parseCssDuration(".9s", 500)).toBeCloseTo(900);
    expect(parseCssDuration("0s", 500)).toBe(500);
    expect(parseCssDuration("garbage", 500)).toBe(500);
    expect(parseCssDuration(undefined, 500)).toBe(500);
  });

  it("measures the farthest viewport corner from the origin", () => {
    expect(fullRevealRadius({ x: 0, y: 0 }, viewport)).toBeCloseTo(
      Math.hypot(1000, 800),
    );
    expect(fullRevealRadius({ x: 500, y: 400 }, viewport)).toBeCloseTo(
      Math.hypot(500, 400),
    );
  });

  it("builds a diagonal wipe that clears the viewport", () => {
    expect(wipeClipPath(0)).toBe("polygon(0% 0%, 0% 0%, 0% 0%)");
    expect(wipeClipPath(0.5)).toBe("polygon(0% 0%, 110% 0%, 0% 110%)");
    expect(wipeClipPath(1)).toBe("polygon(0% 0%, 220% 0%, 0% 220%)");
  });

  it("builds a feathered radial mask with a fixed pixel edge", () => {
    expect(softRevealMask(24)).toContain("closest-side");
    expect(softRevealMask(24)).toContain("calc(100% - 24px)");
    expect(softRevealMask(24)).toContain("transparent 100%");
    expect(softRevealMask(-10)).toContain("calc(100% - 0px)");
  });

  it("treats only circle with softness as the soft variant", () => {
    expect(isSoftCircle({ style: "circle", softnessPx: 24 })).toBe(true);
    expect(isSoftCircle({ style: "circle", softnessPx: 0 })).toBe(false);
    expect(isSoftCircle({ style: "wipe", softnessPx: 24 })).toBe(false);
    expect(isSoftCircle({ style: "fade", softnessPx: 24 })).toBe(false);
  });

  it("returns fade and wipe keyframes", () => {
    const fade: ThemeRevealConfig = { style: "fade", softnessPx: 0 };
    expect(revealKeyframes(fade, { x: 10, y: 20 }, viewport)).toEqual([
      { opacity: 0 },
      { opacity: 1 },
    ]);

    const wipe: ThemeRevealConfig = { style: "wipe", softnessPx: 24 };
    expect(revealKeyframes(wipe, { x: 10, y: 20 }, viewport)).toEqual([
      { clipPath: wipeClipPath(0) },
      { clipPath: wipeClipPath(1) },
    ]);
  });

  it("grows a crisp circle from the origin to the farthest corner", () => {
    const config: ThemeRevealConfig = { style: "circle", softnessPx: 0 };
    const radius = fullRevealRadius({ x: 100, y: 50 }, viewport);
    expect(revealKeyframes(config, { x: 100, y: 50 }, viewport)).toEqual([
      { clipPath: "circle(0px at 100px 50px)" },
      { clipPath: `circle(${radius}px at 100px 50px)` },
    ]);
  });

  it("centres the soft mask on the origin and overshoots by the feather", () => {
    const config: ThemeRevealConfig = { style: "circle", softnessPx: 30 };
    const origin = { x: 100, y: 50 };
    const radius = fullRevealRadius(origin, viewport);
    const cover = radius + 30;
    expect(revealKeyframes(config, origin, viewport)).toEqual([
      { maskSize: "0px 0px", maskPosition: "100px 50px" },
      {
        maskSize: `${cover * 2}px ${cover * 2}px`,
        maskPosition: `${100 - cover}px ${50 - cover}px`,
      },
    ]);
  });
});
