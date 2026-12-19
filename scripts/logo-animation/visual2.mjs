import { easeInCubic, easeInOutCubic, progress } from "./easing.mjs";
import { VIEWBOX_HEIGHT, VIEWBOX_WIDTH } from "./parts.mjs";

/** Dimensions du canevas de sortie (9:16). */
export const CANVAS_WIDTH = 1080;
export const CANVAS_HEIGHT = 1920;
export const FPS = 60;
export const DURATION_MS = 1500;
export const FRAMES = (DURATION_MS * FPS) / 1000; // 90 images

/** Apparence du visuel. */
export const BACKGROUND = "#202028";
export const LOGO_WIDTH_PX = 900;
export const LOGO_SCALE = LOGO_WIDTH_PX / VIEWBOX_WIDTH;
export const LOGO_HEIGHT_PX = VIEWBOX_HEIGHT * LOGO_SCALE;
export const LOGO_X = (CANVAS_WIDTH - LOGO_WIDTH_PX) / 2;
export const LOGO_Y = (CANVAS_HEIGHT - LOGO_HEIGHT_PX) / 2;

/** Couleur du logo « éteint ». */
const GRAY = "#3a3a46";
const BOLT = "bolt";
const BAR_IDS = ["bar-top", "bar-bottom"];

/** Distance (px) parcourue par l'éclair en tombant du haut du cadre. */
const FALL_DISTANCE_PX = 1000;
/** Opacité maximale du flash blanc (une seule pulsation). */
const FLASH_MAX_OPACITY = 0.6;
/** Amplitude (px) de la secousse qui suit l'impact. */
const SHAKE_AMPLITUDE_PX = 18;
/** Course (px) des barres : retrait vers la gauche puis traversée vers la droite. */
const BAR_TRAVEL_PX = 240;
/** Avance (px) des lettres de SPORT et ENDURANCE, décalée lettre par lettre. */
const LETTER_ADVANCE_PX = 110;

/**
 * Arrondit un nombre à 3 décimales pour un SVG lisible et stable.
 * @param {number} value
 * @returns {string}
 */
export function num(value) {
  return String(Number(value.toFixed(3)));
}

/**
 * Enveloppe un contenu dans le SVG 1080×1920 avec le fond uni.
 * @param {string} body contenu SVG (hors balise <svg> et fond)
 * @returns {string}
 */
export function renderCanvas(body) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}" ` +
    `viewBox="0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}">` +
    `<rect width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}" fill="${BACKGROUND}"/>` +
    body +
    `</svg>`
  );
}

/**
 * Rend une pièce enveloppée dans un `<g>` qui porte translation, rotation et
 * échelle autour de son centre, sans modifier son `d`.
 * @param {import("./parts.mjs").Piece} piece
 * @param {{ dx?: number, dy?: number, rotation?: number, scale?: number, fill?: string }} [motion]
 *   dx, dy et les distances de translation sont en pixels du canevas 1080×1920
 * @returns {string}
 */
export function renderPiece(piece, motion = {}) {
  const dx = (motion.dx ?? 0) / LOGO_SCALE;
  const dy = (motion.dy ?? 0) / LOGO_SCALE;
  const rotation = motion.rotation ?? 0;
  const scale = motion.scale ?? 1;
  const fill = motion.fill ?? piece.fill;
  const cx = piece.center.x;
  const cy = piece.center.y;

  const path = `<path d="${piece.d}" fill="${fill}" fill-rule="evenodd"/>`;
  const inner = piece.transform ? `<g transform="${piece.transform}">${path}</g>` : path;
  const transform =
    `translate(${num(cx + dx)} ${num(cy + dy)}) rotate(${num(rotation)}) ` +
    `scale(${num(scale)}) translate(${num(-cx)} ${num(-cy)})`;

  return `<g data-piece="${piece.id}" transform="${transform}">${inner}</g>`;
}

/**
 * Groupe SVG du logo centré dans le canevas (sans le fond).
 * @param {import("./parts.mjs").Piece[]} parts
 * @param {{
 *   colors?: Record<string, string>,
 *   motions?: Record<string, { dx?: number, dy?: number, rotation?: number, scale?: number }>,
 *   hidden?: string[],
 * }} [options]
 * @returns {string}
 */
export function logoGroup(parts, options = {}) {
  const { colors = {}, motions = {}, hidden = [] } = options;
  const hiddenIds = new Set(hidden);

  const pieces = parts
    .filter((piece) => !hiddenIds.has(piece.id))
    .map((piece) =>
      renderPiece(piece, {
        ...(motions[piece.id] ?? {}),
        ...(colors[piece.id] ? { fill: colors[piece.id] } : {}),
      }),
    )
    .join("");

  return (
    `<g transform="translate(${num(LOGO_X)} ${num(LOGO_Y)}) scale(${num(LOGO_SCALE)})">` +
    `${pieces}</g>`
  );
}

/**
 * Logo complet et immobile : SVG 1080×1920, fond uni, pièces à leur place.
 * @param {import("./parts.mjs").Piece[]} parts
 * @param {object} [options] mêmes options que logoGroup
 * @returns {string}
 */
export function renderLogo(parts, options = {}) {
  return renderCanvas(logoGroup(parts, options));
}

/**
 * Chute de l'éclair de 250 à 450 ms : il part du haut du cadre et frappe.
 * @param {number} t instant en ms
 * @returns {{ dy: number }} décalage vertical en px du canevas
 */
function boltFall(t) {
  const fall = easeInCubic(progress(t, 250, 450));
  return { dy: -(1 - fall) * FALL_DISTANCE_PX };
}

/**
 * Bref flash blanc à l'impact : une seule pulsation, opacité maximale 0,6.
 * @param {number} t instant en ms
 * @returns {number} opacité entre 0 et 0,6
 */
function flashOpacity(t) {
  const p = progress(t, 450, 520);
  if (p <= 0 || p >= 1) return 0;
  return FLASH_MAX_OPACITY * Math.sin(Math.PI * p);
}

/**
 * Secousse du logo juste après l'impact (450–560 ms), amplitude décroissante.
 * @param {number} t instant en ms
 * @returns {{ dx: number, dy: number }} en px du canevas
 */
function shake(t) {
  const amplitude = SHAKE_AMPLITUDE_PX * (1 - progress(t, 450, 560));
  if (amplitude <= 0) return { dx: 0, dy: 0 };
  const seconds = (t - 450) / 1000;
  return {
    dx: amplitude * Math.sin(seconds * 2 * Math.PI * 32),
    dy: amplitude * 0.5 * Math.sin(seconds * 2 * Math.PI * 27),
  };
}

/**
 * Rectangle de révélation de la couleur : remonte de bas en haut du logo.
 * @param {number} t instant en ms
 * @returns {{ y: number, height: number }} en px du canevas
 */
function revealRect(t) {
  const height = LOGO_HEIGHT_PX * progress(t, 450, 1000);
  return { y: LOGO_Y + (LOGO_HEIGHT_PX - height), height };
}

/**
 * Déplacement horizontal des barres de 1000 à 1300 ms : elles se retirent
 * vers la gauche, filent de gauche à droite, puis reviennent à leur place.
 * @param {number} t instant en ms (1000 ≤ t < 1300)
 * @returns {number} décalage horizontal en px du canevas
 */
function barOffset(t) {
  if (t <= 1000) return 0;
  if (t <= 1120) return -BAR_TRAVEL_PX * easeInOutCubic(progress(t, 1000, 1120));
  if (t <= 1250) {
    return -BAR_TRAVEL_PX + 2 * BAR_TRAVEL_PX * easeInOutCubic(progress(t, 1120, 1250));
  }
  return BAR_TRAVEL_PX * (1 - easeInOutCubic(progress(t, 1250, 1300)));
}

/**
 * Avance des lettres de SPORT et ENDURANCE : léger décalage lettre par lettre.
 * @param {string} id identifiant de la pièce
 * @param {number} t instant en ms
 * @returns {number} décalage horizontal en px du canevas
 */
function letterOffset(id, t) {
  const match = /^(sport|endurance)-(\d+)$/.exec(id);
  if (!match) return 0;
  const index = Number(match[2]) - 1; // 0..4 pour SPORT, 0..8 pour ENDURANCE
  const start = 1000 + index * 16;
  const end = start + 150; // dernier départ 1128 ms, dernière fin 1278 ms
  const p = progress(t, start, end);
  if (p <= 0 || p >= 1) return 0;
  return LETTER_ADVANCE_PX * Math.sin(Math.PI * p);
}

/**
 * Visuel 2 « Recharge » (1500 ms) : logo éteint, l'éclair frappe, la couleur
 * remonte comme une batterie, les barres et les lettres s'animent.
 * Fonction pure et déterministe.
 * @param {number} t instant en ms
 * @param {import("./parts.mjs").Piece[]} parts pièces du logo
 * @returns {string} SVG 1080×1920
 */
export function visual2(t, parts) {
  if (t >= 1300) return renderLogo(parts); // logo exact et immobile

  /** @type {Record<string, string>} */
  const grayColors = {};
  for (const piece of parts) grayColors[piece.id] = GRAY;

  let body;

  if (t < 250) {
    // 0–250 ms : logo éteint, éclair absent.
    body = logoGroup(parts, { colors: grayColors, hidden: [BOLT] });
  } else if (t < 450) {
    // 250–450 ms : l'éclair tombe du haut.
    body = logoGroup(parts, { colors: grayColors, motions: { [BOLT]: boltFall(t) } });
  } else if (t < 1000) {
    // 450–1000 ms : la couleur d'origine remonte de bas en haut (clipPath),
    // pendant que la secousse de l'impact s'éteint.
    const reveal = revealRect(t);
    body =
      `<defs><clipPath id="color-reveal" clipPathUnits="userSpaceOnUse">` +
      `<rect x="0" y="${num(reveal.y)}" width="${CANVAS_WIDTH}" height="${num(reveal.height)}"/>` +
      `</clipPath></defs>` +
      logoGroup(parts, { colors: grayColors }) +
      `<g clip-path="url(#color-reveal)">${logoGroup(parts)}</g>`;
  } else {
    // 1000–1300 ms : les barres filent comme une piste, SPORT et ENDURANCE avancent.
    /** @type {Record<string, { dx: number, dy: number, rotation: number, scale: number }>} */
    const motions = {};
    for (const piece of parts) {
      if (BAR_IDS.includes(piece.id)) {
        motions[piece.id] = { dx: barOffset(t), dy: 0, rotation: 0, scale: 1 };
      } else {
        const dx = letterOffset(piece.id, t);
        if (dx !== 0) motions[piece.id] = { dx, dy: 0, rotation: 0, scale: 1 };
      }
    }
    body = logoGroup(parts, { motions });
  }

  const { dx: shakeX, dy: shakeY } = shake(t);
  if (shakeX !== 0 || shakeY !== 0) {
    body = `<g transform="translate(${num(shakeX)} ${num(shakeY)})">${body}</g>`;
  }

  const opacity = flashOpacity(t);
  if (opacity > 0) {
    body +=
      `<rect width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}" fill="#ffffff" ` +
      `opacity="${num(opacity)}"/>`;
  }

  return renderCanvas(body);
}

export default visual2;
