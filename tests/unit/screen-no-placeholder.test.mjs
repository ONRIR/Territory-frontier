/**
 * A3: no field the snapshot marked PLACEHOLDER remains, and every number the card and the strip draw traces to a
 * value in the state the screen was given - asserted by comparing the drawn text with the state, never with the
 * snapshot's own table.
 *
 * The seventeen drawn numbers are enumerated here with the state field each one comes from. Mutation that must
 * fail this file: point one chip at another source (the money chip back at the tiles' resource sum), or bring a
 * PLACEHOLDER string back onto the screen.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { demoScreen, demoState } from '../../src/ui/screen.mjs';
import { formatDelta, formatValue } from '../../src/ui/format.mjs';
import { key, neighborsOnGrid } from '../../src/core/hex.mjs';
import { nationIncome, nationUpkeep } from '../../src/core/economy.mjs';
import { recordsOf } from '../../src/core/army.mjs';

const VIEWPORT = { width: 844, height: 390 };
const texts = (svg) => [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)].map((m) => ({ attrs: m[1], content: m[2] }));
const one = (svg, needle) => {
  const found = texts(svg).filter((entry) => entry.attrs.includes(needle));
  assert.equal(found.length, 1, `the screen draws ${found.length} elements with ${needle}`);
  return found[0].content;
};

/** Everything the numbers come from, derived here from the state and not from the snapshot. */
function sources(state, playerId) {
  const owned = state.ownership.ownedTiles(playerId).map((tile) => state.map.tiles.get(key(tile.q, tile.r))).filter(Boolean);
  const sum = (list, field) => list.reduce((total, tile) => total + tile[field], 0);
  const mountains = owned.filter((tile) => tile.terrain === 'mountains');
  const touchesWater = (tile) => neighborsOnGrid(tile.q, tile.r, state.map.width, state.map.height)
    .some((n) => state.map.tiles.get(key(n.q, n.r))?.terrain === 'water');
  const population = sum(owned, 'population');
  const resource = sum(owned, 'resource');
  const income = nationIncome({
    map: state.map, ownership: state.ownership, playerId, taxLevel: state.taxLevels[playerId], buildings: state.buildings,
  });
  const upkeep = nationUpkeep({
    map: state.map, ownership: state.ownership, playerId, buildings: state.buildings, units: state.units,
  });
  return {
    population,
    resource,
    power: owned.filter((tile) => tile.terrain === 'mountains' || tile.terrain === 'forest').length,
    mountains: mountains.length,
    mountainResource: sum(mountains, 'resource'),
    ships: owned.filter(touchesWater).length,
    gold: state.ledger.balanceOf(playerId),
    goldIncome: income.ok ? income.income.gold : 0,
    goldUpkeep: upkeep.ok ? upkeep.upkeep.gold : 0,
    army: recordsOf(state.units, playerId).reduce((total, record) => total + record.count, 0),
    turn: state.tick,
  };
}

test('A3: no PLACEHOLDER string reaches the screen', () => {
  const svg = demoScreen({ state: demoState(), viewport: VIEWPORT }).svg;
  assert.ok(!svg.includes('PLACEHOLDER'), 'the screen still draws a PLACEHOLDER');
});

test('A3: every number the card and the strip draw is a value of the state the screen was given', () => {
  const state = demoState();
  const svg = demoScreen({ state, viewport: VIEWPORT }).svg;
  const s = sources(state, 'p1');
  const floor = Math.floor;

  const expected = [
    // the strip's six chips: value and delta, twelve numbers
    ['data-resource="population" data-part="value"', formatValue(s.population)],
    ['data-resource="population" data-part="delta"', formatDelta(floor(s.population / 20))],
    ['data-resource="money" data-part="value"', formatValue(s.gold)],
    ['data-resource="money" data-part="delta"', formatDelta(s.goldIncome)],
    ['data-resource="power" data-part="value"', formatValue(s.power)],
    ['data-resource="power" data-part="delta"', formatDelta(s.mountains)],
    ['data-resource="tanks" data-part="value"', formatValue(floor(s.population / 2500))],
    ['data-resource="tanks" data-part="delta"', formatDelta(floor(s.population / 20000))],
    ['data-resource="ships" data-part="value"', formatValue(s.ships)],
    ['data-resource="ships" data-part="delta"', formatDelta(s.ships)],
    ['data-resource="planes" data-part="value"', formatValue(floor(s.mountainResource / 2))],
    ['data-resource="planes" data-part="delta"', formatDelta(floor(s.mountains / 2))],
    // the strip's turn
    ['data-field="turn"', `TURN ${s.turn}`],
    // the card's four value fields
    ['data-value-for="population"', formatValue(s.population)],
    ['data-value-for="incomePerTurn"', formatDelta(s.goldIncome)],
    ['data-value-for="army"', formatValue(s.army)],
    ['data-value-for="upkeep"', formatValue(s.goldUpkeep)],
  ];

  assert.equal(expected.length, 17, 'the enumeration does not cover seventeen drawn numbers');
  for (const [needle, value] of expected) {
    assert.equal(one(svg, needle), value, `the drawn number at ${needle} is not the state's ${value}`);
  }

  // The set is complete: the card and the strip draw no value element the enumeration does not name.
  const valueAttrs = texts(svg)
    // The leaderboard's own values carry data-part="value" too; A3 is about the card and the strip, so the set
    // is the elements that name a resource or a card field.
    .filter((entry) => (entry.attrs.includes('data-resource=') && (entry.attrs.includes('data-part="value"') || entry.attrs.includes('data-part="delta"')))
      || entry.attrs.includes('data-value-for='))
    .map((entry) => entry.attrs.replace(/.*?(data-resource="[^"]+" data-part="(value|delta)"|data-value-for="[^"]+").*/, '$1'));
  assert.equal(valueAttrs.length, 16, `the card and the strip draw ${valueAttrs.length} numbers, not 16`);
});
