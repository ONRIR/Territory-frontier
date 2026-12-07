/**
 * What the screen can see (A5, A6).
 *
 * A camera is the world point at the centre of the screen plus the hex radius in pixels (D-002).
 * Culling is exact: a candidate window from lattice arithmetic, then a real polygon-versus-
 * rectangle test, never a bounding box.
 */

import { tilePolygon, polygonIntersectsRect, mapBounds, fitViewport, rowCol } from './layout.mjs';

export function createCamera({ center, size }) {
  if (!center || !Number.isFinite(center.x) || !Number.isFinite(center.y)) {
    throw new Error('a camera needs a centre with finite x and y');
  }
  if (!Number.isFinite(size) || size <= 0) throw new Error(`a camera needs a positive size, got ${size}`);
  return { center: { x: center.x, y: center.y }, size };
}

export function visibleRect(camera, viewport) {
  const halfW = viewport.width / 2;
  const halfH = viewport.height / 2;
  return {
    x0: camera.center.x - halfW,
    y0: camera.center.y - halfH,
    x1: camera.center.x + halfW,
    y1: camera.center.y + halfH,
  };
}

/**
 * Every tile whose polygon intersects the visible rectangle, ordered by row then column.
 * The window is a prefilter only: it is widened by a whole tile on each side so it cannot miss
 * one, and the decision is polygonIntersectsRect.
 */
export function visibleTiles(map, camera, viewport) {
  const rect = visibleRect(camera, viewport);
  const size = camera.size;
  const rowLo = Math.floor((rect.y0 - size) / (1.5 * size)) - 1;
  const rowHi = Math.ceil((rect.y1 + size) / (1.5 * size)) + 1;
  const out = [];
  for (let r = rowLo; r <= rowHi; r += 1) {
    const colLo = Math.floor((rect.x0 - (Math.sqrt(3) / 2) * size) / (Math.sqrt(3) * size) - r / 2) - 1;
    const colHi = Math.ceil((rect.x1 + (Math.sqrt(3) / 2) * size) / (Math.sqrt(3) * size) - r / 2) + 1;
    for (let q = colLo; q <= colHi; q += 1) {
      const tile = map.tiles.get(`${q},${r}`);
      if (!tile) continue;
      if (polygonIntersectsRect(tilePolygon(tile, { size }), rect)) out.push(tile);
    }
  }
  out.sort((a, b) => {
    const A = rowCol(a);
    const B = rowCol(b);
    return (A.row - B.row) || (A.col - B.col);
  });
  return out;
}

/** The camera that shows the whole map, built from fitViewport so the two cannot disagree. */
export function fitCamera(map, viewport, padding = 0) {
  const { size } = fitViewport({ map, viewport, padding });
  const bounds = mapBounds(map, { size, origin: { x: 0, y: 0 } });
  return createCamera({
    center: { x: (bounds.minX + bounds.maxX) / 2, y: (bounds.minY + bounds.maxY) / 2 },
    size,
  });
}
