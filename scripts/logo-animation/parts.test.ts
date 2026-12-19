// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { loadParts } from "./parts.mjs";

const SVG_URL = new URL("./logo-parts.svg", import.meta.url);

/** Les 22 pièces attendues dans logo-parts.svg (étape A.4), dans l'ordre de la spec. */
const EXPECTED_IDS = [
  "energ-1",
  "energ-2",
  "energ-3",
  "energ-4",
  "energ-5",
  "bolt",
  "bar-top",
  "bar-bottom",
  "sport-1",
  "sport-2",
  "sport-3",
  "sport-4",
  "sport-5",
  "endurance-1",
  "endurance-2",
  "endurance-3",
  "endurance-4",
  "endurance-5",
  "endurance-6",
  "endurance-7",
  "endurance-8",
  "endurance-9",
];

/** viewBox attendu du logo (largeur et hauteur d'origine, pleine précision). */
const EXPECTED_VIEW_BOX = "0 0 254.68614 67.075623";

/** Lit le SVG de travail créé dans Inkscape. */
function readSvgParts(): string {
  return readFileSync(SVG_URL, "utf8");
}

/** Retourne la balise ouvrante `<path ...>` portant l'id donné, ou null. */
function findPathTag(svg: string, id: string): string | null {
  for (const match of svg.matchAll(/<path\b[^>]*>/g)) {
    const tag = match[0];
    if (tag.includes(`id="${id}"`)) return tag;
  }
  return null;
}

/** Extrait la valeur d'un attribut simple d'une balise SVG. */
function attrValue(tag: string, name: string): string | null {
  const match = new RegExp(`\\b${name}="([^"]*)"`).exec(tag);
  return match ? match[1] : null;
}

describe("logo-parts.svg — vérification de l'étape A.6", () => {
  it("contient exactement les 22 IDs attendus, un par pièce", () => {
    // On ignore <defs> (clipPath) et les IDs techniques d'Inkscape
    // (svg1, defs1, layer5, path13, lpe_path-effect13, g18...) : seuls les
    // <path> de la couche de dessin sont des pièces.
    const svg = readSvgParts().replace(/<defs\b[\s\S]*?<\/defs>/g, "");
    const ids = [...svg.matchAll(/<path\b[^>]*>/g)].map((match) => {
      const id = attrValue(match[0], "id");
      expect(id, "un <path> de la couche de dessin n'a pas d'id").not.toBeNull();
      return id;
    });

    expect(ids.length).toBe(EXPECTED_IDS.length);
    expect([...(ids as string[])].sort()).toEqual([...EXPECTED_IDS].sort());
  });

  it("chaque pièce est un <path> avec un attribut d non vide", () => {
    const svg = readSvgParts();
    for (const id of EXPECTED_IDS) {
      const tag = findPathTag(svg, id);
      expect(tag, `id manquant sur un <path> : ${id}`).not.toBeNull();
      const d = attrValue(tag ?? "", "d");
      expect((d ?? "").trim(), `attribut d vide pour : ${id}`).not.toBe("");
    }
  });

  it("ne contient aucun élément <text> ni <tspan>", () => {
    const svg = readSvgParts();
    expect(svg).not.toMatch(/<text\b/);
    expect(svg).not.toMatch(/<tspan\b/);
  });

  it("a un viewBox égal à 0 0 254.68614 67.075623", () => {
    const svg = readSvgParts();
    const svgTag = /<svg\b[^>]*>/.exec(svg)?.[0] ?? "";
    expect(attrValue(svgTag, "viewBox")).toBe(EXPECTED_VIEW_BOX);
  });
});

describe("parts.mjs", () => {
  it(
    "retourne 22 pièces avec une boîte englobante non vide",
    async () => {
      const parts = await loadParts();

      expect(parts).toHaveLength(22);
      for (const piece of parts) {
        expect(EXPECTED_IDS).toContain(piece.id);
        expect(piece.d.length, `d vide : ${piece.id}`).toBeGreaterThan(0);
        expect(piece.fill, `couleur inattendue : ${piece.id}`).toMatch(/^#[0-9a-fA-F]{6}$/);
        // transform de la pièce ET du calque parent conservés
        expect(piece.transform, `transform vide : ${piece.id}`).toContain("translate(");
        expect(piece.bbox.width, `bbox largeur : ${piece.id}`).toBeGreaterThan(0);
        expect(piece.bbox.height, `bbox hauteur : ${piece.id}`).toBeGreaterThan(0);
        expect(piece.center.x, `centre x : ${piece.id}`).toBeGreaterThan(0);
        expect(piece.center.x, `centre x : ${piece.id}`).toBeLessThan(254.68614);
        expect(piece.center.y, `centre y : ${piece.id}`).toBeGreaterThan(0);
        expect(piece.center.y, `centre y : ${piece.id}`).toBeLessThan(67.075623);
      }
    },
    60000,
  );
});
