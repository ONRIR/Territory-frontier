/**
 * A2: the next-turn command advances the tick by exactly one, the strip's turn text reads the new number, and the
 * treasury text moves by the gold the step actually moved - all read from the drawn text, never from the snapshot.
 *
 * T-025 replaced the six-chip bar with the engine's nine rows, so the chip this file calls the treasury is now the
 * bar's `gold` row. Its value is still `state.ledger.balanceOf`; its delta is no longer the movement a step made but
 * the nation's own per-turn income, from the engine (`snapshot.mjs`'s D-004: every delta is a per-turn production
 * estimate, not a measurement of the past). The tests below read the drawn numbers against that rule, and the one that
 * used to pin O-15's movement reading now pins its replacement.
 *
 * Mutations that must fail this file: draw the chip from the state before the step, or print the settlement's
 * reported net as the delta instead of the movement.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { demoScreen, demoState } from '../../src/ui/screen.mjs';
import { buildSnapshot } from '../../src/ui/snapshot.mjs';
import { formatDelta, formatValue } from '../../src/ui/format.mjs';

const VIEWPORT = { width: 844, height: 390 };

const texts = (svg) => [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)].map((m) => ({ attrs: m[1], content: m[2] }));
const one = (svg, needle) => {
  const found = texts(svg).filter((entry) => entry.attrs.includes(needle));
  assert.equal(found.length, 1, `the screen draws ${found.length} elements with ${needle}`);
  return found[0].content;
};

test('A2: one end-step advances the turn by one and the money chip moves by the movement the ledger made', () => {
  const state = demoState();
  const before = demoScreen({ state, viewport: VIEWPORT });
  const goldBefore = state.ledger.balanceOf('p1');
  const tickBefore = state.tick;

  const command = before.controls.find((control) => control.id === 'turn-next').command;
  const after = demoScreen({ state, viewport: VIEWPORT, commands: [command] });

  assert.equal(after.refused.length, 0, `the end-step was refused: ${JSON.stringify(after.refused)}`);
  assert.equal(after.state.tick, tickBefore + 1, 'the tick did not advance by exactly one');

  // The drawn turn text is the new number.
  assert.equal(one(after.svg, 'data-field="turn"'), `TURN ${tickBefore + 1}`, 'the strip does not read the new turn');
  assert.equal(one(before.svg, 'data-field="turn"'), `TURN ${tickBefore}`, 'the turn before the step was wrong');

  // The movement the step made, from the two ledgers the test holds, not from a formula.
  const outcome = after.outcomes.find((entry) => entry.type === 'end-step' && entry.playerId === 'p1');
  assert.ok(outcome && outcome.ok, 'the step reported no settlement for p1');
  const goldAfter = after.state.ledger.balanceOf('p1');
  const movement = goldAfter - goldBefore;
  assert.notEqual(movement, 0, 'the step moved no gold, so this test proves nothing');

  // The drawn chip is the balance, formatted, before and after.
  assert.equal(one(after.svg, 'data-resource="gold" data-part="value"'), formatValue(goldAfter),
    'the money chip does not draw the ledger balance');
  assert.equal(one(before.svg, 'data-resource="gold" data-part="value"'), formatValue(goldBefore),
    'the money chip before the step does not draw the ledger balance');

  // O-12: the chip's delta is the movement the ledger made, so the drawn value and the drawn delta describe the
  // same movement. The settlement's reported net is a different number until T-015 lands, and the screen must not
  // print it beside a value it does not describe.
  assert.equal(one(after.svg, 'data-resource="gold" data-part="delta"'), formatDelta(movement),
    `the money chip does not print the movement the ledger made (${formatDelta(movement)})`);
  // T-015 has landed: the double charge is gone, so the movement and the settlement's reported net are one
  // number again. T-014's D-005 asked for this line to be re-read the day it happened; D-005's third addendum
  // records what the re-read found.
  assert.equal(formatDelta(movement), formatDelta(outcome.income.gold),
    'the movement and the settlement disagree again - the economy is charging upkeep twice (T-015)');

  // With no step to measure, the chip prints the nation's net income as its forecast.
  assert.equal(one(before.svg, 'data-resource="gold" data-part="delta"'), formatDelta(outcome.income.gold),
    'before any step the chip does not print the nation\'s net income');
});

test('A2: with an army in the state, the card, the chip and the ledger still print one number', () => {
  // O-5: the card used to compute its own INCOME/TURN through `nationIncome`, which did not take `units`, so a
  // nation with an army had a card that left the army's upkeep out while the chip and the ledger charged it. The
  // demo state owns no units, which is why the round looked consistent; this state does.
  const state = demoState();
  state.units.push({ playerId: 'p1', type: 'tanks', count: 5 });
  const before = demoScreen({ state, viewport: VIEWPORT });
  const goldBefore = state.ledger.balanceOf('p1');

  const command = before.controls.find((control) => control.id === 'turn-next').command;
  const after = demoScreen({ state, viewport: VIEWPORT, commands: [command] });

  const outcome = after.outcomes.find((entry) => entry.type === 'end-step' && entry.playerId === 'p1');
  assert.ok(outcome && outcome.ok, 'the step reported no settlement for p1');
  const movement = after.state.ledger.balanceOf('p1') - goldBefore;
  assert.notEqual(movement, 0, 'the step moved no gold, so this test proves nothing');
  assert.equal(movement, outcome.income.gold, 'the ledger and the settlement disagree');

  // The three drawn numbers, each read from its own place in the SVG.
  assert.equal(one(after.svg, 'data-value-for="incomePerTurn"'), formatDelta(movement),
    "the card's INCOME/TURN is not the movement the step made");
  assert.equal(one(after.svg, 'data-resource="gold" data-part="delta"'), formatDelta(movement),
    "the chip's delta is not the movement the step made");
  assert.equal(one(after.svg, 'data-resource="gold" data-part="value"'), formatValue(after.state.ledger.balanceOf('p1')),
    'the chip is not the ledger balance');
});

test('A4: the gold row draws the nation\'s own income as its delta, and another nation\'s settlement does not touch it', () => {
  // T-025's A4 and `src/ui/snapshot.mjs`'s D-004 replace the reading this test used to check. Until T-025 the money
  // chip's delta was the movement the ledger made, and T-016's O-15 asked for a state that told "netted nothing" apart
  // from "no step ran". T-025 draws the engine's rows instead: a row's delta is the nation's per-turn production, not a
  // measurement of the past, so there is no movement to read and nothing for O-15's two readings to disagree about.
  // What is still worth pinning is the rule that replaced it - the drawn delta is the engine's own `income.gold` for
  // the selected nation, and it does not move when somebody else settles.
  const state = demoState();
  const before = demoScreen({ state, viewport: VIEWPORT });
  const goldBefore = state.ledger.balanceOf('p1');
  const after = demoScreen({ state, viewport: VIEWPORT, commands: [{ type: 'end-step', playerId: 'p2' }] });

  const settlement = after.outcomes.find((entry) => entry.type === 'end-step' && entry.playerId === 'p2');
  assert.ok(settlement && settlement.ok, 'p2 did not settle, so this state does not discriminate');
  assert.equal(settlement.income.gold, 62, "p2's settlement does not net 62 on the demo state");

  const movement = after.state.ledger.balanceOf('p1') - goldBefore;
  assert.equal(movement, 0, 'p1 moved gold, so this state cannot tell the two readings apart');

  // The drawn delta is p1's own forecast, read from the engine, both before and after p2's settlement.
  const engine = buildSnapshot({ state }).resources.find((row) => row.id === 'gold');
  assert.equal(engine.delta, 47, `the engine's gold income for p1 is ${engine.delta}, not 47`);
  assert.equal(one(before.svg, 'data-resource="gold" data-part="delta"'), formatDelta(47),
    "p1's drawn forecast is not the engine's own income");
  assert.equal(one(after.svg, 'data-resource="gold" data-part="delta"'), formatDelta(engine.delta),
    "another nation's settlement changed the selected nation's drawn income");
  assert.equal(one(after.svg, 'data-resource="gold" data-part="value"'), formatValue(goldBefore),
    "the chip's value moved, so this state cannot tell the two readings apart");
});

test('A4: a settlement that nets exactly zero draws 0, and the balance it describes did not move', () => {
  // The second assertion O-1 asked for, and nothing more: this state's forecast is 0 as well, so on its own it
  // proves nothing about the fallback. What it does prove is that a real settlement reporting a net of zero moves
  // the ledger by zero - so the `0` the test above asserts is the movement and not a coincidence.
  const state = demoState();
  state.taxLevels.p1 = 'medium';
  let zeroNet = null;
  for (let count = 0; count <= 200 && zeroNet === null; count += 1) {
    const candidate = demoState();
    candidate.taxLevels.p1 = 'medium';
    candidate.units.push({ playerId: 'p1', type: 'infantry', count });
    const before = candidate.ledger.balanceOf('p1');
    const stepped = demoScreen({ state: candidate, viewport: VIEWPORT, commands: [{ type: 'end-step', playerId: 'p1' }] });
    const outcome = stepped.outcomes.find((entry) => entry.type === 'end-step' && entry.playerId === 'p1');
    if (outcome && outcome.ok && outcome.income.gold === 0) {
      zeroNet = { count, movement: stepped.state.ledger.balanceOf('p1') - before, drawn: one(stepped.svg, 'data-resource="gold" data-part="delta"') };
    }
  }
  assert.ok(zeroNet, 'no army size in 0..200 makes the settlement net zero, so the search or the arithmetic is wrong');
  assert.equal(zeroNet.movement, 0, 'a settlement that reports a net of zero moved the balance');
  assert.equal(zeroNet.drawn, formatDelta(0), 'a settlement that netted zero did not draw 0 as its delta');
  assert.equal(state.ledger.balanceOf('p1'), demoState().ledger.balanceOf('p1'), 'the search leaked state into the demo');
});
