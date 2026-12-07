import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap } from '../../src/core/map.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { key } from '../../src/core/hex.mjs';

function landTiles(map, n) {
  return [...map.tiles.values()].filter((t) => t.terrain !== 'water').slice(0, n);
}

test('counts match the tiles', () => {
  const map = generateMap({ width: 9, height: 7, seed: 31 });
  const ownership = createOwnership();
  const [a, b, c] = landTiles(map, 3);
  ownership.claim(a, 'p1');
  ownership.claim(b, 'p1');
  ownership.claim(c, 'p2');

  assert.equal(ownership.countFor('p1'), 2);
  assert.equal(ownership.countFor('p2'), 1);
  assert.equal(ownership.countFor('p3'), 0);
  assert.equal(ownership.totalOwned(), 3);
  assert.equal(ownership.ownedTiles('p1').length, 2);
  assert.deepEqual([...ownership.counts().entries()].sort(), [['p1', 2], ['p2', 1]]);

  const summed = [...ownership.counts().values()].reduce((n, v) => n + v, 0);
  assert.equal(summed, ownership.totalOwned(), 'the counts do not add up to the owned tiles');
});

test('a no-op transfer changes nothing (unowned tile, and own tile)', () => {
  const map = generateMap({ width: 9, height: 7, seed: 32 });
  const ownership = createOwnership();
  const [a, b] = landTiles(map, 2);
  ownership.claim(a, 'p1');

  const before = ownership.entries();

  // case 1: the tile is owned by nobody
  const unowned = ownership.transfer(b, 'p1', 'p2');
  assert.equal(unowned.ok, true);
  assert.equal(unowned.noop, true);
  assert.deepEqual(ownership.entries(), before, 'transferring an unowned tile changed ownership');

  // case 2: the player already owns the tile
  const own = ownership.transfer(a, 'p1', 'p1');
  assert.equal(own.ok, true);
  assert.equal(own.noop, true);
  assert.deepEqual(ownership.entries(), before, 'transferring a tile to its owner changed ownership');
  assert.equal(ownership.ownerOf(a), 'p1');
});

test('transfer from a player who does not own the tile is refused', () => {
  const map = generateMap({ width: 9, height: 7, seed: 33 });
  const ownership = createOwnership();
  const [a] = landTiles(map, 1);
  ownership.claim(a, 'p1');
  const before = ownership.entries();

  const result = ownership.transfer(a, 'p2', 'p3');
  assert.equal(result.ok, false);
  assert.match(result.reason, /does not own/);
  assert.deepEqual(ownership.entries(), before, 'a refused transfer changed ownership');
  assert.equal(ownership.ownerOf(a), 'p1');
});

test('a start tile can be set once, and is refused if another player claimed it', () => {
  const map = generateMap({ width: 9, height: 7, seed: 34 });
  const ownership = createOwnership();
  const [a, b] = landTiles(map, 2);

  assert.deepEqual(ownership.setStart('p1', a, map), { ok: true });
  assert.deepEqual(ownership.startOf('p1'), { q: a.q, r: a.r });

  const taken = ownership.setStart('p2', a, map);
  assert.equal(taken.ok, false);
  assert.match(taken.reason, /already/);
  assert.equal(ownership.startOf('p2'), null);

  // the same player setting the same tile again is fine
  assert.deepEqual(ownership.setStart('p1', a, map), { ok: true });

  // off the map, and water
  assert.equal(ownership.setStart('p3', { q: 999, r: 999 }, map).ok, false);
  const water = [...map.tiles.values()].find((t) => t.terrain === 'water');
  if (water) {
    const refused = ownership.setStart('p4', water, map);
    assert.equal(refused.ok, false);
    assert.match(refused.reason, /water/);
  }

  // an owned tile can never become a start, whoever owns it
  const owned = landTiles(map, 4)[3];
  ownership.claim(owned, 'p5');
  const refusedOwned = ownership.setStart('p6', owned, map);
  assert.equal(refusedOwned.ok, false);
  assert.match(refusedOwned.reason, /already owned by p5/);
  assert.equal(ownership.startOf('p6'), null, 'a refused start was recorded anyway');
  assert.equal(ownership.ownerOf(owned), 'p5', 'a refused start changed ownership');

  // and a second player can take a different tile
  assert.deepEqual(ownership.setStart('p2', b, map), { ok: true });
  assert.notEqual(key(a.q, a.r), key(ownership.startOf('p2').q, ownership.startOf('p2').r));
});
