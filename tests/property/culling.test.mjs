/**
 * A5 and A6: culling is exact, and zooming behaves.
 *
 * The brute force here is written independently of `camera.mjs` - its own ray casting and its own
 * segment intersection - because a test that reuses the module's geometry cannot catch a geometry
 * bug in it.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap } from '../../src/core/map.mjs';
import { key } from '../../src/core/hex.mjs';
import { createRng } from '../../src/core/rng.mjs';
import { tilePolygon, mapBounds } from '../../src/render/layout.mjs';
import { createCamera, visibleRect, visibleTiles, fitCamera } from '../../src/render/camera.mjs';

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

function segmentsCross(p1, p2, p3, p4) {
  const side = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
  const d1 = side(p3, p4, p1);
  const d2 = side(p3, p4, p2);
  const d3 = side(p1, p2, p3);
  const d4 = side(p1, p2, p4);
  return d1 * d2 <= 0 && d3 * d4 <= 0;
}

/** Would this tile's polygon be seen through this rectangle? Independent of the module. */
function bruteForceHit(polygon, rect) {
  if (polygon.some((p) => p.x >= rect.x0 && p.x <= rect.x1 && p.y >= rect.y0 && p.y <= rect.y1)) return true;
  const corners = [
    { x: rect.x0, y: rect.y0 }, { x: rect.x1, y: rect.y0 },
    { x: rect.x1, y: rect.y1 }, { x: rect.x0, y: rect.y1 },
  ];
  if (corners.some((c) => inside(c, polygon))) return true;
  for (let i = 0; i < polygon.length; i += 1) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    for (let j = 0; j < corners.length; j += 1) {
      const c = corners[j];
      const d = corners[(j + 1) % corners.length];
      if (segmentsCross(a, b, c, d)) return true;
    }
  }
  return false;
}

test('culling matches a brute-force scan over 200 random cameras', () => {
  const map = generateMap({ width: 24, height: 18, seed: 11 });
  const viewport = { width: 844, height: 390 };
  const bounds = mapBounds(map, { size: 1, origin: { x: 0, y: 0 } });
  const rng = createRng(20260707);

  for (let i = 0; i < 200; i += 1) {
    const size = 4 + rng() * 36;
    const centre = {
      x: (bounds.minX + rng() * (bounds.maxX - bounds.minX)) * size,
      y: (bounds.minY + rng() * (bounds.maxY - bounds.minY)) * size,
    };
    const camera = createCamera({ center: centre, size });
    const rect = visibleRect(camera, viewport);
    const drawn = visibleTiles(map, camera, viewport).map((t) => key(t.q, t.r));
    const expected = [];
    for (const tile of map.tiles.values()) {
      if (bruteForceHit(tilePolygon(tile, { size }), rect)) expected.push(key(tile.q, tile.r));
    }
    expected.sort();
    assert.deepEqual([...drawn].sort(), expected, `camera ${i} at ${centre.x.toFixed(2)},${centre.y.toFixed(2)} size ${size.toFixed(2)} drew the wrong tiles`);
  }
});

test('zooming out fits every tile and zooming in draws a subset that grows with zoom', () => {
  const map = generateMap({ width: 40, height: 40, seed: 5 });
  const viewport = { width: 844, height: 390 };
  const fitted = fitCamera(map, viewport, 0);
  const total = map.tiles.size;
  assert.equal(total, 1600, `the map has ${total} tiles, not 1600`);

  const counts = [1, 2, 4].map((zoom) => {
    const camera = createCamera({ center: fitted.center, size: fitted.size * zoom });
    return { zoom, count: visibleTiles(map, camera, viewport).length };
  });

  assert.equal(counts[0].count, total, `the fitted camera drew ${counts[0].count} of ${total} tiles`);
  for (let i = 1; i < counts.length; i += 1) {
    assert.ok(counts[i].count < counts[i - 1].count, `zoom ${counts[i].zoom} drew ${counts[i].count} tiles, not fewer than ${counts[i - 1].count} at zoom ${counts[i - 1].zoom}`);
  }
  const baseline = (counts[0].count * counts[0].zoom ** 2) / total;
  for (const { zoom, count } of counts) {
    const ratio = (count * zoom ** 2) / total;
    assert.ok(ratio >= baseline / 2 && ratio <= baseline * 2, `at zoom ${zoom} the drawn area ratio is ${ratio.toFixed(3)}, outside a factor of two of ${baseline.toFixed(3)}`);
  }
});
