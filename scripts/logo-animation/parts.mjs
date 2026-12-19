import { readFileSync } from "node:fs";

import sharp from "sharp";

/** Dimensions du viewBox du logo source (unités du SVG). */
export const VIEWBOX_WIDTH = 254.68614;
export const VIEWBOX_HEIGHT = 67.075623;

/** Ordre canonique des 22 pièces (celui du tableau de la SPEC, étape A.4). */
export const PIECE_IDS = [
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

/** Pixels par unité du viewBox pour mesurer les pièces. */
const MEASURE_SCALE = 4;
/** Luminosité (somme RVB) au-delà de laquelle un pixel est considéré opaque. */
const OPAQUE_THRESHOLD = 24;

/**
 * @typedef {object} Piece
 * @property {string} id identifiant de la pièce
 * @property {string} d tracé du path
 * @property {string} fill couleur de remplissage (#rrggbb)
 * @property {string} transform transform du calque parent puis de la pièce
 * @property {{ x: number, y: number, width: number, height: number }} bbox boîte
 *   englobante en unités du viewBox
 * @property {{ x: number, y: number }} center centre de la boîte, en unités du viewBox
 */

/**
 * Extrait la valeur d'un attribut d'une balise SVG.
 * @param {string} tag contenu d'une balise (entre < et >)
 * @param {string} name nom de l'attribut
 * @returns {string|null}
 */
function attr(tag, name) {
  const match = new RegExp(`\\b${name}="([^"]*)"`).exec(tag);
  return match ? match[1] : null;
}

/**
 * Lit la couleur d'une pièce : `style` d'abord, puis l'attribut `fill`.
 * @param {string} tag
 * @returns {string}
 */
function readFill(tag) {
  const style = attr(tag, "style") ?? "";
  const fromStyle = /(?:^|;)\s*fill\s*:\s*([^;]+)/.exec(style);
  if (fromStyle) return fromStyle[1].trim().toLowerCase();
  const fromAttribute = attr(tag, "fill");
  if (fromAttribute && fromAttribute !== "none") return fromAttribute.trim().toLowerCase();
  return "#000000";
}

/**
 * Lit le SVG et retourne les pièces (sans mesure) : id, tracé, couleur et
 * chaîne des `transform` (calque parent puis pièce). Les `<defs>` (clipPath
 * d'Inkscape) et les commentaires sont ignorés : pas de parseur XML.
 * @param {string} source contenu du SVG
 * @returns {{ id: string, d: string, fill: string, transform: string }[]}
 */
export function parseParts(source) {
  const svg = source
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<defs\b[\s\S]*?<\/defs>/g, "");

  /** @type {{ id: string, d: string, fill: string, transform: string }[]} */
  let pieces = [];
  /** Pile des `transform` des calques `<g>` actuellement ouverts. */
  const stack = [];

  for (const match of svg.matchAll(/<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g)) {
    const [, closing, name, attributes, selfClosing] = match;

    if (name === "g") {
      if (closing) stack.pop();
      else if (!selfClosing) stack.push(attr(attributes, "transform") ?? "");
      continue;
    }
    if (closing || name !== "path") continue;

    const id = attr(attributes, "id");
    if (!id) continue; // path technique (clipPath, etc.)

    const transform = [...stack, attr(attributes, "transform") ?? ""]
      .map((part) => part.trim())
      .filter((part) => part !== "")
      .join(" ");

    pieces.push({
      id,
      d: (attr(attributes, "d") ?? "").trim(),
      fill: readFill(attributes),
      transform,
    });
  }

  pieces = pieces.sort((a, b) => PIECE_IDS.indexOf(a.id) - PIECE_IDS.indexOf(b.id));
  return pieces;
}

/**
 * Mesure la boîte englobante d'une pièce en la rendant seule avec sharp
 * (fond noir, pièce blanche) et en lisant les pixels opaques.
 * @param {{ id: string, d: string, transform: string }} piece
 * @returns {Promise<{ bbox: { x: number, y: number, width: number, height: number }, center: { x: number, y: number } }>}
 */
async function measurePiece(piece) {
  const width = VIEWBOX_WIDTH * MEASURE_SCALE;
  const height = VIEWBOX_HEIGHT * MEASURE_SCALE;
  const markup =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" ` +
    `viewBox="0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}">` +
    `<rect width="${VIEWBOX_WIDTH}" height="${VIEWBOX_HEIGHT}" fill="#000000"/>` +
    `<g transform="${piece.transform}">` +
    `<path d="${piece.d}" fill="#ffffff" fill-rule="evenodd"/>` +
    `</g></svg>`;

  const { data, info } = await sharp(Buffer.from(markup))
    .flatten({ background: "#000000" })
    .raw()
    .toBuffer({ resolveWithObject: true });

  let minX = info.width;
  let minY = info.height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const offset = (y * info.width + x) * info.channels;
      const brightness = data[offset] + data[offset + 1] + data[offset + 2];
      if (brightness > OPAQUE_THRESHOLD) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < 0) throw new Error(`Pièce vide (aucun pixel opaque) : ${piece.id}`);

  const x = minX / MEASURE_SCALE;
  const y = minY / MEASURE_SCALE;
  const w = (maxX - minX + 1) / MEASURE_SCALE;
  const h = (maxY - minY + 1) / MEASURE_SCALE;

  return {
    bbox: { x, y, width: w, height: h },
    center: { x: x + w / 2, y: y + h / 2 },
  };
}

/**
 * Charge `logo-parts.svg` et retourne les 22 pièces mesurées.
 * @param {URL|string} [svgUrl] chemin du SVG de travail
 * @returns {Promise<Piece[]>} pièces dans l'ordre canonique (PIECE_IDS)
 */
export async function loadParts(svgUrl = new URL("./logo-parts.svg", import.meta.url)) {
  const source = readFileSync(svgUrl, "utf8");

  /** @type {Piece[]} */
  const pieces = [];
  for (const piece of parseParts(source)) {
    const { bbox, center } = await measurePiece(piece);
    pieces.push({ ...piece, bbox, center });
  }
  return pieces;
}

export default loadParts;
