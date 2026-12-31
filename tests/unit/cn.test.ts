import { describe, expect, it } from "vitest";
import { cn } from "@/lib/cn";

describe("cn", () => {
  it("joins class names and drops falsy values", () => {
    expect(cn("flex", false && "hidden", undefined, "items-center")).toBe(
      "flex items-center",
    );
  });

  it("resolves conflicting Tailwind utilities (last one wins)", () => {
    expect(cn("px-4 text-ink", "px-6")).toBe("text-ink px-6");
  });

  it("supports conditional object and array inputs", () => {
    expect(cn(["a", { b: true, c: false }], "d")).toBe("a b d");
  });
});
