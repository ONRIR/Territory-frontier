/**
 * T-021 stage 1 - the clock, and `advance` under the step (2.1, D-012).
 *
 * Stage 1's claim is that it is provably behaviour-identical: the tick still moves by exactly one a
 * step, a nation still settles exactly once a step, and the whole suite is unchanged. These tests are
 * that claim stated directly, plus the one new shape a command has - `at`, the tick it was issued on.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { createState, advance, step } from '../../src/core/simulation.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { createTreasury } from '../../src/core/economy.mjs';
import { createBuildings } from '../../src/core/buildings.mjs';
import { countAt } from '../../src/core/army.mjs';
import { key, neighborsOnGrid } from '../../src/core/hex.mjs';
import { tilesInOrder } from '../../src/core/map.mjs';
import {
  TICK_SECONDS,
  STEP_SECONDS,
  ticksFor,
  secondsFor,
  isStepBoundary,
  stepOf,
} from '../../src/core/clock.mjs';
import { TICKS_PER_SECOND, TICKS_PER_STEP } from '../../src/core/dials.mjs';
import { MATCH_SETUP } from '../../src/core/match.mjs';
import { validateCommand } from '../../src/core/commands.mjs';

const SETUP = { ...MATCH_SETUP, budget: 4000 };
const P1 = 'p1';

function fresh() {
  return createState(SETUP);
}

/** A flat board of plains, and a state on it: the fixture shape T-018's own tests use. */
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

/** The first tile in map order that is neither in `avoid` nor touching anything in it. */
function farFrom(map, avoid) {
  const touching = new Set();
  for (const tile of avoid) {
    for (const n of neighborsOnGrid(tile.q, tile.r, map.width, map.height)) touching.add(key(n.q, n.r));
  }
  const taken = new Set(avoid.map((tile) => key(tile.q, tile.r)));
  return tilesInOrder(map).find((tile) => {
    const k = key(tile.q, tile.r);
    return !taken.has(k) && !touching.has(k);
  });
}

test('a step still advances the tick by exactly one (T-011 A1)', () => {
  const state = fresh();
  const before = state.tick;
  const stepped = step({ state, commands: [] });
  assert.equal(stepped.tick, before + 1, 'the tick advances by exactly one');
  assert.equal(state.tick, before + 1, 'and it advances the state it was given');
  assert.equal(stepped.windowsClosed, 0, 'one tick does not close a settlement window');
});

test('a nation still settles exactly once a step, and the second end-step is refused (D-003)', () => {
  const state = fresh();
  // The fixture has to have a movement to assert on (O-7): one owned tile with no army settles a net of gold 0, and
  // an assertion of 0 === 0 passes with the settlement gutted. Two men give the step a bill to pay, so the net is not
  // zero, and the line below fails loudly if this fixture ever drifts back to a degenerate one.
  const start = state.ownership.ownedTiles(P1)[0];
  const raised = step({ state, commands: [{ type: 'recruit', playerId: P1, tile: start, unit: 'infantry', count: 2 }] });
  assert.equal(raised.outcomes[0].ok, true, 'the fixture raises two men, so the settlement has a bill');
  const balance = state.ledger.balanceOf(P1);
  const { outcomes } = step({ state, commands: [{ type: 'end-step', playerId: P1 }, { type: 'end-step', playerId: P1 }] });
  assert.equal(outcomes.length, 2);
  assert.equal(outcomes[0].ok, true, 'the first settlement applies');
  assert.equal(outcomes[1].ok, false, 'the second is refused');
  assert.match(outcomes[1].reason, /has already settled this step/);
  assert.notEqual(outcomes[0].income.gold, 0, 'a fixture whose net is zero would make the next line vacuous');
  // `income` is already the net of the yield and both upkeeps (T-015: the upkeep is charged once, inside it),
  // so the ledger moves by `income.gold` and by nothing else.
  assert.equal(state.ledger.balanceOf(P1) - balance, outcomes[0].income.gold, "the ledger moves by the step's net, once");
});

test('the attrition runs once a step, not once a tick (O-6)', () => {
  const map = board();
  const state = stateOn(map);
  const home = map.tiles.get('0,0');
  const far = farFrom(map, [home]);
  state.ownership.claim(home, 'p1', map);
  state.ownership.setStart('p1', home, map);
  state.ownership.claim(far, 'p1', map);
  // The record is placed directly rather than recruited: a recruit into a pocket is refused by T-018's other rule,
  // and the question here is the attrition's call site, not how the men arrived.
  state.units.push({ playerId: 'p1', q: far.q, r: far.r, type: 'infantry', count: 20, points: 0 });
  assert.equal(countAt(state.units, 'p1', far, 'infantry'), 20);

  const oneStep = advance({ state, commands: [], ticks: TICKS_PER_STEP });
  assert.equal(oneStep.attrition.length, 1, 'one step is one attrition entry, whatever number of ticks it took');
  assert.equal(countAt(state.units, 'p1', far, 'infantry'), 19, 'and one man, not one a tick');

  const nextStep = advance({ state, commands: [], ticks: 1 });
  assert.equal(nextStep.attrition.length, 1, 'a second call is a second step');
  assert.equal(countAt(state.units, 'p1', far, 'infantry'), 18);
});

test("advance over a step's window closes exactly one settlement window and changes nothing else", () => {
  const state = fresh();
  const before = state.tick;
  const balance = state.ledger.balanceOf(P1);
  const advanced = advance({ state, commands: [], ticks: TICKS_PER_STEP });
  assert.equal(advanced.tick, before + TICKS_PER_STEP, 'the tick advanced by the ticks asked for');
  assert.equal(advanced.windowsClosed, 1, 'one step of ticks closes one window');
  assert.equal(advanced.outcomes.length, 0, 'no commands, no outcomes');
  assert.equal(state.ledger.balanceOf(P1), balance, 'no settlement was performed by the clock alone');
});

test('a command is applied on the tick it names, and not before', () => {
  const state = fresh();
  const start = state.tick;
  const advanced = advance({ state, commands: [{ type: 'end-step', playerId: P1, at: start + 1 }], ticks: 2 });
  assert.equal(advanced.outcomes.length, 1, 'the command produced one outcome');
  assert.equal(advanced.outcomes[0].ok, true);
  assert.equal(advanced.pending, 0);
});

test('a command naming an earlier tick is refused, and the tick still advances', () => {
  const state = fresh();
  state.tick = 5;
  const refused = validateCommand({ type: 'end-step', playerId: P1, at: 3 }, { players: [P1], tick: 5 });
  assert.equal(refused.ok, false);
  assert.match(refused.reason, /issued at tick 3 and the match is at tick 5/);
  const advanced = advance({ state, commands: [{ type: 'end-step', playerId: P1, at: 3 }], ticks: 1 });
  assert.equal(advanced.outcomes.length, 1);
  assert.equal(advanced.outcomes[0].ok, false, 'the engine refuses it too, rather than applying it late');
  assert.equal(advanced.tick, 6, 'the tick advances whatever happened');
});

test('a command for a tick this call does not reach is left pending, not applied', () => {
  const state = fresh();
  const balance = state.ledger.balanceOf(P1);
  const advanced = advance({ state, commands: [{ type: 'end-step', playerId: P1, at: state.tick + 5 }], ticks: 1 });
  assert.equal(advanced.pending, 1);
  assert.equal(advanced.outcomes.length, 0, 'nothing was applied');
  assert.equal(state.ledger.balanceOf(P1), balance);
});

test('a malformed `at` is a shape error, not a late command', () => {
  const checked = validateCommand({ type: 'end-step', playerId: P1, at: 'now' }, { players: [P1], tick: 0 });
  assert.equal(checked.ok, false);
  assert.match(checked.reason, /^malformed: `at` is the tick/);
});

test("the clock's arithmetic is the dials' own", () => {
  assert.equal(TICK_SECONDS, 1 / TICKS_PER_SECOND);
  assert.equal(STEP_SECONDS, 30);
  assert.equal(ticksFor(30), TICKS_PER_STEP);
  assert.equal(secondsFor(TICKS_PER_STEP), 30);
  assert.equal(isStepBoundary(0), false, 'tick 0 starts the first window; it does not close one');
  assert.equal(isStepBoundary(TICKS_PER_STEP), true);
  assert.equal(isStepBoundary(TICKS_PER_STEP * 2), true);
  assert.equal(stepOf(TICKS_PER_STEP), 1);
});
