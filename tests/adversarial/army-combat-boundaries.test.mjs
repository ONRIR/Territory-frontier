/**
 * Adversarial tests for T-012 (reviewer, round 1).
 *
 * These pin behaviour the code has and the records leave implicit, so a later change to any of it is
 * visible in a test rather than in a game. None of them is a criterion test: the criteria's own tests
 * live in tests/unit/army.test.mjs and tests/unit/combat.test.mjs.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { createTreasury } from '../../src/core/economy.mjs';
import { createBuildings } from '../../src/core/buildings.mjs';
import { serializeState } from '../../src/core/serialize.mjs';
import { move, countAt } from '../../src/core/army.mjs';

function arena({ gap = 1, p1Warehouse = true, p2Warehouse = true } = {}) {
  const tiles = new Map();
  for (let q = 0; q < 8; q += 1) {
    for (let r = 0; r < 3; r += 1) tiles.set(`${q},${r}`, { q, r, terrain: 'plains', population: 6, resource: 'none' });
  }
  const map = { width: 8, height: 3, seed: 11, tiles };
  const ownership = createOwnership();
  const ledger = createLedger({ p1: 5000, p2: 5000 });
  const treasury = createTreasury({ p1: {}, p2: {} });
  const buildings = createBuildings();
  ownership.claim({ q: 0, r: 0 }, 'p1', map);
  ownership.claim({ q: gap, r: 0 }, 'p2', map);
  if (p1Warehouse) buildings.build({ map, ownership, ledger, treasury, playerId: 'p1', tile: { q: 0, r: 0 }, type: 'warehouse', level: 1 });
  if (p2Warehouse) buildings.build({ map, ownership, ledger, treasury, playerId: 'p2', tile: { q: gap, r: 0 }, type: 'warehouse', level: 1 });
  return { map, ownership, ledger, treasury, buildings, units: [], taxLevels: { p1: 'medium', p2: 'medium' }, tick: 0 };
}

const stack = (playerId, q, r, type, count, points = 0) => ({ playerId, q, r, type, count, points });

test('a capture advances the survivors, not the count that was ordered forward', () => {
  const state = arena();
  state.units.push(stack('p1', 0, 0, 'infantry', 40));
  state.units.push(stack('p2', 1, 0, 'infantry', 6, 50));
  const result = move(state, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, unit: 'infantry', count: 40 });
  assert.equal(result.attackerWon, true);
  assert.equal(result.captured, true);
  assert.ok(result.attackerLosses > 0, 'the fight cost the attacker something');
  const advanced = countAt(state.units, 'p1', { q: 1, r: 0 }, 'infantry');
  assert.equal(advanced, 40 - result.attackerLosses, 'exactly the survivors stand on the captured tile');
  assert.equal(countAt(state.units, 'p1', { q: 0, r: 0 }, 'infantry'), 0, 'nobody is in two places');
});

test('a bombardment reaches exactly its range and no further, and takes no ground', () => {
  const reach = arena({ gap: 3 });
  reach.units.push(stack('p1', 0, 0, 'artillery', 6));
  reach.units.push(stack('p2', 3, 0, 'infantry', 6));
  const shelled = move(reach, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 3, r: 0 }, unit: 'artillery', count: 6 });
  assert.equal(shelled.ok, true, 'range 3 reaches distance 3');
  assert.equal(shelled.bombarded, true);
  assert.equal(shelled.captured, false);
  assert.equal(reach.ownership.ownerOf({ q: 3, r: 0 }), 'p2');

  const beyond = arena({ gap: 4 });
  beyond.units.push(stack('p1', 0, 0, 'artillery', 6));
  beyond.units.push(stack('p2', 4, 0, 'infantry', 6));
  const out = move(beyond, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 4, r: 0 }, unit: 'artillery', count: 6 });
  assert.equal(out.ok, false);
  assert.match(out.reason, /shoots 3 hexes/);
});

test('an enemy tile with no units on it is taken, and a defended one is still a fight', () => {
  // The owner's ruling of 2026-12-07 12:50: a move onto an undefended enemy tile takes it - no fight, no
  // loss, no points - because his win condition is total control and a tile nobody holds could otherwise
  // never be taken. This test pinned the opposite rule until the ruling moved it under it; both directions
  // are pinned now, because the branch that takes a free tile must not swallow the fight next to it.
  const state = arena();
  state.units.push(stack('p1', 0, 0, 'infantry', 4));
  const result = move(state, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, unit: 'infantry', count: 4 });
  assert.equal(result.ok, true);
  assert.equal(result.captured, true);
  assert.equal(result.undefended, true);
  assert.equal(result.attackerLosses, undefined, 'nothing fought, so nothing was lost');
  assert.equal(state.ownership.ownerOf({ q: 1, r: 0 }), 'p1', 'the tile changed hands');
  assert.equal(countAt(state.units, 'p1', { q: 0, r: 0 }, 'infantry'), 0, 'the group left the tile it came from');
  assert.equal(countAt(state.units, 'p1', { q: 1, r: 0 }, 'infantry'), 4, 'and holds the tile it took');
  assert.deepEqual(state.units.filter((unit) => unit.playerId === 'p1').map((unit) => unit.points), [0], 'a walk-in earns no experience');

  // A defended enemy tile at the same distance is an attack, resolved by D-006, not a walk-in.
  const defended = arena();
  defended.units.push(stack('p1', 0, 0, 'infantry', 40));
  defended.units.push(stack('p2', 1, 0, 'infantry', 4));
  const fought = move(defended, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, unit: 'infantry', count: 40 });
  assert.equal(fought.ok, true);
  assert.equal(fought.attacked, true, 'a defended enemy tile is still an attack');
  assert.equal(fought.undefended, undefined, 'and is not reported as a walk-in');
});

test('every level boundary is written in the byte form as the level its points earn', () => {
  const boundaries = [[0, 1], [24, 1], [25, 2], [49, 2], [50, 3], [74, 3], [75, 4], [99, 4], [100, 5]];
  for (const [points, level] of boundaries) {
    const bytes = serializeState({
      map: arena().map,
      ownership: createOwnership(),
      ledger: createLedger({ p1: 100 }),
      units: [{ playerId: 'p1', q: 0, r: 0, type: 'infantry', count: 1, points }],
    });
    assert.ok(bytes.includes(`unit:p1:0,0:infantry:1:${points}:${level}`), `${points} points is level ${level} in the bytes`);
  }
});

test('the whole stack on the source tile fights, whatever count the move orders forward', () => {
  // The records do not say which units fight; the code fights every record on the source tile and
  // advances `count` survivors. Pinned so a change to that reading is visible.
  const state = arena();
  state.units.push(stack('p1', 0, 0, 'tanks', 10));
  state.units.push(stack('p2', 1, 0, 'infantry', 1));
  const result = move(state, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, unit: 'tanks', count: 1 });
  assert.equal(result.attackerWon, true);
  assert.equal(result.attackerLosses, 1, 'a loss came out of the ten, not out of the one that was ordered');
  assert.equal(countAt(state.units, 'p1', { q: 1, r: 0 }, 'tanks'), 1, 'one advanced');
  assert.equal(countAt(state.units, 'p1', { q: 0, r: 0 }, 'tanks'), 8, 'the rest stayed behind');
});
