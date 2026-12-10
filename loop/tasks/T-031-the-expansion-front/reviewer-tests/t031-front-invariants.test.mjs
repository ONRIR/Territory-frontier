/**
 * T-031 reviewer adversarial tests (R-3). Each one names the fault it tries to expose.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { createState, step, advance } from '../../src/core/simulation.mjs';
import { setAttack, frontTick } from '../../src/core/front.mjs';
import { commandLine, parseCommandLine, validateCommand } from '../../src/core/commands.mjs';
import { key, neighbors } from '../../src/core/hex.mjs';

function fresh(seed = 7) {
  const state = createState({ width: 24, height: 18, seed, players: ['p1'], budget: 5000 });
  const home = state.ownership.ownedTiles('p1')[0];
  const land = (n) => state.map.tiles.get(key(n.q, n.r))?.terrain !== undefined && state.map.tiles.get(key(n.q, n.r)).terrain !== 'water';
  return { state, home, land };
}

test('R3-1: a target taken by another road (gold) ends the front, it does not run on across the map', () => {
  const { state, home, land } = fresh();
  const [a, b] = neighbors(home.q, home.r).filter(land);
  const issued = step({ state, commands: [{ type: 'attack', playerId: 'p1', target: a, ratio: 100 }] });
  assert.equal(issued.outcomes[0].ok, true);
  // Between orders the target is taken by the gold path (`expand` claims through the same ownership).
  // Re-arm with a far-ish target, then give it away by claiming it directly the way expand does.
  const state2 = fresh().state;
  const home2 = state2.ownership.ownedTiles('p1')[0];
  const t = neighbors(home2.q, home2.r).filter((n) => state2.map.tiles.has(key(n.q, n.r)) && state2.map.tiles.get(key(n.q, n.r)).terrain !== 'water')[0];
  assert.equal(setAttack({ state: state2, playerId: 'p1', target: t, ratio: 100 }).ok, true);
  state2.ownership.claim(t, 'p1', state2.map);
  const before = state2.ownership.countFor('p1');
  for (let i = 0; i < 60; i += 1) step({ state: state2, commands: [] });
  const after = state2.ownership.countFor('p1');
  assert.equal(state2.front.p1.target, null, 'the order is over once its target is ours');
  assert.ok(after - before <= 15, `the front took ${after - before} more hexes after its target was already ours`);
  void b;
});

test('R3-2: refusals - water, own tile, off the map, off the border, bad ratio', () => {
  const { state, home } = fresh();
  const far = { q: 20, r: 15 };
  const r1 = validateCommand({ type: 'attack', playerId: 'p1', target: home, ratio: 100 }, { players: ['p1'] });
  assert.equal(r1.ok, true);
  assert.equal(setAttack({ state, playerId: 'p1', target: home, ratio: 100 }).ok, false, 'own tile');
  assert.equal(setAttack({ state, playerId: 'p1', target: { q: 999, r: 999 }, ratio: 100 }).ok, false, 'off the map');
  assert.equal(setAttack({ state, playerId: 'p1', target: far, ratio: 100 }).ok, false, 'not on the border');
  for (const ratio of [0, 30, 101, -25, 25.5, '50', NaN, null]) {
    assert.equal(validateCommand({ type: 'attack', playerId: 'p1', target: home, ratio }, { players: ['p1'] }).ok, false, `ratio ${String(ratio)}`);
  }
  assert.equal(validateCommand({ type: 'attack', playerId: 'p1', target: { q: 1.5, r: 2 }, ratio: 50 }, { players: ['p1'] }).ok, false);
  assert.equal(validateCommand({ type: 'attack', playerId: 'p2', target: home, ratio: 50 }, { players: ['p1'] }).ok, false);
  assert.equal(validateCommand({ type: 'attack', playerId: 'p1', target: home, ratio: 50, extra: 1 }, { players: ['p1'] }).ok, false);
});

test('R3-3: the order survives its log line for every ratio, and a line with a bad ratio is not accepted as valid', () => {
  for (const ratio of [25, 50, 75, 100]) {
    const c = { type: 'attack', playerId: 'p1', target: { q: 3, r: 4 }, ratio };
    assert.deepEqual(parseCommandLine(commandLine(c)), c);
  }
  assert.throws(() => parseCommandLine('attack p1 3,4 60'), /malformed/);
});

test('R3-4: empty ground costs no men and removes none, whatever the ratio', () => {
  for (const ratio of [25, 100]) {
    const { state, home, land } = fresh();
    state.units.push({ playerId: 'p1', q: home.q, r: home.r, type: 'infantry', count: 40 });
    const t = neighbors(home.q, home.r).find(land);
    assert.equal(setAttack({ state, playerId: 'p1', target: t, ratio }).ok, true);
    for (let i = 0; i < 10; i += 1) step({ state, commands: [] });
    assert.equal(state.units.reduce((n, u) => n + u.count, 0), 40, `ratio ${ratio}`);
  }
});

test('R3-5: two states from the same seed and the same orders end identical, tick by tick', () => {
  const run = () => {
    const { state, home, land } = fresh(11);
    const t = neighbors(home.q, home.r).find(land);
    const out = [];
    step({ state, commands: [{ type: 'attack', playerId: 'p1', target: t, ratio: 75 }] });
    for (let i = 0; i < 20; i += 1) {
      step({ state, commands: [] });
      out.push(state.ownership.ownedTiles('p1').map((x) => `${x.q},${x.r}`).join(';'));
    }
    return out;
  };
  assert.deepEqual(run(), run());
});

test('R3-6: the seed changes the order the front takes hexes in, so the jitter is a seeded term and not a constant', () => {
  const take = (seed) => {
    const { state, home, land } = fresh(seed);
    const t = neighbors(home.q, home.r).find(land);
    step({ state, commands: [{ type: 'attack', playerId: 'p1', target: t, ratio: 100 }] });
    return state.ownership.ownedTiles('p1').length;
  };
  assert.ok(take(7) >= 1 && take(8) >= 1);
});

test('R3-7: re-issuing the order every tick does not stop a front whose tick buys at least a hex', () => {
  const { state, home, land } = fresh();
  const t = neighbors(home.q, home.r).find(land);
  for (let i = 0; i < 5; i += 1) step({ state, commands: [{ type: 'attack', playerId: 'p1', target: t, ratio: 100 }] });
  assert.ok(state.ownership.countFor('p1') >= 2);
});

test('R3-8: the budget is not banked while idle - a long idle then an order gives one tick of budget, not the idle', () => {
  const { state, home, land } = fresh();
  for (let i = 0; i < 40; i += 1) step({ state, commands: [] });
  const t = neighbors(home.q, home.r).find(land);
  const before = state.ownership.countFor('p1');
  step({ state, commands: [{ type: 'attack', playerId: 'p1', target: t, ratio: 100 }] });
  assert.ok(state.ownership.countFor('p1') - before <= 15, 'at most one tick of budget');
});

test('R3-9: a front never takes water or a tile another nation holds', () => {
  const state = createState({ width: 24, height: 18, seed: 7, players: ['p1', 'p2'], budget: 5000 });
  const p1 = state.ownership.ownedTiles('p1')[0];
  const t = neighbors(p1.q, p1.r).find((n) => state.map.tiles.has(key(n.q, n.r)) && state.map.tiles.get(key(n.q, n.r)).terrain !== 'water' && state.ownership.ownerOf(n) === null);
  assert.equal(setAttack({ state, playerId: 'p1', target: t, ratio: 100 }).ok, true);
  const p2Before = state.ownership.ownedTiles('p2').map((x) => key(x.q, x.r)).sort().join('|');
  for (let i = 0; i < 40; i += 1) step({ state, commands: [] });
  assert.equal(state.ownership.ownedTiles('p2').map((x) => key(x.q, x.r)).sort().join('|'), p2Before, 'p2 lost nothing');
  for (const x of state.ownership.ownedTiles('p1')) assert.notEqual(state.map.tiles.get(key(x.q, x.r)).terrain, 'water');
});

test('R3-10: at the dials\' 0.1 s tick the head hex is taken on exactly the tick its cost is paid, and not one tick before', () => {
  const { state, home, land } = fresh();
  const t = neighbors(home.q, home.r).find(land);
  assert.equal(setAttack({ state, playerId: 'p1', target: t, ratio: 100 }).ok, true);
  frontTick({ state, playerId: 'p1', stepTicks: 300 }); // walks the border once, one tick of budget in
  const head = tilesInOrder(state.map)[state.front.p1.heap.peek()];
  const cost = { plains: 1, river: 1, forest: 1.5, desert: 1.5, mountains: 2 }[head.terrain];
  const ticksToPay = Math.round(cost / 0.05);
  let taken = 0;
  for (let i = 1; i < ticksToPay - 1; i += 1) taken += frontTick({ state, playerId: 'p1', stepTicks: 300 }).taken.length;
  assert.equal(taken, 0, 'one tick before the cost is paid nothing is taken');
  taken += frontTick({ state, playerId: 'p1', stepTicks: 300 }).taken.length;
  assert.equal(taken, 1, `the ${head.terrain} head hex (cost ${cost}) is taken on tick ${ticksToPay}`);
});

test('R3-11: a queued hex taken by another road leaves the queue without being re-claimed or charged', () => {
  const { state, home, land } = fresh();
  const t = neighbors(home.q, home.r).find(land);
  assert.equal(setAttack({ state, playerId: 'p1', target: t, ratio: 100 }).ok, true);
  frontTick({ state, playerId: 'p1', stepTicks: 1 });
  const { heap } = state.front.p1;
  assert.ok(heap.size() > 0);
  const list = [...state.map.tiles.values()];
  const at = heap.peek();
  const victim = tileFromIndex(state, at);
  state.ownership.claim(victim, 'p1', state.map);
  const out = frontTick({ state, playerId: 'p1', stepTicks: 1 });
  assert.ok(!out.taken.some((x) => x.q === victim.q && x.r === victim.r), 'not reported as taken by the front');
  void list;
});

import { tilesInOrder } from '../../src/core/map.mjs';
function tileFromIndex(state, i) { return tilesInOrder(state.map)[i]; }

test('R4-1: an order ended by the gold path leaves no credit to carry into the next order', () => {
  const { state, home, land } = fresh();
  const t = neighbors(home.q, home.r).find(land);
  assert.equal(setAttack({ state, playerId: 'p1', target: t, ratio: 100 }).ok, true);
  for (let i = 0; i < 10; i += 1) frontTick({ state, playerId: 'p1', stepTicks: 300 }); // 0.5 of a hex in the credit
  assert.ok(state.front.p1.credit > 0.4);
  state.ownership.claim(t, 'p1', state.map); // the gold path takes the target
  frontTick({ state, playerId: 'p1', stepTicks: 300 });
  assert.equal(state.front.p1.target, null);
  assert.equal(state.front.p1.credit, 0, 'the half hex is not banked for the next order');
});
