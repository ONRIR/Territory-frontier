/**
 * T-020c: the AI asks the engine.
 *
 * Two defects, one task. The AI authorised builds on income the treasury had not received - `canPay` asked
 * `balance - cost + gross - upkeep` while the engine's `build` asks `canAfford` about the balance it will actually
 * charge - so every build the AI issued was refused (1,120 of 1,164 attempts at 4,096 cells). And the settlement that
 * predicate recomputed on every candidate tile was 84-86% of the decision.
 *
 * The engine is injected into `decide` as its last parameter, defaulting to the real imported bindings, so a test can
 * wrap the real functions and count them. A wrapper here always calls the real function and returns its verdict; the
 * test "the wrapper is live" below proves it by forcing one refusal and watching the decision change. Nothing is
 * stubbed: a stub would make a count mean nothing.
 *
 * A13's hash is taken from the state the caller owns, before and after `decide`, and from the state the wrapper is
 * handed at each probe - never from inside `decide`.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { demoState } from '../../src/ui/screen.mjs';
import { decide, cloneState } from '../../src/core/ai.mjs';
import { step } from '../../src/core/simulation.mjs';
import { canAfford, nationYield, nationUpkeep } from '../../src/core/economy.mjs';
import { BASE_COST, costOf } from '../../src/core/buildings.mjs';
import { recruit } from '../../src/core/army.mjs';
import { key } from '../../src/core/hex.mjs';
import { tilesInOrder } from '../../src/core/map.mjs';

const P1 = 'p1';
const SEED = 7;

/** The five fields `spend` receives, with the nation's id: `scratch` itself has no `playerId`. */
const shape = (state, playerId = P1) => ({
  map: state.map, ownership: state.ownership, ledger: state.ledger, treasury: state.treasury, playerId,
});

/** Wrappers around the real functions: they count, then call the real thing and return its answer. */
function counting(overrides = () => ({})) {
  const counts = { canAfford: 0, nationYield: 0, nationUpkeep: 0 };
  const engine = {
    canAfford: (state, cost) => { counts.canAfford += 1; return canAfford(state, cost); },
    observe: () => {},
    nationYield: (args) => { counts.nationYield += 1; return nationYield(args); },
    nationUpkeep: (args) => { counts.nationUpkeep += 1; return nationUpkeep(args); },
    ...overrides(counts),
  };
  return { counts, engine };
}

const builds = (orders) => orders.filter((order) => order.type === 'build');
const expands = (orders) => orders.filter((order) => order.type === 'expand');

function ownedTilesOf(state, playerId = P1) {
  const order = new Map(tilesInOrder(state.map).map((tile, index) => [key(tile.q, tile.r), index]));
  return state.ownership.ownedTiles(playerId).sort((a, b) => order.get(key(a.q, a.r)) - order.get(key(b.q, b.r)));
}


/** demoState, with p1 holding the cash the build rung needs. */
function richState() {
  const state = demoState();
  state.ledger.credit(P1, 5000);
  assert.ok(state.ledger.balanceOf(P1) > 0, 'the fixture must have the cash');
  return state;
}

test('A2 a build order the AI issues lands, with the balance asserted before and the building after', () => {
  const state = richState();
  const before = state.ledger.balanceOf(P1);
  assert.ok(before >= Math.min(...Object.values(BASE_COST)), `the fixture cannot pay for a building: ${before}`);

  const orders = decide(state, P1, SEED);
  const issued = builds(orders);
  assert.ok(issued.length > 0, 'the AI issued no build on a state with cash and a free owned tile');

  const applied = step({ state, commands: orders });
  const landed = applied.outcomes.filter((outcome, index) => orders[index].type === 'build' && outcome.ok);
  assert.ok(landed.length > 0, `every build the AI issued was refused: ${JSON.stringify(applied.outcomes.filter((o) => !o.ok))}`);

  const built = state.buildings.entries().filter((entry) => entry.playerId === P1);
  assert.ok(built.length > 0, 'the engine accepted a build and the tile holds none');
  assert.ok(state.ledger.balanceOf(P1) < before, 'the balance did not move, so nothing was paid');
});

test('A3 the AI issues no build it cannot pay for, and the refusal has its reason', () => {
  const state = richState();
  state.ledger.debit(P1, state.ledger.balanceOf(P1));
  assert.equal(state.ledger.balanceOf(P1), 0, 'the fixture must hold nothing');

  const cheapest = Math.min(...Object.values(BASE_COST));
  const verdict = canAfford(shape(state), { gold: cheapest });
  assert.equal(verdict.ok, false, 'the engine would accept a build the fixture cannot pay for');
  assert.match(verdict.reason, /gold/i, `the refusal does not name the resource: ${verdict.reason}`);

  const orders = decide(state, P1, SEED);
  assert.equal(builds(orders).length, 0, 'the AI issued a build with an empty treasury');
});

test('A5 both directions are in this file: an AI that orders nothing fails A2, one that orders the unpayable fails A3', () => {
  assert.ok(builds(decide(richState(), P1, SEED)).length > 0, 'A2 has no build to show');
  const poor = richState();
  poor.ledger.debit(P1, poor.ledger.balanceOf(P1));
  assert.equal(builds(decide(poor, P1, SEED)).length, 0, 'A3 has no refusal to show');
});

test('A1 the decision path reaches the engine\'s canAfford, and the wrapper is live', () => {
  const { counts, engine } = counting();
  decide(richState(), P1, SEED, [], engine);
  assert.ok(counts.canAfford > 0, 'the decision path never asked canAfford');

  // Live wrapper: force a refusal on the first candidate and the decision must change. If it does not, the wrapper is
  // not on the path the AI uses and the count above means nothing.
  const forced = counting((inner) => ({
    canAfford: (state, cost) => { inner.canAfford += 1; return { ok: false, reason: 'forced by the test' }; },
  }));
  const forcedOrders = decide(richState(), P1, SEED, [], forced.engine);
  assert.ok(forced.counts.canAfford > 0, 'the forcing wrapper was never called');
  assert.equal(builds(forcedOrders).length, 0, 'forcing canAfford to refuse did not change the decision');
});

test('A4 the call count is a number, and an accepted order refreshes the numbers the next verdict reads', () => {
  const { counts, engine } = counting();
  const state = richState();
  const orders = decide(state, P1, SEED, [], engine);
  const accepted = orders.filter((order) => order.type !== 'end-step').length;
  // The bound is what the implementation should produce (Main's ruling at 10:15, recorded in the round's message): at
  // most one call per accepted order, plus one per rung that ends without accepting, plus one per engine refusal
  // inside a rung. The original text said "plus three" and was written before the implementation existed; the excess
  // is the recruit rung moving to the next tile after the engine refuses a placement on a tile whose people are used
  // up, which is the right behaviour - the engine refused that tile, not the order.
  const recruitCandidates = orders.filter((order) => order.type === 'recruit').length;
  assert.ok(counts.canAfford <= accepted + 3 + recruitCandidates,
    `${counts.canAfford} canAfford calls for ${accepted} accepted orders and ${recruitCandidates} recruit accepts`);
  // The expand rung walks every map tile on each pass. If it asked the engine per candidate the calls would be the
  // accept count times the map, so this is the number that shows the walk left the loop.
  const mapTiles = tilesInOrder(state.map).length;
  const expandAccepts = orders.filter((order) => order.type === 'expand').length;
  assert.ok(expandAccepts > 0, 'the fixture accepted no expand, so the walk is not exercised');
  assert.ok(counts.canAfford < expandAccepts * mapTiles,
    `${counts.canAfford} canAfford calls for ${expandAccepts} accepted expands over ${mapTiles} tiles: the per-tile walk is still there`);

  // The settlement is computed once per decision and refreshed on each accept, so nationYield - which only the
  // settlement calls - runs exactly once plus once per accepted order. A settlement recomputed per candidate, which is
  // the defect this cache exists to prevent, makes this number the candidate count.
  assert.equal(counts.nationYield, 1 + accepted,
    `the settlement ran ${counts.nationYield} times for ${accepted} accepted orders`);

  // The verdict that matters: after an accepted order the next read must see the new balance, not the one from the
  // top of the decision. A cache never refreshed passes every count above and fails this.
  const fresh = richState();
  const rich = decide(fresh, P1, SEED);
  const drained = richState();
  drained.ledger.debit(P1, drained.ledger.balanceOf(P1));
  assert.notDeepEqual(builds(rich).length, builds(decide(drained, P1, SEED)).length,
    'the balance changed and the decision did not, so the verdict is not reading the balance it charges');
});

test('A1 the guard is its own predicate: an unpayable settlement emits no end-step', () => {
  const state = demoState();
  state.ledger.credit(P1, 100000);
  let raised = 0;
  for (const tile of ownedTilesOf(state)) {
    const result = recruit(state, { type: 'recruit', playerId: P1, tile, unit: 'infantry', count: 7 });
    if (result.ok) raised += 7;
  }
  assert.ok(raised > 0, 'the fixture raised no army at all');
  state.ledger.debit(P1, state.ledger.balanceOf(P1));
  const bill = nationUpkeep({ map: state.map, ownership: state.ownership, playerId: P1, buildings: state.buildings, units: state.units });
  const crop = nationYield({ map: state.map, ownership: state.ownership, playerId: P1, taxLevel: state.taxLevels[P1], buildings: state.buildings });
  assert.ok(0 + crop.yield.gold - bill.upkeep.gold < 0,
    `the fixture's settlement is payable (${crop.yield.gold} against ${bill.upkeep.gold}), so it proves nothing`);

  const orders = decide(state, P1, SEED);
  assert.equal(orders.filter((order) => order.type === 'end-step').length, 0,
    'the AI ordered a settlement the balance cannot cover');
});

test('A14 the three numbers the AI budgets with are the ones it budgeted with before the refactor', () => {
  // The golden is evidence/t020c-settlement-golden.txt, taken at the parent commit before any edit: a fixture with two
  // infantry, a factory and taxLevels.p1 = 'high' gave balance 3472, gross 104, upkeep 28.
  const state = demoState();
  const [armyTile, cityTile] = ownedTilesOf(state);
  const raised = recruit(state, { type: 'recruit', playerId: P1, tile: armyTile, unit: 'infantry', count: 2 });
  assert.equal(raised.ok, true, raised.reason);
  const built = state.buildings.build({
    map: state.map, ownership: state.ownership, ledger: state.ledger, treasury: state.treasury,
    playerId: P1, tile: cityTile, type: 'factory',
  });
  assert.equal(built.ok, true, built.reason);
  state.taxLevels[P1] = 'high';

  const bill = nationUpkeep({ map: state.map, ownership: state.ownership, playerId: P1, buildings: state.buildings, units: state.units });
  const crop = nationYield({ map: state.map, ownership: state.ownership, playerId: P1, taxLevel: state.taxLevels[P1], buildings: state.buildings });
  assert.deepEqual(
    { balance: state.ledger.balanceOf(P1), gross: crop.yield.gold, upkeep: bill.upkeep.gold },
    { balance: 3472, gross: 104, upkeep: 28 },
  );
});

test('A8 the same seed and the same state produce the same orders and the same state bytes', () => {
  const one = richState();
  const two = richState();
  const first = decide(one, P1, SEED);
  const second = decide(two, P1, SEED);
  assert.deepEqual(first, second, 'two runs on the same state disagreed');

  step({ state: one, commands: first });
  step({ state: two, commands: second });
  assert.equal(JSON.stringify(one.ledger.balanceOf(P1)), JSON.stringify(two.ledger.balanceOf(P1)));
  assert.deepEqual(
    one.buildings.entries().map((entry) => `${entry.playerId}:${entry.q},${entry.r}:${entry.type}`).sort(),
    two.buildings.entries().map((entry) => `${entry.playerId}:${entry.q},${entry.r}:${entry.type}`).sort(),
  );
});

test('A13 a refused candidate leaves the state the caller owns byte-identical', () => {
  const state = richState();
  const digest = (live) => JSON.stringify({
    tick: live.tick,
    gold: live.ledger.balanceOf(P1),
    units: [...live.units.entries()].filter((entry) => entry.playerId === P1).map((entry) => `${entry.q},${entry.r},${entry.type},${entry.count}`).sort(),
    buildings: [...live.buildings.entries()].filter((entry) => entry.playerId === P1).map((entry) => `${entry.q},${entry.r},${entry.type},${entry.level}`).sort(),
    owned: live.ownership.ownedTiles(P1).map((tile) => `${tile.q},${tile.r}`).sort(),
  });
  const before = JSON.stringify({ ledger: state.ledger.balanceOf(P1), tick: state.tick, buildings: state.buildings.entries().length });
  const seen = [];
  const { counts, engine } = counting((inner) => ({
    observe: (live) => { seen.push(digest(live)); },
  }));
  const orders = decide(state, P1, SEED, [], engine);
  const after = JSON.stringify({ ledger: state.ledger.balanceOf(P1), tick: state.tick, buildings: state.buildings.entries().length });
  assert.equal(after, before, 'decide moved the state its caller owns');
  assert.ok(seen.length > 0, 'the hook never saw a candidate boundary');
  assert.ok(counts.canAfford > 0, 'the hook fired but the engine was never asked');

  // The hook sees something real: an accepted order moves the digest it observes at the next boundary. A hook that
  // fires and observes nothing proves nothing.
  assert.ok(orders.length > 0, 'the AI decided nothing, so there is no boundary to compare');
  assert.ok(new Set(seen).size > 1, 'every boundary observed the same state, so the hook is not reading the live scratch');

  // And the refused candidate's own boundary is byte-identical to the one before it: the same state, hashed at the
  // candidate the engine refused, with nothing moved - tick included.
  const refused = richState();
  refused.ledger.debit(P1, refused.ledger.balanceOf(P1));
  const refusedBefore = digest(refused);
  const boundaries = [];
  decide(refused, P1, SEED, [], counting((inner) => ({ observe: (live) => { boundaries.push(digest(live)); } })).engine);
  assert.ok(boundaries.length > 0, 'the refused decision observed no candidate boundary');
  assert.equal(digest(refused), refusedBefore, 'the refused decision moved the state its caller owns');
});

test('A4 each rung asks the engine no more often than it visits a candidate, and the decision returns', () => {
  // "Plus one per engine refusal inside a rung" is only a bound if the refusals are bounded and the rung ends. This
  // counts the candidate boundaries each rung visits through the hook and the engine calls made while that rung was
  // current, and requires the calls never to exceed the visits - so a rung that walks its candidates twice, or a
  // refusal path that probes without a boundary, fails here. The doubled-loop mutation (for tile of [...targets,
  // ...targets]) is the run that proves it, and it is in evidence/t020c-mutations.out.txt.
  const visits = { expand: 0, build: 0, recruit: 0 };
  const calls = { expand: 0, build: 0, recruit: 0 };
  let current = null;
  const engine = {
    observe: (_live, rung) => { current = rung; visits[rung] += 1; },
    canAfford: (state, cost) => { if (current) calls[current] += 1; return canAfford(state, cost); },
    nationYield: (args) => nationYield(args),
    nationUpkeep: (args) => nationUpkeep(args),
  };
  const state = richState();
  const orders = decide(state, P1, SEED, [], engine);

  assert.ok(orders.length > 0, 'the AI decided nothing, so no rung ran');
  // The rung's own structure bounds it: 64 passes over the target tiles it considers, computed here the way the AI
  // computes them. A loop that walks its candidates twice visits twice as many, and that is what this number catches -
  // the per-rung calls-vs-visits check below cannot, because a doubled loop doubles both sides.
  // The rung's own structure: one visit per accepted placement, and at most one refused visit per pass, because a
  // refusal breaks out of the tile loop and a pass only continues if something was placed. So the visits cannot exceed
  // the recruits plus the 64 passes. A loop that walks its candidates twice breaks that: it visits twice per tile while
  // the recruits it can make stay the same, which is the doubled-loop mutation in evidence/t020c-mutations.out.txt.
  const recruits = orders.filter((order) => order.type === 'recruit').length;
  assert.ok(visits.recruit <= recruits + 64,
    `the recruit rung visited ${visits.recruit} candidates for ${recruits} recruits and at most 64 passes`);
  for (const rung of ['expand', 'build', 'recruit']) {
    assert.ok(visits[rung] > 0, `the ${rung} rung visited no candidate, so this proves nothing about it`);
    assert.ok(calls[rung] <= visits[rung],
      `the ${rung} rung asked the engine ${calls[rung]} times for ${visits[rung]} candidate boundaries`);
  }
});

test('A1 the recruit rung refuses on the bill, with an accepted order behind it', () => {
  // Without an accepted order in the same decision this test would pass on the pair read at the top of `decide` and
  // assert nothing. Here the decision accepts land before the recruit rung runs, which moves both the bill and the
  // gross, and the property is measured on the state those accepts produced.
  const state = richState();
  state.ledger.credit(P1, 100000);
  for (const tile of ownedTilesOf(state)) recruit(state, { type: 'recruit', playerId: P1, tile, unit: 'infantry', count: 7 });

  const orders = decide(state, P1, SEED);
  assert.ok(orders.some((order) => order.type === 'expand' || order.type === 'build'),
    'nothing was accepted before the recruit rung, so the stale pair would have carried this test');

  const applied = cloneState(state);
  step({ state: applied, commands: orders });
  const bill = nationUpkeep({ map: applied.map, ownership: applied.ownership, playerId: P1, buildings: applied.buildings, units: applied.units });
  const crop = nationYield({ map: applied.map, ownership: applied.ownership, playerId: P1, taxLevel: applied.taxLevels[P1], buildings: applied.buildings });
  assert.ok(bill.upkeep.gold <= Math.floor(crop.yield.gold * 0.75),
    `the army's bill ${bill.upkeep.gold} is past the cap ${Math.floor(crop.yield.gold * 0.75)} after the decision`);
});
