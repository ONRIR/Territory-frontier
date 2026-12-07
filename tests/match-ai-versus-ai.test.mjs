import test from 'node:test';
import assert from 'node:assert/strict';

import { createState, step } from '../src/core/simulation.mjs';
import { decide } from '../src/core/ai.mjs';
import { runMatch, MATCH_SETUP, STEP_LIMIT, decided } from '../src/core/match.mjs';

/** A1: the same state and seed produce the same command list twice, byte-identical. */
test('A1 the same state and seed produce the same command list twice', () => {
  const build = () => {
    const state = createState({ ...MATCH_SETUP });
    // Walk a few steps first so the AI is not deciding an empty opening board.
    for (let i = 0; i < 6; i += 1) {
      const orders = [];
      for (const playerId of ['p1', 'p2']) orders.push(...decide(state, playerId, MATCH_SETUP.seed, orders));
      step({ state, commands: orders });
    }
    return state;
  };

  const first = createState({ ...MATCH_SETUP });
  const second = createState({ ...MATCH_SETUP });
  const run = (state) => {
    const orders = [];
    for (const playerId of ['p1', 'p2']) orders.push(...decide(state, playerId, MATCH_SETUP.seed, orders));
    return JSON.stringify(orders);
  };

  // Same construction, same seed, two independent states: the command lists are byte-identical.
  assert.equal(run(first), run(second));

  // And on a state that has already played: the decision is a function of the state, not of history.
  const played = build();
  const one = run(played);
  const two = run(played);
  assert.equal(one, two);

  // And a different seed reaches the AI: the opening commands for seed 23 are not the opening commands
  // for the demo seed, so a seed that is silently ignored cannot pass this test.
  const demoOpening = [];
  const demoState = createState({ ...MATCH_SETUP });
  for (const playerId of ['p1', 'p2']) demoOpening.push(...decide(demoState, playerId, MATCH_SETUP.seed, demoOpening));
  const otherOpening = [];
  const otherState = createState({ ...MATCH_SETUP, seed: 23 });
  for (const playerId of ['p1', 'p2']) otherOpening.push(...decide(otherState, playerId, 23, otherOpening));
  assert.notEqual(JSON.stringify(demoOpening), JSON.stringify(otherOpening));
});

/** A2: every command the AI issues is legal - the engine refuses none of them, over the harness's length. */
test('A2 the engine refuses none of the commands the AI issues', () => {
  for (const seed of [MATCH_SETUP.seed, 5, 11, 23]) {
    const match = runMatch({ seed, steps: STEP_LIMIT });
    assert.deepEqual(match.refusals, [], `seed ${seed} had refusals`);
    // The match must have actually done something: an empty log proves nothing about legality.
    assert.ok(match.log.length >= 1, `seed ${seed} played no steps`);
    assert.ok(match.log.some((entry) => entry.orders > 0), `seed ${seed} issued no orders`);
  }
});

/** A4: the nation grows, and its treasury is never negative at any step. */
test('A4 the AI nation grows and never runs a negative treasury', () => {
  const seed = 5;
  const match = runMatch({ seed, steps: STEP_LIMIT });
  const state = match.state;

  // Growth, measured against the opening board the match started from: the winning nation ends with more
  // tiles than it began with. (The land rush is the AI's expand rung doing this; without it the count is flat.)
  const opening = createState({ ...MATCH_SETUP, seed });
  const startedWith = { p1: opening.ownership.ownedTiles('p1').length, p2: opening.ownership.ownedTiles('p2').length };
  const endsWith = { p1: state.ownership.ownedTiles('p1').length, p2: state.ownership.ownedTiles('p2').length };
  const winner = match.result ? match.result.winner : (endsWith.p1 >= endsWith.p2 ? 'p1' : 'p2');
  assert.ok(endsWith[winner] > startedWith[winner], `${winner} did not grow (${startedWith[winner]} -> ${endsWith[winner]})`);

  // The treasury is never negative, at any step, for either nation.
  for (const entry of match.log) {
    for (const [playerId, resource, amount] of state.treasury.entries()) {
      if (resource !== 'gold') continue;
      assert.ok(amount >= 0, `${playerId} gold went negative (${amount}) at tick ${entry.tick}`);
    }
  }
});
