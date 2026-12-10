/**
 * T-031 - A3: the budget is per game-second and derived per tick through the clock, it runs out mid-queue, and a dear hex
 * costs more of it than a cheap one.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { budgetPerTick, hexCost, setAttack, frontTick } from '../../src/core/front.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { FRONT_HEXES_PER_GAME_SECOND } from '../../src/core/dials.mjs';
import { advance } from '../../src/core/simulation.mjs';
import { key } from '../../src/core/hex.mjs';

const P1 = 'p1';

function board(terrain) {
  const tiles = new Map();
  for (let q = 0; q < 15; q += 1) {
    for (let r = 0; r < 15; r += 1) tiles.set(key(q, r), { q, r, terrain, population: 6, resource: 0 });
  }
  return { width: 15, height: 15, seed: 7, tiles };
}

function nation(terrain) {
  const map = board(terrain);
  const ownership = createOwnership();
  ownership.claim({ q: 7, r: 7 }, P1, map);
  const state = { map, ownership, units: [], tick: 0, front: {}, taxLevels: { [P1]: 'medium' } };
  // A near target; the tests below re-aim at the far corner, because the target ends the front when it is taken.
  assert.equal(setAttack({ state, playerId: P1, target: { q: 8, r: 7 }, ratio: 100 }).ok, true);
  return state;
}

test('A3 (O-1): the budget is a rate per game-second and the per-tick value is derived through the clock', () => {
  assert.equal(FRONT_HEXES_PER_GAME_SECOND, 0.5);
  assert.equal(budgetPerTick(1), 15, 'today a tick is 30 s: fifteen hexes');
  assert.equal(budgetPerTick(300), 0.05, 'the dials\' tick is 0.1 s: a twentieth of a hex');
  assert.equal(budgetPerTick(1) / 30, budgetPerTick(300) / 0.1, 'both are the same speed, 0.5 hexes per game-second');
});

test('A3: a budget of one and a half plain hexes takes one, then two, then one - nine in six ticks, not six', () => {
  // Re-aim the order after each capture of the target is not needed: the target is far, so the front stays open.
  const state = nation('plains');
  state.front[P1].target = { q: 14, r: 14 };
  const takenPerTick = [];
  for (let tick = 0; tick < 6; tick += 1) {
    state.tick = tick;
    takenPerTick.push(frontTick({ state, playerId: P1, stepTicks: 10 }).taken.length);
  }
  assert.deepEqual(takenPerTick, [1, 2, 1, 2, 1, 2], 'the half hex is carried, not floored: 1.5, 3, 4.5, 6, 7.5, 9');
  assert.equal(takenPerTick.reduce((a, b) => a + b, 0), 9);
  assert.ok(state.front[P1].heap.size() > 0, 'the budget ran out mid-queue: tiles are still waiting');
});

test('A3: the same budget over dear hexes takes fewer - mountains cost two, so four in six ticks', () => {
  const state = nation('mountains');
  state.front[P1].target = { q: 14, r: 14 };
  const takenPerTick = [];
  for (let tick = 0; tick < 6; tick += 1) {
    state.tick = tick;
    takenPerTick.push(frontTick({ state, playerId: P1, stepTicks: 10 }).taken.length);
  }
  assert.deepEqual(takenPerTick, [0, 1, 1, 1, 0, 1], 'nothing on a tick the credit is below two, and the remainder carries');
  assert.equal(takenPerTick.reduce((a, b) => a + b, 0), 4, 'nine budget units over a hex of two is four whole hexes');
  assert.equal(hexCost('mountains'), 2 * hexCost('plains'));
});

test('A3: at today\'s tick the front takes fifteen plain hexes a tick through advance, and the queue is not emptied by it', () => {
  const state = nation('plains');
  state.front[P1].target = { q: 14, r: 14 };
  const ran = advance({ state, commands: [], ticks: 1 });
  assert.equal(ran.fronts.length, 1);
  assert.equal(ran.fronts[0].taken.length, 15);
  assert.equal(state.ownership.countFor(P1), 16);
});

test('A3: with no target the front is idle and the budget is not banked', () => {
  const state = nation('plains');
  state.front[P1].target = null;
  for (let tick = 0; tick < 100; tick += 1) frontTick({ state, playerId: P1, stepTicks: 10 });
  assert.equal(state.ownership.countFor(P1), 1, 'nothing is taken without an order');
  assert.equal(state.front[P1].credit, 0, 'and nothing was banked for later');
  // A new order starts from zero credit, so a long idle never buys a burst.
  state.front[P1].target = { q: 14, r: 14 };
  const first = frontTick({ state, playerId: P1, stepTicks: 10 });
  assert.equal(first.taken.length, 1);
});

test('A3 (R-3): the budget compare tolerates float drift - ten ticks of 0.3 take exactly three plain hexes, not two', () => {
  const state = nation('plains');
  state.front[P1].target = { q: 14, r: 14 };
  // stepTicks 50 is 0.6 s a tick, so 0.3 hexes a tick; ten of them are three hexes, and the float sum is 2.9999999999999996.
  assert.ok([...Array(10)].reduce((sum) => sum + budgetPerTick(50), 0) < 3, 'the fixture is a sum that falls a hair short of three');
  let taken = 0;
  for (let tick = 0; tick < 10; tick += 1) {
    state.tick = tick;
    taken += frontTick({ state, playerId: P1, stepTicks: 50 }).taken.length;
  }
  assert.equal(taken, 3, 'three game-seconds at 0.5 hexes a second is three hexes, and a sum a hair under three must not cost one');
});

test('A3 (R-3): the credit is zero once the queue empties or the order ends, so a spare budget is not banked for the next order', () => {
  const state = nation('plains');
  // Leave one unowned land tile: the front takes it with fourteen of its fifteen budget units to spare.
  const { map, ownership } = state;
  const last = { q: 14, r: 14 };
  for (const tile of map.tiles.values()) if (!(tile.q === last.q && tile.r === last.r)) ownership.claim(tile, P1, map);
  assert.equal(setAttack({ state, playerId: P1, target: last, ratio: 100 }).ok, true);
  const ran = frontTick({ state, playerId: P1, stepTicks: 1 });
  assert.equal(ran.taken.length, 1);
  assert.equal(state.front[P1].heap.size(), 0);
  assert.equal(state.front[P1].credit, 0, 'fourteen units were left over and none is kept');
});

test('A3 (R-3 note): re-sending the order every tick at the dials\' tick does not starve the front, because the credit carries', () => {
  const state = nation('plains');
  let taken = 0;
  let resent = 0;
  for (let tick = 0; tick < 40; tick += 1) {
    state.tick = tick;
    // The order is re-sent every tick at an unowned hex on the border, far from the start where there is one.
    const border = [...state.map.tiles.values()].filter((t) => state.ownership.ownerOf(t) === null
      && [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]].some(([dq, dr]) => state.ownership.ownerOf({ q: t.q + dq, r: t.r + dr }) === P1));
    const far = border.sort((a, b) => (Math.abs(b.q - 7) + Math.abs(b.r - 7)) - (Math.abs(a.q - 7) + Math.abs(a.r - 7)))[0];
    if (setAttack({ state, playerId: P1, target: far, ratio: 100 }).ok) resent += 1;
    taken += frontTick({ state, playerId: P1, stepTicks: 300 }).taken.length;
  }
  assert.equal(resent, 40, 'the order was accepted every tick');
  assert.ok(taken >= 1, `forty ticks of 0.05 are two hexes of budget; a re-sent order that zeroed it took ${taken}`);
});
