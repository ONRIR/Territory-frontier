/**
 * T-020 A1: one function owns the income.
 *
 * Before this task `stepEconomy`'s affordable branch called `nationYield` and then subtracted two charges BY NAME - `gold`
 * and `food` - while `nationIncome` subtracted every key the upkeep object carries. The two agreed only because `UPKEEP`
 * carries exactly those two keys: the settlement restated the answer instead of deriving it, which is how the double charge
 * and the missing army upkeep both survived a green gate. This test holds the settlement to the income function's own answer,
 * key for key, and to the two drawn deltas the drawing derives from that answer.
 *
 * What it deliberately does not assert: the strip's other six deltas. `src/ui/snapshot.mjs:167-176` draws them gross, so an
 * assertion there would be asserting a third home is right - that home is T-026, not this task (Main's scope ruling, 09:20).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { demoState, drawState } from '../../src/ui/screen.mjs';
import { signed, formatValue } from '../../src/ui/format.mjs';
import { idleIncome, nationIncome, TAX_LEVELS } from '../../src/core/economy.mjs';
import { recruit } from '../../src/core/army.mjs';
import { step } from '../../src/core/simulation.mjs';
import { pocketTiles } from '../../src/core/attrition.mjs';
import { key } from '../../src/core/hex.mjs';
import { tilesInOrder } from '../../src/core/map.mjs';

const VIEWPORT = { width: 844, height: 390 };
const P1 = 'p1';

function texts(svg) {
  return [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)].map((match) => ({ attrs: match[1], content: match[2] }));
}

function drawn(svg, attr) {
  const found = texts(svg).filter((node) => node.attrs.includes(attr));
  assert.equal(found.length, 1, `expected exactly one node with ${attr}, found ${found.length}`);
  return found[0].content;
}

/** A drawn signed integer, with the round-trip guard: `+1.2K` cannot be read back exactly and must fail here. */
function drawnSigned(svg, attr) {
  const raw = drawn(svg, attr);
  const value = Number(raw.replace(/[^0-9-]/g, ''));
  assert.ok(Number.isInteger(value), `${attr} reads ${JSON.stringify(raw)}, which is not an integer`);
  assert.equal(signed(value), raw, `${attr} reads ${JSON.stringify(raw)}, which is not exactly a drawn integer`);
  return value;
}

/**
 * A state that carries both charges the engine can make today - gold and food - through the same fixture shape T-019 uses:
 * the page's own demo state, two infantry, a factory, and a tax level that is not the default. The treasury also holds a
 * little research, which nothing charges today and which is what makes the third-charge run in the evidence file payable
 * without retuning anything.
 */
function fixture() {
  const state = demoState();
  assert.ok(TAX_LEVELS.includes('high'), 'the fixture needs a tax level that is not the default');
  const order = new Map(tilesInOrder(state.map).map((tile, index) => [key(tile.q, tile.r), index]));
  const owned = state.ownership.ownedTiles(P1).sort((a, b) => order.get(key(a.q, a.r)) - order.get(key(b.q, b.r)));
  const [armyTile, cityTile] = owned;

  const raised = recruit(state, { type: 'recruit', playerId: P1, tile: armyTile, unit: 'infantry', count: 2 });
  assert.equal(raised.ok, true, `the fixture could not raise its army: ${raised.reason}`);
  const built = state.buildings.build({
    map: state.map,
    ownership: state.ownership,
    ledger: state.ledger,
    treasury: state.treasury,
    playerId: P1,
    tile: cityTile,
    type: 'factory',
  });
  assert.equal(built.ok, true, `the fixture could not build its factory: ${built.reason}`);
  state.taxLevels[P1] = 'high';
  state.treasury.credit(P1, 'research', 50);

  assert.equal(pocketTiles({ map: state.map, ownership: state.ownership, playerId: P1 }).size, 0,
    'the fixture put p1 in a pocket, where attrition would move the number under the test');
  return state;
}

/** The income function's own answer for this state, asked before the settlement runs. */
function incomeFunctionSays(state) {
  const answer = nationIncome({
    map: state.map,
    ownership: state.ownership,
    playerId: P1,
    taxLevel: state.taxLevels[P1],
    buildings: state.buildings,
    units: state.units,
  });
  assert.equal(answer.ok, true, `the income function refused: ${answer.reason}`);
  return answer.income;
}

test('A1 the settlement reports the income function\'s answer, key for key, and the drawn deltas agree with it', () => {
  const state = fixture();
  const { svg } = drawState({ state, selected: { playerId: P1 }, viewport: VIEWPORT });

  const expected = incomeFunctionSays(state);
  const before = state.ledger.balanceOf(P1);
  const stepped = step({ state, commands: [{ type: 'end-step', playerId: P1 }] });

  assert.equal(stepped.outcomes.length, 1, 'the settlement command did not run');
  const settlement = stepped.outcomes[0];
  assert.equal(settlement.ok, true, `the settlement refused: ${settlement.reason}`);
  assert.equal(settlement.idle, false, 'the settlement idled, so the ledger moved for a reason the card could not know');

  // One home: the same keys, and the same number under each of them. A settlement that rebuilt its own object would fail
  // this on the key set the moment `UPKEEP` gained a charge, which is the divergence this task exists to prevent.
  assert.deepEqual(Object.keys(settlement.income).sort(), Object.keys(expected).sort(),
    'the settlement reports a different set of resources than the income function does');
  for (const resource of Object.keys(expected)) {
    assert.equal(settlement.income[resource], expected[resource],
      `${resource}: the settlement says ${settlement.income[resource]}, the income function says ${expected[resource]}`);
  }

  // The two drawn deltas the drawing derives from that answer. The other six are drawn gross on purpose and are T-026's.
  assert.equal(drawnSigned(svg, 'data-resource="gold" data-part="delta"'), settlement.income.gold,
    'the strip draws a gold delta the settlement did not move by');
  assert.equal(drawnSigned(svg, 'data-resource="food" data-part="delta"'), settlement.income.food,
    'the strip draws a food delta the settlement did not charge for');

  // And the ledger, which is the third surface the sentence was about.
  assert.equal(state.ledger.balanceOf(P1) - before, settlement.income.gold,
    'the ledger did not move by the income the settlement reported');
});

test('A1 the refused branch reports the one function\'s idling answer', () => {
  // A nation that cannot pay its bill idles, and T-009's D-005 says what it reports: the tiles' yield alone - every
  // building's production is zero - with the food upkeep still charged and the gold upkeep not charged. That number is
  // right, and this test keeps asserting it. What it adds is where the number comes from, which the version before T-027
  // never said: it asserted the shape and left the branch to build its own arithmetic (O-1, O-3).
  const state = fixture();
  const bill = state.ledger.balanceOf(P1);
  state.ledger.debit(P1, bill - 1);

  const stepped = step({ state, commands: [{ type: 'end-step', playerId: P1 }] });
  const settlement = stepped.outcomes[0];
  assert.equal(settlement.ok, true, `the refused branch returned ${settlement.reason}`);
  assert.equal(settlement.idle, true, 'the short nation settled instead of idling');
  assert.ok(settlement.shortfall > 0, 'the refused branch did not report a shortfall');

  // One home: the refused branch's answer is the idling function's, resource by resource, on a fixture whose factory and
  // army make the idling answer differ from the settlement's. A branch that rebuilt the arithmetic would have to agree
  // with it by coincidence of arguments, which is the shape T-015's O-7 describes.
  const idling = idleIncome({
    map: state.map,
    ownership: state.ownership,
    playerId: P1,
    taxLevel: state.taxLevels[P1],
    buildings: state.buildings,
    units: state.units,
  });
  assert.equal(idling.ok, true, `the idling function refused: ${idling.reason}`);
  assert.deepEqual(settlement.income, idling.income, 'the refused branch reports an income the one function did not produce');
  assert.deepEqual(settlement.upkeep, idling.upkeep, 'the refused branch reports a bill the one function did not produce');

  // And it is not the settlement's number, which is why the assertion above has to name the idling answer: the charged
  // income on the same state differs by the factory's production and the gold upkeep D-005 does not charge.
  const charged = nationIncome({
    map: state.map,
    ownership: state.ownership,
    playerId: P1,
    taxLevel: state.taxLevels[P1],
    buildings: state.buildings,
    units: state.units,
  });
  assert.equal(charged.ok, true);
  assert.notDeepEqual(charged.income, settlement.income,
    'the fixture does not make the two answers differ, so this test would pass on a branch that reported the wrong one');
});
