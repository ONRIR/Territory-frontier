/**
 * T-012 A2, A3 and A4: the formula, the three fights D-008 works out by hand, capture, loss and
 * bombardment.
 *
 * The supply numbers are not invented here: a tile with no warehouse is at T-010's floor of 10, which
 * D-004's clamp turns into 25, and a warehouse tile is 100. That is exactly what D-008's arithmetic
 * assumes, so the fight the record works out by hand is the fight the code fights.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { createTreasury } from '../../src/core/economy.mjs';
import { createBuildings } from '../../src/core/buildings.mjs';
import { ENGINEER_BONUS, POINTS_PER_WIN, powerOf, terrainFactor } from '../../src/core/combat.mjs';
import { experienceLevel, move, unitType } from '../../src/core/army.mjs';
import { serializeState } from '../../src/core/serialize.mjs';

/**
 * A two-tile arena: `p1` owns (0,0), `p2` owns (gap,0). A warehouse on a side's tile puts its supply at
 * 100; without one it is at the floor, so S clamps to 25.
 */
function arena({ terrain = 'plains', gap = 1, p1Warehouse = false, p2Warehouse = false } = {}) {
  const tiles = new Map();
  for (let q = 0; q < 8; q += 1) {
    for (let r = 0; r < 3; r += 1) tiles.set(`${q},${r}`, { q, r, terrain, population: 6, resource: 'none' });
  }
  const map = { width: 8, height: 3, seed: 11, tiles };
  const ownership = createOwnership();
  const ledger = createLedger({ p1: 5000, p2: 5000 });
  const treasury = createTreasury({ p1: {}, p2: {} });
  const buildings = createBuildings();
  ownership.claim({ q: 0, r: 0 }, 'p1', map);
  ownership.claim({ q: gap, r: 0 }, 'p2', map);
  const state = { map, ownership, ledger, treasury, buildings, units: [], taxLevels: { p1: 'medium', p2: 'medium' }, tick: 0 };
  if (p1Warehouse) assert.equal(buildings.build({ map, ownership, ledger, treasury, playerId: 'p1', tile: { q: 0, r: 0 }, type: 'warehouse', level: 1 }).ok, true);
  if (p2Warehouse) assert.equal(buildings.build({ map, ownership, ledger, treasury, playerId: 'p2', tile: { q: gap, r: 0 }, type: 'warehouse', level: 1 }).ok, true);
  return state;
}

const stack = (playerId, q, r, type, count, points = 0) => ({ playerId, q, r, type, count, points });

test('A2: P for known B, T, S and E, computed by name', () => {
  const state = arena({ p1Warehouse: true });
  const units = [stack('p1', 0, 0, 'tanks', 2)];
  const power = powerOf({ map: state.map, ownership: state.ownership, buildings: state.buildings, playerId: 'p1', tile: state.map.tiles.get('0,0'), units, role: 'defender' });
  assert.equal(power.ok, true);
  assert.deepEqual({ B: power.B, T: power.T, S: power.S, E: power.E }, { B: 20, T: 100, S: 94, E: 100 });
  assert.equal(power.P, 20 * 100 * 94 * 100);
  assert.equal(power.P, 18_800_000);
});

test('A2: each factor moves P in its stated direction with the others held', () => {
  const flat = arena({ p1Warehouse: true });
  const mountain = arena({ terrain: 'mountains', p1Warehouse: true });
  const units = [stack('p1', 0, 0, 'tanks', 2)];
  const power = (state, role = 'defender') => powerOf({
    map: state.map, ownership: state.ownership, buildings: state.buildings, playerId: 'p1',
    tile: state.map.tiles.get('0,0'), units, role,
  });

  // T: the same force on harder ground is worth more defending and less attacking; B, S and E are held.
  const onPlains = power(flat);
  const onMountains = power(mountain);
  assert.equal(onMountains.B, onPlains.B);
  assert.equal(onMountains.S, onPlains.S);
  assert.equal(onMountains.E, onPlains.E);
  assert.equal(onPlains.T, 100);
  assert.equal(onMountains.T, 145);
  assert.ok(onMountains.P > onPlains.P, 'the defender is worth more on mountains');
  assert.equal(power(mountain, 'attacker').T, 55);
  assert.ok(power(mountain, 'attacker').P < power(flat, 'attacker').P, 'the attacker is worth less on mountains');

  // S: the same force on a supplied tile is worth more than on an unsupplied one.
  const dry = arena({ p1Warehouse: false });
  const wet = power(flat);
  const thirsty = power(dry);
  assert.equal(thirsty.B, wet.B);
  assert.equal(thirsty.T, wet.T);
  assert.equal(thirsty.E, wet.E);
  assert.equal(wet.S, 94);
  assert.equal(thirsty.S, 25, 'T-010 gives 10 with no source and D-004 clamps it to 25');
  assert.ok(wet.P > thirsty.P, 'supply raises P');

  // E: the same force with 100 points is worth more than the same force with none.
  const green = power(flat);
  const veteran = powerOf({
    map: flat.map, ownership: flat.ownership, buildings: flat.buildings, playerId: 'p1',
    tile: flat.map.tiles.get('0,0'), units: [stack('p1', 0, 0, 'tanks', 2, 100)], role: 'defender',
  });
  assert.equal(veteran.B, green.B);
  assert.equal(veteran.T, green.T);
  assert.equal(veteran.S, green.S);
  assert.equal(veteran.E, 150);
  assert.ok(veteran.P > green.P, 'experience raises P');
});

test('A3: a supplied, experienced smaller force beats a larger unsupplied one, and the same fight reversed loses', () => {
  // Fight 1, D-008: ten unsupplied green infantry attack six supplied veterans on plains.
  const one = arena({ p1Warehouse: false, p2Warehouse: true });
  one.units.push(stack('p1', 0, 0, 'infantry', 10));
  one.units.push(stack('p2', 1, 0, 'infantry', 6, 50));
  const first = move(one, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, unit: 'infantry', count: 10 });
  assert.equal(first.ok, true);
  assert.equal(first.attackerPower, 15_000_000);
  assert.equal(first.defenderPower, 54_144_000);
  assert.equal(first.attackerWon, false);
  assert.equal(one.ownership.ownerOf({ q: 1, r: 0 }), 'p2', 'the six hold their ground');

  // Fight 2, D-008: the same six attack the same ten on the ten's home ground, and lose.
  const two = arena({ p1Warehouse: true, p2Warehouse: true });
  two.units.push(stack('p1', 0, 0, 'infantry', 6, 50));
  two.units.push(stack('p2', 1, 0, 'infantry', 10));
  const second = move(two, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, unit: 'infantry', count: 6 });
  assert.equal(second.ok, true);
  assert.equal(second.attackerPower, 40_608_000);
  assert.equal(second.defenderPower, 72_000_000);
  assert.equal(second.attackerWon, false);
  assert.equal(two.ownership.ownerOf({ q: 1, r: 0 }), 'p2');

  // Fight 3, D-008: numbers still decide. Forty unsupplied infantry take the six veterans' tile.
  const three = arena({ p1Warehouse: false, p2Warehouse: true });
  three.units.push(stack('p1', 0, 0, 'infantry', 40));
  three.units.push(stack('p2', 1, 0, 'infantry', 6, 50));
  const third = move(three, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, unit: 'infantry', count: 40 });
  assert.equal(third.ok, true);
  assert.equal(third.attackerPower, 60_000_000);
  assert.equal(third.defenderPower, 54_144_000);
  assert.equal(third.attackerWon, true);
  assert.equal(third.captured, true);
  assert.equal(three.ownership.ownerOf({ q: 1, r: 0 }), 'p1');
});

test('A4: a won fight changes the owner and the loser\'s units go; a lost fight changes no ownership', () => {
  const won = arena({ p1Warehouse: true, p2Warehouse: true });
  won.units.push(stack('p1', 0, 0, 'tanks', 6));
  won.units.push(stack('p2', 1, 0, 'infantry', 2));
  const result = move(won, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, unit: 'tanks', count: 6 });
  assert.equal(result.attackerWon, true);
  assert.equal(result.captured, true);
  assert.equal(won.ownership.ownerOf({ q: 1, r: 0 }), 'p1');
  assert.equal(won.units.filter((unit) => unit.playerId === 'p2').length, 0, 'the loser\'s stack is gone');
  assert.ok(won.units.some((unit) => unit.playerId === 'p1' && unit.q === 1 && unit.r === 0), 'the winners stand on the captured tile');

  const lost = arena({ p1Warehouse: true, p2Warehouse: true });
  lost.units.push(stack('p1', 0, 0, 'infantry', 8));
  lost.units.push(stack('p2', 1, 0, 'tanks', 10));
  const beaten = move(lost, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, unit: 'infantry', count: 8 });
  assert.equal(beaten.attackerWon, false);
  assert.equal(lost.ownership.ownerOf({ q: 1, r: 0 }), 'p2', 'a lost fight changes no ownership');
  const after = lost.units.filter((unit) => unit.playerId === 'p1');
  assert.equal(after.length, 1, 'the attacker\'s survivors stay on the tile they attacked from');
  assert.equal(after[0].q, 0);
  assert.equal(after[0].r, 0);
  // Proportional losses: 8 infantry against 10 tanks keep floor(8 x 44,160,000 / 114,160,000) = 3.
  assert.equal(after[0].count, 3);
  assert.equal(lost.units.filter((unit) => unit.playerId === 'p2')[0].count, 6, 'the defender kept floor(10 x 70/114.16) = 6');
});

test('A4: a tie holds the tile for the defender', () => {
  // Equal power exactly: four attacking infantry are B 24 at S 25, three defending infantry are B 24 at
  // S 25, because the attacker's attack and the defender's defence are what count.
  const state = arena({ p1Warehouse: false, p2Warehouse: false });
  state.units.push(stack('p1', 0, 0, 'infantry', 4));
  state.units.push(stack('p2', 1, 0, 'infantry', 3));
  const tied = move(state, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, unit: 'infantry', count: 4 });
  assert.equal(tied.attackerPower, tied.defenderPower);
  assert.equal(tied.attackerWon, false);
  assert.equal(state.ownership.ownerOf({ q: 1, r: 0 }), 'p2');
});

test('A4 and D-006: a won fight beyond one hex bombards and takes nothing; a type that cannot reach is refused', () => {
  const bomb = arena({ gap: 2, p1Warehouse: true, p2Warehouse: true });
  bomb.units.push(stack('p1', 0, 0, 'artillery', 6));
  bomb.units.push(stack('p2', 2, 0, 'infantry', 6));
  const shelled = move(bomb, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 2, r: 0 }, unit: 'artillery', count: 6 });
  assert.equal(shelled.ok, true);
  assert.equal(shelled.bombarded, true);
  assert.equal(shelled.attackerWon, true);
  assert.equal(shelled.captured, false);
  assert.equal(bomb.ownership.ownerOf({ q: 2, r: 0 }), 'p2', 'a bombardment takes no ground');
  assert.ok(bomb.units.filter((unit) => unit.playerId === 'p2')[0].count < 6, 'the defenders were hurt');

  // Artillery shoots 3 hexes: at 4 it is refused rather than silently firing at 1.
  const far = arena({ gap: 4, p1Warehouse: true, p2Warehouse: true });
  far.units.push(stack('p1', 0, 0, 'artillery', 6));
  far.units.push(stack('p2', 4, 0, 'infantry', 6));
  const outOfRange = move(far, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 4, r: 0 }, unit: 'artillery', count: 6 });
  assert.equal(outOfRange.ok, false);
  assert.match(outOfRange.reason, /artillery shoots 3 hexes, 4,0 is 4 away/);

  // A range-1 type can never bombard.
  const short = arena({ gap: 2, p1Warehouse: true, p2Warehouse: true });
  short.units.push(stack('p1', 0, 0, 'infantry', 6));
  short.units.push(stack('p2', 2, 0, 'infantry', 6));
  const cannot = move(short, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 2, r: 0 }, unit: 'infantry', count: 6 });
  assert.equal(cannot.ok, false);
  assert.match(cannot.reason, /infantry shoots 1 hexes, 2,0 is 2 away/);
});

/** The canonical bytes of a match state, as `serialize.mjs` writes them. */
function bytes(state) {
  return serializeState({
    map: state.map,
    ownership: state.ownership,
    ledger: state.ledger,
    treasury: state.treasury,
    buildings: state.buildings,
    tick: state.tick,
    units: state.units,
  });
}

test('A5 and D-005: a won fight moves the winner\'s points by POINTS_PER_WIN, the loser gains nothing, and 100 is the cap', () => {
  // A record at 20 points that wins lands on 20 + 25 = 45, which is level 2 (25-49).
  const won = arena({ p1Warehouse: true, p2Warehouse: true });
  won.units.push(stack('p1', 0, 0, 'tanks', 6, 20));
  won.units.push(stack('p2', 1, 0, 'infantry', 2));
  const result = move(won, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, unit: 'tanks', count: 6 });
  assert.equal(result.ok, true);
  assert.equal(result.attackerWon, true);
  assert.equal(result.recordsGained, 1, 'exactly one surviving record gained');
  const winners = won.units.filter((unit) => unit.playerId === 'p1');
  assert.equal(winners.length, 1);
  assert.equal(winners[0].points, 20 + POINTS_PER_WIN);
  assert.equal(winners[0].points, 45);
  assert.equal(experienceLevel(winners[0].points), 2, 'A5: 45 points is level 2');
  assert.equal(won.units.filter((unit) => unit.playerId === 'p2').length, 0, 'the beaten side holds nothing to gain');

  // A beaten attacker gains nothing, and the defender that held the tile does.
  const lost = arena({ p1Warehouse: false, p2Warehouse: true });
  lost.units.push(stack('p1', 0, 0, 'infantry', 10, 20));
  lost.units.push(stack('p2', 1, 0, 'infantry', 6, 20));
  const beaten = move(lost, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, unit: 'infantry', count: 10 });
  assert.equal(beaten.attackerWon, false);
  assert.equal(beaten.recordsGained, 1, 'the defender that won gained');
  const attackers = lost.units.filter((unit) => unit.playerId === 'p1');
  assert.ok(attackers.length >= 1, 'the attacker has survivors to check');
  assert.deepEqual(attackers.map((unit) => unit.points), attackers.map(() => 20), 'a beaten attacker gained nothing');
  assert.equal(lost.units.filter((unit) => unit.playerId === 'p2')[0].points, 45, 'the defender that held is at 45');

  // A winner already at 100 stays at 100 and reports no gain, rather than climbing past the cap.
  const capped = arena({ p1Warehouse: true, p2Warehouse: true });
  capped.units.push(stack('p1', 0, 0, 'tanks', 6, 100));
  capped.units.push(stack('p2', 1, 0, 'infantry', 2));
  const atCap = move(capped, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, unit: 'tanks', count: 6 });
  assert.equal(atCap.attackerWon, true);
  assert.equal(atCap.recordsGained, 0, 'nothing was gained at the cap');
  assert.equal(capped.units.filter((unit) => unit.playerId === 'p1')[0].points, 100);
});

test('A2 and D-003: engineers raise the defender\'s terrain factor by 10 each up to a cap of 30, and never the attacker\'s', () => {
  const on = (state, units, role = 'defender') => powerOf({
    map: state.map,
    ownership: state.ownership,
    buildings: state.buildings,
    playerId: 'p1',
    tile: state.map.tiles.get('0,0'),
    units,
    role,
  });
  const infantry = stack('p1', 0, 0, 'infantry', 6);
  const engineers = (count) => stack('p1', 0, 0, 'engineers', count);

  const none = on(arena({ p1Warehouse: true }), [infantry]);
  const two = on(arena({ p1Warehouse: true }), [infantry, engineers(2)]);
  const three = on(arena({ p1Warehouse: true }), [infantry, engineers(3)]);
  const four = on(arena({ p1Warehouse: true }), [infantry, engineers(4)]);

  assert.equal(none.T, 100, 'plains with no engineers is 100');
  assert.equal(two.T, 120, 'two engineers add 2 x 10');
  assert.equal(two.T, terrainFactor(1, 'defender', 2 * ENGINEER_BONUS), 'the factor is the one the derivation gives for two engineers');
  assert.equal(three.T, 130, 'three engineers reach the cap of 30 exactly');
  assert.equal(four.T, 130, 'a fourth engineer adds nothing past the cap');

  // B moves too, because an engineer's own defence is part of the stack; P therefore rises by more
  // than the terrain ratio alone, and 1.2x is the floor that shows the bonus reached the product.
  assert.equal(two.B - none.B, 2 * unitType('engineers').defence);
  assert.ok(two.P >= none.P * 1.2, `P ${two.P} is at least 1.2x the same stack without engineers (${none.P})`);

  // The same stack attacking gets no bonus: the factor belongs to the side that holds the ground.
  const attacking = on(arena({ p1Warehouse: true }), [infantry, engineers(2)], 'attacker');
  assert.equal(attacking.T, 100, 'two engineers in an attacking stack add nothing to its terrain factor');
});

test('D-006 and the plan\'s shuffled-records risk: the same fight in any array order gives the same result', () => {
  const attackers = () => [stack('p1', 0, 0, 'tanks', 4, 25), stack('p1', 0, 0, 'infantry', 6)];
  const defenders = () => [stack('p2', 1, 0, 'anti-air', 3), stack('p2', 1, 0, 'infantry', 5, 50)];
  const build = (reversed) => {
    const state = arena({ p1Warehouse: true, p2Warehouse: true });
    const a = attackers();
    const d = defenders();
    state.units.push(...(reversed ? [...a].reverse() : a), ...(reversed ? [...d].reverse() : d));
    return state;
  };
  const run = (state) => move(state, { playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, unit: 'tanks', count: 4 });

  const forwards = build(false);
  const backwards = build(true);
  const one = run(forwards);
  const two = run(backwards);

  assert.equal(one.ok, true);
  assert.equal(two.ok, true);
  assert.deepEqual(
    { attackerPower: one.attackerPower, defenderPower: one.defenderPower, attackerLosses: one.attackerLosses, defenderLosses: one.defenderLosses },
    { attackerPower: two.attackerPower, defenderPower: two.defenderPower, attackerLosses: two.attackerLosses, defenderLosses: two.defenderLosses },
  );
  assert.equal(one.attackerWon, two.attackerWon);
  assert.equal(one.captured, two.captured);
  assert.equal(one.recordsGained, two.recordsGained);
  assert.equal(forwards.ownership.ownerOf({ q: 1, r: 0 }), backwards.ownership.ownerOf({ q: 1, r: 0 }));
  assert.equal(bytes(forwards), bytes(backwards), 'the two fights are byte-identical afterwards');
});
