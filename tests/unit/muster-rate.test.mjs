/**
 * T-029 - A1 and A5: the rate is per second with the remainder kept, and the pool holds at one man's worth.
 *
 * Every assertion on the rate is made on what the engine produced - the counter after a tick and the men standing on the
 * tiles - and not only on what `unitsPerTick` returns. A code path that computed the increment some other way would pass
 * a test of the helper and fail the game (N-2 of the plan round), so the helper's own properties are asserted once and
 * then the engine's counter is asserted tick by tick.
 *
 * The rate is compared in the counter's units and never in seconds (O-4): a second is a float at the dials' tick.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { advance } from '../../src/core/simulation.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { createTreasury } from '../../src/core/economy.mjs';
import { createBuildings } from '../../src/core/buildings.mjs';
import { menAt, unitsPerTick, MUSTER_UNITS_PER_MAN, MUSTER_UNITS_PER_TILE_SECOND } from '../../src/core/muster.mjs';
import { secondsPerTick, STEP_SECONDS, STEP_TICKS_NOW } from '../../src/core/clock.mjs';
import { TICKS_PER_STEP, TILE_SECONDS_PER_MAN } from '../../src/core/dials.mjs';

const P1 = 'p1';

/** A flat board of plains, and a state on it - the fixture shape the clock's own tests use. */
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

/** A nation holding `tiles`, with its muster point on the first of them. */
function nationOn(map, tiles, { centre = tiles[0] } = {}) {
  const state = stateOn(map);
  for (const tile of tiles) {
    const claimed = state.ownership.claim(tile, P1, map);
    if (!claimed.ok) throw new Error(`fixture cannot claim ${tile.q},${tile.r}: ${claimed.reason}`);
  }
  state.musterCentre[P1] = { q: centre.q, r: centre.r };
  return state;
}

const SEVEN = [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 2, r: 0 }, { q: 0, r: 1 }, { q: 1, r: 1 }, { q: 2, r: 1 }, { q: 0, r: 2 }];

test('the increment is a whole number of units at both tick sizes, and the invariant holds in units', () => {
  // O-2: both sizes are reachable today, so the number every per-second rate reads is exercised at the size it exists for.
  assert.equal(secondsPerTick(), STEP_SECONDS, 'a step is one tick today, so a tick is a step of game time');
  assert.equal(secondsPerTick(TICKS_PER_STEP), STEP_SECONDS / TICKS_PER_STEP, 'at the dials tick a tick is 0.1 s');
  assert.equal(STEP_TICKS_NOW, 1);

  for (const stepTicks of [STEP_TICKS_NOW, TICKS_PER_STEP]) {
    for (let owned = 1; owned <= 4000; owned += 1) {
      const units = unitsPerTick(owned, stepTicks);
      assert.ok(Number.isInteger(units), `owned ${owned} at ${stepTicks} ticks a step gives ${units}, not a whole number`);
      // A1's per-second claim, stated where both sides are integers: this is `owned * secondsPerTick(t) * t` in units.
      assert.equal(units * stepTicks, owned * MUSTER_UNITS_PER_TILE_SECOND * STEP_SECONDS,
        `the invariant fails at owned ${owned}, ${stepTicks} ticks a step`);
    }
  }
  assert.equal(unitsPerTick(150), 150 * MUSTER_UNITS_PER_TILE_SECOND * STEP_SECONDS, '150 tiles add a step of tile-seconds a tick');
  assert.equal(unitsPerTick(150) / MUSTER_UNITS_PER_MAN, 15, 'which is 15 men a step at 150 tiles');
  assert.equal(MUSTER_UNITS_PER_MAN, TILE_SECONDS_PER_MAN * MUSTER_UNITS_PER_TILE_SECOND);
});

test('the engine counter after one tick is the increment, and after two it has raised a man and kept the remainder', () => {
  const map = board();
  const state = nationOn(map, SEVEN);
  advance({ state, commands: [], ticks: 1 });
  assert.equal(state.muster[P1], 2100, 'seven tiles add 2100 units a tick - the engine own counter, not the helper return');
  advance({ state, commands: [], ticks: 1 });
  assert.equal(state.muster[P1], 1200, 'two ticks reach a man at 3000 units and leave 1200 behind');
  const placed = SEVEN.reduce((sum, tile) => sum + menAt(state.units, P1, tile), 0);
  assert.equal(placed, 1, 'exactly one man was raised');
  assert.equal(menAt(state.units, P1, SEVEN[0]), 1, 'and he stands on the centre, which is nearest');
});

test('the remainder is carried, not floored: three men and 1500 units after five ticks, seven men and none after ten', () => {
  const map = board();
  const state = nationOn(map, SEVEN);
  advance({ state, commands: [], ticks: 5 });
  assert.equal(SEVEN.reduce((sum, tile) => sum + menAt(state.units, P1, tile), 0), 3, 'five ticks at 2100 a tick raise three men');
  assert.equal(state.muster[P1], 1500, 'and the fraction below a man is still in the counter');
  advance({ state, commands: [], ticks: 5 });
  assert.equal(SEVEN.reduce((sum, tile) => sum + menAt(state.units, P1, tile), 0), 7, 'ten ticks raise seven men, one a tile');
  assert.equal(state.muster[P1], 0, 'and nothing is left over');

  // The same arithmetic with the increment floored to whole men a tick raises none at either point: 2100 units is 0.7 of a
  // man, so a floored rate would still be at zero after ten ticks. That is what this fixture separates.
  const floored = Math.floor(unitsPerTick(SEVEN.length) / MUSTER_UNITS_PER_MAN);
  assert.equal(floored, 0, 'a rate floored to whole men a tick raises nothing at seven tiles');
});

test('A5: with every owned tile full the pool stops at one man worth and never more', () => {
  const map = board();
  const tiles = SEVEN.slice(0, 3);
  const state = nationOn(map, tiles);
  // Men of the raised kind: the fixture records them as the muster's, which is what the cap counts (2.3).
  for (const tile of tiles) {
    state.units.push({ playerId: P1, q: tile.q, r: tile.r, type: 'infantry', count: 1, points: 0 });
    state.musterRaised[P1][`${tile.q},${tile.r}`] = 1;
  }
  advance({ state, commands: [], ticks: 1 });
  assert.equal(state.muster[P1], 900, 'one tick on a full board banks the tick growth');
  advance({ state, commands: [], ticks: 49 });
  assert.equal(state.muster[P1], MUSTER_UNITS_PER_MAN, 'and fifty ticks later the counter is exactly one man worth');
  assert.equal(tiles.reduce((sum, tile) => sum + menAt(state.units, P1, tile), 0), 3, 'no man was raised on a full board');
});

test('A5: when a tile frees, the banked man goes out there and the count resumes from zero', () => {
  const map = board();
  const tiles = SEVEN.slice(0, 3);
  const state = nationOn(map, tiles);
  // Men of the raised kind: the fixture records them as the muster's, which is what the cap counts (2.3).
  for (const tile of tiles) {
    state.units.push({ playerId: P1, q: tile.q, r: tile.r, type: 'infantry', count: 1, points: 0 });
    state.musterRaised[P1][`${tile.q},${tile.r}`] = 1;
  }
  advance({ state, commands: [], ticks: 10 });
  assert.equal(state.muster[P1], MUSTER_UNITS_PER_MAN, 'the board is full and the pool holds one man');

  // A tile frees: the man standing on the far tile walks off it.
  const freed = tiles[2];
  state.units = state.units.filter((unit) => !(unit.q === freed.q && unit.r === freed.r));
  advance({ state, commands: [], ticks: 1 });
  assert.equal(menAt(state.units, P1, freed), 1, 'the banked man is placed on the tile that freed');
  assert.equal(state.muster[P1], 0, 'and the count resumes from zero');
  advance({ state, commands: [], ticks: 1 });
  assert.equal(menAt(state.units, P1, freed), 1, 'the tick after raises no second man on that tile');
  assert.equal(state.muster[P1], 900, 'and the pool starts again from the tick own growth');
});
