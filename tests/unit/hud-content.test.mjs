/**
 * A4, A5, A6: what the panels actually draw.
 *
 * Every assertion here is about drawn `<text>` content, not about a rectangle that happens to be
 * in the right place: a label that was dropped, a value that was never formatted and a row that
 * was never drawn all fail the same way, by their absence from the SVG.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { generateMap, tilesInOrder } from '../../src/core/map.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { layoutHud } from '../../src/ui/layout.mjs';
import { drawHud } from '../../src/ui/draw.mjs';
import { formatDelta, formatValue } from '../../src/ui/format.mjs';
import {
  ACTION_ENTRIES, BUILD_BUTTONS, RAIL_BUTTONS, RESOURCE_ROWS, buildSnapshot,
} from '../../src/ui/snapshot.mjs';
import { DEMO, demoState, demoWorld, demoScreen } from '../../src/ui/screen.mjs';

const VIEWPORT = { width: 844, height: 390 };

/** A map with `playerCount` players, each holding every nth land tile. */
function world(playerCount) {
  const map = generateMap({ width: 12, height: 9, seed: 99 });
  const ownership = createOwnership();
  const land = tilesInOrder(map).filter((tile) => tile.terrain !== 'water');
  const ids = Array.from({ length: playerCount }, (_, index) => `p${index + 1}`);
  land.forEach((tile, index) => ownership.claim(tile, ids[index % playerCount], map));
  return { map, ownership };
}

/** Every `<text>` in a string, with its attributes and its content. */
function texts(svg) {
  return [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)].map((match) => ({ attrs: match[1], content: match[2] }));
}

function textFor(svg, predicate) {
  const found = texts(svg).filter(predicate);
  assert.equal(found.length, 1, `expected exactly one text element matching the predicate, found ${found.length}`);
  return found[0].content;
}

function rows(svg) {
  return [...svg.matchAll(/<g data-leaderboard-row="(\d+)">([\s\S]*?)<\/g>/g)].map((match) => ({
    rank: Number(match[1]),
    body: match[2],
    texts: [...match[2].matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]),
    swatch: (match[2].match(/<rect [^>]*fill="(#[0-9a-f]{6})"/i) || [])[1],
  }));
}

function draw(snapshot, viewport = VIEWPORT) {
  // T-025: the layout lays out the row set it is given (A-102 point 2), so the hud is built from the snapshot's own
  // rows - nine for the shipped bar, and whatever a fixture supplies.
  return drawHud({ hud: layoutHud({ viewport, resources: snapshot.resources }), snapshot });
}

test('A4: the strip shows the engine\'s nine resources, each with its value and, where it has one, a signed delta', () => {
  const { map, ownership } = world(2);
  const base = buildSnapshot({ map, ownership, turn: 12 });
  // The fixture is the shipped row set with chosen numbers, so the ids, the labels and the glyphs are the ones the bar
  // really carries and only the numbers are the test's.
  const values = [1_240_000, 3_400_000, 980_000, 12_000, 8_500, 3_400, 1_100_000_000, 42, 999_950];
  const deltas = [null, -2_500, 1_400, 120, 60, 30, 0, 1, 5];
  const big = {
    ...base,
    resources: RESOURCE_ROWS.map((row, index) => ({ ...row, value: values[index], delta: deltas[index] })),
  };
  const svg = draw(big);

  assert.deepEqual(RESOURCE_ROWS.map((r) => r.id),
    ['population', 'gold', 'food', 'iron', 'minerals', 'oil', 'energy', 'uranium', 'research'],
    'the bar is not the engine\'s nine resources in the engine\'s order');
  assert.deepEqual(RESOURCE_ROWS.map((r) => r.label),
    ['POPULATION', 'GOLD', 'FOOD', 'IRON', 'MINERALS', 'OIL', 'ENERGY', 'URANIUM', 'RESEARCH']);

  // Hard-coded, not computed with the formatter the drawing uses: a table the code fills in cannot catch a wrong format.
  const expected = [
    ['population', '1.2M', null],
    ['gold', '3.4M', '-2.5K'],
    ['food', '980K', '+1.4K'],
    ['iron', '12K', '+120'],
    ['minerals', '8.5K', '+60'],
    ['oil', '3.4K', '+30'],
    ['energy', '1.1B', '0'],
    ['uranium', '42', '+1'],
    ['research', '1M', '+5'],
  ];
  for (const [id, value, delta] of expected) {
    assert.equal(textFor(svg, (t) => t.attrs.includes(`data-resource="${id}"`) && t.attrs.includes('data-part="value"')), value, `${id} drew the wrong value`);
    const row = RESOURCE_ROWS.find((r) => r.id === id);
    assert.equal(textFor(svg, (t) => t.attrs.includes(`data-resource="${id}"`) && t.attrs.includes('data-part="label"')), row.label);
    if (delta === null) {
      // T-025's A4: the one stock has no per-turn delta, so no delta is drawn for it - not a zero, which would claim the
      // population produces nothing each turn rather than that a stock has nothing to measure.
      assert.ok(!svg.includes(`data-resource="${id}" data-part="delta"`), `${id} drew a delta for a stock`);
    } else {
      assert.equal(textFor(svg, (t) => t.attrs.includes(`data-resource="${id}"`) && t.attrs.includes('data-part="delta"')), delta, `${id} drew the wrong delta`);
    }
  }

  // The sign is the part worth pinning: a rise has +, a fall has -, and zero has neither.
  assert.equal(formatDelta(0), '0');
  assert.equal(formatDelta(5), '+5');
  assert.equal(formatDelta(-5), '-5');
  assert.equal(formatValue(999_950), '1M', '999950 is not rounded to three significant digits before the suffix');
});

test('A5: the leaderboard draws eight rows numbered 1 to 8 in descending value order, each a drawn swatch, name and formatted value', () => {
  const { map, ownership } = world(8);
  const snapshot = buildSnapshot({ map, ownership, turn: 3 });
  assert.equal(snapshot.nations.length, 8);
  const drawn = rows(draw(snapshot));
  assert.equal(drawn.length, 8, 'the leaderboard did not draw eight rows');

  drawn.forEach((row, index) => {
    const nation = snapshot.nations[index];
    assert.equal(row.rank, index + 1, 'the rows are not numbered 1 to 8 in order');
    assert.equal(row.texts[0], String(nation.rank), 'the rank is not drawn');
    assert.equal(row.swatch, nation.color, `the swatch for ${nation.name} is not its colour`);
    assert.ok(row.texts.includes(nation.name), `the row does not carry ${nation.name}`);
    assert.ok(row.texts.includes(formatValue(nation.value)), `the row does not carry ${formatValue(nation.value)}`);
    if (index > 0) {
      assert.ok(nation.value <= snapshot.nations[index - 1].value, 'the rows are not in descending value order');
    }
  });
});

test('A5: the leaderboard draws one row per nation, in order, when there are fewer than eight', () => {
  for (const count of [2, 1]) {
    const { map, ownership } = world(count);
    const snapshot = buildSnapshot({ map, ownership, turn: 1 });
    const drawn = rows(draw(snapshot));
    assert.equal(drawn.length, count, `${count} nations drew ${drawn.length} rows`);
    assert.deepEqual(drawn.map((row) => row.texts[0]), snapshot.nations.map((nation) => String(nation.rank)));
  }
});

test('A5: the demo screen draws one leaderboard row per player in DEMO', () => {
  const world3 = demoWorld(DEMO);
  const drawn = rows(demoScreen({ ...world3, viewport: DEMO.viewport }));
  assert.equal(drawn.length, DEMO.players.length,
    `the page drew ${drawn.length} leaderboard rows for ${DEMO.players.length} players`);
  assert.ok(drawn.length > 0, 'the page drew no leaderboard rows at all');
});

test('A6: the card shows its four value fields and its five build buttons as drawn text, and every hit rectangle sits inside its own panel and no two hit rectangles intersect', () => {
  const { map, ownership } = world(2);
  const snapshot = buildSnapshot({ map, ownership, turn: 12 });
  const hud = layoutHud({ viewport: VIEWPORT, resources: snapshot.resources });
  const svg = drawHud({ hud, snapshot });

  const fields = [
    ['population', 'POPULATION', formatValue(snapshot.selected.population)],
    ['incomePerTurn', 'INCOME/TURN', formatDelta(snapshot.selected.incomePerTurn)],
    ['army', 'ARMY', formatValue(snapshot.selected.army)],
    ['upkeep', 'UPKEEP', formatValue(snapshot.selected.upkeep)],
  ];
  for (const [id, label, value] of fields) {
    assert.equal(textFor(svg, (t) => t.attrs.includes(`data-field="${id}"`)), label, `the card does not draw the ${id} label`);
    assert.equal(textFor(svg, (t) => t.attrs.includes(`data-value-for="${id}"`)), value, `the card does not draw the ${id} value`);
  }
  assert.equal(textFor(svg, (t) => t.attrs.includes('data-field="name"')), snapshot.selected.name);
  assert.equal(BUILD_BUTTONS.length, 5);
  for (const button of BUILD_BUTTONS) {
    assert.equal(textFor(svg, (t) => t.attrs.includes(`data-build="${button.id}"`)), button.label, `the card does not draw ${button.label}`);
  }
  for (const entry of ACTION_ENTRIES) {
    assert.equal(textFor(svg, (t) => t.attrs.includes(`data-action="${entry.id}"`)), entry.label);
  }
  for (const button of RAIL_BUTTONS) {
    assert.equal(textFor(svg, (t) => t.attrs.includes(`data-rail="${button.id}"`)), button.label);
  }

  const panelFor = (id) => {
    // T-017b: the send control lives in the action strip, not the action bar, despite the shared prefix.
    if (id === 'action-send') return 'strip';
    if (id.startsWith('build-')) return 'card';
    if (id.startsWith('action-')) return 'actionBar';
    if (id.startsWith('rail-')) return 'rail';
    return 'strip';
  };
  // T-017b's D-001 adds the send control's own rectangle, so the count is 21 rather than 20.
  assert.equal(hud.hits.length, 21, `the layout returned ${hud.hits.length} hit rectangles, expected 21`);
  const right = (b) => b.x + b.w;
  const bottom = (b) => b.y + b.h;
  for (const hit of hud.hits) {
    const panel = hud.panels[panelFor(hit.id)];
    assert.ok(hit.x >= panel.x && hit.y >= panel.y && right(hit) <= right(panel) && bottom(hit) <= bottom(panel),
      `${hit.id} is not inside its own panel`);
  }
  for (let i = 0; i < hud.hits.length; i += 1) {
    for (let j = i + 1; j < hud.hits.length; j += 1) {
      const a = hud.hits[i];
      const b = hud.hits[j];
      const overlap = a.x < right(b) && b.x < right(a) && a.y < bottom(b) && b.y < bottom(a);
      assert.equal(overlap, false, `${a.id} intersects ${b.id}`);
    }
  }

  // The negative case: a card drawn without one of its fields must fail the check above.
  const withoutArmy = svg.replace(/<text [^>]*data-value-for="army"[^>]*>[^<]*<\/text>/, '');
  assert.notEqual(withoutArmy, svg, 'the negative case did not remove anything');
  assert.throws(() => textFor(withoutArmy, (t) => t.attrs.includes('data-value-for="army"')),
    'a card drawn without its army value passed the check');
});

test('A8: the card draws the army\'s own gold and the count per unit type, both from the engine', () => {
  // T-025 A8: the army's gold is `armyUpkeep(units, playerId)`, not `nationUpkeep`, which returns one combined number
  // with no split; the counts are the nation's army by type. The fixture carries two types, so a panel that prints one
  // total and calls it the breakdown cannot pass.
  const state = demoState();
  state.units.push({ playerId: 'p1', type: 'infantry', count: 3 }, { playerId: 'p1', type: 'tanks', count: 2 });
  const snapshot = buildSnapshot({ state });
  const hud = layoutHud({ viewport: VIEWPORT, resources: snapshot.resources });
  const svg = drawHud({ hud, snapshot });

  assert.equal(textFor(svg, (t) => t.attrs.includes('data-value-for="armyCost"')), formatValue(snapshot.selected.armyUpkeep),
    'the card does not draw the army\'s own gold from armyUpkeep');
  const drawn = [...svg.matchAll(/data-army-type="([a-z-]+)"[^>]*>([^<]*)</g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(drawn.sort(), [['infantry', '3'], ['tanks', '2']].sort(),
    `the card draws ${JSON.stringify(drawn)} as the army by type`);
  assert.notEqual(snapshot.selected.armyUpkeep, snapshot.selected.upkeep,
    'the army\'s own gold and the nation\'s upkeep are the same number here, so this test proves nothing');
});
