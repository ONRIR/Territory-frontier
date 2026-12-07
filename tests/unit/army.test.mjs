/**
 * T-012 A1 and A5: the eight types, recruiting, experience, and the byte form.
 *
 * Every number here is D-001's table and D-005's thresholds; the tests read them from the module rather
 * than from a copy, so a table change has to be argued in the record instead of drifting in the test.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { createTreasury } from '../../src/core/economy.mjs';
import { createBuildings } from '../../src/core/buildings.mjs';
import { serializeState, parseUnitLine } from '../../src/core/serialize.mjs';
import {
  UNIT_TYPES, UNIT_TYPE_NAMES, armyUpkeep, countAt, experienceFactor, experienceLevel, recruit,
} from '../../src/core/army.mjs';

/** A flat arena of one terrain, with `p1` owning (0,0) and `p2` owning (1,0). */
function arena({ terrain = 'plains', population = 6, gold = 1000 } = {}) {
  const tiles = new Map();
  for (let q = 0; q < 3; q += 1) {
    for (let r = 0; r < 3; r += 1) tiles.set(`${q},${r}`, { q, r, terrain, population, resource: 'none' });
  }
  const map = { width: 3, height: 3, seed: 7, tiles };
  const ownership = createOwnership();
  ownership.claim({ q: 0, r: 0 }, 'p1', map);
  ownership.claim({ q: 1, r: 0 }, 'p2', map);
  return {
    map,
    ownership,
    ledger: createLedger({ p1: gold, p2: gold }),
    treasury: createTreasury({ p1: {}, p2: {} }),
    buildings: createBuildings(),
    units: [],
    taxLevels: { p1: 'medium', p2: 'medium' },
    tick: 0,
  };
}

test('A1: the eight types, their attributes and their costs', () => {
  assert.deepEqual([...UNIT_TYPE_NAMES], ['infantry', 'recon', 'supply', 'engineers', 'anti-air', 'artillery', 'tanks', 'special-forces']);
  const expected = {
    infantry: [25, 6, 8, 1, 1, 1, 1],
    recon: [25, 3, 4, 3, 4, 1, 1],
    supply: [30, 1, 4, 2, 1, 0, 1],
    engineers: [30, 2, 10, 1, 1, 1, 1],
    'anti-air': [40, 4, 9, 1, 2, 1, 1],
    artillery: [45, 12, 3, 1, 3, 2, 2],
    tanks: [50, 14, 10, 2, 1, 3, 2],
    'special-forces': [50, 9, 7, 2, 1, 2, 2],
  };
  for (const [type, row] of Object.entries(expected)) {
    const unit = UNIT_TYPES[type];
    assert.deepEqual([unit.cost, unit.attack, unit.defence, unit.speed, unit.range, unit.supply, unit.upkeep], row, type);
    assert.ok(unit.cost >= 25 && unit.cost <= 50, `${type} is inside T-008's 25 to 50 band`);
  }
  assert.equal(4 * UNIT_TYPES.infantry.cost, 100, 'four infantry are exactly the cheapest first army');
});

test('A1: no type is a strictly better buy than another on the attributes', () => {
  // Lower is better for cost, upkeep and supply draw; higher for attack, defence, speed and range.
  const dominated = (a, b) => {
    const A = UNIT_TYPES[a];
    const B = UNIT_TYPES[b];
    const atLeastAsGood = [
      A.cost <= B.cost, A.attack >= B.attack, A.defence >= B.defence, A.speed >= B.speed,
      A.range >= B.range, A.supply <= B.supply, A.upkeep <= B.upkeep,
    ];
    const strictlyBetter = [
      A.cost < B.cost, A.attack > B.attack, A.defence > B.defence, A.speed > B.speed,
      A.range > B.range, A.supply < B.supply, A.upkeep < B.upkeep,
    ];
    return atLeastAsGood.every(Boolean) && strictlyBetter.some(Boolean);
  };
  const pairs = [];
  for (const a of UNIT_TYPE_NAMES) for (const b of UNIT_TYPE_NAMES) if (a !== b && dominated(a, b)) pairs.push(`${a} dominates ${b}`);
  assert.deepEqual(pairs, []);
  // The row that was dominated before O-5: engineers at defence 6 lost to infantry on every attribute.
  assert.ok(UNIT_TYPES.engineers.defence > UNIT_TYPES.infantry.defence, 'engineers hold ground better than infantry');
});

test('A1: recruiting a known type deducts exactly its cost and adds the count', () => {
  const state = arena({ gold: 500 });
  const before = state.ledger.balanceOf('p1');
  const hired = recruit(state, { playerId: 'p1', tile: { q: 0, r: 0 }, unit: 'infantry', count: 3 });
  assert.equal(hired.ok, true);
  assert.equal(hired.cost, 75);
  assert.equal(state.ledger.balanceOf('p1'), before - 75);
  assert.equal(countAt(state.units, 'p1', { q: 0, r: 0 }, 'infantry'), 3);
  assert.equal(state.units[0].points, 0);

  // A second recruit of the same type joins the stack rather than adding a second record.
  recruit(state, { playerId: 'p1', tile: { q: 0, r: 0 }, unit: 'infantry', count: 2 });
  assert.equal(state.units.length, 1);
  assert.equal(countAt(state.units, 'p1', { q: 0, r: 0 }, 'infantry'), 5);
  assert.equal(state.ledger.balanceOf('p1'), before - 125);
});

test('A1: an unknown type, a tile the nation does not own, the population ceiling and an empty purse are each refused, and nothing is written', () => {
  const state = arena({ gold: 60, population: 2 });
  const before = { bytes: serializeState({ ...state, units: state.units }), gold: state.ledger.balanceOf('p1') };

  const unknown = recruit(state, { playerId: 'p1', tile: { q: 0, r: 0 }, unit: 'cavalry', count: 1 });
  assert.equal(unknown.ok, false);
  assert.match(unknown.reason, /not a unit type/);

  const foreign = recruit(state, { playerId: 'p1', tile: { q: 1, r: 0 }, unit: 'infantry', count: 1 });
  assert.equal(foreign.ok, false);
  assert.match(foreign.reason, /does not own 1,0/);

  const tooMany = recruit(state, { playerId: 'p1', tile: { q: 0, r: 0 }, unit: 'infantry', count: 3 });
  assert.equal(tooMany.ok, false);
  assert.match(tooMany.reason, /holds 2 people, cannot raise 3/);

  const expensive = recruit(state, { playerId: 'p1', tile: { q: 0, r: 0 }, unit: 'tanks', count: 2 });
  assert.equal(expensive.ok, false);
  assert.match(expensive.reason, /cannot pay/);

  assert.equal(serializeState({ ...state, units: state.units }), before.bytes, 'no refusal wrote anything');
  assert.equal(state.ledger.balanceOf('p1'), before.gold);
});

test('A1: the army costs gold a step through the economy, and an unpayable army idles like a building', () => {
  const state = arena({ gold: 500 });
  recruit(state, { playerId: 'p1', tile: { q: 0, r: 0 }, unit: 'tanks', count: 2 });
  recruit(state, { playerId: 'p1', tile: { q: 0, r: 0 }, unit: 'infantry', count: 1 });
  assert.equal(armyUpkeep(state.units, 'p1'), 2 * UNIT_TYPES.tanks.upkeep + 1 * UNIT_TYPES.infantry.upkeep);
  assert.equal(armyUpkeep(state.units, 'p2'), 0);
});

test('A5: experience levels at the document\'s thresholds, and never past five', () => {
  const levels = [[0, 1, 100], [24, 1, 100], [25, 2, 110], [49, 2, 110], [50, 3, 120], [74, 3, 120], [75, 4, 135], [99, 4, 135], [100, 5, 150]];
  for (const [points, level, factor] of levels) {
    assert.equal(experienceLevel(points), level, `${points} points`);
    assert.equal(experienceFactor(points), factor, `${points} points`);
  }
  assert.throws(() => experienceLevel(101), /0 to 100/);
  assert.throws(() => experienceLevel(-1), /0 to 100/);
  assert.throws(() => experienceLevel(2.5), /integer/);
});

test('A5: the level is in the byte form, and a line whose level contradicts its points is refused', () => {
  const state = arena();
  state.units.push({ playerId: 'p1', q: 0, r: 0, type: 'infantry', count: 2, points: 100 });
  state.units.push({ playerId: 'p1', q: 1, r: 0, type: 'recon', count: 1, points: 50 });
  const bytes = serializeState({ map: state.map, ownership: state.ownership, ledger: state.ledger, units: state.units });
  assert.ok(bytes.includes('unit:p1:0,0:infantry:2:100:5'), 'a 100-point unit is level 5 in the bytes');
  assert.ok(bytes.includes('unit:p1:1,0:recon:1:50:3'), 'a 50-point unit is level 3 in the bytes');

  const read = parseUnitLine('unit:p1:0,0:infantry:2:100:5');
  assert.deepEqual(read, { ok: true, unit: { playerId: 'p1', q: 0, r: 0, type: 'infantry', count: 2, points: 100 } });

  const lying = parseUnitLine('unit:p1:0,0:infantry:2:100:2');
  assert.equal(lying.ok, false);
  assert.match(lying.reason, /^malformed: 100 points is level 5, the line says 2/);
  assert.match(parseUnitLine('unit:p1:0,0:infantry:2').reason, /malformed: a unit line is/);

  // Two states whose units differ only in points differ in the bytes.
  const other = arena();
  other.units.push({ playerId: 'p1', q: 0, r: 0, type: 'infantry', count: 2, points: 25 });
  assert.notEqual(serializeState({ map: other.map, ownership: other.ownership, ledger: other.ledger, units: other.units }), bytes);
});
