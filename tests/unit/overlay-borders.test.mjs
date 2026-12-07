/**
 * A1: every boundary is drawn exactly once, on the edge it belongs to, and the two readings of
 * "an edge" the note raised are each asserted on a map built for them (D-001).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { demoWorld, DEMO } from '../../src/ui/screen.mjs';
import { fitCamera } from '../../src/render/camera.mjs';
import { buildScene } from '../../src/render/scene.mjs';
import { boundaries, buildOverlay } from '../../src/render/overlay.mjs';
import { tileCenter, tilePolygon } from '../../src/render/layout.mjs';
import { toAxial } from '../../src/core/hex.mjs';
import { key } from '../../src/core/hex.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';

const VIEWPORT = { width: 844, height: 390 };

function world() {
  return demoWorld(DEMO);
}

/** A map built from an explicit list of tiles, so a fixture is one readable list. */
export function makeMap(tiles, width = 9, height = 9) {
  const built = new Map();
  for (const tile of tiles) {
    built.set(key(tile.q, tile.r), {
      q: tile.q,
      r: tile.r,
      terrain: tile.terrain || 'plains',
      population: tile.population ?? 10,
      resource: tile.resource ?? 2,
    });
  }
  return { width, height, seed: 1, tiles: built };
}

/** An offset grid, all one terrain unless `terrainFor` says otherwise. */
function gridMap(width, height, terrainFor = () => 'plains') {
  const tiles = [];
  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const { q, r } = toAxial({ col, row });
      tiles.push({ q, r, terrain: terrainFor(q, r) });
    }
  }
  return makeMap(tiles, width, height);
}

const round6 = (n) => Math.round(n * 1e6) / 1e6;
const midpointKey = (a, b) => `${round6((a.x + b.x) / 2)},${round6((a.y + b.y) / 2)}`;

/**
 * The expected boundary set, computed a different way from the module: from the polygons alone.
 * Every tile contributes its six edge midpoints; a midpoint shared by two tiles is an internal
 * edge, and one that no other tile shares is the map's rim.
 */
function expectedBoundaries({ map, ownership, size }) {
  const seen = new Map();
  for (const tile of map.tiles.values()) {
    const polygon = tilePolygon(tile, { size });
    for (let i = 0; i < polygon.length; i += 1) {
      const k = midpointKey(polygon[i], polygon[(i + 1) % polygon.length]);
      const entry = seen.get(k) || { tiles: [], owners: [] };
      entry.tiles.push(key(tile.q, tile.r));
      entry.owners.push(ownership.ownerOf(tile));
      seen.set(k, entry);
    }
  }
  const internal = new Set();
  const outer = new Set();
  for (const [k, entry] of seen) {
    assert.ok(entry.tiles.length <= 2, `edge ${k} is shared by ${entry.tiles.length} tiles`);
    if (entry.tiles.length === 1) outer.add(k);
    else if (entry.owners[0] !== entry.owners[1]) internal.add(k);
  }
  return { internal, outer, edges: seen.size };
}

test('A1: the drawn boundary set equals the set computed from the polygons, each edge once', () => {
  const { map, ownership } = world();
  const camera = fitCamera(map, VIEWPORT, DEMO.padding);
  const overlay = buildOverlay({ map, ownership, camera, viewport: VIEWPORT, seed: DEMO.seed });

  const expected = expectedBoundaries({ map, ownership, size: camera.size });
  const dx = VIEWPORT.width / 2 - camera.center.x;
  const dy = VIEWPORT.height / 2 - camera.center.y;
  const drawnInternal = new Set();
  const drawnOuter = new Set();
  for (const segment of overlay.segments) {
    const k = midpointKey({ x: segment.a.x - dx, y: segment.a.y - dy }, { x: segment.b.x - dx, y: segment.b.y - dy });
    if (segment.kind === 'outer') drawnOuter.add(k);
    else drawnInternal.add(k);
  }

  assert.equal(overlay.segments.length, new Set([...drawnInternal, ...drawnOuter]).size,
    'a segment is drawn twice, or one segment carries two kinds');
  assert.deepEqual([...drawnInternal].sort(), [...expected.internal].sort(), 'the internal boundary set differs');
  assert.deepEqual([...drawnOuter].sort(), [...expected.outer].sort(), 'the outer boundary set differs');
  assert.equal(overlay.segments.length, expected.internal.size + expected.outer.size);
  assert.ok(expected.internal.size > 0 && expected.outer.size > 0, 'the demo map has both kinds of edge');
});

test('A1: a boundary segment lands on the tile edge it belongs to', () => {
  const { map, ownership } = world();
  const camera = fitCamera(map, VIEWPORT, DEMO.padding);
  const playerIds = [...new Set(ownership.entries().map(([, owner]) => owner))].sort();
  const scene = buildScene({ map, ownership, camera, viewport: VIEWPORT, playerIds });
  const overlay = buildOverlay({ map, ownership, camera, viewport: VIEWPORT, seed: DEMO.seed });
  const verticesOf = new Map();
  for (const shape of scene.shapes) {
    verticesOf.set(`${shape.tile.q},${shape.tile.r}`, shape.points);
  }

  const internal = overlay.segments.filter((segment) => segment.kind === 'internal');
  assert.ok(internal.length > 0);
  for (const segment of internal.slice(0, 40)) {
    for (const tileKey of [segment.from, segment.to]) {
      const points = verticesOf.get(tileKey);
      assert.ok(points, `the scene does not draw ${tileKey}`);
      for (const end of [segment.a, segment.b]) {
        const hit = points.some(([x, y]) => Math.abs(x - end.x) < 1e-6 && Math.abs(y - end.y) < 1e-6);
        assert.ok(hit, `segment end ${end.x},${end.y} is not a vertex of ${tileKey}`);
      }
    }
  }
});

test('A1: owned land meeting neutral ground draws a border, and the map edge draws its rim', () => {
  // An owned tile in the middle of a plain grid: all six of its edges meet neutral ground.
  const map = gridMap(5, 5);
  const ownership = createOwnership();
  const axial = toAxial({ col: 2, row: 2 });
  const centre = map.tiles.get(key(axial.q, axial.r));
  assert.ok(centre, 'the fixture has a centre tile');
  assert.ok(ownership.claim(centre, 'p1', map).ok);

  const { segments } = boundaries({ map, ownership, size: 10 });
  const centreKey = key(centre.q, centre.r);
  const touching = segments.filter((s) => s.kind === 'internal' && (s.from === centreKey || s.to === centreKey));
  assert.equal(touching.length, 6, 'an owned tile beside neutral ground draws all six of its edges');

  // Every outer edge belongs to a tile on the grid's border, never to an interior tile.
  const borderTiles = new Set();
  for (const tile of map.tiles.values()) {
    const { col, row } = toAxialOffset(tile);
    if (col === 0 || row === 0 || col === 4 || row === 4) borderTiles.add(key(tile.q, tile.r));
  }
  const outer = segments.filter((s) => s.kind === 'outer');
  assert.ok(outer.length > 0, 'the fixture draws a rim');
  for (const segment of outer) {
    assert.equal(segment.to, null, 'an outer segment has no tile on the other side');
    assert.ok(borderTiles.has(segment.from), `${segment.from} is not on the grid's border`);
  }

  // A single tile: six edges, all of them the map's rim, and no internal edge at all.
  const one = makeMap([{ q: 0, r: 0 }], 1, 1);
  const alone = boundaries({ map: one, ownership: createOwnership(), size: 10 });
  assert.equal(alone.segments.length, 6);
  assert.ok(alone.segments.every((s) => s.kind === 'outer'));
});

/** The offset coordinates of a tile, for the border-of-the-grid test. */
function toAxialOffset(tile) {
  const { q, r } = tile;
  return { col: q + (r - (r & 1)) / 2, row: r };
}
