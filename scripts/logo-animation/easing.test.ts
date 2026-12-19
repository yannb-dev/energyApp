// @vitest-environment node
import { describe, expect, it } from "vitest";

import { clamp01, easeInCubic, easeInOutCubic, easeOutBack, progress } from "./easing.mjs";

describe("easing", () => {
  it("clamp01 borne la valeur dans [0, 1]", () => {
    expect(clamp01(-0.5)).toBe(0);
    expect(clamp01(0.25)).toBe(0.25);
    expect(clamp01(3)).toBe(1);
  });

  it("progress(500, 400, 700) = 1/3 ; avant le début = 0 ; après la fin = 1", () => {
    expect(progress(500, 400, 700)).toBeCloseTo(1 / 3, 10);
    expect(progress(100, 400, 700)).toBe(0);
    expect(progress(400, 400, 700)).toBe(0);
    expect(progress(900, 400, 700)).toBe(1);
    expect(progress(700, 400, 700)).toBe(1);
  });

  it("chaque easing vaut 0 en 0 et 1 en 1", () => {
    for (const easing of [easeInCubic, easeInOutCubic, easeOutBack]) {
      expect(easing(0)).toBeCloseTo(0, 10);
      expect(easing(1)).toBeCloseTo(1, 10);
    }
  });

  it("easeOutBack dépasse 1 avant la fin", () => {
    expect(easeOutBack(0.6)).toBeGreaterThan(1);
  });
});
