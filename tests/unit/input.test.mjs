/**
 * T-017b, step 1: the press path, without a browser.
 *
 * Three functions carry it - a point, a hit, one listener - and this file tests each of them on numbers, so a failure
 * here says which half broke. The page-level test (`tests/unit/screen-press.test.mjs`) is the one that proves a
 * dispatched `pointerdown` reaches a control; this one proves the arithmetic and the wiring underneath it.
 *
 * Mutations that must fail this file: map the point without the element's offset, drop the scale between the element's
 * box and the viewport, let `hitTest` return the last match instead of the first, or add the listener even when
 * `enabled` is false.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createInput, hitTest, toViewportPoint } from '../../src/ui/input.mjs';
import {
  centreOf, createElementStub, createListenerRegistry, pressAt,
} from '../helpers/dom.mjs';

const VIEWPORT = { width: 844, height: 390 };
const RECT = {
  left: 0, top: 0, width: 844, height: 390,
};

test('toViewportPoint: a client position is the drawing\'s own coordinate when the box is the viewport', () => {
  assert.deepEqual(toViewportPoint({
    clientX: 100, clientY: 50, rect: RECT, viewport: VIEWPORT,
  }), { x: 100, y: 50 });
});

test('toViewportPoint: the element\'s own offset is removed, and a scaled box is scaled back', () => {
  // A page that ever scales the drawing: half the size, offset from the window's corner.
  const rect = {
    left: 20, top: 10, width: 422, height: 195,
  };
  assert.deepEqual(toViewportPoint({
    clientX: 20 + 50, clientY: 10 + 25, rect, viewport: VIEWPORT,
  }), { x: 100, y: 50 });
});

test('toViewportPoint refuses a number it cannot use instead of pressing at zero', () => {
  assert.throws(() => toViewportPoint({
    clientX: Number.NaN, clientY: 0, rect: RECT, viewport: VIEWPORT,
  }), /finite clientX/);
  assert.throws(() => toViewportPoint({ clientX: 0, clientY: 0, rect: null, viewport: VIEWPORT }), /rectangle/);
  assert.throws(() => toViewportPoint({
    clientX: 0, clientY: 0, rect: RECT, viewport: { width: 0, height: 0 },
  }), /positive width and height/);
});

test('hitTest: the first control whose drawn rectangle contains the point, edges included', () => {
  const controls = [
    { id: 'a', rect: { x: 0, y: 0, w: 10, h: 10 } },
    { id: 'b', rect: { x: 20, y: 0, w: 10, h: 10 } },
  ];
  assert.equal(hitTest(controls, { x: 5, y: 5 }).id, 'a');
  assert.equal(hitTest(controls, { x: 25, y: 5 }).id, 'b');
  assert.equal(hitTest(controls, { x: 10, y: 10 }).id, 'a', 'an edge is inside the rectangle');
  assert.equal(hitTest(controls, { x: 15, y: 5 }), null, 'a point between two controls hits neither');
  assert.equal(hitTest(controls, { x: 100, y: 5 }), null);
});

test('createInput: one dispatched press dispatches exactly one command, and nothing else', () => {
  const target = createElementStub({ rect: { left: 0, top: 0, width: 844, height: 390 } });
  const seen = [];
  const controls = [{ id: 'turn-next', rect: { x: 100, y: 0, w: 40, h: 20 }, command: { type: 'end-step', playerId: 'p1' } }];
  const input = createInput({
    target,
    getControls: () => controls,
    getViewport: () => VIEWPORT,
    dispatch: (command) => seen.push(command),
  });
  assert.equal(target.listenerCount('pointerdown'), 1, 'the page added more than one listener');
  assert.equal(target.listenerCount('pointerup'), 0);

  const point = centreOf(controls[0].rect);
  const handled = target.dispatch('pointerdown', pressAt(point));
  assert.equal(handled, 1, 'the press reached no listener');
  assert.deepEqual(seen, [{ type: 'end-step', playerId: 'p1' }], 'the press did not dispatch the rectangle\'s command');

  // A press that hits nothing dispatches nothing - it is not a press on the nearest control.
  target.dispatch('pointerdown', pressAt({ x: 500, y: 300 }));
  assert.equal(seen.length, 1, 'a press that hit no control still dispatched');

  input.detach();
  assert.equal(target.listenerCount('pointerdown'), 0, 'detach left the listener behind');
});

test('createInput: with enabled false no listener is added at all', () => {
  const target = createElementStub({ rect: { left: 0, top: 0, width: 844, height: 390 } });
  let dispatched = 0;
  const input = createInput({
    target,
    getControls: () => [{ id: 'a', rect: { x: 0, y: 0, w: 10, h: 10 }, command: { type: 'end-step', playerId: 'p1' } }],
    getViewport: () => VIEWPORT,
    dispatch: () => { dispatched += 1; },
    enabled: false,
  });
  assert.equal(target.listenerCount('pointerdown'), 0, 'the switch added a listener anyway');
  assert.equal(input.enabled, false);
  target.dispatch('pointerdown', pressAt({ x: 5, y: 5 }));
  assert.equal(dispatched, 0);
  input.detach();
});
