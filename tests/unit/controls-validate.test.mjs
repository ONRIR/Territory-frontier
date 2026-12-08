/**
 * T-017b round 5: every control the screen draws as pressable dispatches a command the engine accepts.
 *
 * The reviewer found the defect this test would have caught: three of the card's five build buttons - PORT, DEFENSE POST
 * and MISSILE SILO - dispatched building types that are not among the engine's twelve, so a press on them came back
 * `malformed: ... is not one of the twelve building types`. They were inert until this round's press path made them
 * live, and O-10's fix then drew that rejection on the owner's screen. A comment in `src/ui/screen.mjs` claimed this test
 * existed; it did not. This is it.
 *
 * The rule: a control in `screen.controls` is pressable, so its command must pass `validateCommand`. A label that has no
 * engine behind it is drawn and simply has no control - which is checked here too, so "inert" is asserted rather than
 * assumed.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { mountScreen } from '../../src/ui/viewport.mjs';
import { DEMO, demoState, demoScreen } from '../../src/ui/screen.mjs';
import { BUILD_BUTTONS } from '../../src/ui/snapshot.mjs';
import { validateCommand } from '../../src/core/commands.mjs';
import { BUILDING_TYPES } from '../../src/core/buildings.mjs';
import { createWindowStub } from './helpers/dom.mjs';

const SIZES = Object.freeze([
  { width: 844, height: 390 },
  { width: 393, height: 852 },
  { width: 360, height: 800 },
]);

test('every pressable control dispatches a command validateCommand accepts, at every size', () => {
  const players = DEMO.players;
  for (const size of SIZES) {
    const window = createWindowStub(size);
    const screen = mountScreen({
      window, document: window.document, state: demoState(),
    });
    assert.ok(screen.controls.length > 0, `${size.width}x${size.height} drew no controls at all`);
    for (const control of screen.controls) {
      const verdict = validateCommand(control.command, { players });
      assert.ok(verdict.ok, `${size.width}x${size.height}: ${control.id} dispatches a command the engine rejects: ${verdict.reason}`);
    }
  }
});

test('the card still draws all five labels, and only the three the engine knows are pressable', () => {
  const { controls } = demoScreen({ state: demoState(), viewport: DEMO.viewport });
  const pressable = new Set(controls.map((control) => control.id));
  for (const button of BUILD_BUTTONS) {
    assert.ok(BUILDING_TYPES.includes(button.builds ?? button.id) || !button.builds,
      `${button.id} names ${button.builds}, which is not an engine building type`);
  }
  // PORT builds a harbour: the label is the owner's, the building is the engine's.
  const port = controls.find((control) => control.id === 'build-port');
  assert.ok(port, 'PORT is not pressable');
  assert.equal(port.command.building, 'harbour', 'PORT does not build a harbour');
  // The two with no engine behind them are drawn and do not press.
  for (const inert of ['build-defense-post', 'build-missile-silo']) {
    assert.ok(!pressable.has(inert), `${inert} is pressable, but no engine building means it`);
    assert.match(demoScreen({ state: demoState(), viewport: DEMO.viewport }).svg, new RegExp(`data-hit="${inert}"`),
      `${inert} is not drawn at all, so it is missing rather than inert`);
  }
});
