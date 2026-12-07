/**
 * A2: the next-turn command advances the tick by exactly one, the strip's turn text reads the new number, and the
 * treasury text moves by the gold the step actually moved - all read from the drawn text, never from the snapshot.
 *
 * The treasury is the strip's money chip (T-014's D-005, as O-12 corrected it): its value is
 * `state.ledger.balanceOf`, and its delta is the movement that step made - balance after less balance before -
 * not the settlement's reported net, which is one upkeep short until T-015 lands. The two drawn numbers are
 * therefore the same movement: the value moved by exactly what the delta prints.
 *
 * Mutations that must fail this file: draw the chip from the state before the step, or print the settlement's
 * reported net as the delta instead of the movement.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { demoScreen, demoState } from '../../src/ui/screen.mjs';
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
  assert.equal(one(after.svg, 'data-resource="money" data-part="value"'), formatValue(goldAfter),
    'the money chip does not draw the ledger balance');
  assert.equal(one(before.svg, 'data-resource="money" data-part="value"'), formatValue(goldBefore),
    'the money chip before the step does not draw the ledger balance');

  // O-12: the chip's delta is the movement the ledger made, so the drawn value and the drawn delta describe the
  // same movement. The settlement's reported net is a different number until T-015 lands, and the screen must not
  // print it beside a value it does not describe.
  assert.equal(one(after.svg, 'data-resource="money" data-part="delta"'), formatDelta(movement),
    `the money chip does not print the movement the ledger made (${formatDelta(movement)})`);
  // T-015 has landed: the double charge is gone, so the movement and the settlement's reported net are one
  // number again. T-014's D-005 asked for this line to be re-read the day it happened; D-005's third addendum
  // records what the re-read found.
  assert.equal(formatDelta(movement), formatDelta(outcome.income.gold),
    'the movement and the settlement disagree again - the economy is charging upkeep twice (T-015)');

  // With no step to measure, the chip prints the nation's net income as its forecast.
  assert.equal(one(before.svg, 'data-resource="money" data-part="delta"'), formatDelta(outcome.income.gold),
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
  assert.equal(one(after.svg, 'data-resource="money" data-part="delta"'), formatDelta(movement),
    "the chip's delta is not the movement the step made");
  assert.equal(one(after.svg, 'data-resource="money" data-part="value"'), formatValue(after.state.ledger.balanceOf('p1')),
    'the chip is not the ledger balance');
});

test('A4: the chip prints the movement a settlement made, and the forecast only when none ran at all', () => {
  // T-016's O-15: the fallback used to be decided by the number (`movement === 0 ? null : movement`), so a step
  // that legitimately netted nothing was indistinguishable from no step at all and the chip printed the nation's
  // forecast where the truth was 0. Since T-015 the forecast and the settlement's net are the same arithmetic, so
  // a zero-net settlement cannot tell the two readings apart - it draws 0 either way. The state that can is
  // another nation's `end-step` with this one selected: p1's balance does not move, and its forecast is 47.
  const state = demoState();
  const before = demoScreen({ state, viewport: VIEWPORT });
  const goldBefore = state.ledger.balanceOf('p1');
  const after = demoScreen({ state, viewport: VIEWPORT, commands: [{ type: 'end-step', playerId: 'p2' }] });

  const settlement = after.outcomes.find((entry) => entry.type === 'end-step' && entry.playerId === 'p2');
  assert.ok(settlement && settlement.ok, 'p2 did not settle, so this state does not discriminate');
  assert.equal(settlement.income.gold, 62, "p2's settlement does not net 62 on the demo state");

  const movement = after.state.ledger.balanceOf('p1') - goldBefore;
  assert.equal(movement, 0, 'p1 moved gold, so this state cannot tell the two readings apart');

  // The state discriminates before anything about the drawing is asserted: with no step the chip draws p1's
  // forecast, 47, and the two readings print different numbers.
  assert.equal(one(before.svg, 'data-resource="money" data-part="delta"'), formatDelta(47),
    "p1's forecast is not 47, so the two readings would print the same number and this test would prove nothing");
  assert.notEqual(formatDelta(47), formatDelta(0), 'the two readings print the same number on this state');

  assert.equal(one(after.svg, 'data-resource="money" data-part="delta"'), formatDelta(0),
    "the chip printed the forecast for a nation whose balance did not move while another nation's settlement ran");
  assert.equal(one(after.svg, 'data-resource="money" data-part="value"'), formatValue(goldBefore),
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
      zeroNet = { count, movement: stepped.state.ledger.balanceOf('p1') - before, drawn: one(stepped.svg, 'data-resource="money" data-part="delta"') };
    }
  }
  assert.ok(zeroNet, 'no army size in 0..200 makes the settlement net zero, so the search or the arithmetic is wrong');
  assert.equal(zeroNet.movement, 0, 'a settlement that reports a net of zero moved the balance');
  assert.equal(zeroNet.drawn, formatDelta(0), 'a settlement that netted zero did not draw 0 as its delta');
  assert.equal(state.ledger.balanceOf('p1'), demoState().ledger.balanceOf('p1'), 'the search leaked state into the demo');
});
