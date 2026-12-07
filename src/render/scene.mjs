/**
 * The draw list (A5, A8, A10).
 *
 * One pass: ask the camera what it can see, then turn each visible tile into a shape with its
 * fill, its stroke and the facts a test or a later layer needs. Read-only: nothing here writes
 * to the map or to the ownership.
 */

import { tilePolygon, rowCol } from './layout.mjs';
import { visibleTiles } from './camera.mjs';
import { tileFill } from './palette.mjs';

/** The page background, behind every tile. */
export const BACKGROUND = '#0b1015';

/** The sorted distinct owners in an ownership, the list the palette indexes into (D-003). */
export function ownersOf(ownership) {
  const ids = new Set();
  for (const [, owner] of ownership.entries()) ids.add(owner);
  return [...ids].sort();
}

function checkViewport(viewport) {
  if (!viewport || !(viewport.width > 0) || !(viewport.height > 0)) {
    throw new Error(`a scene needs a viewport with positive width and height, got ${JSON.stringify(viewport)}`);
  }
}

/**
 * { viewport, background, shapes, stats }.
 *
 * `playerIds` is optional: omitted, it is the sorted distinct owners, so the list the palette
 * sorts is the list the map actually contains.
 */
export function buildScene({ map, ownership, camera, viewport, playerIds }) {
  if (!map || !map.tiles) throw new Error('a scene needs a map');
  if (!ownership) throw new Error('a scene needs an ownership');
  checkViewport(viewport);
  const ids = playerIds ? [...playerIds].map(String).sort() : ownersOf(ownership);
  const tiles = visibleTiles(map, camera, viewport);
  // The camera's centre is the middle of the screen (D-002), so the draw list is written in
  // screen pixels: world coordinates shifted by the difference. Without this the page would draw
  // the map at the origin and clip it.
  const dx = viewport.width / 2 - camera.center.x;
  const dy = viewport.height / 2 - camera.center.y;

  const shapes = tiles.map((tile) => {
    const owner = ownership.ownerOf(tile);
    const polygon = tilePolygon(tile, { size: camera.size });
    const { row, col } = rowCol(tile);
    return {
      tile: { q: tile.q, r: tile.r },
      row,
      col,
      points: polygon.map((p) => [p.x + dx, p.y + dy]),
      fill: tileFill(tile, owner, ids),
      // T-017a's D-001: a tile keeps its fill and carries no stroke. The grid inside a territory is gone
      // because no tile draws a line at all; a nation's edge is the merged path the overlay draws.
      stroke: null,
      terrain: tile.terrain,
      owner,
    };
  });

  shapes.sort((a, b) => (a.row - b.row) || (a.col - b.col));

  return {
    viewport: { width: viewport.width, height: viewport.height },
    background: BACKGROUND,
    shapes,
    stats: {
      total: map.tiles.size,
      drawn: shapes.length,
      size: camera.size,
      players: ids.length,
      owned: shapes.filter((s) => s.owner !== null).length,
    },
  };
}
