/**
 * T-017b, the reviewer's own tests of the press path.
 *
 * The architect's tests prove the press path at 844x390 and prove the geometry by calling `hitTest`. These do three
 * things the round's own tests do not, and each one is aimed at a way this kind of change passes while being wrong:
 *
 * 1. **A press and the command it should carry are the same thing, at every size and for every control.** A fresh page
 *    is pressed at a control's centre through its own listener, and a second fresh page is given that control's command
 *    directly; the two pages must hold the same state and the same bytes. A control whose rectangle is laid out over a
 *    neighbour, or a hit test that resolves to the wrong entry, separates the two. This is A4's "a press at a rectangle's
 *    centre" taken through the listener rather than through the geometry function alone.
 * 2. **The switch is inert at the other two sizes as well.** A3 is a rule about the drawing, not about 844x390.
 * 3. **A refused press draws the refusal and the state, and nothing else.** A2 says a refused command leaves the
 *    drawing unchanged apart from the turn the step advances and the refusal it reports. Re-baselined for O-10 on
 *    2026-12-08: the refusal is now drawn in the toast band, so this draws the state the press produced, on its own,
 *    and compares the two drawings byte for byte **outside the toast band** - a refusal that quietly changed a chip, a
 *    cost forecast or a count shows up here and nowhere else - and then reads the band itself, in both drawings, so a
 *    band that always says REFUSED cannot pass.
 *
 * Every press is a dispatched `pointerdown` at the control's centre on the element the page draws into.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { mountScreen } from '../../src/ui/viewport.mjs';
import { demoState } from '../../src/ui/screen.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { centreOf, createWindowStub, pressAt } from '../unit/helpers/dom.mjs';

const SIZES = Object.freeze([
  { width: 844, height: 390 },
  { width: 393, height: 852 },
  { width: 360, height: 800 },
]);

function mount({ width = 844, height = 390, state = demoState(), interaction = true } = {}) {
  const window = createWindowStub({ width, height });
  const screen = mountScreen({
    window, document: window.document, state, interaction,
  });
  return { window, screen };
}

const centrePress = (window, rect) => {
  const reached = window.element.dispatch('pointerdown', pressAt(centreOf(rect)));
  assert.equal(reached, 1, 'the press reached no listener');
};

test('A4: a dispatched press at each control\'s centre does exactly what that control\'s command does, at every size', () => {
  for (const size of SIZES) {
    const probe = mount(size);
    const ids = probe.screen.controls.map((entry) => entry.id);
    assert.ok(ids.includes('action-send'), `${size.width}x${size.height} drew no send control`);
    for (const id of ids) {
      const pressed = mount(size);
      const commanded = mount(size);
      const mine = pressed.screen.controls.find((entry) => entry.id === id);
      const theirs = commanded.screen.controls.find((entry) => entry.id === id);
      assert.deepEqual(mine.command, theirs.command, `${id} at ${size.width}x${size.height} carries a different command on each page`);
      centrePress(pressed.window, mine.rect);
      commanded.screen.press(theirs.command);
      assert.equal(pressed.screen.state.tick, commanded.screen.state.tick,
        `${id} at ${size.width}x${size.height}: the press and its command advanced the turn differently`);
      assert.equal(pressed.window.element.innerHTML, commanded.window.element.innerHTML,
        `${id} at ${size.width}x${size.height}: the press drew something its command does not`);
      assert.notEqual(pressed.screen.state, commanded.screen.state, 'the two pages share a state object');
    }
  }
});

test('A3: the switch is inert at 393x852 and 360x800 too, not only at 844x390', () => {
  for (const size of SIZES.slice(1)) {
    const on = mount({ ...size, interaction: true });
    const off = mount({ ...size, interaction: false });
    assert.ok(on.window.element.innerHTML.length > 1000, `${size.width}x${size.height} drew nothing`);
    assert.equal(on.window.element.innerHTML, off.window.element.innerHTML,
      `the switch changed the drawing at ${size.width}x${size.height}`);
    assert.equal(on.window.element.listenerCount('pointerdown'), 1);
    assert.equal(off.window.element.listenerCount('pointerdown'), 0);
  }
});

test('A2: a refused press draws the refusal in the toast and the state everywhere else, and nothing else', () => {
  // A nation with no money: the build control's command is refused by the engine's own affordability check.
  const broke = demoState();
  broke.ledger = createLedger({ p1: 0, p2: 0 });
  const pressed = mount({ state: broke });
  const build = pressed.screen.controls.find((entry) => entry.id === 'build-city');
  assert.ok(build, 'the page drew no build control');
  const tickBefore = pressed.screen.state.tick;
  centrePress(pressed.window, build.rect);
  assert.equal(pressed.screen.state.tick, tickBefore + 1, 'the step did not advance the turn');
  assert.equal(pressed.screen.state.buildings.countFor('p1'), 0, 'a refused build landed anyway');

  // The drawing the press left, against the drawing of the state it produced, drawn from scratch - outside the toast.
  const after = pressed.window.element.innerHTML;
  const fresh = mount({ state: pressed.screen.state }).window.element.innerHTML;
  const withoutToast = (svg) => svg.replace(/<g data-panel="toast">[\s\S]*?<\/g>/, '<g data-panel="toast"></g>');
  const toastLines = (svg) => {
    const group = /<g data-panel="toast">([\s\S]*?)<\/g>/.exec(svg);
    assert.ok(group, 'the screen drew no toast band');
    return [...group[1].matchAll(/>([^<]*)<\/text>/g)].map((match) => match[1]);
  };
  assert.equal(withoutToast(after), withoutToast(fresh),
    'a refused press left a drawing that its own state does not produce, outside the toast band');

  // The band is the one difference, and it has to discriminate: the pressed page says REFUSED and the engine's own
  // reason, and the same state drawn from scratch says the turn again.
  const pressedBand = toastLines(after);
  const freshBand = toastLines(fresh);
  assert.match(pressedBand.join(' | '), /REFUSED/, `the pressed page does not say the press was refused: ${pressedBand.join(' | ')}`);
  assert.ok(pressedBand.some((line) => /gold|cost|afford/i.test(line)),
    `the pressed page does not say why: ${pressedBand.join(' | ')}`);
  assert.doesNotMatch(freshBand.join(' | '), /REFUSED/, `a state nobody pressed says it was refused: ${freshBand.join(' | ')}`);
  assert.match(freshBand.join(' | '), /TURN \d+/, `the untouched state does not read its turn: ${freshBand.join(' | ')}`);
});
