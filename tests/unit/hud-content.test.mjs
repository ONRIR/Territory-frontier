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
  ACTION_ENTRIES, BUILD_BUTTONS, RAIL_BUTTONS, CHIP_RESOURCES, buildSnapshot,
} from '../../src/ui/snapshot.mjs';
import { DEMO, demoWorld, demoScreen } from '../../src/ui/screen.mjs';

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
  return drawHud({ hud: layoutHud({ viewport }), snapshot });
}

test('A4: the strip shows six resources with a value and a signed delta formatted with K, M and B', () => {
  const { map, ownership } = world(2);
  const base = buildSnapshot({ map, ownership, turn: 12 });
  const big = {
    ...base,
    resources: [
      { id: 'population', label: 'POPULATION', value: 1_240_000, delta: 12_400 },
      { id: 'money', label: 'MONEY', value: 3_400_000, delta: -2_500 },
      { id: 'power', label: 'POWER', value: 1_100_000_000, delta: 0 },
      { id: 'tanks', label: 'TANKS', value: 999_950, delta: 5 },
      { id: 'ships', label: 'SHIPS', value: 842, delta: 1 },
      { id: 'planes', label: 'PLANES', value: 12_000, delta: -3 },
    ],
  };
  const svg = draw(big);

  assert.deepEqual(CHIP_RESOURCES.map((r) => r.label), ['POPULATION', 'MONEY', 'POWER', 'TANKS', 'SHIPS', 'PLANES']);
  assert.equal(CHIP_RESOURCES.length, 6, 'the strip does not carry six resources');

  const expected = [
    ['population', '1.2M', '+12.4K'],
    ['money', '3.4M', '-2.5K'],
    ['power', '1.1B', '0'],
    ['tanks', '1M', '+5'],
    ['ships', '842', '+1'],
    ['planes', '12K', '-3'],
  ];
  for (const [id, value, delta] of expected) {
    assert.equal(textFor(svg, (t) => t.attrs.includes(`data-resource="${id}"`) && t.attrs.includes('data-part="value"')), value, `${id} drew the wrong value`);
    assert.equal(textFor(svg, (t) => t.attrs.includes(`data-resource="${id}"`) && t.attrs.includes('data-part="delta"')), delta, `${id} drew the wrong delta`);
    const label = CHIP_RESOURCES.find((r) => r.id === id).label;
    assert.equal(textFor(svg, (t) => t.attrs.includes(`data-resource="${id}"`) && t.attrs.includes('data-part="label"')), label);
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
  const hud = layoutHud({ viewport: VIEWPORT });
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
