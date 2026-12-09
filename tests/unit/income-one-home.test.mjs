/**
 * A1, A2, A4 and A5 of T-027: one home for a nation's income, one home for the idling answer, and the numbers unchanged.
 *
 * A1 is held by a static test rather than a behavioural one, and D-003 says why: a property test cannot see a second
 * computation that is written and never called, and a second computation is exactly what T-015's O-7 describes. The rule
 * below names the shared helper - `netOf` in `src/core/economy.mjs` - because O-3 showed that naming only `nationIncome`
 * contradicts section 2's shared subtraction.
 *
 * A5 is a golden taken on the tree before the change: the same fixture was run against `e1c002e`'s `economy.mjs` and
 * printed byte for byte, and the numbers below are that run's.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateMap, tilesInOrder } from '../../src/core/map.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import {
  canAfford,
  createTreasury,
  idleIncome,
  nationIncome,
  nationUpkeep,
  nationYield,
  stepEconomy,
  stocksOf,
} from '../../src/core/economy.mjs';
import { createBuildings } from '../../src/core/buildings.mjs';
import { createState, step } from '../../src/core/simulation.mjs';
import { decide } from '../../src/core/ai.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

/** A world with two nations, `tiles` land each, and optionally a city on p1's first tile. */
function world({ width = 24, height = 18, seed = 7, tiles = 60, city = false } = {}) {
  const map = generateMap({ width, height, seed });
  const ownership = createOwnership();
  const land = tilesInOrder(map).filter((tile) => tile.terrain !== 'water');
  let cursor = 0;
  for (const playerId of ['p1', 'p2']) {
    const start = land[cursor];
    assert.equal(ownership.setStart(playerId, start, map).ok, true);
    assert.equal(ownership.claim(start, playerId, map).ok, true);
    cursor += 1;
    let claimed = 1;
    while (claimed < tiles && cursor < land.length) {
      if (ownership.claim(land[cursor], playerId, map).ok) claimed += 1;
      cursor += 1;
    }
  }
  const state = createState({ width, height, seed, players: ['p1', 'p2'], budget: 100 });
  state.map = map;
  state.ownership = ownership;
  state.ledger = createLedger({ p1: 100, p2: 100 });
  state.treasury = createTreasury({ food: 20, iron: 5, wood: 5, stone: 5, cloth: 5, tools: 5 });
  state.buildings = createBuildings();
  if (city) {
    const first = ownership.ownedTiles('p1')[0];
    const built = state.buildings.build({
      map: state.map,
      ownership: state.ownership,
      ledger: state.ledger,
      treasury: state.treasury,
      playerId: 'p1',
      tile: { q: first.q, r: first.r },
      type: 'city',
      level: 1,
    });
    assert.equal(built.ok, true, `the fixture could not build: ${built.reason}`);
  }
  const sides = () => ({
    map: state.map, ownership: state.ownership, playerId: 'p1', buildings: state.buildings, units: state.units,
  });
  return { state, sides };
}

/** Leave p1 one gold short of its bill, which is the refusal every test here is about. */
function leaveShort(state) {
  const bill = nationUpkeep({
    map: state.map, ownership: state.ownership, playerId: 'p1', buildings: state.buildings, units: state.units,
  }).upkeep.gold;
  state.ledger.debit('p1', state.ledger.balanceOf('p1') - (bill - 1));
  return bill;
}

// ---------------------------------------------------------------------------------------------------------------------
// A1: the arithmetic has one home, and it is named.
// ---------------------------------------------------------------------------------------------------------------------

/** Every `.mjs` under the two source trees, with its text. */
function sourceFiles() {
  const found = [];
  for (const dir of ['src/core', 'src/ui']) {
    for (const name of readdirSync(join(ROOT, dir))) {
      if (name.endsWith('.mjs')) found.push({ path: `${dir}/${name}`, text: readFileSync(join(ROOT, dir, name), 'utf8') });
    }
  }
  return found;
}

/** The text with block comments and line comments removed, so a comment quoting the shape does not fail the rule. */
const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

/** The line range of `function netOf(` in the file that holds it, as a half-open [start, end) pair of line numbers. */
function sharedHelperRange(files) {
  for (const file of files) {
    const lines = stripComments(file.text).split('\n');
    const start = lines.findIndex((line) => /function\s+netOf\s*\(/.test(line));
    if (start === -1) continue;
    let depth = 0;
    for (let i = start; i < lines.length; i += 1) {
      for (const ch of lines[i]) {
        if (ch === '{') depth += 1;
        if (ch === '}') depth -= 1;
      }
      if (depth === 0 && i > start) return { file: file.path, start, end: i + 1 };
    }
  }
  return null;
}

// A yield's key less an upkeep's key, written either as an index expression or as a compound assignment.
const SHAPES = [
  /\b(?:yield|gross)\s*\[[^\]]*\]\s*-\s*[A-Za-z_$][\w$.]*\s*\[[^\]]*\]/,
  /[-+]\=\s*[A-Za-z_$][\w$.]*\.upkeep(?:\.|\[)/,
];

test('A1 the subtraction of an upkeep key from a yield key appears only inside the one shared helper', () => {
  const files = sourceFiles();
  const helper = sharedHelperRange(files);
  assert.ok(helper, 'there is no `function netOf(` in src/core or src/ui, so the shared helper A1 names is missing');

  const offenders = [];
  for (const file of files) {
    stripComments(file.text).split('\n').forEach((line, index) => {
      if (!SHAPES.some((shape) => shape.test(line))) return;
      const inside = file.path === helper.file && index >= helper.start && index < helper.end;
      if (!inside) offenders.push(`${file.path}:${index + 1}: ${line.trim()}`);
    });
  }
  assert.deepEqual(offenders, [],
    `an upkeep key is subtracted from a yield key outside ${helper.file}:${helper.start + 1}'s netOf:\n${offenders.join('\n')}`);
});

// ---------------------------------------------------------------------------------------------------------------------
// A2: every consumer reads the one function's result.
// ---------------------------------------------------------------------------------------------------------------------

test('A2 the refused branch reports the idling answer, not a second copy of it, and the settlement reports the other', () => {
  const { state, sides } = world({ city: true });
  leaveShort(state);

  // The branch itself, read where it returns its three answers: `step` carries the income and the upkeep through to the
  // outcome but not the yield, and adding a field to `step`'s shape is outside this task's four files.
  const refused = stepEconomy({
    map: state.map,
    ownership: state.ownership,
    ledger: state.ledger,
    treasury: state.treasury,
    buildings: state.buildings,
    units: state.units,
    playerId: 'p1',
    taxLevel: state.taxLevels.p1,
  });
  assert.equal(refused.ok, false);
  assert.equal(refused.idle, true, 'the fixture did not idle, so it is not the refusal under test');

  const idling = idleIncome({ ...sides(), taxLevel: state.taxLevels.p1 });
  assert.equal(idling.ok, true);
  assert.deepEqual(refused.income, idling.income, 'the refusal reports something other than the one function\'s idling answer');
  assert.deepEqual(refused.yield, idling.yield);
  assert.deepEqual(refused.upkeep, idling.upkeep);
  assert.equal(refused.short, idling.upkeep.gold - state.ledger.balanceOf('p1'));

  // And the two answers differ here, which is what makes the assertion above mean something: the settlement's charged
  // income is the idling answer less the building's production, and its gold is also charged the building's upkeep.
  const charged = nationIncome({ ...sides(), taxLevel: state.taxLevels.p1 });
  assert.equal(charged.ok, true);
  assert.notDeepEqual(charged.income, idling.income, 'the fixture does not make the two answers differ, so it proves nothing');
  // Resource by resource, the settlement's income is the idling answer plus the building's production, less the charges
  // D-005 does not apply to a refusal: the whole gold upkeep, and everything the idling answer leaves alone but the
  // population's food.
  for (const resource of Object.keys(charged.income)) {
    const idlingCharge = resource === 'food' ? idling.upkeep.food : 0;
    assert.equal(charged.income[resource] - idling.income[resource],
      (charged.yield[resource] - idling.yield[resource]) - (charged.upkeep[resource] ?? 0) + idlingCharge,
      `${resource}: the settlement's income is not the idling answer plus the building's production less its charges`);
  }
});

test('A2 a four-key injected engine still forecasts, and an injected nationIncome is the one that runs', () => {
  const { state } = world({ tiles: 30 });
  const engine = { canAfford, nationYield, nationUpkeep, observe: () => {} };
  assert.doesNotThrow(() => decide(state, 'p1', 7, [], engine),
    'decide threw on an engine injected with the four keys it took before this task, which is O-2');

  let calls = 0;
  const counted = (args) => { calls += 1; return nationIncome(args); };
  decide(state, 'p1', 7, [], { ...engine, nationIncome: counted });
  assert.ok(calls > 0, 'decide did not ask the nationIncome it was given');
});

// ---------------------------------------------------------------------------------------------------------------------
// A4: any two paths agree, on any map size, paying or not.
// ---------------------------------------------------------------------------------------------------------------------

test('A4 the settlement, the ledger and the forecast agree on every size, and the refusal agrees with the idling answer', () => {
  for (const size of [{ width: 16, height: 12 }, { width: 24, height: 18 }, { width: 32, height: 20 }]) {
    for (const city of [false, true]) {
      for (const paying of [true, false]) {
        const { state, sides } = world({ ...size, tiles: 30, city });
        if (!paying) leaveShort(state);
        const before = stocksOf({ map: state.map, ownership: state.ownership, ledger: state.ledger, treasury: state.treasury, playerId: 'p1' });
        const { outcomes } = step({ state, commands: [{ type: 'end-step', playerId: 'p1' }] });
        const outcome = outcomes[0];
        const label = `${size.width}x${size.height} city=${city} paying=${paying}`;
        assert.equal(outcome.ok, true, `${label}: the settlement refused for a reason other than the shortfall`);
        assert.equal(outcome.idle, !paying, `${label}: the settlement idled the wrong way`);

        const answer = paying
          ? nationIncome({ ...sides(), taxLevel: state.taxLevels.p1 })
          : idleIncome({ ...sides(), taxLevel: state.taxLevels.p1 });
        assert.equal(answer.ok, true, `${label}: ${answer.reason}`);
        assert.deepEqual(outcome.income, answer.income, `${label}: the reported income is not the one function's`);
        assert.deepEqual(outcome.upkeep, answer.upkeep, `${label}: the reported upkeep is not the one function's`);

        const after = stocksOf({ map: state.map, ownership: state.ownership, ledger: state.ledger, treasury: state.treasury, playerId: 'p1' });
        assert.equal(after.gold - before.gold, outcome.income.gold, `${label}: the ledger did not move by the reported gold`);
        assert.equal(state.ledger.balanceOf('p1'), after.gold, `${label}: the ledger and the stocks disagree on gold`);
      }
    }
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// A5: no number moves.
// ---------------------------------------------------------------------------------------------------------------------

test('A5 the refusal golden taken before the change is unchanged', () => {
  const { state } = world({ city: true });
  const bill = leaveShort(state);
  const before = stocksOf({ map: state.map, ownership: state.ownership, ledger: state.ledger, treasury: state.treasury, playerId: 'p1' });
  const { outcomes } = step({ state, commands: [{ type: 'end-step', playerId: 'p1' }] });
  const outcome = outcomes[0];
  const after = stocksOf({ map: state.map, ownership: state.ownership, ledger: state.ledger, treasury: state.treasury, playerId: 'p1' });

  assert.equal(bill, 37, 'the fixture\'s bill moved, so the golden below is not the same fixture');
  assert.deepEqual(outcome.income, {
    gold: 137, food: 77, iron: 42, minerals: 95, oil: 3, energy: 27, uranium: 34, research: 6,
  }, 'the refused step reports a different income than it did before T-027');
  assert.deepEqual(outcome.upkeep, { gold: 37, food: 41 }, 'the refused step reports a different bill than it did before T-027');
  assert.equal(outcome.shortfall, 1);
  assert.equal(before.gold, 36);
  assert.equal(after.gold, 173, 'the refused step moved gold by a different amount than it did before T-027');
  assert.equal(after.food - before.food, 77, 'the refused step moved food by a different amount than it did before T-027');
  for (const resource of Object.keys(before)) {
    if (resource === 'gold' || resource === 'food' || resource === 'population') continue;
    assert.equal(after[resource] - before[resource], outcome.income[resource], `${resource} did not move by the reported income`);
  }
});
