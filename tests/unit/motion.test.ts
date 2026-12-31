import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { DURATION, EASE, STAGGER, toSeconds } from "@/lib/motion";

const css = readFileSync(
  resolve(process.cwd(), "src/app/globals.css"),
  "utf8",
);

describe("motion tokens", () => {
  it("converts milliseconds to GSAP seconds", () => {
    expect(toSeconds(120)).toBeCloseTo(0.12);
    expect(toSeconds(DURATION.cinematic)).toBeCloseTo(1.4);
    expect(toSeconds(0)).toBe(0);
  });

  it("keeps JS duration tokens in sync with the CSS custom properties", () => {
    for (const [name, ms] of Object.entries(DURATION)) {
      expect(css).toContain(`--duration-${name}: ${ms}ms;`);
    }
  });

  it("keeps JS stagger tokens in sync with the CSS custom properties", () => {
    for (const [name, ms] of Object.entries(STAGGER)) {
      expect(css).toContain(`--stagger-${name}: ${ms}ms;`);
    }
  });

  it("maps each GSAP ease to an existing CSS ease token", () => {
    expect(css).toMatch(new RegExp(`--ease-signature:\\s*[^;]+;`));
    expect(css).toMatch(new RegExp(`--ease-swift:\\s*[^;]+;`));
    expect(css).toMatch(new RegExp(`--ease-spring:\\s*[^;]+;`));
    expect(EASE.signature).toBe("expo.out");
    expect(EASE.swift).toBe("power2.inOut");
    expect(EASE.spring).toBe("back.out(1.6)");
  });
});
