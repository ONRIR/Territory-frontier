import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap, tilesInOrder } from '../../src/core/map.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createRng, pick, randInt } from '../../src/core/rng.mjs';
import { key } from '../../src/core/hex.mjs';

const PLAYERS = ['p1', 'p2', 'p3', 'p4'];
const UNRELATED = 'p9';

test('after 2000 random transfers the counts equal the tiles', () => {
  const map = generateMap({ width: 14, height: 11, seed: 20261207 });
  const ownership = createOwnership();
  const rng = createRng(424242);
  const land = tilesInOrder(map).filter((t) => t.terrain !== 'water');

  // Seed the board with owners, so most transfers have someone to take from.
  for (const tile of land) {
    if (rng() < 0.5) ownership.claim(tile, pick(rng, PLAYERS));
  }

  let moved = 0;
  for (let step = 0; step < 2000; step += 1) {
    const tile = pick(rng, land);
    const to = pick(rng, PLAYERS);
    const owner = ownership.ownerOf(tile);
    const from = owner === null ? pick(rng, PLAYERS) : owner;
    const unrelatedBefore = ownership.countFor(UNRELATED);
    const totalBefore = ownership.totalOwned();

    const result = ownership.transfer(tile, from, to);
    assert.equal(result.ok, true, `a random transfer was refused: ${result.reason}`);

    // A transfer moves ownership between existing players; it never invents or destroys a tile.
    assert.equal(ownership.totalOwned(), totalBefore, 'the transfer changed the number of owned tiles');
    assert.equal(ownership.countFor(UNRELATED), unrelatedBefore, 'an unrelated player\'s count moved');

    if (result.noop) {
      // The two no-op cases: nobody owned the tile, or the target already did. Nothing changes.
      assert.equal(ownership.ownerOf(tile), owner, 'a no-op transfer changed the owner');
    } else {
      moved += 1;
      assert.equal(ownership.ownerOf(tile), to, 'a transfer did not give the tile to its new owner');
      assert.equal(ownership.countFor(to) >= 1, true);
    }
  }

  assert.ok(moved > 200, `only ${moved} of 2000 random transfers actually moved a tile`);

  // The invariants the plan names, checked on the final board.
  const summed = [...ownership.counts().values()].reduce((n, v) => n + v, 0);
  assert.equal(summed, ownership.totalOwned(), 'the per-player counts do not sum to the owned tiles');
  assert.equal(summed, ownership.entries().length, 'the per-player counts do not sum to the entries');

  // No tile has two owners: one entry per tile key, and each key names a distinct tile.
  const keys = ownership.entries().map(([k]) => k);
  assert.equal(new Set(keys).size, keys.length, 'a tile key appears twice: a tile has two owners');
  for (const [k] of ownership.entries()) {
    const tile = map.tiles.get(k);
    assert.ok(tile, `ownership holds ${k}, which is not a tile on the map`);
    assert.equal(ownership.ownerOf(tile), ownership.ownerOf({ q: tile.q, r: tile.r }));
  }

  // Each player's list of tiles agrees with its count, and every tile's owner agrees with the list.
  let listed = 0;
  for (const playerId of PLAYERS) {
    const tiles = ownership.ownedTiles(playerId);
    assert.equal(tiles.length, ownership.countFor(playerId), `${playerId}: ownedTiles and countFor disagree`);
    for (const tile of tiles) {
      assert.equal(ownership.ownerOf(tile), playerId, `${playerId} lists ${key(tile.q, tile.r)} but does not own it`);
    }
    listed += tiles.length;
  }
  assert.equal(listed, ownership.totalOwned(), 'the players\' tile lists do not cover every owned tile');
  assert.equal(ownership.countFor(UNRELATED), 0, 'the unrelated player ended up owning something');
});
