/**
 * T-018 adversarial: the pocket set is cached on `ownership.version()`, so the cache is the new thing this round can get
 * wrong. A stale answer would leave a nation paying attrition for ground it has reconnected, or free of it after being cut.
 * These tests change the board and ask the same question twice, which is what a cache that never invalidates cannot survive.
 *
 * The third test pins the seam the round added: `step({ attrition: false })` exists for the AI's own probes, and a probe
 * that attrited would drain the force it is reasoning about.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { createTreasury } from '../../src/core/economy.mjs';
import { createBuildings } from '../../src/core/buildings.mjs';
import { step } from '../../src/core/simulation.mjs';
import { key, neighborsOnGrid } from '../../src/core/hex.mjs';
import { tilesInOrder } from '../../src/core/map.mjs';
import { pocketTiles } from '../../src/core/attrition.mjs';

/** A flat board of plains with population, the fixture shape the unit tests use. */
function board(width = 5, height = 5, population = 6) {
  const tiles = new Map();
  for (let q = 0; q < width; q += 1) {
    for (let r = 0; r < height; r += 1) tiles.set(`${q},${r}`, { q, r, terrain: 'plains', population, resource: 'none' });
  }
  return { width, height, seed: 7, tiles };
}

function stateOn(map) {
  return {
    map,
    ownership: createOwnership(),
    ledger: createLedger({ p1: 1000, p2: 1000 }),
    treasury: createTreasury({ p1: {}, p2: {} }),
    buildings: createBuildings(),
    units: [],
    taxLevels: { p1: 'medium', p2: 'medium' },
    tick: 0,
  };
}

const around = (map, tile) => neighborsOnGrid(tile.q, tile.r, map.width, map.height)
  .map((n) => map.tiles.get(key(n.q, n.r)))
  .filter(Boolean);

/** A tile that is neither in `avoid` nor touching anything in it. */
function farFrom(map, avoid) {
  const touching = new Set();
  for (const tile of avoid) for (const n of around(map, tile)) touching.add(key(n.q, n.r));
  const taken = new Set(avoid.map((tile) => key(tile.q, tile.r)));
  return tilesInOrder(map).find((tile) => {
    const k = key(tile.q, tile.r);
    return !taken.has(k) && !touching.has(k);
  });
}

/** A home tile, a far tile, and a corridor tile that would join them. */
function splitBoard() {
  const map = board();
  const state = stateOn(map);
  const home = map.tiles.get('0,0');
  const corridor = map.tiles.get('1,0');
  const far = map.tiles.get('2,0');
  state.ownership.claim(home, 'p1', map);
  state.ownership.setStart('p1', home, map);
  state.ownership.claim(far, 'p1', map);
  return { map, state, home, corridor, far };
}

test('the cached pocket set follows the board: a corridor claimed reconnects, a corridor taken cuts again', () => {
  const { map, state, corridor, far } = splitBoard();
  const farKey = key(far.q, far.r);

  const cut = pocketTiles({ map, ownership: state.ownership, playerId: 'p1' });
  assert.ok(cut.has(farKey), 'the far tile should be a pocket before anything connects it');

  state.ownership.claim(corridor, 'p1', map);
  const connected = pocketTiles({ map, ownership: state.ownership, playerId: 'p1' });
  assert.equal(connected.has(farKey), false,
    'the far tile is still a pocket after a friendly corridor was claimed, so the cached answer is stale');

  state.ownership.transfer(corridor, 'p1', 'p2');
  const cutAgain = pocketTiles({ map, ownership: state.ownership, playerId: 'p1' });
  assert.ok(cutAgain.has(farKey),
    'the far tile is not a pocket after the corridor was taken, so the cached answer is stale the other way');
});

test('attrition follows the cache: a connected piece loses nothing and a cut piece loses one man a step', () => {
  const { map, state, corridor, far } = splitBoard();
  state.units.push({ playerId: 'p1', q: far.q, r: far.r, type: 'infantry', count: 3, points: 0 });

  const before = step({ state, commands: [] });
  assert.equal(before.attrition.length, 1, 'a cut-off record lost nothing, so attrition never reached it');
  assert.equal(state.units[0].count, 2, `the record holds ${state.units[0].count} after one step, not 2`);

  state.ownership.claim(corridor, 'p1', map);
  const after = step({ state, commands: [] });
  assert.deepEqual(after.attrition, [], 'a reconnected record still attrited, so the step read a stale pocket set');
  assert.equal(state.units[0].count, 2, 'a reconnected record lost a man it should not have lost');
});

test('a probe step attrits nothing, and the same step without the flag does', () => {
  const { map, state, far } = splitBoard();
  state.units.push({ playerId: 'p1', q: far.q, r: far.r, type: 'infantry', count: 3, points: 0 });

  const probed = step({ state, commands: [], attrition: false });
  assert.deepEqual(probed.attrition, [], 'a probe step attrited, which would drain every force the AI reasons about');
  assert.equal(state.units[0].count, 3, 'a probe step cost a man');

  const real = step({ state, commands: [] });
  assert.equal(real.attrition.length, 1, 'the same state in a real step attrited nothing, so the flag proves nothing');
  assert.equal(state.units[0].count, 2, 'the real step did not cost the man the probe did not cost');
});
