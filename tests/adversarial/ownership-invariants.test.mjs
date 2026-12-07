/**
 * Adversarial: A7 and A8 under an interleaved workload.
 *
 * The implementation's own A7 test checks the counts on the final board after a run of
 * transfers. This one interleaves claims, transfers in every direction, refused transfers and
 * start assignment, and re-derives every count from the tiles after every single step, so a
 * count that drifts and then happens to come back is still caught.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap, tilesInOrder } from '../../src/core/map.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createRng, pick } from '../../src/core/rng.mjs';
import { key } from '../../src/core/hex.mjs';

const PLAYERS = ['p1', 'p2', 'p3'];
const OUTSIDER = 'p99';

/** Re-derive everything from the tiles and assert every statement agrees with every other. */
function assertConsistent(ownership, map, where) {
  const entries = ownership.entries();
  const total = ownership.totalOwned();
  assert.equal(total, entries.length, `${where}: totalOwned disagrees with entries`);

  const seen = new Set();
  let summed = 0;
  for (const [k, owner] of entries) {
    assert.equal(seen.has(k), false, `${where}: tile ${k} is owned twice`);
    seen.add(k);
    const tile = map.tiles.get(k);
    assert.ok(tile, `${where}: ownership holds ${k}, which is not a tile on the map`);
    assert.equal(tile.terrain === 'water', false, `${where}: water tile ${k} is owned`);
    assert.equal(ownership.ownerOf(tile), owner, `${where}: ownerOf(tile) disagrees with entries for ${k}`);
    assert.equal(ownership.ownerOf({ q: tile.q, r: tile.r }), owner, `${where}: a plain {q,r} lookup disagrees for ${k}`);
  }

  for (const [player, n] of ownership.counts()) {
    assert.equal(n > 0, true, `${where}: ${player} has a count entry of ${n}`);
    summed += n;
  }
  assert.equal(summed, total, `${where}: the per-player counts do not sum to the owned tiles`);

  let listed = 0;
  for (const player of [...PLAYERS, OUTSIDER]) {
    const tiles = ownership.ownedTiles(player);
    assert.equal(tiles.length, ownership.countFor(player), `${where}: ownedTiles and countFor disagree for ${player}`);
    for (const tile of tiles) {
      assert.equal(ownership.ownerOf(tile), player, `${where}: ${player} lists ${key(tile.q, tile.r)} but does not own it`);
    }
    listed += tiles.length;
  }
  assert.equal(listed, total, `${where}: the players' tile lists do not cover every owned tile`);
  assert.equal(ownership.countFor(OUTSIDER), 0, `${where}: a player who never acted owns something`);
}

test('counts survive 900 interleaved claims, transfers and refusals', () => {
  const map = generateMap({ width: 12, height: 10, seed: 31337 });
  const land = tilesInOrder(map).filter((t) => t.terrain !== 'water');
  const ownership = createOwnership();
  const rng = createRng(20260101);

  let claims = 0;
  let moved = 0;
  let refused = 0;
  let noops = 0;
  let starts = 0;

  assertConsistent(ownership, map, 'the empty board');

  for (let step = 0; step < 900; step += 1) {
    const roll = rng();
    const tile = pick(rng, land);

    if (roll < 0.35) {
      const ownerBefore = ownership.ownerOf(tile);
      const totalBefore = ownership.totalOwned();
      const result = ownership.claim(tile, pick(rng, PLAYERS));
      assert.equal(result.ok, ownerBefore === null, 'claim disagreed with whether the tile was unowned');
      if (!result.ok) {
        assert.equal(ownership.totalOwned(), totalBefore, 'a refused claim changed the number of owned tiles');
        assert.equal(ownership.ownerOf(tile), ownerBefore, 'a refused claim changed the owner');
      }
      if (result.ok) {
        claims += 1;
        assert.equal(ownership.ownerOf(tile) !== null, true, 'a successful claim left the tile unowned');
      }
    } else if (roll < 0.75) {
      const owner = ownership.ownerOf(tile);
      const to = pick(rng, PLAYERS);
      const from = owner === null ? pick(rng, PLAYERS) : owner;
      const before = ownership.entries();
      const fromCount = ownership.countFor(from);
      const toCount = ownership.countFor(to);
      const result = ownership.transfer(tile, from, to);
      assert.equal(result.ok, true, `a transfer with the true owner as source was refused: ${result.reason}`);
      if (result.noop) {
        noops += 1;
        assert.equal(ownership.ownerOf(tile), owner, 'a no-op transfer changed the owner');
        assert.deepEqual(ownership.entries(), before, 'a no-op transfer changed the board');
      } else {
        moved += 1;
        assert.equal(ownership.ownerOf(tile), to, 'a transfer did not move the tile');
        assert.equal(ownership.countFor(from), fromCount - 1, 'the source count did not fall by one');
        assert.equal(ownership.countFor(to), toCount + 1, 'the target count did not rise by one');
      }
    } else if (roll < 0.88) {
      // A transfer whose source does not own the tile: refused, and nothing moves.
      const owner = ownership.ownerOf(tile);
      const from = PLAYERS.find((p) => p !== owner);
      const to = PLAYERS.find((p) => p !== owner && p !== from);
      const before = ownership.entries();
      const result = ownership.transfer(tile, from, to);
      if (owner === null) {
        assert.equal(result.ok, true, 'a transfer of an unowned tile was refused');
        assert.equal(result.noop, true, 'a transfer of an unowned tile was not a no-op');
      } else {
        assert.equal(result.ok, false, 'a transfer from a player who does not own the tile was allowed');
        assert.match(result.reason, /does not own/);
        refused += 1;
      }
      assert.deepEqual(ownership.entries(), before, 'a refused transfer changed the board');
    } else {
      const player = pick(rng, PLAYERS);
      const result = ownership.setStart(player, tile, map);
      if (result.ok) {
        starts += 1;
        assert.deepEqual(ownership.startOf(player), { q: tile.q, r: tile.r }, 'setStart did not record the tile it accepted');
        assert.equal(ownership.ownerOf(tile), null, 'a start was recorded on an owned tile');
      } else {
        assert.equal(typeof result.reason, 'string');
        assert.equal(result.reason.length > 0, true, 'a refusal carried no reason');
      }
    }

    assertConsistent(ownership, map, `step ${step}`);
  }

  // The workload has to have exercised all four paths, or the assertions above prove nothing.
  assert.ok(claims > 100, `only ${claims} claims succeeded`);
  assert.ok(moved > 100, `only ${moved} transfers moved a tile`);
  assert.ok(noops > 20, `only ${noops} no-op transfers`);
  assert.ok(refused > 50, `only ${refused} refused transfers`);
  assert.ok(starts >= 1 && starts <= PLAYERS.length * 40, `unexpected number of accepted starts: ${starts}`);
  assert.ok(ownership.totalOwned() > 50, `the board ended with only ${ownership.totalOwned()} owned tiles`);
});

test('a refused transfer leaves the old owner\'s list and the new owner\'s list untouched', () => {
  const map = generateMap({ width: 7, height: 6, seed: 5 });
  const land = tilesInOrder(map).filter((t) => t.terrain !== 'water');
  const ownership = createOwnership();
  const [a, b] = land;

  assert.equal(ownership.claim(a, 'p1').ok, true);
  assert.equal(ownership.claim(b, 'p1').ok, true);

  const before = { p1: ownership.countFor('p1'), p2: ownership.countFor('p2'), entries: ownership.entries() };
  const refused = ownership.transfer(a, 'p2', 'p3');
  assert.equal(refused.ok, false);
  assert.equal(ownership.countFor('p1'), before.p1);
  assert.equal(ownership.countFor('p2'), before.p2);
  assert.deepEqual(ownership.entries(), before.entries);
  assert.equal(ownership.ownerOf(a), 'p1');

  // the legitimate move shifts exactly one tile between exactly two counts
  const ok = ownership.transfer(a, 'p1', 'p2');
  assert.equal(ok.ok, true);
  assert.equal(ok.noop, false);
  assert.equal(ownership.countFor('p1'), before.p1 - 1);
  assert.equal(ownership.countFor('p2'), before.p2 + 1);
  assert.equal(ownership.totalOwned(), before.entries.length);
});
