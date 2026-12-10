/**
 * T-029 - A6, and the proof behind "derived from (seed, log)".
 *
 * A6 is the whole match, not a final-gold check: the net per step and per second at a fixed seed with the muster and
 * without it, with the treasury never negative at any step.
 *
 * The second test is the claim the byte form does not carry. The pool and the centre are not in `serializeState` this
 * round, so the replay guarantee is proved here instead of assumed: the same match is played twice from its seed, the
 * second time from the first run's own command log, and the counter and the centre are compared at every step - reported
 * separately, because a centre that diverges is about the log and a counter that diverges is about the rate.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { createState, advance } from '../../src/core/simulation.mjs';
import { decide } from '../../src/core/ai.mjs';
import { MATCH_SETUP, STEP_LIMIT, decided, runMatch } from '../../src/core/match.mjs';
import { STEP_SECONDS } from '../../src/core/clock.mjs';

const SEED = MATCH_SETUP.seed;

function snapshot(state, players) {
  return {
    muster: Object.fromEntries(players.map((playerId) => [playerId, state.muster[playerId] ?? 0])),
    centre: Object.fromEntries(players.map((playerId) => [
      playerId,
      state.musterCentre[playerId] ? { q: state.musterCentre[playerId].q, r: state.musterCentre[playerId].r } : null,
    ])),
    raised: Object.fromEntries(players.map((playerId) => [playerId, { ...(state.musterRaised[playerId] ?? {}) }])),
  };
}

/** A whole match one step at a time, keeping each step's orders and what the pool and the centre were after it. */
function play({ seed = SEED, steps = STEP_LIMIT, muster = true } = {}) {
  const state = createState({ ...MATCH_SETUP, seed });
  const players = Object.keys(state.taxLevels);
  const log = [];
  const counters = [];
  const gold = [];
  for (let round = 0; round < steps; round += 1) {
    const orders = [];
    // The match sends the muster (D-003 as narrowed); `decide` does not, so the run without it simply sends none.
    if (muster) {
      for (const playerId of players) {
        const home = state.ownership.startOf(playerId);
        if (home && state.ownership.ownerOf(home) === playerId) orders.push({ type: 'muster', playerId, tile: { q: home.q, r: home.r } });
      }
    }
    for (const playerId of players) orders.push(...decide(state, playerId, seed, orders));
    advance({ state, commands: orders, ticks: 1 });
    log.push(orders.map((order) => ({ ...order })));
    counters.push(snapshot(state, players));
    gold.push(Object.fromEntries(players.map((playerId) => [playerId, state.ledger.balanceOf(playerId)])));
    if (decided(state)) break;
  }
  return { state, players, log, counters, gold, steps: log.length };
}

test('the pool and the centre are derived from (seed, log): a replay reproduces them at every step', () => {
  const live = play();
  assert.ok(live.steps > 0, 'the match played no steps');
  const raised = live.state.units.reduce((sum, unit) => sum + unit.count, 0);
  assert.ok(raised > 0, 'the match raised nobody, so there is no pool to reproduce');

  const state = createState({ ...MATCH_SETUP, seed: SEED });
  const players = Object.keys(state.taxLevels);
  for (let step = 0; step < live.log.length; step += 1) {
    advance({ state, commands: live.log[step], ticks: 1 });
    const now = snapshot(state, players);
    const counterDiverged = JSON.stringify(now.muster) !== JSON.stringify(live.counters[step].muster)
      || JSON.stringify(now.raised) !== JSON.stringify(live.counters[step].raised);
    const centreDiverged = JSON.stringify(now.centre) !== JSON.stringify(live.counters[step].centre);
    assert.equal(counterDiverged, false, `the counter diverged from the live run at step ${step + 1}`);
    assert.equal(centreDiverged, false, `the centre diverged from the live run at step ${step + 1}`);
  }
  assert.deepEqual(snapshot(state, players), live.counters.at(-1), 'and the two runs end in the same pool and centre');
});

test('A6: the whole match with the muster and without it, and the treasury never negative at any step', () => {
  const withMuster = play();
  const before = play({ muster: false });

  for (const [label, run] of [['with the muster', withMuster], ['without it', before]]) {
    for (const [index, gold] of run.gold.entries()) {
      for (const playerId of run.players) {
        assert.ok(gold[playerId] >= 0, `${label}: ${playerId} held ${gold[playerId]} gold after step ${index + 1}`);
      }
    }
  }

  const figures = (run) => {
    const net = Object.fromEntries(run.players.map((playerId) => [playerId, run.gold.at(-1)[playerId] - MATCH_SETUP.budget]));
    const perStep = Object.fromEntries(run.players.map((playerId) => [playerId, net[playerId] / run.steps]));
    const perSecond = Object.fromEntries(run.players.map((playerId) => [playerId, perStep[playerId] / STEP_SECONDS]));
    return { steps: run.steps, net, perStep, perSecond, men: run.state.units.reduce((sum, unit) => sum + unit.count, 0) };
  };
  const after = figures(withMuster);
  const was = figures(before);

  // The figures themselves are the evidence file's; what the test holds is that they exist, that they are numbers, and
  // that the muster is the difference between the two runs.
  console.log(`A6 seed ${SEED} with the muster   ${JSON.stringify(after)}`);
  console.log(`A6 seed ${SEED} without the muster ${JSON.stringify(was)}`);
  for (const playerId of withMuster.players) {
    assert.ok(Number.isFinite(after.perStep[playerId]), `${playerId}'s net per step is not a number`);
    assert.ok(Number.isFinite(after.perSecond[playerId]), `${playerId}'s net per second is not a number`);
  }
  // What the comparison holds is that the muster changed the match and that neither run ever ran a treasury negative; which
  // way it moved the figures is the evidence file's to report, not something the test should assume. At seed 7 the muster
  // costs the nation more than the AI's own recruiting does (the same gold, chosen worse), and the figures say so.
  assert.notDeepEqual(after, was, 'the muster changed nothing in the match, so there is no comparison to report');
});

test('A6 the match sends the muster and `decide` does not, so the AI\'s decisions are unchanged', () => {
  // D-003 as narrowed: the order comes from the harness, and `decide` never emits one. Both halves are asserted, because
  // either one alone would let the other side drift back.
  const quiet = runMatch({ seed: 7, steps: 3 });
  const mustered = runMatch({ seed: 7, steps: 3, muster: true });

  assert.equal(quiet.state.musterCentre.p1, null, 'a match that was not asked to muster sets no point');
  assert.equal(quiet.state.musterCentre.p2, null, 'a match that was not asked to muster sets no point');
  assert.deepEqual(quiet.refusals, [], 'and nothing was refused for the want of one');

  for (const playerId of ['p1', 'p2']) {
    const home = mustered.state.ownership.startOf(playerId);
    assert.ok(home, `${playerId} starts somewhere`);
    assert.deepEqual(mustered.state.musterCentre[playerId], { q: home.q, r: home.r }, `${playerId}'s point is its start tile`);
  }

  // `decide` itself emits no muster order, at any seed: that is what keeps T-028's golden byte-identical.
  const state = createState({ ...MATCH_SETUP });
  for (const seed of [7, 5, 11]) {
    const orders = [];
    for (const playerId of Object.keys(state.taxLevels)) orders.push(...decide(state, playerId, seed, orders));
    assert.equal(orders.filter((order) => order.type === 'muster').length, 0, `seed ${seed}: decide sends no muster`);
  }
});
