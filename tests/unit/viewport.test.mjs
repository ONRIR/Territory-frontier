/**
 * T-017: the page fills the device, in portrait and in landscape.
 *
 * The page is a string with an inline script, and the test process has no DOM, so the page's behaviour is
 * `src/ui/viewport.mjs` and these tests drive the same call the page makes with a stub window. `demo/index.html`
 * itself is checked by `tests/unit/demo-page.test.mjs`, which compares it byte for byte with the build.
 *
 * Mutations that must fail this file:
 * 1. `viewportOf` returns `DEMO.viewport` instead of the window's size: A1 fails at all three sizes.
 * 2. `mountScreen` binds no listeners: A5 fails on the resize.
 * 3. The dedupe is removed and every resize draws: A5's draw count fails on the repeated resize.
 * 4. The page's style block keeps `height: auto` on the svg: A1's style assertion fails.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { mountScreen, viewportOf } from '../../src/ui/viewport.mjs';
import { DEMO, demoState, demoScreen } from '../../src/ui/screen.mjs';
import { fitCamera } from '../../src/render/camera.mjs';
import { fittedMapRect } from '../../src/ui/layout.mjs';
import { buildPage } from '../../demo/build.mjs';

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

/** The owner's three sizes, and which arrangement each one has to produce. */
const SIZES = [
  { width: 844, height: 390, orientation: 'landscape' },
  { width: 393, height: 852, orientation: 'portrait' },
  { width: 360, height: 800, orientation: 'portrait' },
];

const num = (attrs, name) => {
  const found = new RegExp(`\\b${name}="([^"]*)"`).exec(attrs);
  return found ? Number(found[1]) : null;
};

/** The root `<svg>` element's own attributes: what the drawing says its size is, before any CSS. */
function rootAttributes(svg) {
  const found = /<svg\b([^>]*)>/.exec(svg);
  assert.ok(found, 'the drawing has no root <svg> element');
  return found[1];
}

function viewBox(attrs) {
  const found = /viewBox="([^"]*)"/.exec(attrs);
  assert.ok(found, 'the root <svg> carries no viewBox');
  return found[1].trim().split(/\s+/).map(Number);
}

/**
 * A stub window and page. `clientWidth`/`clientHeight` are separate arguments from `innerWidth`/`innerHeight` on
 * purpose: the two disagree by a scrollbar on a desktop browser, and O-2 is that the drawing must follow the space
 * it is drawn into.
 */
function stubPage({ width, height, clientWidth = width, clientHeight = height }) {
  const listeners = new Map();
  const page = { html: '', writes: 0 };
  Object.defineProperty(page, 'innerHTML', {
    get() { return page.html; },
    set(value) { page.html = value; page.writes += 1; },
  });
  const win = {
    innerWidth: width,
    innerHeight: height,
    document: {
      documentElement: { clientWidth, clientHeight },
      getElementById(id) { return id === 'map' ? page : null; },
    },
    addEventListener(type, handler) {
      listeners.set(type, [...(listeners.get(type) ?? []), handler]);
    },
    removeEventListener(type, handler) {
      listeners.set(type, (listeners.get(type) ?? []).filter((entry) => entry !== handler));
    },
    fire(type) {
      for (const handler of listeners.get(type) ?? []) handler({ type });
    },
    bound(type) { return (listeners.get(type) ?? []).length; },
    resizeTo(next) {
      win.innerWidth = next.width;
      win.innerHeight = next.height;
      win.document.documentElement.clientWidth = next.clientWidth ?? next.width;
      win.document.documentElement.clientHeight = next.clientHeight ?? next.height;
    },
  };
  return { win, page };
}

for (const size of SIZES) {
  const where = `${size.width}x${size.height}`;

  test(`A1 (${where}): the page draws at the viewport it was given, with no letterbox`, () => {
    const { win, page } = stubPage(size);
    const screen = mountScreen({ window: win, document: win.document, state: demoState() });
    assert.equal(page.writes, 1, 'mounting did not draw exactly once');
    const attrs = rootAttributes(page.html);
    assert.equal(num(attrs, 'width'), size.width, `the drawing is ${num(attrs, 'width')} wide in a ${where} window`);
    assert.equal(num(attrs, 'height'), size.height, `the drawing is ${num(attrs, 'height')} tall in a ${where} window`);
    assert.deepEqual(viewBox(attrs), [0, 0, size.width, size.height],
      'the drawing scales a box that is not the viewport');
    assert.deepEqual(screen.viewport, { width: size.width, height: size.height });
    screen.destroy();
  });

  test(`A3 (${where}): the map keeps its share of the viewport`, () => {
    const state = demoState();
    const viewport = { width: size.width, height: size.height };
    // The same two calls `drawState` makes (src/ui/screen.mjs), so the rectangle measured is the one drawn.
    const camera = fitCamera(state.map, viewport, DEMO.padding);
    const mapRect = fittedMapRect({ map: state.map, camera, viewport });
    const share = (mapRect.w * mapRect.h) / (viewport.width * viewport.height);
    const floor = size.orientation === 'landscape' ? 0.6 : 0.25;
    assert.ok(share >= floor,
      `the map takes ${(share * 100).toFixed(2)}% of a ${where} viewport, below the ${floor * 100}% floor`);
  });

  test(`A4 (${where}): the build control is inside the viewport and its command builds on the selected tile`, () => {
    const state = demoState();
    const viewport = { width: size.width, height: size.height };
    const first = demoScreen({ state, viewport });
    const build = first.controls.find((control) => control.id === 'build-city');
    assert.ok(build, 'the screen drew no build control for the city');
    assert.ok(build.rect.x >= 0 && build.rect.y >= 0
      && build.rect.x + build.rect.w <= viewport.width + 0.01
      && build.rect.y + build.rect.h <= viewport.height + 0.01,
    `the build control is drawn outside a ${where} viewport: ${JSON.stringify(build.rect)}`);

    const after = demoScreen({ state, viewport, commands: [build.command] });
    assert.equal(after.refused.length, 0, `the build was refused: ${JSON.stringify(after.refused)}`);
    const placed = after.state.buildings.buildingAt(build.command.tile);
    assert.ok(placed, 'the building is not in the state after the build');
    assert.equal(placed.type, 'city');

    // Without the money the same control is refused, and nothing moves but the turn.
    const poor = demoState();
    poor.ledger.debit('p1', poor.ledger.balanceOf('p1'));
    const refused = demoScreen({ state: poor, viewport, commands: [build.command] });
    assert.equal(refused.refused.length, 1, 'the build was not refused without the money');
    assert.equal(refused.state.buildings.buildingAt(build.command.tile), null, 'a refused build placed a building');
  });
}

test('A1: the built page carries no letterbox rule and cannot scroll', () => {
  const page = buildPage({ root });
  const style = /<style>([\s\S]*?)<\/style>/.exec(page);
  assert.ok(style, 'the built page has no style block');
  assert.ok(!/#map svg\s*\{[^}]*\bwidth:\s*100%/.test(style[1]),
    'the page still stretches the svg to the window width, which is the letterbox');
  assert.ok(!/#map svg\s*\{[^}]*\bheight:\s*auto/.test(style[1]),
    'the page still lets CSS set the svg height, which is the letterbox');
  assert.ok(/html,\s*body\s*\{[^}]*overflow:\s*hidden/.test(style[1]),
    'the page can scroll, so the fixed box and the drawn size can disagree by a scrollbar (O-2)');
  assert.ok(page.includes('mountScreen({ window, document, state: demoState(DEMO) })'),
    'the page does not mount the screen through mountScreen');
});

test('O-2: the viewport is the space the drawing is drawn into, not the window including its scrollbar', () => {
  const { win } = stubPage({ width: 400, height: 700, clientWidth: 385, clientHeight: 700 });
  assert.deepEqual(viewportOf(win), { width: 385, height: 700 },
    'viewportOf used innerWidth, which includes a classic scrollbar the drawing does not get to use');
  // A window with no document element to ask still answers from its inner size, rounded and never below 1.
  assert.deepEqual(viewportOf({ innerWidth: 393.4, innerHeight: 812.6 }), { width: 393, height: 813 });
  // A window that reports nothing, or nothing usable, is named rather than drawn as a one pixel screen.
  assert.throws(() => viewportOf({ innerWidth: 393, innerHeight: 0 }), /positive height/);
  assert.throws(() => viewportOf({}), /positive width/, 'a window with no size at all was accepted');
});

test('A5: a resize redraws the arrangement, back and forth, with no setting and no second draw for one rotation', () => {
  const portrait = SIZES[1];
  const landscape = SIZES[0];
  const { win, page } = stubPage(portrait);
  const state = demoState();
  const screen = mountScreen({ window: win, document: win.document, state });
  assert.equal(page.writes, 1, 'mounting did not draw exactly once');
  const firstPortrait = page.html;
  assert.equal(num(rootAttributes(firstPortrait), 'width'), portrait.width);

  // A rotation fires both events for one size change: one draw, not two (D-005).
  win.resizeTo(landscape);
  win.fire('resize');
  win.fire('orientationchange');
  assert.equal(page.writes, 2, `a rotation drew ${page.writes - 1} times; it must draw once`);
  const drawnLandscape = page.html;
  assert.equal(num(rootAttributes(drawnLandscape), 'width'), landscape.width,
    'the drawing did not follow the resize');
  assert.equal(drawnLandscape, demoScreen({ state, viewport: landscape }).svg,
    'the redrawn screen is not the screen the landscape viewport produces');
  assert.deepEqual(screen.viewport, { width: landscape.width, height: landscape.height });

  // A resize that changes nothing draws nothing (D-003).
  win.fire('resize');
  assert.equal(page.writes, 2, 'a resize that changed no size drew again');

  // Back to portrait: one more draw, and it is byte for byte the first portrait drawing - nothing was stored.
  win.resizeTo(portrait);
  win.fire('resize');
  assert.equal(page.writes, 3, 'the second portrait draw did not happen');
  assert.equal(page.html, firstPortrait, 'the portrait drawing changed after a round trip, so something was kept');
  assert.equal(readFileSync(join(root, 'src', 'ui', 'viewport.mjs'), 'utf8').includes('localStorage'), false,
    'the module stores something in localStorage; the orientation is read from the window and nowhere else');

  // `destroy` leaves nothing bound and nothing drawn.
  screen.destroy();
  assert.equal(win.bound('resize'), 0, 'destroy left the resize listener bound');
  assert.equal(win.bound('orientationchange'), 0, 'destroy left the orientationchange listener bound');
  win.resizeTo(landscape);
  win.fire('resize');
  assert.equal(page.writes, 3, 'a resize drew after destroy');
});
