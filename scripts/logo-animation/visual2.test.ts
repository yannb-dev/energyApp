// @vitest-environment node
import { beforeAll, describe, expect, it } from "vitest";

import { loadParts } from "./parts.mjs";
import { DURATION_MS, FPS, FRAMES, visual2 } from "./visual2.mjs";

type Motion = { dx: number; dy: number; rotation: number; scale: number };

const MOTION_RE =
  /<g data-piece="([^"]+)" transform="translate\((-?[\d.]+) (-?[\d.]+)\) rotate\((-?[\d.]+)\) scale\((-?[\d.]+)\) translate\((-?[\d.]+) (-?[\d.]+)\)"/g;

/** Lit les transformations animées de chaque pièce dans le SVG produit. */
function readMotions(svg: string): Map<string, Motion> {
  const motions = new Map<string, Motion>();
  for (const match of svg.matchAll(MOTION_RE)) {
    const [, id, x, y, rotation, scale, ncx, ncy] = match;
    const cx = -Number(ncx);
    const cy = -Number(ncy);
    motions.set(id, {
      dx: Number(x) - cx,
      dy: Number(y) - cy,
      rotation: Number(rotation),
      scale: Number(scale),
    });
  }
  return motions;
}

describe("visuel 2 « Recharge »", () => {
  let parts: Awaited<ReturnType<typeof loadParts>>;

  beforeAll(async () => {
    parts = await loadParts();
  }, 60000);

  it("dure 1500 ms à 60 images/s, soit 90 images", () => {
    expect(DURATION_MS).toBe(1500);
    expect(FPS).toBe(60);
    expect(FRAMES).toBe(90);
  });

  it("produit un SVG 1080×1920 avec le fond uni #202028", () => {
    const svg = visual2(400, parts);
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain('width="1080"');
    expect(svg).toContain('height="1920"');
    expect(svg).toContain('viewBox="0 0 1080 1920"');
    expect(svg).toContain('fill="#202028"');
  });

  it("à t = 0 : éclair absent et aucune couleur #f5a524", () => {
    const svg = visual2(0, parts);
    expect(svg).not.toContain('data-piece="bolt"');
    expect(svg).not.toContain("#f5a524");
    expect(svg).toContain("#3a3a46");
  });

  it("à t ≥ 1300 : logo exact et immobile, couleurs d'origine", () => {
    const final = visual2(1300, parts);
    expect(visual2(1483, parts)).toBe(final);
    expect(visual2(1500, parts)).toBe(final);

    expect(final).toContain("#f5a524");
    expect(final).not.toContain("#3a3a46");

    const motions = readMotions(final);
    expect(motions.size).toBe(22);
    for (const [id, motion] of motions) {
      expect(Math.abs(motion.dx), `dx ${id}`).toBeLessThanOrEqual(0.002);
      expect(Math.abs(motion.dy), `dy ${id}`).toBeLessThanOrEqual(0.002);
      expect(motion.rotation, `rotation ${id}`).toBe(0);
      expect(motion.scale, `échelle ${id}`).toBe(1);
    }
  });

  it("est déterministe : même t → même SVG", () => {
    expect(visual2(700, parts)).toBe(visual2(700, parts));
    expect(visual2(1150, parts)).toBe(visual2(1150, parts));
  });
});
