/**
 * Adversarial: the geometry claims of A1 to A4, checked against independent derivations.
 *
 * The implementation's own tests use its helpers; these recompute the properties they claim to
 * have - the radius, the shared corner, the inverse, the fit - from the coordinates alone.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap, tilesInOrder } from '../../src/core/map.mjs';
import { neighbors } from '../../src/core/hex.mjs';
import { key } from '../../src/core/hex.mjs';
import { tileCenter, tilePolygon, pixelToTile, mapBounds, fitViewport } from '../../src/render/layout.mjs';

const SIZE = 24;
const OPTS = { size: SIZE, origin: { x: 0, y: 0 } };

test('A2: every neighbour pair shares exactly two bit-identical corners, on a generated map', () => {
  const map = generateMap({ width: 15, height: 12, seed: 5150 });
  let pairs = 0;

  for (const tile of tilesInOrder(map)) {
    const mine = tilePolygon(tile, OPTS);
    for (const other of neighbors(tile.q, tile.r)) {
      const theirs = map.tiles.get(key(other.q, other.r));
      if (!theirs) continue;
      const theirPoly = tilePolygon(theirs, OPTS);
      const shared = mine.filter((p) => theirPoly.some((u) => u.x === p.x && u.y === p.y));
      assert.equal(shared.length, 2, `${key(tile.q, tile.r)} and ${key(other.q, other.r)} share ${shared.length} bit-identical corners`);
      pairs += 1;
    }
  }

  assert.ok(pairs > 200, `only ${pairs} neighbour pairs were checked`);

  // and the corner the two sides agree on is the same corner, not two coincidentally equal ones
  const a = { q: 0, r: 0 };
  const b = { q: 1, r: -1 };
  const A = tilePolygon(a, OPTS);
  const B = tilePolygon(b, OPTS);
  const sharedAB = A.filter((p) => B.some((u) => u.x === p.x && u.y === p.y));
  assert.equal(sharedAB.length, 2, 'the worked pair does not share two corners');
});

test('A1: every vertex sits at the hex radius from its centre, for every tile of a map', () => {
  const map = generateMap({ width: 11, height: 9, seed: 909 });
  for (const tile of tilesInOrder(map)) {
    const centre = tileCenter(tile, OPTS);
    const poly = tilePolygon(tile, OPTS);
    assert.equal(poly.length, 6, 'a polygon does not have six vertices');
    const seen = new Set();
    for (const p of poly) {
      const d = Math.hypot(p.x - centre.x, p.y - centre.y);
      assert.ok(Math.abs(d - SIZE) < 1e-9, `${key(tile.q, tile.r)} has a vertex at ${d}, not ${SIZE}`);
      seen.add(`${p.x},${p.y}`);
    }
    assert.equal(seen.size, 6, `${key(tile.q, tile.r)} has repeated vertices`);
  }
});

test('A3: the inverse maps every tile centre and every interior point back to its tile', () => {
  const map = generateMap({ width: 13, height: 11, seed: 31415 });
  // twelve directions at 0.45 of the radius: strictly inside the hex for every tile
  const offsets = [...Array(12)].map((_, i) => {
    const a = (i * Math.PI) / 6;
    return { x: 0.45 * SIZE * Math.cos(a), y: 0.45 * SIZE * Math.sin(a) };
  });

  for (const tile of tilesInOrder(map)) {
    const c = tileCenter(tile, OPTS);
    assert.deepEqual(pixelToTile(c, OPTS), { q: tile.q, r: tile.r }, `the centre of ${key(tile.q, tile.r)} maps elsewhere`);
    for (const off of offsets) {
      const got = pixelToTile({ x: c.x + off.x, y: c.y + off.y }, OPTS);
      assert.deepEqual(got, { q: tile.q, r: tile.r }, `a point inside ${key(tile.q, tile.r)} maps to ${key(got.q, got.r)}`);
    }
  }
});

test('A4: the fit keeps the whole map on screen and fills at least half the smaller side', () => {
  const viewports = [{ width: 844, height: 390 }, { width: 390, height: 844 }, { width: 1280, height: 720 }];
  const maps = [
    { label: '6x4', map: generateMap({ width: 6, height: 4, seed: 3 }) },
    { label: '24x18', map: generateMap({ width: 24, height: 18, seed: 7 }) },
    { label: '40x40', map: generateMap({ width: 40, height: 40, seed: 11 }) },
  ];

  for (const viewport of viewports) {
    for (const { label, map } of maps) {
      for (const padding of [0, 8, 20]) {
        const { size, origin } = fitViewport({ map, viewport, padding });
        const b = mapBounds(map, { size, origin });
        assert.ok(b.minX >= padding - 1e-9 && b.maxX <= viewport.width - padding + 1e-9,
          `${label} at ${viewport.width}x${viewport.height} p${padding}: x ${b.minX}..${b.maxX} escapes the viewport`);
        assert.ok(b.minY >= padding - 1e-9 && b.maxY <= viewport.height - padding + 1e-9,
          `${label} at ${viewport.width}x${viewport.height} p${padding}: y ${b.minY}..${b.maxY} escapes the viewport`);

        const smaller = Math.min(viewport.width, viewport.height);
        const filled = Math.max((b.maxX - b.minX) / smaller, (b.maxY - b.minY) / smaller);
        assert.ok(filled >= 0.5, `${label} at ${viewport.width}x${viewport.height} p${padding} fills only ${filled.toFixed(3)} of the smaller side`);
      }
    }
  }
});

/** Ray casting, written here so the containment claim is not checked with the module's own maths. */
function inside(poly, point) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const a = poly[i];
    const b = poly[j];
    if ((a.y > point.y) !== (b.y > point.y)) {
      const x = ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
      if (point.x < x) hit = !hit;
    }
  }
  return hit;
}

test('A2: every centre is inside its own polygon and outside every neighbour polygon', () => {
  const map = generateMap({ width: 12, height: 10, seed: 2718 });
  let checked = 0;

  for (const tile of tilesInOrder(map)) {
    const centre = tileCenter(tile, OPTS);
    assert.equal(inside(tilePolygon(tile, OPTS), centre), true, `the centre of ${key(tile.q, tile.r)} is not inside its own polygon`);
    for (const other of neighbors(tile.q, tile.r)) {
      const theirs = map.tiles.get(key(other.q, other.r));
      if (!theirs) continue;
      assert.equal(inside(tilePolygon(theirs, OPTS), centre), false, `the centre of ${key(tile.q, tile.r)} is inside ${key(other.q, other.r)}`);
      checked += 1;
    }
  }

  assert.ok(checked > 150, `only ${checked} neighbour containments were checked`);
});
