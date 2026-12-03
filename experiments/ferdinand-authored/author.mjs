/* author.mjs — tool-assisted pixel authoring.
   The base silhouette is authored row-by-row (each run = [y, x0, width, key]),
   not derived from parametric shapes. Shading uses explicit pixel lists and
   deterministic dithers. Output is a 1:1 native-px raster asset. */
import { PALETTE } from './sprites.mjs';

export const R = (c, runs) => { for (const [y, x, w, k] of runs) { c.fillStyle = PALETTE[k]; c.fillRect(x, y, w, 1); } };
export const px = (c, list, k) => { c.fillStyle = PALETTE[k]; for (const [x, y] of list) c.fillRect(x, y, 1, 1); };
/** Deterministic 2×2 checker dither over a rect, skipping where `skip(y)` says. */
export const dither = (c, x0, y0, x1, y1, k, phase = 0) => {
  c.fillStyle = PALETTE[k];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if ((x + y + phase) % 2 === 0) c.fillRect(x, y, 1, 1);
  }
};

/** Mirror explicit half-runs across a vertical axis (symmetry tool). */
export const mirrorX = (list, W) => list.flatMap(([y, x, w, k]) => [[y, x, w, k], [y, W - x - w, w, k]]);
