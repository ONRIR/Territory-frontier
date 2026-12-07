/**
 * Reviewer's adversarial tests: check the hex grid against an independent implementation
 * rather than against itself, and cover the offset origins the implementation's own tests skip.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { distance, neighbors, key, toOffset, toAxial, ring } from '../../src/core/hex.mjs';
import { createRng, randInt } from '../../src/core/rng.mjs';

/** Reference distance in cube coordinates, written from the definition, not from hex.mjs. */
function cubeDistance(a, b) {
  const ax = a.q; const az = a.r; const ay = -ax - az;
  const bx = b.q; const bz = b.r; const by = -bx - bz;
  return Math.max(Math.abs(ax - bx), Math.abs(ay - by), Math.abs(az - bz));
}

test('distance agrees with an independent cube-coordinate implementation', () => {
  const rng = createRng(20261207);
  for (let i = 0; i < 5000; i += 1) {
    const a = { q: randInt(rng, -40, 40), r: randInt(rng, -40, 40) };
    const b = { q: randInt(rng, -40, 40), r: randInt(rng, -40, 40) };
    assert.equal(distance(a, b), cubeDistance(a, b), `distance disagreed at ${key(a.q, a.r)} -> ${key(b.q, b.r)}`);
    assert.ok(Number.isInteger(distance(a, b)), 'distance is not an integer');
  }
});

test('neighbours agree with an independent cube-direction set', () => {
  const CUBE = [[1, 0, -1], [1, -1, 0], [0, -1, 1], [-1, 0, 1], [-1, 1, 0], [0, 1, -1]];
  const expected = new Set(CUBE.map(([dx, , dz]) => key(dx, dz)));
  for (const centre of [{ q: 0, r: 0 }, { q: -7, r: 3 }, { q: 12, r: -9 }]) {
    const got = new Set(neighbors(centre.q, centre.r).map((n) => key(n.q - centre.q, n.r - centre.r)));
    assert.deepEqual([...got].sort(), [...expected].sort(), `neighbour set wrong at ${key(centre.q, centre.r)}`);
  }
});

test('offset conversion round-trips from a negative origin too', () => {
  for (let row = -6; row <= 6; row += 1) {
    for (let col = -6; col <= 6; col += 1) {
      const back = toOffset(toAxial({ col, row }));
      assert.deepEqual(back, { col, row }, `round trip failed at col ${col}, row ${row}`);
    }
  }
});

test('a ring is exactly the set of tiles at that distance', () => {
  for (const centre of [{ q: 0, r: 0 }, { q: -3, r: 5 }]) {
    for (const radius of [0, 1, 2, 4]) {
      const tiles = ring(centre, radius);
      const unique = new Set(tiles.map((t) => key(t.q, t.r)));
      assert.equal(unique.size, tiles.length, 'a ring returned a duplicate tile');
      for (const t of tiles) assert.equal(cubeDistance(t, centre), radius, 'a ring tile is at the wrong distance');
      if (radius > 0) assert.equal(tiles.length, 6 * radius);
    }
  }
});
