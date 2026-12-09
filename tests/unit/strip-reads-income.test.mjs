/**
 * T-026 A1: the strip draws the income, not the yield.
 *
 * Before this task `src/ui/snapshot.mjs` drew gold from the income function, food from it only while `UPKEEP` happened to
 * carry a `food` key, and the other six resources from the gross yield. The settlement and the ledger move by the net, so a
 * charge on any of those six would have been paid and not drawn. This test holds every non-stock row's drawn delta to the
 * income function's answer for it, and to what the settlement reports, with no list of resources in the test: the rows are
 * `RESOURCES` filtered by `RESOURCE_TABLE`, so a ninth resource is covered the day it exists.
 *
 * The third charge the acceptance asks for is not in this file. `UPKEEP` is frozen, so the round adds a row to it by a
 * temporary edit of `src/core/economy.mjs`, runs this file, and reverts; the runs are in
 * `loop/tasks/T-026-the-strip-draws-its-income/evidence/t026-mutations.out.txt`. This file is the thing those runs measure and
 * it passes on the unmutated tree.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { demoState, drawState } from '../../src/ui/screen.mjs';
import { formatDelta } from '../../src/ui/format.mjs';
import { RESOURCES, RESOURCE_TABLE, nationIncome } from '../../src/core/economy.mjs';
import { recruit } from '../../src/core/army.mjs';
import { step } from '../../src/core/simulation.mjs';
import { pocketTiles } from '../../src/core/attrition.mjs';
import { key } from '../../src/core/hex.mjs';
import { tilesInOrder } from '../../src/core/map.mjs';

const VIEWPORT = { width: 844, height: 390 };
const P1 = 'p1';
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function drawnDelta(svg, id) {
  const needle = `data-resource="${id}" data-part="delta"`;
  const found = [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)].filter((match) => match[1].includes(needle));
  assert.equal(found.length, 1, `expected exactly one drawn delta for ${id}, found ${found.length}`);
  const raw = found[0][2];
  const value = Number(raw.replace(/[^0-9-]/g, ''));
  assert.ok(Number.isInteger(value), `${id}'s delta reads ${JSON.stringify(raw)}, which is not an integer`);
  assert.equal(formatDelta(value), raw, `${id}'s delta reads ${JSON.stringify(raw)}, which is not exactly a drawn integer`);
  return value;
}

/**
 * The page's demo state with an army, a factory and a tax level that is not the default, so gold, food, minerals and the
 * unit upkeep all carry a number. The treasury holds research, which nothing charges today and which makes the third
 * charge of the round's mutation runs payable without retuning anything.
 */
function fixture() {
  const state = demoState();
  const order = new Map(tilesInOrder(state.map).map((tile, index) => [key(tile.q, tile.r), index]));
  const owned = state.ownership.ownedTiles(P1).sort((a, b) => order.get(key(a.q, a.r)) - order.get(key(b.q, b.r)));
  const [armyTile, cityTile] = owned;
  const raised = recruit(state, { type: 'recruit', playerId: P1, tile: armyTile, unit: 'infantry', count: 2 });
  assert.equal(raised.ok, true, `the fixture could not raise its army: ${raised.reason}`);
  const built = state.buildings.build({
    map: state.map, ownership: state.ownership, ledger: state.ledger, treasury: state.treasury,
    playerId: P1, tile: cityTile, type: 'factory',
  });
  assert.equal(built.ok, true, `the fixture could not build its factory: ${built.reason}`);
  state.taxLevels[P1] = 'high';
  state.treasury.credit(P1, 'research', 50);
  assert.equal(pocketTiles({ map: state.map, ownership: state.ownership, playerId: P1 }).size, 0,
    'the fixture put p1 in a pocket, where attrition would move the number under the test');
  return state;
}

const rows = RESOURCES.filter((id) => RESOURCE_TABLE[id].stock !== true);

test('A1: every non-stock resource\'s drawn delta is the income function\'s number and the settlement\'s', () => {
  const state = fixture();
  const { svg } = drawState({ state, selected: { playerId: P1 }, viewport: VIEWPORT });

  const answer = nationIncome({
    map: state.map, ownership: state.ownership, playerId: P1, taxLevel: state.taxLevels[P1],
    buildings: state.buildings, units: state.units,
  });
  assert.equal(answer.ok, true, `the income function refused: ${answer.reason}`);
  assert.ok(rows.length > 0, 'the engine has no non-stock resource to check');

  const stepped = step({ state, commands: [{ type: 'end-step', playerId: P1 }] });
  const settlement = stepped.outcomes[0];
  assert.equal(settlement.ok, true, `the settlement refused: ${settlement.reason}`);
  assert.equal(settlement.idle, false, 'the settlement idled, so its income is not the one the strip forecasts');

  for (const id of rows) {
    assert.ok(Object.hasOwn(answer.income, id), `${id}: the income function carries no number for it, so the strip has nothing to read`);
    const drawn = drawnDelta(svg, id);
    assert.equal(drawn, answer.income[id],
      `${id}: the strip draws ${drawn}, the income function says ${answer.income[id]}`);
    assert.equal(drawn, settlement.income[id],
      `${id}: the strip draws ${drawn}, the settlement reports ${settlement.income[id]}`);
  }
});

test('A1: the population chip, the one stock, draws no delta', () => {
  const { svg } = drawState({ state: fixture(), selected: { playerId: P1 }, viewport: VIEWPORT });
  assert.equal(svg.includes('data-resource="population" data-part="delta"'), false, 'the stock row draws a delta');
});

test('A1: the strip keeps no per-resource exception - nothing in snapshot.mjs asks which keys UPKEEP carries', () => {
  const source = readFileSync(join(root, 'src', 'ui', 'snapshot.mjs'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
  assert.equal(/hasOwn\(\s*UPKEEP/.test(source), false, 'snapshot.mjs still tests whether UPKEEP carries a key');
  assert.equal(source.includes('foodIsCharged'), false, 'snapshot.mjs still carries the foodIsCharged exception');
  assert.equal(/\bUPKEEP\b/.test(source), false, 'snapshot.mjs still reads UPKEEP');
});
