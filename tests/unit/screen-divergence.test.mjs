/**
 * T-019 A1-A4: a drawn state that can show a divergence.
 *
 * The hole this closes is in the state, not the assertion. `buildSnapshot` already reads one expression for the card's
 * INCOME/TURN, the strip's gold delta and the ledger's movement, so a test that drew the demo state and asserted the three
 * agree would pass on a broken settlement: `demoState` owns no units, no buildings and a default tax level, and with those
 * three inputs absent an income computed with the army and one computed without it are the same integer. T-015's `+47`
 * against a ledger's `37` is exactly that shape.
 *
 * So every assertion here is read from a drawn `<text>` node, addressed by the attribute the drawing already carries, in a
 * state that carries all three inputs at once - and each input is then shown to be *inside* the number by drawing the same
 * state with that one input removed. A mutation that dropped an input from both the card and the settlement would leave the
 * two in agreement, which is why agreement alone is not enough.
 *
 * Nothing here transcribes an expected value from the engine: the three numbers are compared with each other, with the
 * ledger's own movement, and with the same drawing of a variant state.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { demoState } from '../../src/ui/screen.mjs';
import { drawState } from '../../src/ui/screen.mjs';
import { signed, formatValue } from '../../src/ui/format.mjs';
import { recruit } from '../../src/core/army.mjs';
import { step } from '../../src/core/simulation.mjs';
import { pocketTiles } from '../../src/core/attrition.mjs';
import { createBuildings } from '../../src/core/buildings.mjs';
import { key } from '../../src/core/hex.mjs';
import { tilesInOrder } from '../../src/core/map.mjs';

const VIEWPORT = { width: 844, height: 390 };
const P1 = 'p1';

/** Every `<text>` in a drawn screen, with its attributes and its content. */
function texts(svg) {
  return [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)].map((match) => ({ attrs: match[1], content: match[2] }));
}

/** The one node carrying `attr`, and its content. Exactly one, or the test is reading the wrong drawing. */
function drawn(svg, attr) {
  const found = texts(svg).filter((node) => node.attrs.includes(attr));
  assert.equal(found.length, 1, `expected exactly one node with ${attr}, found ${found.length}`);
  return found[0].content;
}

/**
 * A drawn signed integer. `formatDelta` renders a positive number as `+842` and a negative one as `-842`, and a number of a
 * thousand or more as `+1.2K` - which cannot be read back exactly. The round-trip check is what makes that a red test rather
 * than a silently rounded reading: the string must be exactly what the formatter makes of the integer this parses to.
 */
function drawnSigned(svg, attr) {
  const raw = drawn(svg, attr);
  const value = Number(raw.replace(/[^0-9-]/g, ''));
  assert.ok(Number.isInteger(value), `${attr} reads ${JSON.stringify(raw)}, which is not an integer`);
  assert.equal(signed(value), raw, `${attr} reads ${JSON.stringify(raw)}, which is not exactly a drawn integer`);
  return value;
}

/** A drawn unsigned integer, with the same round-trip guard. */
function drawnValue(svg, attr) {
  const raw = drawn(svg, attr);
  const value = Number(raw.replace(/[^0-9-]/g, ''));
  assert.ok(Number.isInteger(value), `${attr} reads ${JSON.stringify(raw)}, which is not an integer`);
  assert.equal(formatValue(value), raw, `${attr} reads ${JSON.stringify(raw)}, which is not exactly a drawn integer`);
  return value;
}

/**
 * The state: the page's own `demoState`, plus the three inputs that make a divergence possible - two infantry that cost
 * upkeep, a factory whose production lands on minerals while its bill lands on gold, and a tax level that is not the default. Nothing is retuned: no map, no
 * seed, no rate, no balance.
 */
function fixture() {
  const state = demoState();
  const order = new Map(tilesInOrder(state.map).map((tile, index) => [key(tile.q, tile.r), index]));
  const owned = state.ownership.ownedTiles(P1)
    .sort((a, b) => order.get(key(a.q, a.r)) - order.get(key(b.q, b.r)));
  assert.ok(owned.length > 2, 'the demo state gives p1 too little ground for this fixture');

  const [armyTile, cityTile] = owned;
  const raised = recruit(state, {
    type: 'recruit', playerId: P1, tile: armyTile, unit: 'infantry', count: 2,
  });
  assert.equal(raised.ok, true, `the fixture could not raise its army: ${raised.reason}`);
  // A factory, not a city: its production lands on minerals, a resource the strip draws on its own node, while its bill
  // lands on gold. A building that moved only gold would let a mutation that drops the yield hide behind the upkeep it also
  // drops - measured, not assumed: with a city, M2 (nationYield stops adding buildings.productionOf) stayed green, because
  // the no-building variant still differed by the city's upkeep. See evidence/t019-mutations.out.txt.
  const built = state.buildings.build({
    map: state.map,
    ownership: state.ownership,
    ledger: state.ledger,
    treasury: state.treasury,
    playerId: P1,
    tile: cityTile,
    type: 'factory',
  });
  assert.equal(built.ok, true, `the fixture could not build its city: ${built.reason}`);
  state.taxLevels[P1] = 'high';

  // T-018's attrition rule would move a unit's count between the card's forecast and the ledger's movement, so the fixture
  // proves its own ground is one piece before it measures anything.
  assert.equal(pocketTiles({ map: state.map, ownership: state.ownership, playerId: P1 }).size, 0,
    'the fixture put p1 in a pocket, where attrition would move the number under the test');

  return { state, armyTile, cityTile };
}

/** One drawing of a state, for p1's card - `selectedPlayerId` defaults to the first nation, which is not necessarily p1. */
function draw(state) {
  const { svg } = drawState({ state, selected: { playerId: P1 }, viewport: VIEWPORT });
  return svg;
}

const INCOME = 'data-value-for="incomePerTurn"';
const UPKEEP = 'data-value-for="upkeep"';
const ARMY_COST = 'data-value-for="armyCost"';
const GOLD_DELTA = 'data-resource="gold" data-part="delta"';
const MINERALS_DELTA = 'data-resource="minerals" data-part="delta"';

/** A1: the card's drawn income, the strip's drawn delta and the ledger's movement are one number. */
test('A1 the card, the chip and the ledger are one number in a state that carries all three inputs', () => {
  const { state } = fixture();
  const svg = draw(state);

  const card = drawnSigned(svg, INCOME);
  const chip = drawnSigned(svg, GOLD_DELTA);
  assert.equal(card, chip, 'the card and the strip draw different incomes for the same nation');

  const before = state.ledger.balanceOf(P1);
  // The settlement is the engine's own command (D-003: one settlement per nation per step), so the step's report carries
  // the income it applied - a second reading of the same number, from the engine rather than from the drawing.
  const stepped = step({ state, commands: [{ type: 'end-step', playerId: P1 }] });
  const moved = state.ledger.balanceOf(P1) - before;

  assert.deepEqual(stepped.attrition, [], 'attrition moved men during the measured step');
  assert.equal(stepped.outcomes.length, 1, 'the settlement command did not run');
  assert.equal(stepped.outcomes[0].ok, true, `the settlement refused: ${stepped.outcomes[0].reason}`);
  assert.equal(stepped.outcomes[0].idle, false, 'the settlement idled, so the ledger moved for no reason the card could know');
  assert.equal(moved, card, `the ledger moved ${moved} where the card drew ${card}`);
  assert.equal(stepped.outcomes[0].income.gold, card, 'the step\'s own report disagrees with the card');
});

/** A2: the card's own upkeep accounts for the army, so its income and its upkeep cannot disagree. */
test('A2 the card\'s drawn upkeep accounts for the army it also draws', () => {
  const { state } = fixture();
  const svg = draw(state);
  const withoutArmy = draw({ ...state, units: [] });

  const full = drawnValue(svg, UPKEEP);
  const bare = drawnValue(withoutArmy, UPKEEP);
  // The variant's own ARMY COST node reads zero, so the bill comes from the full state's drawing - an assertion against
  // the variant's node would compare a number to nothing and pass for the wrong reason.
  const army = drawnValue(svg, ARMY_COST);

  assert.ok(army > 0, 'the army costs nothing, so the identity below would hold by both sides being zero');
  assert.equal(full, bare + army, `the card draws ${full} of upkeep where the army's ${army} is not in it`);
});

/**
 * A3: each input is inside the drawn number, not merely agreed with. The no-army variant is compared with the full state's
 * own ARMY COST node for the same reason A2 gives.
 */
test('A3 each of the three inputs is inside the drawn income', () => {
  const { state } = fixture();
  const full = drawnSigned(draw(state), INCOME);
  const army = drawnValue(draw(state), ARMY_COST);

  const withoutArmy = drawnSigned(draw({ ...state, units: [] }), INCOME);
  assert.equal(withoutArmy, full + army, `dropping the army moved the drawn income by ${withoutArmy - full}, not by ${army}`);

  // The building's yield, on the surface that carries it alone: the factory's minerals, which no upkeep touches. The gold
  // income is compared too, but a difference there could be the bill rather than the yield, which is exactly how a
  // yield-dropping mutation hid the first time this test was run.
  const minerals = drawnSigned(draw(state), MINERALS_DELTA);
  const bareMinerals = drawnSigned(draw({ ...state, buildings: createBuildings() }), MINERALS_DELTA);
  assert.ok(minerals > 0, 'the factory produces no minerals, so this assertion could not see its yield');
  assert.notEqual(minerals, bareMinerals, 'the factory\'s yield is not in the drawn strip: removing the building changed nothing');
  const withoutBuilding = drawnSigned(draw({ ...state, buildings: createBuildings() }), INCOME);
  assert.notEqual(withoutBuilding, full, 'the building is not in the drawn income: removing it changed nothing');

  const mediumTax = drawnSigned(draw({ ...state, taxLevels: { ...state.taxLevels, [P1]: 'medium' } }), INCOME);
  assert.notEqual(mediumTax, full, 'the tax level is not in the drawn income: dropping it to medium changed nothing');
});
