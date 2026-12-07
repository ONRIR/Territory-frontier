import test from 'node:test';
import assert from 'node:assert/strict';
import {
  neighbors, distance, ring, toOffset, toAxial, key, parseKey,
} from '../../src/core/hex.mjs';
import { generateMap } from '../../src/core/map.mjs';
import { createRng, randInt } from '../../src/core/rng.mjs';

test('six neighbours are distinct and at distance one', () => {
  for (const centre of [{ q: 0, r: 0 }, { q: 3, r: -2 }, { q: -4, r: 7 }]) {
    const ns = neighbors(centre.q, centre.r);
    assert.equal(ns.length, 6);
    const keys = new Set(ns.map((n) => key(n.q, n.r)));
    assert.equal(keys.size, 6, 'all six are distinct');
    for (const n of ns) assert.equal(distance(centre, n), 1);
  }
});

test('the neighbour relation is symmetric', () => {
  const rng = createRng(99);
  for (let i = 0; i < 200; i += 1) {
    const a = { q: randInt(rng, -20, 20), r: randInt(rng, -20, 20) };
    for (const b of neighbors(a.q, a.r)) {
      const back = neighbors(b.q, b.r).some((n) => n.q === a.q && n.r === a.r);
      assert.ok(back, `${key(a.q, a.r)} and ${key(b.q, b.r)} are not mutually adjacent`);
    }
  }
});

test('distance identities: zero to itself, one to a neighbour, symmetric', () => {
  const rng = createRng(7);
  for (let i = 0; i < 500; i += 1) {
    const a = { q: randInt(rng, -15, 15), r: randInt(rng, -15, 15) };
    const b = { q: randInt(rng, -15, 15), r: randInt(rng, -15, 15) };
    assert.equal(distance(a, a), 0);
    assert.equal(distance(a, b), distance(b, a));
    assert.ok(distance(a, b) >= 0);
    for (const n of neighbors(a.q, a.r)) assert.equal(distance(a, n), 1);
  }
});

test('triangle inequality over a sampled map', () => {
  const map = generateMap({ width: 12, height: 9, seed: 4242 });
  const tiles = [...map.tiles.values()];
  assert.ok(tiles.length > 50);
  const rng = createRng(31337);
  for (let i = 0; i < 1000; i += 1) {
    const a = tiles[randInt(rng, 0, tiles.length - 1)];
    const b = tiles[randInt(rng, 0, tiles.length - 1)];
    const c = tiles[randInt(rng, 0, tiles.length - 1)];
    assert.ok(
      distance(a, c) <= distance(a, b) + distance(b, c),
      `triangle inequality broke for ${key(a.q, a.r)}, ${key(b.q, b.r)}, ${key(c.q, c.r)}`,
    );
  }
});

test('ring has 6r tiles at distance r', () => {
  for (const radius of [1, 2, 3, 5]) {
    const tiles = ring({ q: 2, r: -3 }, radius);
    assert.equal(tiles.length, 6 * radius);
    const keys = new Set(tiles.map((t) => key(t.q, t.r)));
    assert.equal(keys.size, 6 * radius, 'no duplicates in a ring');
    for (const t of tiles) assert.equal(distance(t, { q: 2, r: -3 }), radius);
  }
});

test('offset round-trip on a 7 by 5 map', () => {
  // Both parities of the offset conversion: an odd-height map and an even-height one, each with
  // width !== height asserted, because a single parity hides an offset error on the other.
  for (const { width, height } of [{ width: 7, height: 5 }, { width: 7, height: 4 }, { width: 8, height: 4 }]) {
    assert.notEqual(width, height, `the map under test (${width}x${height}) is square`);
    for (let row = 0; row < height; row += 1) {
      for (let col = 0; col < width; col += 1) {
        const axial = toAxial({ col, row });
        const back = toOffset(axial);
        assert.deepEqual(back, { col, row }, `round trip failed at ${col},${row} on ${width}x${height}`);
        assert.deepEqual(parseKey(key(axial.q, axial.r)), axial);
      }
    }
  }
});
