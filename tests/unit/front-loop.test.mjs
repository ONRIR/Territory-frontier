/**
 * T-017a's A7: the border and the front are drawn by a loop that runs in the page, one frame at a time, and a
 * frame can be captured from it. These tests mount the real `mountScreen` against a stub window and document -
 * no browser, no clock - advance it by a named number of frames and assert the band the page is showing is the
 * pure function of the counter and the step's diff.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { mountScreen } from '../../src/ui/viewport.mjs';
import { bandAt, BAND_WIDTH } from '../../src/render/front.mjs';
import { demoState, DEMO } from '../../src/ui/screen.mjs';
import { key } from '../../src/core/hex.mjs';

/** A page element with just what the mount uses: an html body, and a band element inside it. */
function stubPage({ width = 393, height = 852 } = {}) {
  const attrs = new Map();
  const band = {
    setAttribute(name, value) { attrs.set(name, String(value)); },
    getAttribute(name) { return attrs.has(name) ? attrs.get(name) : null; },
  };
  const element = {
    innerHTML: '',
    querySelector(selector) { return selector === '[data-band="1"]' ? band : null; },
  };
  const frames = [];
  const window = {
    innerWidth: width,
    innerHeight: height,
    document: { documentElement: { clientWidth: width, clientHeight: height }, getElementById: () => element },
    listeners: new Map(),
    addEventListener(name, fn) { this.listeners.set(name, fn); },
    removeEventListener(name) { this.listeners.delete(name); },
    requestAnimationFrame(fn) { frames.push(fn); return frames.length; },
    cancelAnimationFrame() {},
  };
  return { window, element, band, attrs, frames };
}

const state = () => demoState(DEMO);

test('A7: a frame can be captured from the page loop, and it is the pure function of the counter and the diff', () => {
  const page = stubPage();
  const diff = [{ tile: key(0, 0), from: null, to: 'p1' }];
  const path = 'M 10 10 L 20 20';
  const screen = mountScreen({ window: page.window, document: page.window.document, state: state(), front: { diff, path }, framesPerStep: 8 });

  // The frame the mount draws is the first frame of the step, widest and fully opaque, on the step's own line.
  const first = screen.capture();
  assert.deepEqual(first, { ...bandAt({ diff, frame: 0, framesPerStep: 8 }), d: path });
  assert.equal(page.band.getAttribute('d'), path);
  assert.equal(Number(page.band.getAttribute('stroke-width')), BAND_WIDTH);
  assert.equal(Number(page.band.getAttribute('opacity')), 1);

  // A named number of frames later the page is showing that frame, and the band agrees with the pure function.
  const atFour = screen.advance(4);
  assert.deepEqual(atFour, { ...bandAt({ diff, frame: 4, framesPerStep: 8 }), d: path });
  assert.equal(Number(page.band.getAttribute('stroke-width')), atFour.width);
  assert.equal(Number(page.band.getAttribute('opacity')), atFour.opacity);

  // The settled frame leaves the merged edge alone, and the loop holds it rather than flashing back to full width.
  const settled = screen.advance(8);
  assert.equal(settled.settled, true);
  assert.equal(settled.width, 0);
  assert.equal(settled.opacity, 0);
  assert.equal(screen.capture().width, 0, 'a settled band stays settled until the next step');
  assert.equal(Number(page.band.getAttribute('stroke-width')), 0);

  screen.destroy();
});

test('A7: a frame rewrites the band element only, never the drawn picture', () => {
  const page = stubPage();
  const screen = mountScreen({
    window: page.window,
    document: page.window.document,
    state: state(),
    front: { diff: [{ tile: key(0, 0), from: null, to: 'p1' }], path: 'M 1 1 L 2 2' },
    framesPerStep: 6,
  });
  const drawn = page.element.innerHTML;
  assert.ok(drawn.length > 0, 'the mount drew nothing');
  for (let i = 0; i < 6; i += 1) screen.advance(1);
  assert.equal(page.element.innerHTML, drawn, 'a frame redrew the whole picture');
  screen.destroy();
});

test('A7: the page runs the loop itself on an animation frame, and a new step restarts the counter', () => {
  const page = stubPage();
  const screen = mountScreen({
    window: page.window,
    document: page.window.document,
    state: state(),
    front: { diff: [{ tile: key(0, 0), from: null, to: 'p1' }], path: 'M 0 0 L 1 1' },
    framesPerStep: 4,
  });
  assert.equal(page.frames.length, 1, 'the mount did not ask for an animation frame');
  page.frames[0]();                       // the browser's own frame
  assert.equal(screen.capture().frame, 1, 'the animation frame did not advance the counter');
  assert.equal(page.frames.length, 2, 'the loop did not ask for the next frame');

  const restarted = screen.setFront({ diff: [{ tile: key(1, 0), from: 'p1', to: 'p2' }], path: 'M 5 5 L 6 6' });
  assert.equal(restarted.frame, 0);
  assert.equal(restarted.width, BAND_WIDTH);
  assert.equal(page.band.getAttribute('d'), 'M 5 5 L 6 6');
  screen.destroy();
});
