/**
 * A1: with enough money and a selected tile, the build control's own command builds the building and the card
 * names it; without enough money the command is refused and the drawn screen is unchanged apart from the turn.
 *
 * The command is taken from `controls` - the same list the screen drew - so a control that drew a rectangle and
 * dispatched something else cannot pass this.
 *
 * Mutations that must fail this file: remove the affordability branch in `src/core/buildings.mjs`, or draw the
 * building's name from the button rather than from the state.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { demoScreen, demoState } from '../../src/ui/screen.mjs';

const VIEWPORT = { width: 844, height: 390 };
const texts = (svg) => [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)].map((m) => ({ attrs: m[1], content: m[2] }));
const one = (svg, needle) => {
  const found = texts(svg).filter((entry) => entry.attrs.includes(needle));
  assert.equal(found.length, 1, `the screen draws ${found.length} elements with ${needle}`);
  return found[0].content;
};
/** Every drawn string that prints the turn, with the number it prints. */
const turnTexts = (svg) => [...svg.matchAll(/<text\b([^>]*)>TURN (\d+)<\/text>/g)]
  .map((m) => ({ attrs: m[1], turn: Number(m[2]) }));
/** The drawing with only those strings blanked: everything else has to match byte for byte. */
const withoutTurnTexts = (svg) => svg.replace(/<text\b[^>]*>TURN \d+<\/text>/g, '');

test('A1: the build control builds on the selected tile and the card names the building', () => {
  const state = demoState();
  const first = demoScreen({ state, viewport: VIEWPORT });
  const build = first.controls.find((control) => control.id === 'build-city');
  assert.ok(build, 'the screen drew no build control for the city');
  assert.equal(build.command.type, 'build');
  assert.equal(build.command.building, 'city');
  assert.ok(Number.isInteger(build.command.tile.q) && Number.isInteger(build.command.tile.r),
    'the build command carries no tile');

  const after = demoScreen({ state, viewport: VIEWPORT, commands: [build.command] });
  assert.equal(after.refused.length, 0, `the build was refused: ${JSON.stringify(after.refused)}`);

  const placed = after.state.buildings.buildingAt(build.command.tile);
  assert.ok(placed, 'the building is not in the state after the build');
  assert.equal(placed.type, 'city');
  assert.equal(one(after.svg, 'data-field="building"'), 'CITY', 'the card does not name the building it built');
});

test('A1: without the money the command is refused and nothing on the screen moves but the turn', () => {
  const state = demoState();
  const build = demoScreen({ state, viewport: VIEWPORT }).controls.find((control) => control.id === 'build-city');
  // Spend the nation's gold, so the same command cannot be paid for.
  const balance = state.ledger.balanceOf('p1');
  state.ledger.debit('p1', balance);
  assert.equal(state.ledger.balanceOf('p1'), 0);

  const before = demoScreen({ state, viewport: VIEWPORT });
  const after = demoScreen({ state, viewport: VIEWPORT, commands: [build.command] });

  assert.equal(after.refused.length, 1, 'the build was not refused without the money');
  assert.match(String(after.refused[0].reason), /gold|money|pay|afford/i, `the refusal does not say why: ${after.refused[0].reason}`);
  assert.equal(after.state.buildings.buildingAt(build.command.tile), null, 'a refused build placed a building');
  // A refused command moves nothing but the clock: the step still advances the turn by one, and every string
  // that prints the turn advances with it - the strip's and the toast's. O-13: the criterion says the screen is
  // unchanged apart from the turn the step advances, so that is what this asserts, directly.
  const turnsBefore = turnTexts(before.svg);
  const turnsAfter = turnTexts(after.svg);
  assert.ok(turnsBefore.length > 0, 'the screen printed no turn');
  assert.equal(turnsAfter.length, turnsBefore.length, 'the refused step changed how many places print the turn');
  turnsBefore.forEach((entry, index) => {
    assert.equal(turnsAfter[index].turn, entry.turn + 1,
      `a printed turn did not advance by exactly one: ${entry.turn} -> ${turnsAfter[index].turn}`);
  });
  assert.equal(withoutTurnTexts(after.svg), withoutTurnTexts(before.svg),
    'a refused build changed the screen beyond the turn the step advances');
});
