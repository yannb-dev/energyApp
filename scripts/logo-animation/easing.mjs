/**
 * Interpolations pures pour l'animation du logo.
 * Aucune dépendance, aucun aléatoire.
 */

/**
 * Borne une valeur dans l'intervalle [0, 1].
 * @param {number} value
 * @returns {number}
 */
export function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

/**
 * Avancement de l'instant `t` entre `start` et `end`, borné à [0, 1].
 * @param {number} t instant en ms
 * @param {number} start début en ms
 * @param {number} end fin en ms
 * @returns {number}
 */
export function progress(t, start, end) {
  if (end <= start) return t >= end ? 1 : 0;
  return clamp01((t - start) / (end - start));
}

/**
 * Accélération puis décélération cubique.
 * @param {number} x avancement brut
 * @returns {number}
 */
export function easeInOutCubic(x) {
  const v = clamp01(x);
  return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
}

/**
 * Décélération avec dépassement : dépasse 1 avant la fin.
 * @param {number} x avancement brut
 * @returns {number}
 */
export function easeOutBack(x) {
  const v = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2);
}

/**
 * Accélération cubique.
 * @param {number} x avancement brut
 * @returns {number}
 */
export function easeInCubic(x) {
  const v = clamp01(x);
  return v * v * v;
}
