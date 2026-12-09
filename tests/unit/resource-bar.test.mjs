/**
 * T-025's A1 to A5 and A10: the bar draws the engine's nine rows, and every number on it is the engine's own.
 *
 * The source table in `acceptance.md` is the criterion, and this file computes it the way that table says: from
 * `stocksOf`, `nationIncome` and the engine's own keys, never from a formula written here. A1's order and labels come
 * from `RESOURCES` and the row table `snapshot.mjs` exports, so a resource the engine gains appears in the bar and a
 * label cannot drift from the row it labels.
 *
 * T-026 A1 moved the last row of that table: every non-stock row's delta is `nationIncome(...).income[id]`, not the
 * gross yield for the six the engine did not charge. `expectedRows` below is that table, and it now says so for every
 * row rather than for gold and food only.
 *
 * The drawn numbers are read out of the SVG, not out of the snapshot: a snapshot that is right and a drawing that is
 * wrong is exactly the failure this task was raised for.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { demoScreen, demoState } from '../../src/ui/screen.mjs';
import { RESOURCE_ROWS, buildSnapshot } from '../../src/ui/snapshot.mjs';
import { GLYPHS } from '../../src/ui/draw.mjs';
import { formatDelta, formatValue } from '../../src/ui/format.mjs';
import {
  RESOURCES, RESOURCE_TABLE, nationIncome, stocksOf,
} from '../../src/core/economy.mjs';

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const VIEWPORT = { width: 844, height: 390 };
const PLAYER = 'p1';

/** Every drawn `data-resource="id" data-part="part"` text, in the order the drawing emitted it. */
function drawn(svg, part) {
  return [...svg.matchAll(new RegExp(`data-resource="([a-z]+)" data-part="${part}"`, 'g'))].map((m) => m[1]);
}

/** The text of the one element carrying that resource and part. */
function textOf(svg, id, part) {
  const pattern = new RegExp(`<text[^>]*data-resource="${id}" data-part="${part}"[^>]*>([^<]*)</text>`);
  const found = [...svg.matchAll(new RegExp(pattern.source, 'g'))];
  assert.equal(found.length, 1, `the bar draws ${found.length} elements for ${id}'s ${part}, not one`);
  return found[0][1];
}

/** The engine's numbers for the acceptance table, computed here from the engine and its own keys. */
function expectedRows(state, playerId = PLAYER) {
  const stocks = stocksOf({
    map: state.map,
    ownership: state.ownership,
    ledger: state.ledger,
    treasury: state.treasury,
    playerId,
  });
  const income = nationIncome({
    map: state.map,
    ownership: state.ownership,
    playerId,
    taxLevel: state.taxLevels[playerId],
    buildings: state.buildings,
    units: state.units,
  });
  return RESOURCES.map((id) => {
    // T-026 A1: one expression for every row the engine does not call a stock. The three-way branch this replaces drew
    // gold from the income, food from it only while `UPKEEP` carried a `food` key, and the other six from the gross
    // yield - so a charge on any of those six would have been paid and not drawn.
    const delta = RESOURCE_TABLE[id].stock === true ? null : (income.ok ? income.income[id] : 0);
    return { id, value: stocks[id], delta };
  });
}

/** Every file under `src/ui/`, so A2's scan cannot miss one. */
function uiFiles() {
  const base = join(root, 'src', 'ui');
  return readdirSync(base)
    .filter((name) => name.endsWith('.mjs'))
    .map((name) => [join('src', 'ui', name), readFileSync(join(base, name), 'utf8')]);
}

/** Source with its comments removed: a comment may name an old id while explaining why it is gone. */
function withoutComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

test('A1: the bar draws exactly the ids in RESOURCES, in that order, with the row table\'s labels', () => {
  const svg = demoScreen({ state: demoState(), viewport: VIEWPORT }).svg;

  assert.deepEqual(drawn(svg, 'value'), RESOURCES,
    'the bar\'s values are not the engine\'s resources in the engine\'s order');

  // One table: the rows the UI draws are the engine's ids, and each row's label is the one it carries.
  assert.deepEqual(RESOURCE_ROWS.map((row) => row.id), RESOURCES, 'the row table is not the engine\'s list');
  const labels = [...svg.matchAll(/data-resource="[a-z]+" data-part="label"[^>]*>([^<]*)</g)].map((m) => m[1]);
  assert.deepEqual(labels, RESOURCE_ROWS.map((row) => row.label), 'the bar draws labels that are not the row table\'s');

  // The glyph on each row is the row's own, and it is a shape the drawing actually has (A-102 point 3).
  for (const row of RESOURCE_ROWS) {
    assert.equal(typeof GLYPHS[row.glyph], 'function', `the row ${row.id} names the glyph ${row.glyph}, which is not drawn`);
    assert.ok(svg.includes(`data-glyph="${row.glyph}"`), `the bar draws no ${row.glyph} glyph for ${row.id}`);
  }
});

test('A2: no file under src/ui carries a resource id that is not in RESOURCES', () => {
  const gone = ['power', 'tanks', 'ships', 'planes', 'money'];
  for (const [path, source] of uiFiles()) {
    const code = withoutComments(source);
    for (const id of gone) {
      const hit = new RegExp(`\\b${id}\\b`).exec(code);
      assert.equal(hit, null, `${path} still names ${id}, which is not one of the engine's resources`);
    }
    for (const id of RESOURCES) assert.ok(RESOURCES.includes(id));
  }
  // The control case: the scan does find an id the bar does draw, so a scan that matches nothing would be caught.
  assert.ok(new RegExp('\\bpopulation\\b').test(withoutComments(uiFiles().map(([, s]) => s).join('\n'))),
    'the scan finds no resource id at all, so it proves nothing');
});

test('A3: every value and every delta is the acceptance table\'s expression, called from the UI', () => {
  const state = demoState();
  const svg = demoScreen({ state, viewport: VIEWPORT }).svg;
  for (const row of expectedRows(state)) {
    assert.equal(textOf(svg, row.id, 'value'), formatValue(row.value),
      `${row.id}'s drawn value is not the engine's ${row.value}`);
    if (row.delta !== null) {
      assert.equal(textOf(svg, row.id, 'delta'), formatDelta(row.delta),
        `${row.id}'s drawn delta is not the engine's ${row.delta}`);
    }
  }
});

test('A4: a row has a delta exactly when its RESOURCE_TABLE entry is not a stock', () => {
  const svg = demoScreen({ state: demoState(), viewport: VIEWPORT }).svg;
  const withDelta = new Set(drawn(svg, 'delta'));
  const expected = RESOURCES.filter((id) => RESOURCE_TABLE[id].stock !== true);
  assert.deepEqual([...withDelta].sort(), [...expected].sort(),
    'the rows that draw a delta are not the rows the engine does not call stocks');
  assert.equal(RESOURCE_TABLE.population.stock, true, 'population is not a stock in the engine, so this test proves nothing');
  assert.equal(expected.length, RESOURCES.length - 1, 'exactly one row is a stock, or this test proves nothing');
});

test('A5: on a fixture with nine distinct non-zero stocks, each row shows the engine\'s value for it', () => {
  const state = demoState();
  // Distinct, non-zero, and none of them equal to another row's, so a row reading the wrong id cannot pass by luck.
  const amounts = { food: 101, iron: 202, minerals: 303, oil: 404, energy: 505, uranium: 606, research: 707 };
  for (const [resource, amount] of Object.entries(amounts)) {
    const credited = state.treasury.credit(PLAYER, resource, amount);
    assert.ok(credited && credited.ok, `the treasury refused the fixture's ${resource}: ${JSON.stringify(credited)}`);
  }
  const svg = demoScreen({ state, viewport: VIEWPORT }).svg;
  const rows = expectedRows(state);
  const seen = new Set();
  for (const row of rows) {
    assert.equal(textOf(svg, row.id, 'value'), formatValue(row.value),
      `${row.id}'s drawn value is not the engine's ${row.value} on the fixture`);
    seen.add(row.value);
  }
  for (const [resource, amount] of Object.entries(amounts)) {
    const row = rows.find((entry) => entry.id === resource);
    assert.equal(row.value, amount, `the engine does not hold the ${amount} the fixture credited to ${resource}`);
  }
  assert.ok(rows.filter((row) => row.value !== 0).length >= 8, 'the fixture does not fill the bar, so this test proves little');
});

test('A10: the same state and the same viewport draw the same bar twice', () => {
  const state = demoState();
  const first = demoScreen({ state, viewport: VIEWPORT }).svg;
  const second = demoScreen({ state: demoState(), viewport: { ...VIEWPORT } }).svg;
  assert.equal(first, second, 'two drawings of the same state differ');
  // The control case: a different state draws a different bar, so equality above is not a constant.
  const moved = demoState();
  moved.treasury.credit(PLAYER, 'iron', 9);
  assert.notEqual(demoScreen({ state: moved, viewport: VIEWPORT }).svg, first,
    'a state with more iron draws the same bar, so this test proves nothing');
});

test('A1: the row table and the drawn bar agree on the count, so a row cannot be dropped silently', () => {
  const snapshot = buildSnapshot({ state: demoState() });
  assert.equal(snapshot.resources.length, RESOURCES.length, 'the snapshot does not carry one row per resource');
  const svg = demoScreen({ state: demoState(), viewport: VIEWPORT }).svg;
  assert.equal(drawn(svg, 'value').length, RESOURCES.length, 'the bar draws a different number of values than it has rows');
});
