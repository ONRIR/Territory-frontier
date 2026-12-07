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

/**
 * The width a tile's own-colour stroke is drawn at, in screen pixels (T-017a's O-6).
 *
 * A polygon covers only part of its own boundary pixel, so two adjacent fills are each blended against the
 * background along the edge they share and a hairline seam is left - the hex lattice, one cell wide, which is the
 * thing A2 says must not be visible inside a nation. Half a pixel of the tile's own colour on each side of the
 * edge covers it. It draws no line: the stroke is the fill.
 */
export const SEAM_WIDTH = 0.75;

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
    const fillColour = tileFill(tile, owner, ids);
    return {
      tile: { q: tile.q, r: tile.r },
      row,
      col,
      points: polygon.map((p) => [p.x + dx, p.y + dy]),
      fill: fillColour,
      // T-017a's D-001 and O-6: no tile draws a line of its own colour's opposite. The stroke is the tile's own
      // fill, half a pixel wide, so its colour reaches the boundary pixel and two tiles of one nation meet with
      // no seam; a nation's edge is still the merged path the overlay draws above the tiles.
      stroke: fillColour,
      strokeWidth: SEAM_WIDTH,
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
