/**
 * T-025, A-102 point 1: the golden for the bar's new content, and the bar's numbers checked against the engine.
 *
 * `tests/unit/screen-a3-diff.test.mjs` keeps what it can still prove against T-017b's golden - the panels A3 does not
 * name, the rail and the leaderboard following the strip, the map frame - but the strip-level counts that used to be
 * read off there cannot be read off a six-chip base drawing and a nine-row bar, because every chip in the strip
 * differs. This file is where they live now: a golden of the shipped drawing at 844x390, and the bar's own content
 * checked against the engine rather than against the drawing.
 *
 * The golden is a committed file and not a drawing made at run time, because a golden produced by the code under test
 * cannot fail. What it pins is the bar's nine rows: an invented number, a lost glyph, a reordered row or a dropped
 * delta all change these bytes. Every value in it is recomputed here from `stocksOf`, `nationIncome` and `nationYield`,
 * so the golden is checked against the engine and not against itself.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { DEMO, demoState, demoScreen } from '../../src/ui/screen.mjs';
import {
  RESOURCES, RESOURCE_TABLE, UPKEEP, nationIncome, nationUpkeep, nationYield, stocksOf,
} from '../../src/core/economy.mjs';
import { armyUpkeep } from '../../src/core/army.mjs';
import { GLYPHS } from '../../src/ui/draw.mjs';
import { formatDelta, formatValue } from '../../src/ui/format.mjs';

const GOLDEN = readFileSync(fileURLToPath(new URL('./goldens/t025-bar-844x390.svg', import.meta.url)), 'utf8');

/** The strip's own group, as the drawing emits it. */
function stripOf(svg) {
  const match = svg.match(/<g data-panel="strip">\n([\s\S]*?)\n<\/g>/);
  assert.ok(match, 'the drawing has no strip panel');
  return match[1];
}

/** One chip part's text, by resource id and part name, in the order the strip draws them. */
function partsOf(strip) {
  const out = new Map();
  for (const match of strip.matchAll(/data-resource="([^"]+)" data-part="([a-z]+)">([^<]*)</g)) {
    const [, id, part, content] = match;
    if (!out.has(id)) out.set(id, {});
    out.get(id)[part] = content;
  }
  return out;
}

/** The ids in the order their labels are drawn. */
const orderOf = (strip) => [...strip.matchAll(/data-resource="([^"]+)" data-part="label"/g)].map((m) => m[1]);

/** The selected nation, computed the way the snapshot computes it: the lowest id that owns a tile. */
function selectedOf(state) {
  return [...new Set(state.ownership.entries().map(([, owner]) => owner))].sort()[0];
}

/** The acceptance table's nine values and deltas, computed here from the engine. */
function engineRows(state) {
  const playerId = selectedOf(state);
  const taxLevel = (state.taxLevels ?? {})[playerId] ?? 'medium';
  const args = {
    map: state.map,
    ownership: state.ownership,
    playerId,
    taxLevel,
    buildings: state.buildings,
    units: state.units ?? [],
  };
  const stocks = stocksOf({ ...args, ledger: state.ledger, treasury: state.treasury });
  const income = nationIncome(args);
  const produced = nationYield(args);
  assert.ok(income.ok, `the engine refused the income: ${income.reason}`);
  assert.ok(produced.ok, `the engine refused the yield: ${produced.reason}`);
  const rows = RESOURCES.map((id) => {
    const stock = RESOURCE_TABLE[id].stock === true;
    let delta = null;
    if (!stock) {
      if (id === 'gold') delta = income.income.gold;
      else if (id === 'food') {
        delta = Object.hasOwn(UPKEEP, 'food') ? income.income.food : produced.yield.food;
      } else delta = produced.yield[id];
    }
    return { id, value: stocks[id], delta, stock };
  });
  return { playerId, rows };
}

test('T-025 A-102 point 1: the shipped drawing at 844x390 is the bar golden, byte for byte', () => {
  const shipped = demoScreen({ state: demoState(), viewport: DEMO.viewport }).svg;
  assert.equal(shipped.length, GOLDEN.length,
    `the shipped drawing is ${shipped.length} bytes, the golden is ${GOLDEN.length}`);
  assert.equal(shipped, GOLDEN,
    'the bar\'s content moved: an invented number, a lost glyph, a reordered row or a dropped delta changes these bytes');
});

test('T-025 A1: the golden carries the engine\'s nine ids, in RESOURCES order, one label each', () => {
  const strip = stripOf(GOLDEN);
  assert.deepEqual(orderOf(strip), [...RESOURCES], 'the bar does not draw the engine\'s nine, in the engine\'s order');
  const parts = partsOf(strip);
  for (const id of RESOURCES) {
    assert.ok(parts.has(id), `the bar draws no row for ${id}`);
    assert.ok(parts.get(id).label, `the ${id} row carries no label`);
  }
  assert.equal(new Set(orderOf(strip)).size, RESOURCES.length, 'the bar draws a row twice');
});

test('T-025 A3: every value and delta in the golden is the engine\'s own expression, recomputed here', () => {
  const state = demoState();
  const { rows } = engineRows(state);
  const parts = partsOf(stripOf(GOLDEN));
  for (const row of rows) {
    assert.equal(parts.get(row.id).value, formatValue(row.value),
      `the ${row.id} row shows ${parts.get(row.id).value}, the engine says ${row.value}`);
    if (row.delta === null) continue;
    assert.equal(parts.get(row.id).delta, formatDelta(row.delta),
      `the ${row.id} row shows a delta of ${parts.get(row.id).delta}, the engine says ${row.delta}`);
  }
});

test('T-025 A4: exactly the stock rows carry no delta, with the expectation taken from RESOURCE_TABLE at test time', () => {
  const parts = partsOf(stripOf(GOLDEN));
  for (const id of RESOURCES) {
    const stock = RESOURCE_TABLE[id].stock === true;
    const drawn = parts.get(id).delta;
    if (stock) assert.equal(drawn, undefined, `${id} is a stock and the bar invented a delta for it: ${drawn}`);
    else assert.ok(drawn !== undefined, `${id} is not a stock and the bar drew no delta for it`);
  }
});

test('T-025 A1 and A-103: every row\'s glyph resolves in the drawing\'s own table, and the golden draws it', () => {
  const strip = stripOf(GOLDEN);
  const drawn = [...strip.matchAll(/data-glyph="([^"]+)"/g)].map((m) => m[1]);
  const chips = drawn.filter((name) => name !== 'send' && name !== 'chevron-left' && name !== 'chevron-right'
    && name !== 'chart' && name !== 'pennant' && name !== 'gear');
  assert.equal(chips.length, RESOURCES.length, `the strip draws ${chips.length} chip glyphs for nine rows`);
  for (const name of chips) assert.ok(Object.hasOwn(GLYPHS, name), `the strip draws a glyph named ${name} that GLYPHS does not hold`);
  assert.ok(chips.includes('people'), 'the population row does not carry its own glyph');
  assert.ok(!chips.includes('ring'), 'the bar still draws T-017b\'s population glyph');
});

test('T-025 A9: the strip carries the nine rows at both viewports, 90 pixels at 844x390 and 120 at 393x852', () => {
  for (const [viewport, height] of [[{ width: 844, height: 390 }, 90], [{ width: 393, height: 852 }, 120]]) {
    const svg = demoScreen({ state: demoState(), viewport }).svg;
    const panel = svg.match(/<rect [^>]*data-panel="strip"[^>]*\/>/)[0];
    const drawn = Number((panel.match(/height="(-?[\d.]+)"/) ?? [])[1]);
    assert.equal(drawn, height, `at ${viewport.width}x${viewport.height} the strip draws ${drawn}, not ${height}`);
    const strip = stripOf(svg);
    assert.equal(orderOf(strip).length, RESOURCES.length, `at ${viewport.width}x${viewport.height} the strip draws ${orderOf(strip).length} rows, not nine`);
    assert.ok(/data-control="send"/.test(strip), `at ${viewport.width}x${viewport.height} the send control is gone`);
  }
});

test('T-025 A8: the card\'s army cost is the army\'s own bill, not the nation\'s combined upkeep', () => {
  const state = demoState();
  const playerId = selectedOf(state);
  const tile = [...state.ownership.entries()][0][0];
  const [q, r] = tile.split(',').map(Number);
  state.units = [
    { playerId, q, r, type: 'artillery', count: 2, points: 0 },
    { playerId, q, r, type: 'infantry', count: 3, points: 0 },
  ];
  const bill = armyUpkeep(state.units, playerId);
  const combined = nationUpkeep({
    map: state.map, ownership: state.ownership, playerId, buildings: state.buildings, units: state.units,
  });
  assert.ok(combined.ok, `the engine refused the upkeep: ${combined.reason}`);
  assert.equal(bill, 7, `the fixture does not bite: armyUpkeep is ${bill}, not 7`);
  assert.notEqual(combined.upkeep.gold, bill, 'the fixture does not discriminate: the nation\'s gold upkeep equals the army\'s');

  const svg = demoScreen({ state, viewport: DEMO.viewport }).svg;
  const drawn = svg.match(/data-value-for="armyCost"[^>]*>([^<]*)</);
  assert.ok(drawn, 'the card draws no army cost');
  assert.equal(drawn[1], formatValue(bill), `the card shows ${drawn[1]} for the army, the army's own bill is ${bill}`);
});

test('T-025 A5 and A10: a state with iron, oil and uranium credited draws those values, and draws them twice alike', () => {
  // The demo state holds none of the three, so the fixture credits them: a row that read a literal or the wrong id
  // cannot pass, and the amounts are distinct so one row cannot stand in for another.
  const state = demoState();
  const playerId = selectedOf(state);
  const amounts = { iron: 202, oil: 404, uranium: 606 };
  for (const [resource, amount] of Object.entries(amounts)) {
    const credited = state.treasury.credit(playerId, resource, amount);
    assert.ok(credited && credited.ok, `the treasury refused the fixture's ${resource}: ${JSON.stringify(credited)}`);
  }
  const first = demoScreen({ state, viewport: DEMO.viewport }).svg;
  const second = demoScreen({ state, viewport: DEMO.viewport }).svg;
  assert.equal(first, second, 'the same state drawn twice produced two different bars');

  const { rows } = engineRows(state);
  const parts = partsOf(stripOf(first));
  for (const [resource, amount] of Object.entries(amounts)) {
    const row = rows.find((entry) => entry.id === resource);
    assert.equal(row.value, amount, `the engine does not hold the ${amount} the fixture credited to ${resource}`);
    assert.equal(parts.get(resource).value, formatValue(amount), `the ${resource} row is not the engine's ${amount}`);
  }

  // A10's control case: a different state draws a different bar, so the equality above is not a constant.
  const moved = demoState();
  moved.treasury.credit(selectedOf(moved), 'iron', 9);
  assert.notEqual(demoScreen({ state: moved, viewport: DEMO.viewport }).svg, demoScreen({ state: demoState(), viewport: DEMO.viewport }).svg,
    'a state with more iron draws the same bar, so the determinism above proves nothing');
});
