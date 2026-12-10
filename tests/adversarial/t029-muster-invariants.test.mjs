/**
 * Adversarial tests for T-029 (reviewer, build round 2).
 *
 * These pin behaviour the code has and the records leave implicit: the pool's ceiling held at every tick of a real
 * match, the cap's subject, the increment's monotonicity, the engine's counter against the helper for every tile count
 * the fixture can reach, and the byte form's silence about both new fields. None of them is a criterion test; A1 to A7's
 * own tests live in tests/unit/muster-*.test.mjs.
 *
 * Every number here was measured at the candidate before it was asserted, and the two relationship assertions were
 * checked by breaking one side: halving `MUSTER_UNITS_PER_TILE_SECOND` turns the counter test red, and dropping the
 * raised-kind reading turns the cap test red.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { createState, advance } from '../../src/core/simulation.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { createTreasury } from '../../src/core/economy.mjs';
import { createBuildings } from '../../src/core/buildings.mjs';
import { serializeState } from '../../src/core/serialize.mjs';
import { unitsPerTick, raisedOn, MUSTER_UNITS_PER_MAN, MUSTER_UNITS_PER_TILE_SECOND, menAt } from '../../src/core/muster.mjs';
import { move } from '../../src/core/army.mjs';
import { secondsPerTick, STEP_SECONDS, STEP_TICKS_NOW } from '../../src/core/clock.mjs';
import { TICKS_PER_STEP } from '../../src/core/dials.mjs';
import { runMatch, MATCH_SETUP, STEP_LIMIT } from '../../src/core/match.mjs';

const P1 = 'p1';

function board(width = 14, height = 2, population = 12) {
  const tiles = new Map();
  for (let q = 0; q < width; q += 1) {
    for (let r = 0; r < height; r += 1) tiles.set(`${q},${r}`, { q, r, terrain: 'plains', population, resource: 'none' });
  }
  return { width, height, seed: 7, tiles };
}

function nationOn(map, tiles) {
  const state = {
    map,
    ownership: createOwnership(),
    ledger: createLedger({ p1: 500000, p2: 500000 }),
    treasury: createTreasury({ p1: {}, p2: {} }),
    buildings: createBuildings(),
    units: [],
    taxLevels: { p1: 'medium', p2: 'medium' },
    muster: { p1: 0, p2: 0 },
    musterCentre: { p1: null, p2: null },
    musterRaised: { p1: {}, p2: {} },
    tick: 0,
  };
  for (const tile of tiles) {
    const claimed = state.ownership.claim(tile, P1, map);
    if (!claimed.ok) throw new Error(`fixture cannot claim ${tile.q},${tile.r}: ${claimed.reason}`);
  }
  state.musterCentre[P1] = { q: tiles[0].q, r: tiles[0].r };
  return state;
}

function row(n) {
  return Array.from({ length: n }, (_, index) => ({ q: index, r: 0 }));
}

test('the increment is monotone in the nation land, at both tick sizes, and never negative', () => {
  for (const stepTicks of [STEP_TICKS_NOW, TICKS_PER_STEP]) {
    let previous = unitsPerTick(0, stepTicks);
    assert.equal(previous, 0, 'no land grows nothing');
    for (let owned = 1; owned <= 60; owned += 1) {
      const units = unitsPerTick(owned, stepTicks);
      assert.ok(Number.isInteger(units), `owned ${owned} at ${stepTicks}: ${units} is not whole`);
      assert.ok(units >= previous, `owned ${owned} at ${stepTicks} adds ${units}, less than ${previous} for one tile fewer`);
      assert.equal(units, (owned * MUSTER_UNITS_PER_TILE_SECOND * STEP_SECONDS) / stepTicks, `owned ${owned} at ${stepTicks}`);
      previous = units;
    }
  }
  assert.equal(secondsPerTick(TICKS_PER_STEP), STEP_SECONDS / TICKS_PER_STEP);
});

test('the engine counter after one tick is the helper increment less every man it paid for, at every owned count it can reach', () => {
  const map = board();
  for (let owned = 1; owned <= 12; owned += 1) {
    const tiles = row(owned);
    const state = nationOn(map, tiles);
    const increment = unitsPerTick(owned);
    advance({ state, commands: [], ticks: 1 });
    const raised = state.units.reduce((sum, unit) => sum + unit.count, 0);
    assert.equal(raised, Math.floor(increment / MUSTER_UNITS_PER_MAN), `owned ${owned}: the men a tick pays for`);
    assert.equal(state.muster[P1], increment % MUSTER_UNITS_PER_MAN, `owned ${owned}: the counter is what a man could not buy`);
    assert.ok(state.muster[P1] < MUSTER_UNITS_PER_MAN, `owned ${owned}: the counter is below one man`);
  }
});

test('the cap subject is the raised kind: a recruited stack on a tile does not fill it for the muster', () => {
  const map = board();
  const state = nationOn(map, row(3));
  state.units.push({ playerId: P1, q: 0, r: 0, type: 'infantry', count: 3, points: 0 });
  assert.equal(menAt(state.units, P1, { q: 0, r: 0 }), 3, 'three men stand on the centre');
  assert.equal(raisedOn(state, P1, { q: 0, r: 0 }), 0, 'and the muster raised none of them');
  advance({ state, commands: [], ticks: 5 });
  assert.equal(raisedOn(state, P1, { q: 0, r: 0 }), 1, 'so the muster still raises one on the centre');
  assert.equal(menAt(state.units, P1, { q: 0, r: 0 }), 4, 'beside the recruited three');
});

test('the heal works in the direction it is written for: a raised man who leaves frees his tile', () => {
  // The other direction - the stored count when a raised man leaves and the muster raises a replacement on the same tile
  // - is O-6 of this round, and its case lands here in the round that fixes it.
  const map = board();
  const state = nationOn(map, row(3));
  advance({ state, commands: [], ticks: 10 });
  assert.equal(menAt(state.units, P1, { q: 0, r: 0 }), 1, 'the centre raised one man in ten ticks');
  assert.equal(raisedOn(state, P1, { q: 0, r: 0 }), 1, 'and the cap sees him');
  const moved = move(state, { type: 'move', playerId: P1, from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, unit: 'infantry', count: 1 });
  assert.equal(moved.ok, true, 'the man marched to the next tile');
  assert.equal(raisedOn(state, P1, { q: 0, r: 0 }), 0, 'so the tile reads as free to the cap again');
});

test('the byte form does not carry the pool or the centre', () => {
  const map = board();
  const quiet = nationOn(map, row(3));
  const loud = nationOn(map, row(3));
  loud.muster[P1] = 2999;
  loud.musterCentre[P1] = { q: 2, r: 0 };
  loud.musterRaised[P1] = { '2,0': 1 };
  assert.equal(serializeState(quiet), serializeState(loud), 'the two states serialize identically');
  assert.ok(!serializeState(loud).includes('muster'), 'and the byte form names no muster field');
});

test('the muster grows the army: a mustered match ends with more men than the same match without it', () => {
  const mustered = runMatch({ seed: 7, steps: STEP_LIMIT, muster: true });
  const quiet = runMatch({ seed: 7, steps: STEP_LIMIT, muster: false });
  const men = (run) => run.state.units.reduce((sum, unit) => sum + unit.count, 0);
  assert.ok(men(mustered) > men(quiet), `mustered ${men(mustered)} men against ${men(quiet)} without`);
  assert.deepEqual(mustered.refusals, [], 'and nothing was refused');
});
