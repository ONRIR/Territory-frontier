/**
 * T-031 - A3: the men a hex costs. The attacker pays in proportion to the defence it meets and the defender's men are reduced
 * by what the attacker paid; on empty ground both are zero.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { frontLoss, setAttack, frontTick } from '../../src/core/front.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { key } from '../../src/core/hex.mjs';

const P1 = 'p1';
const P2 = 'p2';

test('A3: empty ground costs nothing on either side', () => {
  assert.deepEqual(frontLoss({ defence: 0, terrain: 'plains', ratio: 1 }), { attacker: 0, defender: 0 });
  assert.deepEqual(frontLoss({ defence: 0, terrain: 'mountains', ratio: 0.25 }), { attacker: 0, defender: 0 });
});

test('A3: the attacker\'s loss grows with the defence and the terrain, and falls with the share of the army committed', () => {
  assert.deepEqual(frontLoss({ defence: 4, terrain: 'plains', ratio: 1 }), { attacker: 4, defender: 4 });
  assert.equal(frontLoss({ defence: 4, terrain: 'plains', ratio: 0.25 }).attacker, 16, 'a quarter of the army pays four times the men');
  assert.equal(frontLoss({ defence: 3, terrain: 'mountains', ratio: 0.5 }).attacker, 12, 'ceil(3 x 2 / 0.5)');
  assert.equal(frontLoss({ defence: 3, terrain: 'forest', ratio: 1 }).attacker, 5, 'ceil(3 x 1.5): a fraction of a man is a man');
  assert.ok(frontLoss({ defence: 6, terrain: 'plains', ratio: 1 }).attacker > frontLoss({ defence: 3, terrain: 'plains', ratio: 1 }).attacker);
});

test('A3: the defender never loses more than it had, and is not charged the attacker\'s whole bill', () => {
  const loss = frontLoss({ defence: 2, terrain: 'plains', ratio: 0.25 });
  assert.equal(loss.attacker, 8);
  assert.equal(loss.defender, 2, 'min(defence, attacker)');
});

test('A3: bad arguments are refused, not guessed', () => {
  assert.throws(() => frontLoss({ defence: -1, terrain: 'plains', ratio: 1 }), /defence/);
  assert.throws(() => frontLoss({ defence: 1, terrain: 'plains', ratio: 0 }), /ratio/);
  assert.throws(() => frontLoss({ defence: 1, terrain: 'plains', ratio: 1.5 }), /ratio/);
  assert.throws(() => frontLoss({ defence: 1, terrain: 'water', ratio: 1 }), /not land/);
});

function fixture({ men, ratio, defenders }) {
  const tiles = new Map();
  for (let q = 0; q < 5; q += 1) for (let r = 0; r < 5; r += 1) tiles.set(key(q, r), { q, r, terrain: 'plains', population: 6, resource: 0 });
  const map = { width: 5, height: 5, seed: 7, tiles };
  const ownership = createOwnership();
  ownership.claim({ q: 2, r: 2 }, P1, map);
  const units = [{ playerId: P1, q: 2, r: 2, type: 'infantry', count: men, points: 0 }];
  // Every neighbour of the nation's one tile holds the defenders, so whichever hex the queue takes first meets them.
  for (const [dq, dr] of [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]) {
    units.push({ playerId: P2, q: 2 + dq, r: 2 + dr, type: 'infantry', count: defenders, points: 0 });
  }
  const state = { map, ownership, units, tick: 0, front: {} };
  assert.equal(setAttack({ state, playerId: P1, target: { q: 3, r: 2 }, ratio }).ok, true);
  return state;
}

const armyOf = (state, id) => state.units.filter((u) => u.playerId === id).reduce((n, u) => n + u.count, 0);

test('A3: a hex with a defender costs the attacker men and takes the defender\'s, and the hex falls when the men are enough', () => {
  const state = fixture({ men: 40, ratio: 100, defenders: 2 });
  const ran = frontTick({ state, playerId: P1, stepTicks: 15 });
  assert.equal(ran.taken.length, 1, 'a budget of one hex takes one');
  assert.equal(armyOf(state, P1), 38, 'the attacker paid two men for a plain hex with two defenders at ratio 1');
  assert.equal(armyOf(state, P2), 10, 'the defender lost its two men on that hex, and the other five stacks are untouched');
  assert.equal(state.front[P1].spent, 2);
});

test('A3: a hex whose loss exceeds the men committed does not fall; the front spends what is left and stops, and says why', () => {
  const state = fixture({ men: 8, ratio: 25, defenders: 2 });
  assert.equal(state.front[P1].committed, 2, 'a quarter of eight men');
  const ran = frontTick({ state, playerId: P1, stepTicks: 15 });
  assert.equal(ran.taken.length, 0, 'ceil(2 x 1 / 0.25) = 8 men for the hex, and two are committed');
  assert.equal(state.ownership.countFor(P1), 1, 'the hex did not fall');
  assert.equal(armyOf(state, P1), 6, 'the two committed men were spent');
  assert.equal(armyOf(state, P2), 12, 'and the defender lost none');
  assert.equal(state.front[P1].target, null, 'the front is idle');
  assert.equal(state.front[P1].stalled.loss, 8);
  assert.equal(state.front[P1].stalled.committed, 2);
});
