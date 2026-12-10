/**
 * T-029 - A2 and A3: the muster point is one tile and sending it again moves it; the spill is fixed and a full centre
 * cannot throttle growth.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { advance } from '../../src/core/simulation.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { createTreasury } from '../../src/core/economy.mjs';
import { createBuildings } from '../../src/core/buildings.mjs';
import { menAt, spillOrder } from '../../src/core/muster.mjs';
import { commandLine, parseCommandLine } from '../../src/core/commands.mjs';

const P1 = 'p1';

function board(width = 5, height = 5, population = 6, water = []) {
  const wet = new Set(water.map(({ q, r }) => `${q},${r}`));
  const tiles = new Map();
  for (let q = 0; q < width; q += 1) {
    for (let r = 0; r < height; r += 1) {
      const k = `${q},${r}`;
      tiles.set(k, { q, r, terrain: wet.has(k) ? 'water' : 'plains', population, resource: 'none' });
    }
  }
  return { width, height, seed: 7, tiles };
}

function stateOn(map) {
  return {
    map,
    ownership: createOwnership(),
    ledger: createLedger({ p1: 5000, p2: 5000 }),
    treasury: createTreasury({ p1: {}, p2: {} }),
    buildings: createBuildings(),
    units: [],
    taxLevels: { p1: 'medium', p2: 'medium' },
    muster: { p1: 0, p2: 0 },
    musterCentre: { p1: null, p2: null },
    musterRaised: { p1: {}, p2: {} },
    tick: 0,
  };
}

function nationOn(map, tiles) {
  const state = stateOn(map);
  for (const tile of tiles) {
    const claimed = state.ownership.claim(tile, P1, map);
    if (!claimed.ok) throw new Error(`fixture cannot claim ${tile.q},${tile.r}: ${claimed.reason}`);
  }
  return state;
}

const SEVEN = [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 2, r: 0 }, { q: 0, r: 1 }, { q: 1, r: 1 }, { q: 2, r: 1 }, { q: 0, r: 2 }];

test('A2: a muster command names the centre, and a second command moves it', () => {
  const map = board();
  const state = nationOn(map, SEVEN);
  const first = advance({ state, commands: [{ type: 'muster', playerId: P1, tile: { q: 2, r: 1 } }], ticks: 1 });
  assert.equal(first.outcomes[0].ok, true, JSON.stringify(first.outcomes[0]));
  assert.deepEqual(state.musterCentre[P1], { q: 2, r: 1 }, 'the centre is the tile the command named');

  const moved = advance({ state, commands: [{ type: 'muster', playerId: P1, tile: { q: 0, r: 2 } }], ticks: 1 });
  assert.equal(moved.outcomes[0].ok, true, JSON.stringify(moved.outcomes[0]));
  assert.deepEqual(state.musterCentre[P1], { q: 0, r: 2 }, 'sending it again moves the centre');
});

test('A2: a tile the nation does not own, and a water tile, are refused in the rule own words', () => {
  const map = board(5, 5, 6, [{ q: 3, r: 3 }]);
  const state = nationOn(map, SEVEN);

  const unowned = advance({ state, commands: [{ type: 'muster', playerId: P1, tile: { q: 4, r: 4 } }], ticks: 1 });
  assert.equal(unowned.outcomes[0].ok, false);
  assert.match(unowned.outcomes[0].reason, /does not own 4,4/);
  assert.equal(state.musterCentre[P1], null, 'a refused command writes nothing');

  const water = advance({ state, commands: [{ type: 'muster', playerId: P1, tile: { q: 3, r: 3 } }], ticks: 1 });
  assert.equal(water.outcomes[0].ok, false);
  assert.match(water.outcomes[0].reason, /water/);
  assert.equal(state.musterCentre[P1], null);
});

test('A2: the command round-trips through the log own line', () => {
  const command = { type: 'muster', playerId: P1, tile: { q: 2, r: -1 } };
  assert.equal(commandLine(command), 'muster p1 2,-1');
  assert.deepEqual(parseCommandLine(commandLine(command)), command);
});

test('A3: the spill is ordered by hex distance from the centre and then by tile key', () => {
  const map = board();
  const state = nationOn(map, SEVEN);
  const order = spillOrder({ ownership: state.ownership, playerId: P1, centre: { q: 0, r: 0 } }).map((tile) => `${tile.q},${tile.r}`);
  assert.deepEqual(order, ['0,0', '0,1', '1,0', '0,2', '1,1', '2,0', '2,1'],
    'nearest first, and ties by q then r - the fixed order a replay reproduces');
});

test('A3: with the centre tile full the army still grows, on the next tile in the walk', () => {
  const map = board();
  const state = nationOn(map, SEVEN);
  state.musterCentre[P1] = { q: 0, r: 0 };
  state.units.push({ playerId: P1, q: 0, r: 0, type: 'infantry', count: 1, points: 0 });
  state.musterRaised[P1]['0,0'] = 1;
  state.muster[P1] = 2100;
  advance({ state, commands: [], ticks: 1 });
  assert.equal(menAt(state.units, P1, { q: 0, r: 0 }), 1, 'the full centre takes no second man');
  assert.equal(menAt(state.units, P1, { q: 0, r: 1 }), 1, 'and the man went to the next tile in the walk');
});

test('A3: a replay reproduces the same tiles, man for man', () => {
  const play = () => {
    const map = board();
    const state = nationOn(map, SEVEN);
    state.musterCentre[P1] = { q: 2, r: 1 };
    advance({ state, commands: [], ticks: 12 });
    return state.units
      .filter((unit) => unit.playerId === P1)
      .map((unit) => `${unit.q},${unit.r}:${unit.count}`)
      .sort();
  };
  const first = play();
  const second = play();
  assert.ok(first.length > 0, 'the fixture raised nobody, so there is no order to reproduce');
  assert.deepEqual(second, first, 'the same fixture and the same ticks raise the same men on the same tiles');
});
