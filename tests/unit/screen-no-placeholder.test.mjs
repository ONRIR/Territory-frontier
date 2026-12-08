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
import {
  RESOURCES, RESOURCE_TABLE, UPKEEP, nationIncome, nationUpkeep, nationYield, stocksOf,
} from '../../src/core/economy.mjs';
import { armyUpkeep, recordsOf } from '../../src/core/army.mjs';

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
    armyUpkeep: armyUpkeep(state.units, playerId),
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

  // T-025 A3: the strip draws the engine's nine rows, so the numbers are computed here from the engine's own functions
  // and the engine's row table says which rows carry a delta at all. The twelve numbers this block used to enumerate
  // (population / 20, mountains / 2 and the rest) were the invented arithmetic T-025 deleted; there is nothing left in
  // the UI to trace them to.
  const engine = {
    stocks: stocksOf({
      map: state.map, ownership: state.ownership, ledger: state.ledger, treasury: state.treasury, playerId: 'p1',
    }),
    income: nationIncome({
      map: state.map, ownership: state.ownership, playerId: 'p1', taxLevel: state.taxLevels.p1,
      buildings: state.buildings, units: state.units,
    }),
    produced: nationYield({
      map: state.map, ownership: state.ownership, playerId: 'p1', taxLevel: state.taxLevels.p1, buildings: state.buildings,
    }),
  };
  const deltaOf = (id) => {
    if (RESOURCE_TABLE[id].stock === true) return null;
    if (id === 'gold') return engine.income.ok ? engine.income.income.gold : 0;
    if (id === 'food') {
      return Object.hasOwn(UPKEEP, 'food')
        ? (engine.income.ok ? engine.income.income.food : 0)
        : (engine.produced.ok ? engine.produced.yield.food : 0);
    }
    return engine.produced.ok ? engine.produced.yield[id] : 0;
  };

  const expected = [
    // the strip's turn
    ['data-field="turn"', `TURN ${s.turn}`],
    // the card's four value fields
    ['data-value-for="population"', formatValue(s.population)],
    ['data-value-for="incomePerTurn"', formatDelta(s.goldIncome)],
    ['data-value-for="army"', formatValue(s.army)],
    ['data-value-for="upkeep"', formatValue(s.goldUpkeep)],
    // T-025 A8: the army's own gold, from `armyUpkeep` - not `nationUpkeep`, which is the UPKEEP field above.
    ['data-value-for="armyCost"', formatValue(s.armyUpkeep)],
  ];

  // The strip's nine rows: a value each, and a delta for every row the engine does not call a stock.
  for (const id of RESOURCES) {
    expected.push([`data-resource="${id}" data-part="value"`, formatValue(engine.stocks[id])]);
    const delta = deltaOf(id);
    if (delta !== null) expected.push([`data-resource="${id}" data-part="delta"`, formatDelta(delta)]);
  }

  assert.equal(expected.length, 23, 'the enumeration does not cover the twenty-three drawn numbers');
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
  assert.equal(valueAttrs.length, 22, `the card and the strip draw ${valueAttrs.length} numbers, not 22`);
});
