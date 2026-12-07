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

/* ---------------------------------------------------------------------------------------------------------
 * A2, and A4's containment half: the drawing, walked with its groups' translates, at each of the three sizes.
 *
 * T-016's adversarial file owns this walk, and `tests/adversarial/` is the reviewer's to write, so the same
 * algorithm is restated here rather than imported: a `<g transform="translate(x y)">` stack, a panel named by
 * `data-panel` on the group, and every rect and string placed by adding the stack's offsets. Same rules, so the
 * two files cannot disagree about what "inside its panel" means.
 * ------------------------------------------------------------------------------------------------------ */

const PANELS = ['strip', 'card', 'leaderboard', 'actionBar', 'rail', 'minimap', 'toast', 'mapArea'];

const inside = (inner, outer) => inner.x >= outer.x - 0.01 && inner.y >= outer.y - 0.01
  && inner.x + inner.w <= outer.x + outer.w + 0.01 && inner.y + inner.h <= outer.y + outer.h + 0.01;
const overlaps = (a, b) => a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01
  && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01;
const at = (b) => `x=${b.x} y=${b.y} w=${b.w} h=${b.h}`;

function walk(svg) {
  const tag = /<g\b([^>]*)>|<\/g>|<rect\b([^>]*)\/>|<text\b([^>]*)>([^<]*)<\/text>/g;
  const stack = [{ attrs: '', dx: 0, dy: 0 }];
  const rects = [];
  const texts = [];
  let m;
  while ((m = tag.exec(svg))) {
    const top = stack[stack.length - 1];
    if (m[0] === '</g>') {
      stack.pop();
      assert.ok(stack.length > 0, 'the drawing closes a group that was never opened');
      continue;
    }
    if (m[1] !== undefined) {
      let dx = top.dx;
      let dy = top.dy;
      const found = /transform="([^"]*)"/.exec(m[1]);
      if (found) {
        const moved = /^translate\(\s*(-?[\d.]+)\s*[,\s]\s*(-?[\d.]+)\s*\)$/.exec(found[1].trim());
        assert.ok(moved, `this file cannot place the transform "${found[1]}"`);
        dx += Number(moved[1]);
        dy += Number(moved[2]);
      }
      stack.push({ attrs: m[1], dx, dy });
      continue;
    }
    if (m[2] !== undefined) {
      const raw = { x: num(m[2], 'x'), y: num(m[2], 'y'), w: num(m[2], 'width'), h: num(m[2], 'height') };
      rects.push({ attrs: m[2], box: { x: raw.x + top.dx, y: raw.y + top.dy, w: raw.w, h: raw.h }, stack: stack.slice(1) });
      continue;
    }
    const size = num(m[3], 'font-size');
    texts.push({
      content: m[4],
      box: { x: num(m[3], 'x') + top.dx, y: num(m[3], 'y') + top.dy - size, w: num(m[3], 'textLength') ?? 0, h: size },
      stack: stack.slice(1),
    });
  }
  assert.equal(stack.length, 1, 'the drawing leaves a group open');
  return { rects, texts };
}

/** The panel's own background rect: the one that carries `data-panel` and not `data-hit`. */
function panelBoxes(walked) {
  const found = new Map();
  for (const rect of walked.rects) {
    if (!/data-panel="/.test(rect.attrs) || /data-hit="/.test(rect.attrs)) continue;
    found.set(/data-panel="([^"]+)"/.exec(rect.attrs)[1], rect.box);
  }
  return found;
}

/** Which panel an element sits in, by the innermost group that names one. */
function panelOf(element) {
  for (let i = element.stack.length - 1; i >= 0; i -= 1) {
    const named = /data-panel="([^"]+)"/.exec(element.stack[i].attrs);
    if (named) return named[1];
  }
  return null;
}

for (const size of SIZES) {
  const where = `${size.width}x${size.height}`;

  test(`A2 (${where}): every panel is inside the viewport, no two overlap, and nothing is drawn outside its panel`, () => {
    const walked = walk(demoScreen({ state: demoState(), viewport: size }).svg);
    const panels = panelBoxes(walked);
    assert.deepEqual([...panels.keys()].sort(), [...PANELS].sort(), 'the drawing does not carry all eight panels');
    const screen = { x: 0, y: 0, w: size.width, h: size.height };
    for (const [name, box] of panels) {
      assert.ok(box.w > 0 && box.h > 0, `the ${name} panel has no area: ${at(box)}`);
      assert.ok(inside(box, screen), `the ${name} panel is drawn outside the viewport: ${at(box)} is not inside ${at(screen)}`);
    }
    // D-006: the map's band is the ground the map is drawn on, not a panel floating over the screen.
    // In landscape the map already fills the device under the chrome, so its band is that same ground
    // and the chrome sits over it; in portrait the band is between the panels and overlaps none of
    // them. The overlap rule below is therefore about the panels that float, and the map's band is
    // checked for containing the map instead.
    const floating = [...panels.keys()].filter((name) => name !== 'mapArea');
    for (let i = 0; i < floating.length; i += 1) {
      for (let j = i + 1; j < floating.length; j += 1) {
        assert.equal(overlaps(panels.get(floating[i]), panels.get(floating[j])), false,
          `the ${floating[i]} and ${floating[j]} panels overlap: ${at(panels.get(floating[i]))} against ${at(panels.get(floating[j]))}`);
      }
    }
    if (size.height > size.width) {
      for (const name of floating) {
        assert.equal(overlaps(panels.get('mapArea'), panels.get(name)), false,
          `in portrait the map band overlaps the ${name} panel: ${at(panels.get('mapArea'))} against ${at(panels.get(name))}`);
      }
    }

    let rects = 0;
    for (const rect of walked.rects) {
      const panel = panelOf(rect);
      if (panel === null) continue;
      assert.ok(inside(rect.box, panels.get(panel)),
        `a rect in the ${panel} panel is drawn outside it: ${at(rect.box)} is not inside ${at(panels.get(panel))}`);
      rects += 1;
    }
    assert.ok(rects >= 20, `only ${rects} rects sit in panels, which is too few for this walk to have checked anything`);

    let strings = 0;
    for (const entry of walked.texts) {
      const panel = panelOf(entry);
      if (panel === null) {
        // The overlay draws the nations' names over the map, outside every panel by design (T-004's layer).
        assert.ok(entry.stack.some((group) => /data-overlay/.test(group.attrs)),
          `"${entry.content}" is drawn outside every panel and outside the overlay`);
        continue;
      }
      assert.ok(inside(entry.box, panels.get(panel)),
        `"${entry.content}" is drawn outside the ${panel} panel: ${at(entry.box)} is not inside ${at(panels.get(panel))}`);
      strings += 1;
    }
    assert.ok(strings >= 40, `only ${strings} strings sit in panels, which is too few for this walk to have checked anything`);
  });

  test(`A4 (${where}): the build control's hit rectangle is inside its own panel and inside the viewport`, () => {
    const drawn = demoScreen({ state: demoState(), viewport: size });
    const walked = walk(drawn.svg);
    const panels = panelBoxes(walked);
    const build = walked.rects.find((rect) => /data-hit="build-city"/.test(rect.attrs));
    assert.ok(build, 'the drawing carries no build-city hit rectangle');
    const named = /data-panel="([^"]+)"/.exec(build.attrs);
    assert.ok(named, 'the build hit rectangle does not name its panel');
    assert.ok(panels.has(named[1]), `the build hit rectangle names the panel ${named[1]}, which is not drawn`);
    assert.ok(inside(build.box, panels.get(named[1])),
      `the build hit rectangle is drawn outside the ${named[1]} panel: ${at(build.box)} is not inside ${at(panels.get(named[1]))}`);
    assert.ok(inside(build.box, { x: 0, y: 0, w: size.width, h: size.height }),
      `the build hit rectangle is outside the viewport: ${at(build.box)}`);
    // The drawn rectangle is the control the screen dispatches, not a second rectangle that looks like it.
    const control = drawn.controls.find((entry) => entry.id === 'build-city');
    assert.ok(control, 'the screen carries no build-city control');
    assert.equal(control.rect.w, build.box.w, 'the drawn hit rectangle is not the width of the control');
    assert.equal(control.rect.h, build.box.h, 'the drawn hit rectangle is not the height of the control');
    assert.ok(Math.abs(control.rect.x - build.box.x) < 0.01 && Math.abs(control.rect.y - build.box.y) < 0.01,
      `the drawn hit rectangle is at ${at(build.box)}, the control at x=${control.rect.x} y=${control.rect.y}`);
  });
}
