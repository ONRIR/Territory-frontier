/**
 * Where a tile is on the screen (A1, A2, A3, A4).
 *
 * Pointy-top hexes in the odd-r layout T-001 already uses (D-001), and every vertex comes from
 * the corner's integer lattice, so the two tiles that meet at a corner evaluate the same
 * expression from the same integers and their coordinates are bit-identical, not merely close.
 */

import { toOffset } from '../core/hex.mjs';

const SQRT3 = Math.sqrt(3);

/** The six corners, as integer offsets in the lattice. Fixed order, so nothing depends on it. */
export const CORNERS = Object.freeze([
  Object.freeze([1, -1]), Object.freeze([1, 1]), Object.freeze([0, 2]),
  Object.freeze([-1, 1]), Object.freeze([-1, -1]), Object.freeze([0, -2]),
]);

const originOf = (options = {}) => options.origin || { x: 0, y: 0 };

export function tileCenter(tile, options = {}) {
  const { size } = options;
  const origin = originOf(options);
  return {
    x: origin.x + SQRT3 * size * (tile.q + tile.r / 2),
    y: origin.y + 1.5 * size * tile.r,
  };
}

/** The six vertices of a tile, in CORNERS order, from the integer lattice. */
export function tilePolygon(tile, options = {}) {
  const { size } = options;
  const origin = originOf(options);
  return CORNERS.map(([a, b]) => ({
    x: origin.x + (SQRT3 / 2) * size * ((2 * tile.q + tile.r) + a),
    y: origin.y + (size * (3 * tile.r + b)) / 2,
  }));
}

/** The tile that contains a pixel: the inverse of tileCenter, with axial rounding. */
export function pixelToTile(point, options = {}) {
  const { size } = options;
  const origin = originOf(options);
  const px = (point.x - origin.x) / size;
  const py = (point.y - origin.y) / size;
  const qf = (SQRT3 / 3) * px - (1 / 3) * py;
  const rf = (2 / 3) * py;
  return axialRound(qf, rf);
}

function axialRound(qf, rf) {
  const xf = qf;
  const zf = rf;
  const yf = -xf - zf;
  let x = Math.round(xf);
  let y = Math.round(yf);
  let z = Math.round(zf);
  const dx = Math.abs(x - xf);
  const dy = Math.abs(y - yf);
  const dz = Math.abs(z - zf);
  if (dx > dy && dx > dz) x = -y - z;
  else if (dy > dz) y = -x - z;
  else z = -x - y;
  // A zero has no sign here: `-0` would leak into a coordinate and make two equal tiles differ.
  return { q: x === 0 ? 0 : x, r: z === 0 ? 0 : z };
}

/** The pixel box that contains every tile of the map. */
export function mapBounds(map, options = {}) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const tile of map.tiles.values()) {
    for (const p of tilePolygon(tile, options)) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
  }
  return { minX, minY, maxX, maxY };
}

/**
 * The hex size and origin that put the whole map inside a viewport with the given padding.
 * The map fills the tighter of the two dimensions exactly, so it always covers at least half of
 * the smaller side once the padding is small.
 */
export function fitViewport({ map, viewport, padding = 0 }) {
  const unit = mapBounds(map, { size: 1, origin: { x: 0, y: 0 } });
  const width = unit.maxX - unit.minX;
  const height = unit.maxY - unit.minY;
  const usableW = viewport.width - 2 * padding;
  const usableH = viewport.height - 2 * padding;
  if (!(usableW > 0) || !(usableH > 0)) {
    throw new Error(`fitViewport needs a viewport bigger than twice the padding, got ${viewport.width}x${viewport.height} and ${padding}`);
  }
  const size = Math.min(usableW / width, usableH / height);
  return {
    size,
    origin: {
      x: padding + (usableW - width * size) / 2 - unit.minX * size,
      y: padding + (usableH - height * size) / 2 - unit.minY * size,
    },
  };
}

/** Whether a convex polygon and an axis-aligned rectangle share any area or edge. Exact. */
export function polygonIntersectsRect(polygon, rect) {
  const box = [
    { x: rect.x0, y: rect.y0 },
    { x: rect.x1, y: rect.y0 },
    { x: rect.x1, y: rect.y1 },
    { x: rect.x0, y: rect.y1 },
  ];
  const axes = [{ x: 1, y: 0 }, { x: 0, y: 1 }];
  for (let i = 0; i < polygon.length; i += 1) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    const edge = { x: b.x - a.x, y: b.y - a.y };
    const length = Math.hypot(edge.x, edge.y);
    if (length === 0) continue;
    const axis = { x: -edge.y / length, y: edge.x / length };
    if (!axes.some((other) => Math.abs(other.x - axis.x) < 1e-12 && Math.abs(other.y - axis.y) < 1e-12)) {
      axes.push(axis);
    }
  }
  for (const axis of axes) {
    const p = project(polygon, axis);
    const r = project(box, axis);
    if (p.max < r.min || r.max < p.min) return false;
  }
  return true;
}

function project(points, axis) {
  let min = Infinity;
  let max = -Infinity;
  for (const p of points) {
    const v = p.x * axis.x + p.y * axis.y;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return { min, max };
}

/** Row then column, the total order the draw list is sorted by (D-004). */
export function rowCol(tile) {
  const { col, row } = toOffset(tile);
  return { row, col };
}
