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
  const balance = state.ledger.balanceOf(P1);
  const { outcomes } = step({ state, commands: [{ type: 'end-step', playerId: P1 }, { type: 'end-step', playerId: P1 }] });
  assert.equal(outcomes.length, 2);
  assert.equal(outcomes[0].ok, true, 'the first settlement applies');
  assert.equal(outcomes[1].ok, false, 'the second is refused');
  assert.match(outcomes[1].reason, /has already settled this step/);
  // `income` is already the net of the yield and both upkeeps (T-015: the upkeep is charged once, inside it),
  // so the ledger moves by `income.gold` and by nothing else.
  assert.equal(state.ledger.balanceOf(P1) - balance, outcomes[0].income.gold, "the ledger moves by the step's net, once");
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
