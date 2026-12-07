/**
 * A2: the next-turn command advances the tick by exactly one, the strip's turn text reads the new number, and
 * the treasury text changes by the gold the settlement reported - both read from the drawn text, never from the
 * snapshot.
 *
 * The treasury is the strip's money chip (T-014's D-005): its value is `state.ledger.balanceOf`, and its delta is
 * the economy's net gold. Mutation that must fail this file: draw the chip from the state before the step, or
 * credit the income without the upkeep.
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

test('A2: one end-step advances the turn by one and moves the money chip by the gold the settlement reported', () => {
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

  // The settlement's own number, from the step that ran, not from a formula in the test.
  const outcome = after.outcomes.find((entry) => entry.type === 'end-step' && entry.playerId === 'p1');
  assert.ok(outcome && outcome.ok, 'the step reported no settlement for p1');
  const income = outcome.income.gold;
  const goldAfter = after.state.ledger.balanceOf('p1');

  // The drawn chip is the balance, formatted, and its delta is the change the ledger actually made.
  assert.equal(one(after.svg, 'data-resource="money" data-part="value"'), formatValue(goldAfter),
    'the money chip does not draw the ledger balance');
  assert.equal(one(before.svg, 'data-resource="money" data-part="value"'), formatValue(goldBefore));

  // The chip's delta is the settlement's own net gold - income less upkeep - which is the number the economy
  // reports for the step, and not the tiles' production estimate (T-014's D-005, O-9).
  assert.equal(one(after.svg, 'data-resource="money" data-part="delta"'), formatDelta(income),
    'the money chip does not print the settlement\'s net gold');
});
