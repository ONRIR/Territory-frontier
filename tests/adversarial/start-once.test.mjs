/**
 * Adversarial: the start tile is set once (O-11), and the guards behind it.
 *
 * The implementation's own test proves the case it was asked for with one second tile. This one
 * tries every other land tile on the map, then runs the exploit O-11 described end to end, then
 * pins the dead end D-008 section 4 accepts so a later task has to change it on purpose.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap, tilesInOrder } from '../../src/core/map.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { canExpand, expand } from '../../src/core/expansion.mjs';
import { serializeState } from '../../src/core/serialize.mjs';
import { key } from '../../src/core/hex.mjs';

const state = ({ map, ownership, ledger }) => serializeState({ map, ownership, ledger });

test('every other land tile is refused as a second start, and none of them moves it', () => {
  const map = generateMap({ width: 11, height: 9, seed: 991 });
  const ownership = createOwnership();
  const ledger = createLedger({ p1: 500, p2: 500 });
  const land = tilesInOrder(map).filter((t) => t.terrain !== 'water');
  const start = land[Math.floor(land.length / 2)];

  assert.deepEqual(ownership.setStart('p1', start, map), { ok: true });
  const before = state({ map, ownership, ledger });

  let refused = 0;
  for (const tile of land) {
    if (key(tile.q, tile.r) === key(start.q, start.r)) continue;
    const result = ownership.setStart('p1', tile, map);
    assert.equal(result.ok, false, `a second start was accepted at ${key(tile.q, tile.r)}`);
    assert.match(result.reason, /p1 already has start/, `the refusal at ${key(tile.q, tile.r)} named the wrong cause: ${result.reason}`);
    assert.deepEqual(ownership.startOf('p1'), { q: start.q, r: start.r }, `the start moved to ${key(tile.q, tile.r)}`);
    assert.equal(state({ map, ownership, ledger }), before, `a refused start at ${key(tile.q, tile.r)} changed the state`);
    refused += 1;
  }

  assert.ok(refused > 40, `only ${refused} second starts were tried`);

  // re-setting the tile that is already the start is a no-op that succeeds and changes nothing
  assert.deepEqual(ownership.setStart('p1', start, map), { ok: true });
  assert.deepEqual(ownership.startOf('p1'), { q: start.q, r: start.r });
  assert.equal(state({ map, ownership, ledger }), before, 're-setting the same start changed the state');
});

test('the O-11 exploit no longer works: a player owning nothing cannot relocate and take a far tile', () => {
  const map = generateMap({ width: 9, height: 7, seed: 7 });
  const land = tilesInOrder(map).filter((t) => t.terrain !== 'water');
  const ownership = createOwnership();
  const ledger = createLedger({ p1: 100 });
  const near = land[0];
  const far = land[land.length - 1];
  assert.ok(Math.abs(near.q - far.q) + Math.abs(near.r - far.r) > 3, 'the two tiles are too close to prove anything');

  assert.equal(ownership.setStart('p1', near, map).ok, true);

  // the exploit's step: move the start to the far tile, then take it as a first move
  const relocate = ownership.setStart('p1', far, map);
  assert.equal(relocate.ok, false, 'the start was relocated');
  assert.match(relocate.reason, /already has start/);

  const refusedVerdict = canExpand({ map, ownership, ledger, playerId: 'p1', tile: far });
  assert.equal(refusedVerdict.ok, false, 'a first move into the far tile was allowed');
  assert.match(refusedVerdict.reason, /only take its start tile/);
  assert.equal(expand({ map, ownership, ledger, playerId: 'p1', tile: far }).ok, false);
  assert.equal(ownership.totalOwned(), 0, 'a first move into the far tile took it');
  assert.equal(ledger.balanceOf('p1'), 100, 'a refused first move was charged');

  // and the tile that really is the start still works
  const first = expand({ map, ownership, ledger, playerId: 'p1', tile: near });
  assert.equal(first.ok, true, `the first move onto the real start tile was refused: ${first.reason}`);
  assert.equal(ownership.ownerOf(near), 'p1');
  assert.equal(ledger.balanceOf('p1'), 100 - first.cost);
});

test('D-008 section 4: a player whose start was transferred away can never expand again', () => {
  const map = generateMap({ width: 9, height: 7, seed: 11 });
  const land = tilesInOrder(map).filter((t) => t.terrain !== 'water');
  const ownership = createOwnership();
  const ledger = createLedger({ p1: 200, p2: 200 });
  const [a, b, c] = land;

  assert.equal(ownership.setStart('p1', a, map).ok, true);
  assert.equal(ownership.setStart('p2', b, map).ok, true);
  assert.equal(expand({ map, ownership, ledger, playerId: 'p1', tile: a }).ok, true);
  assert.equal(ownership.ownerOf(a), 'p1');

  // p2 takes the start tile through the explicit transfer, not through expansion
  assert.equal(ownership.transfer(a, 'p1', 'p2').ok, true);
  assert.equal(ownership.countFor('p1'), 0, 'p1 should own nothing after the transfer');

  // accepted for T-001: no new start, and therefore no legal first move at all
  assert.equal(ownership.setStart('p1', c, map).ok, false, 'a lost start could be re-founded');
  assert.match(ownership.setStart('p1', c, map).reason, /already has start/);
  const verdict = canExpand({ map, ownership, ledger, playerId: 'p1', tile: a });
  assert.equal(verdict.ok, false, 'p1 could expand back onto a tile another player owns');
  assert.match(verdict.reason, /already owned by p2/);
  const elsewhere = canExpand({ map, ownership, ledger, playerId: 'p1', tile: c });
  assert.equal(elsewhere.ok, false, 'p1 could expand onto a tile that is not its start');
  assert.match(elsewhere.reason, /only take its start tile/);
  assert.equal(ownership.countFor('p1'), 0);
});

test('claim given the map never puts an owner on water or off the map', () => {
  const map = generateMap({ width: 10, height: 8, seed: 4242 });
  const ownership = createOwnership();
  const water = [...map.tiles.values()].filter((t) => t.terrain === 'water');
  assert.ok(water.length > 0, 'the map has no water to test with');

  for (const tile of water) {
    const result = ownership.claim(tile, 'p1', map);
    assert.equal(result.ok, false, `water at ${key(tile.q, tile.r)} was claimed`);
    assert.match(result.reason, /water/);
  }
  for (const tile of [{ q: -999, r: 0 }, { q: 999, r: 999 }, { q: 0, r: 40 }]) {
    const result = ownership.claim(tile, 'p1', map);
    assert.equal(result.ok, false, `off-map ${key(tile.q, tile.r)} was claimed`);
    assert.match(result.reason, /not on the map/);
  }
  assert.equal(ownership.totalOwned(), 0, 'a refused claim left an owner behind');
  assert.equal(ownership.countFor('p1'), 0);

  // the owner guard still comes first for an already owned tile, with or without the map
  const land = tilesInOrder(map).find((t) => t.terrain !== 'water');
  assert.equal(ownership.claim(land, 'p1', map).ok, true);
  assert.equal(ownership.claim(land, 'p2', map).ok, false);
  assert.equal(ownership.claim(land, 'p2').ok, false, 'claim without the map lost its owner guard');
  assert.equal(ownership.ownerOf(land), 'p1');
});
