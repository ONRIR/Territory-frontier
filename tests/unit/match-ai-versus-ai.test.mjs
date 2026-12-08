import test from 'node:test';
import assert from 'node:assert/strict';

import { createState, step } from '../../src/core/simulation.mjs';
import { decide } from '../../src/core/ai.mjs';
import { runMatch, reportMatches, MATCH_SETUP, STEP_LIMIT } from '../../src/core/match.mjs';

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
  const winner = match.result && match.result.winner ? match.result.winner : (endsWith.p1 >= endsWith.p2 ? 'p1' : 'p2');
  assert.ok(endsWith[winner] > startedWith[winner], `${winner} did not grow (${startedWith[winner]} -> ${endsWith[winner]})`);

  // The treasury is never negative at any step: the ledger balance recorded with each step, not the final
  // state read once per step. Gold lives on the ledger, not in the treasury - filtering the treasury for a
  // 'gold' resource matched nothing and made this clause vacuous for a whole task (T-013 O-8, corrected).
  for (const entry of match.log) {
    assert.equal(Object.keys(entry.gold).length, 2, `tick ${entry.tick} recorded ${Object.keys(entry.gold).length} balances, not 2 - an empty map must never pass this`);
    for (const [playerId, amount] of Object.entries(entry.gold)) {
      assert.ok(amount >= 0, `${playerId} gold went negative (${amount}) at tick ${entry.tick}`);
    }
  }
});

/**
 * A3, as the operator re-baselined it at A-020 on 2026-12-07 (D-008's second addendum): every measured seed
 * reaches an ending inside its step limit - a decision or a draw, both legitimate endings - at least three of
 * the four decide (T-018 put the bar back up from two), and the drawn seeds are named in the record as the
 * churn cases rather than dropped.
 *
 * Each seed builds its own map as well as its own tie-breaks (`createState` takes the seed), so these are
 * four different boards and not four runs on the demo map: seed 23's board carries 404 land tiles, the demo
 * map carries 400, and the demo map's own seed is 7 - the row that churns (O-9).
 */
test('A3 every measured seed ends inside the step limit, at least two decide, and the drawn set is the record\'s', () => {
  const rows = reportMatches([7, 5, 11, 23], STEP_LIMIT);
  for (const row of rows) console.log(`seed ${row.seed}: ${row.outcome}, step ${row.step}, ${row.reason}, tiles ${row.tiles.p1}/${row.tiles.p2}, refusals ${row.refusals}`);

  assert.equal(rows.length, 4, 'the harness must report every measured seed');
  for (const row of rows) {
    assert.equal(row.refusals, 0, `seed ${row.seed} had refusals`);
    assert.ok(row.step <= STEP_LIMIT, `seed ${row.seed} reported step ${row.step} past the limit`);
    assert.ok(['decided', 'draw'].includes(row.outcome), `seed ${row.seed} reported ${row.outcome}`);
  }

  const decided = rows.filter((row) => row.outcome === 'decided');
  assert.ok(decided.length >= 3, `only ${decided.length} of 4 seeds decided`);
  for (const row of decided) {
    assert.ok(['map control', 'surrender'].includes(row.reason), `seed ${row.seed} decided for ${row.reason}`);
  }

  // T-018 moved the drawn set: seed 11 used to draw (A-020's record, the board the upkeep fix let its nation
  // survive on) and now decides at step 31 by map control, because a nation with no path home cannot sit on a
  // drawn board for ever. Seed 7, the demo map, still draws at the limit - the churn the rule shrinks without
  // removing, which is why the bar is three of four and not four of four. The numbers are
  // evidence/t018-harness-four-seeds.after.out.txt, and a future change that moves them again is meant to fail
  // here so the record gets rewritten rather than drifting.
  const drawn = rows.filter((row) => row.outcome === 'draw');
  assert.deepEqual(drawn.map((row) => row.seed), [7], `the seeds that ended drawn were ${JSON.stringify(drawn.map((r) => r.seed))}`);
  for (const row of drawn) {
    assert.equal(row.reason, 'draw at the step limit', `seed ${row.seed}'s draw does not carry its reason`);
    assert.equal(row.winner, null, `seed ${row.seed}'s draw names a winner`);
  }
});

/** A3's second half: the same seed twice gives a byte-identical final state, a different seed a different match. */
test('A3 the same seed reproduces the final state and a different seed does not', () => {
  const once = runMatch({ seed: 5, steps: STEP_LIMIT });
  const twice = runMatch({ seed: 5, steps: STEP_LIMIT });
  assert.equal(JSON.stringify(once.state.ownership.entries()), JSON.stringify(twice.state.ownership.entries()));
  assert.equal(JSON.stringify(once.result), JSON.stringify(twice.result));

  const other = runMatch({ seed: 23, steps: STEP_LIMIT });
  assert.notEqual(JSON.stringify(other.state.ownership.entries()), JSON.stringify(once.state.ownership.entries()));
});
