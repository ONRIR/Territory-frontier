/**
 * A1 to A4: where a tile is, and how big the map is on a screen.
 *
 * A2 compares shared vertices with `===` on both coordinates, because the lattice formula makes
 * them the same floats by construction (D-001). Nothing here uses a tolerance for that.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap } from '../../src/core/map.mjs';
import { key, neighbors, toOffset } from '../../src/core/hex.mjs';
import {
  tileCenter, tilePolygon, pixelToTile, mapBounds, fitViewport,
} from '../../src/render/layout.mjs';
import { fitCamera } from '../../src/render/camera.mjs';
import { buildScene } from '../../src/render/scene.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';

const SIZE = 20;
const AT = { size: SIZE, origin: { x: 0, y: 0 } };

/** Ray casting, independent of the renderer, for "is this point inside this polygon". */
function inside(point, polygon) {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i];
    const b = polygon[j];
    if ((a.y > point.y) !== (b.y > point.y)) {
      const x = a.x + ((point.y - a.y) * (b.x - a.x)) / (b.y - a.y);
      if (point.x < x) hit = !hit;
    }
  }
  return hit;
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('every tile polygon has six distinct vertices at the hex radius', () => {
  const map = generateMap({ width: 9, height: 7, seed: 314 });
  for (const tile of map.tiles.values()) {
    const polygon = tilePolygon(tile, AT);
    assert.equal(polygon.length, 6, `tile ${key(tile.q, tile.r)} has ${polygon.length} vertices`);
    const centre = tileCenter(tile, AT);
    for (const vertex of polygon) {
      assert.ok(Math.abs(distance(vertex, centre) - SIZE) < 1e-9, `a vertex of ${key(tile.q, tile.r)} is ${distance(vertex, centre)} from the centre, not ${SIZE}`);
    }
    for (let i = 0; i < polygon.length; i += 1) {
      for (let j = i + 1; j < polygon.length; j += 1) {
        assert.ok(distance(polygon[i], polygon[j]) > 1e-9, `vertices ${i} and ${j} of ${key(tile.q, tile.r)} coincide`);
      }
    }
  }
});

test('adjacent tiles share exactly two vertices and contain only their own centre', () => {
  const map = generateMap({ width: 11, height: 9, seed: 2718 });
  let pairs = 0;
  for (const tile of map.tiles.values()) {
    const own = tilePolygon(tile, AT);
    const centre = tileCenter(tile, AT);
    assert.ok(inside(centre, own), `the centre of ${key(tile.q, tile.r)} is not inside its own polygon`);
    for (const n of neighbors(tile.q, tile.r)) {
      const other = map.tiles.get(key(n.q, n.r));
      if (!other) continue;
      pairs += 1;
      const theirs = tilePolygon(other, AT);
      let shared = 0;
      for (const a of own) {
        if (theirs.some((b) => a.x === b.x && a.y === b.y)) shared += 1;
      }
      assert.equal(shared, 2, `${key(tile.q, tile.r)} and ${key(other.q, other.r)} share ${shared} vertices, not 2`);
      assert.ok(!inside(centre, theirs), `the centre of ${key(tile.q, tile.r)} is inside its neighbour ${key(other.q, other.r)}`);
    }
  }
  assert.ok(pairs > 300, `only ${pairs} neighbour pairs were checked`);
});

test('the pixel mapping round-trips for every tile on a generated map', () => {
  const map = generateMap({ width: 14, height: 11, seed: 1618 });
  for (const tile of map.tiles.values()) {
    const centre = tileCenter(tile, AT);
    const back = pixelToTile(centre, AT);
    assert.deepEqual(back, { q: tile.q, r: tile.r }, `the centre of ${key(tile.q, tile.r)} mapped to ${back.q},${back.r}`);

    const polygon = tilePolygon(tile, AT);
    const samples = [centre];
    for (const vertex of polygon) {
      samples.push({ x: centre.x + (vertex.x - centre.x) / 2, y: centre.y + (vertex.y - centre.y) / 2 });
    }
    for (const point of samples) {
      assert.ok(inside(point, polygon), 'a sample point is not inside its own polygon');
      const landed = pixelToTile(point, AT);
      assert.deepEqual(landed, { q: tile.q, r: tile.r }, `a point inside ${key(tile.q, tile.r)} mapped to ${landed.q},${landed.r}`);
    }
  }
});

test('fitViewport fits the map inside the screen and fills at least half the smaller side', () => {
  const viewports = [[844, 390], [390, 844], [1280, 720]];
  const maps = [[6, 4], [24, 18], [40, 40]];
  const padding = 8;
  for (const [width, height] of maps) {
    const map = generateMap({ width, height, seed: 42 });
    for (const [vw, vh] of viewports) {
      const viewport = { width: vw, height: vh };
      const { size, origin } = fitViewport({ map, viewport, padding });
      const bounds = mapBounds(map, { size, origin });
      const where = `${width}x${height} map on ${vw}x${vh}`;
      assert.ok(bounds.minX >= padding - 1e-6, `${where}: the map starts at x=${bounds.minX}, inside the padding`);
      assert.ok(bounds.minY >= padding - 1e-6, `${where}: the map starts at y=${bounds.minY}, inside the padding`);
      assert.ok(bounds.maxX <= vw - padding + 1e-6, `${where}: the map ends at x=${bounds.maxX}, past the padding`);
      assert.ok(bounds.maxY <= vh - padding + 1e-6, `${where}: the map ends at y=${bounds.maxY}, past the padding`);
      const drawn = Math.max(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY);
      const smaller = Math.min(vw - 2 * padding, vh - 2 * padding);
      assert.ok(drawn >= smaller / 2 - 1e-6, `${where}: the map spans ${drawn} of a smaller side of ${smaller}, under half`);
      for (const tile of map.tiles.values()) {
        const { row, col } = toOffset(tile);
        assert.ok(Number.isInteger(row) && Number.isInteger(col));
      }
    }
  }
});

test('the fitted camera draws the whole map inside the screen', () => {
  const map = generateMap({ width: 24, height: 18, seed: 8 });
  const ownership = createOwnership();
  for (const [vw, vh] of [[844, 390], [390, 844], [1280, 720]]) {
    const viewport = { width: vw, height: vh };
    const camera = fitCamera(map, viewport, 8);
    const scene = buildScene({ map, ownership, camera, viewport });
    assert.equal(scene.shapes.length, map.tiles.size, `${vw}x${vh}: the fitted camera drew ${scene.shapes.length} of ${map.tiles.size} tiles`);
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const shape of scene.shapes) {
      for (const [x, y] of shape.points) {
        assert.ok(x >= -1e-6 && x <= vw + 1e-6, `${vw}x${vh}: a point is at x=${x}, outside the screen`);
        assert.ok(y >= -1e-6 && y <= vh + 1e-6, `${vw}x${vh}: a point is at y=${y}, outside the screen`);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    const drawn = Math.max(maxX - minX, maxY - minY);
    const smaller = Math.min(vw - 16, vh - 16);
    assert.ok(drawn >= smaller / 2 - 1e-6, `${vw}x${vh}: the drawn map spans ${drawn.toFixed(1)} of a smaller side of ${smaller}`);
  }
});
