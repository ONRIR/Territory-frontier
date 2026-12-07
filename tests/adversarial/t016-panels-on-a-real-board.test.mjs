/**
 * T-016 adversarial: the containment and the rect accounting on a board the demo does not draw - a nation with an
 * army, a building and a tax level that is not the default - plus A4's delta rule at that tax level.
 *
 * Written against `tests/unit/screen-arrangement.test.mjs` rather than with it: this file walks the drawing with
 * its own stack, so a bug in that file's helper cannot hide here. The demo state has no units, no buildings and
 * the default tax, which is exactly the state that hides a divergence (T-015's O-5).
 *
 * The A4 case here is the one the unit file cannot be sure of: the forecast is read from the drawing before the
 * step and asserted to be a number the chip does not print after it, so the assertion can only pass one way.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { demoScreen, demoState } from '../../src/ui/screen.mjs';
import { formatDelta } from '../../src/ui/format.mjs';

// T-017: the owner's three sizes are here as well, so this file's containment walk covers the viewports the
// page is judged at. 390x844 stays: it is the portrait size T-016 was written against.
const VIEWPORTS = [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 393, height: 852 },
  { width: 360, height: 800 }];
const PANELS = ['strip', 'card', 'leaderboard', 'actionBar', 'rail', 'minimap', 'toast'];

const num = (attrs, name) => {
  const found = new RegExp(`\\b${name}="([^"]*)"`).exec(attrs);
  return found ? Number(found[1]) : null;
};
const inside = (inner, outer) => inner.x >= outer.x - 0.01 && inner.y >= outer.y - 0.01
  && inner.x + inner.w <= outer.x + outer.w + 0.01 && inner.y + inner.h <= outer.y + outer.h + 0.01;
const at = (b) => `x=${b.x} y=${b.y} w=${b.w} h=${b.h}`;

/** A board with an army, a building and two non-default tax levels. */
function richState() {
  const state = demoState();
  state.taxLevels.p1 = 'high';
  state.taxLevels.p2 = 'low';
  state.units.push({ playerId: 'p1', type: 'tanks', count: 5 });
  const tile = state.ownership.ownedTiles('p1')[0];
  assert.ok(tile && Number.isFinite(tile.q), 'the board this file builds gives p1 no tiles');
  const built = state.buildings.build({
    map: state.map,
    ownership: state.ownership,
    ledger: state.ledger,
    treasury: state.treasury,
    playerId: 'p1',
    tile: { q: tile.q, r: tile.r },
    type: 'warehouse',
    level: 1,
  });
  assert.equal(built.ok, true, `the board this file builds has no warehouse: ${built.reason}`);
  return state;
}

/**
 * Every drawing instruction in document order, with the `translate()`s of the groups it sits in. Groups are a
 * stack: `<g ...>` pushes, `</g>` pops. A transform that is not a plain translate throws, because a walk that
 * cannot place an element must fail rather than check it against the wrong box.
 */
function walk(svg) {
  const tagRe = /<g\b([^>]*)>|<\/g>|<rect\b([^>]*)\/>|<text\b([^>]*)>([^<]*)<\/text>/g;
  const stack = [{ attrs: '', dx: 0, dy: 0 }];
  const rects = [];
  const texts = [];
  const groups = [];
  let m;
  while ((m = tagRe.exec(svg))) {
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
      groups.push({ attrs: m[1], dx, dy, depth: stack.length - 1 });
      continue;
    }
    if (m[2] !== undefined) {
      const raw = { x: num(m[2], 'x'), y: num(m[2], 'y'), w: num(m[2], 'width'), h: num(m[2], 'height') };
      rects.push({ attrs: m[2], raw, box: { x: raw.x + top.dx, y: raw.y + top.dy, w: raw.w, h: raw.h }, stack: stack.slice(1) });
      continue;
    }
    const size = num(m[3], 'font-size');
    texts.push({
      content: m[4],
      attrs: m[3],
      box: { x: num(m[3], 'x') + top.dx, y: num(m[3], 'y') + top.dy - size, w: num(m[3], 'textLength') ?? 0, h: size },
      stack: stack.slice(1),
    });
  }
  assert.equal(stack.length, 1, 'the drawing leaves a group open');
  return { rects, texts, groups };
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

/** Which panel a rect or text sits in, by the innermost group that names one. */
const panelOf = (element) => {
  for (let i = element.stack.length - 1; i >= 0; i -= 1) {
    const named = /data-panel="([^"]+)"/.exec(element.stack[i].attrs);
    if (named) return named[1];
  }
  return null;
};

for (const viewport of VIEWPORTS) {
  const where = `${viewport.width}x${viewport.height}`;

  test(`T-016 (${where}): every box on a board with units, a building and a non-default tax is inside its own panel`, () => {
    const svg = demoScreen({ state: richState(), viewport }).svg;
    const walked = walk(svg);
    const panels = panelBoxes(walked);
    assert.deepEqual([...panels.keys()].sort(), [...PANELS].sort(), 'the board does not draw all seven panels');

    const counts = new Map();
    for (const rect of walked.rects) {
      const panel = panelOf(rect);
      if (panel === null || /data-hit="/.test(rect.attrs)) continue;
      assert.ok(panels.has(panel), `a rect names the panel ${panel}, which is not drawn`);
      assert.ok(inside(rect.box, panels.get(panel)),
        `a rect in the ${panel} panel is drawn outside it: ${at(rect.box)} is not inside ${at(panels.get(panel))}`);
      counts.set(panel, (counts.get(panel) ?? 0) + 1);
    }
    for (const name of PANELS) {
      assert.ok((counts.get(name) ?? 0) > 0, `the ${name} panel's body holds no rects, so this file checked nothing there`);
    }

    let strings = 0;
    let mapStrings = 0;
    for (const entry of walked.texts) {
      const panel = panelOf(entry);
      if (panel === null) {
        // The overlay draws the nations' names over the map, outside every panel by design (T-004's layer).
        const overlay = entry.stack.some((group) => /data-overlay/.test(group.attrs));
        assert.ok(overlay, `"${entry.content}" is drawn outside every panel and outside the overlay`);
        mapStrings += 1;
        continue;
      }
      assert.ok(inside(entry.box, panels.get(panel)),
        `"${entry.content}" is drawn outside the ${panel} panel: ${at(entry.box)} is not inside ${at(panels.get(panel))}`);
      strings += 1;
    }
    assert.ok(strings >= 50, `the board draws ${strings} strings inside its panels, which is too few to have checked`);
    assert.ok(mapStrings >= 1, 'the overlay drew no names, so the branch above checked nothing');
    const perPanel = new Map();
    for (const entry of walked.texts) {
      const panel = panelOf(entry);
      if (panel) perPanel.set(panel, (perPanel.get(panel) ?? 0) + 1);
    }
    for (const name of PANELS) assert.ok((perPanel.get(name) ?? 0) > 0, `the ${name} panel drew no strings`);
  });

  test(`T-016 (${where}): every rect in the drawing is a panel box, a hit, the screen, or part of the overlay`, () => {
    const svg = demoScreen({ state: richState(), viewport }).svg;
    const walked = walk(svg);
    const screen = { x: 0, y: 0, w: viewport.width, h: viewport.height };

    let inPanels = 0;
    let hits = 0;
    let backgrounds = 0;
    let chrome = 0;
    for (const rect of walked.rects) {
      if (/data-hit="/.test(rect.attrs)) { hits += 1; continue; }
      if (panelOf(rect) !== null) { inPanels += 1; continue; }
      if (rect.raw.x === 0 && rect.raw.y === 0 && rect.raw.w === screen.w && rect.raw.h === screen.h) { backgrounds += 1; continue; }
      chrome += 1;
    }
    assert.ok(hits > 0, 'the drawing has no hit rectangles');
    assert.ok(backgrounds >= 1, 'the drawing has no full-screen background');
    assert.equal(inPanels + hits + backgrounds + chrome, walked.rects.length,
      `${walked.rects.length} rects do not add up: ${inPanels} in panels, ${hits} hits, ${backgrounds} backgrounds, ${chrome} chrome`);
    // The chrome outside the panels is the overlay's plates: on this board the demo draws four of them, and any
    // other rect drawn outside a panel would have to be named here on purpose.
    assert.equal(chrome, 4, `the drawing has ${chrome} rects outside every panel where the overlay draws 4`);
  });

  test(`T-016 (${where}): the chip prints the movement, not the forecast, at a tax level the demo does not use`, () => {
    const state = richState();
    const forecast = demoScreen({ state, viewport }).svg;
    const chip = (svg) => [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)]
      .filter((m) => m[1].includes('data-resource="money" data-part="delta"'))
      .map((m) => m[2]);
    assert.equal(chip(forecast).length, 1, 'the screen draws no money chip delta');
    const drawnForecast = chip(forecast)[0];
    assert.notEqual(drawnForecast, formatDelta(0), 'the forecast is 0 on this board, so it could not tell the two readings apart');

    const goldBefore = state.ledger.balanceOf('p1');
    const after = demoScreen({ state, viewport, commands: [{ type: 'end-step', playerId: 'p2' }] });
    const settled = after.outcomes.find((entry) => entry.type === 'end-step' && entry.playerId === 'p2');
    assert.ok(settled && settled.ok, 'p2 did not settle, so this board does not discriminate');
    assert.equal(after.state.ledger.balanceOf('p1'), goldBefore, 'p1 moved gold, so this board cannot tell the two readings apart');
    assert.equal(chip(after.svg)[0], formatDelta(0),
      `the chip printed ${chip(after.svg)[0]} for a nation whose balance did not move while another nation settled`);

    const refused = demoScreen({ state: richState(), viewport, commands: [{ type: 'build', playerId: 'p1', tile: { q: 0, r: 0 }, building: 'fortress' }] });
    assert.ok(refused.refused.length > 0, 'the build was accepted, so this is not the refused-command case');
    assert.equal(chip(refused.svg)[0], drawnForecast, 'a refused command changed the chip\'s delta away from the forecast');
  });
}

// T-017's A4, the containment half: the build control's hit rectangle is inside the panel it names and inside the
// viewport, at each of the owner's three sizes. The command half of A4 is in tests/unit/viewport.test.mjs.
const OWNER_SIZES = [{ width: 844, height: 390 }, { width: 393, height: 852 }, { width: 360, height: 800 }];

for (const viewport of OWNER_SIZES) {
  const where = `${viewport.width}x${viewport.height}`;
  test(`T-017 A4 (${where}): the build control's hit rectangle is inside its own panel and inside the viewport`, () => {
    const drawn = demoScreen({ state: demoState(), viewport });
    const walked = walk(drawn.svg);
    const panels = panelBoxes(walked);
    const build = walked.rects.find((rect) => /data-hit="build-city"/.test(rect.attrs));
    assert.ok(build, 'the screen drew no build-city hit rectangle');
    const named = /data-panel="([^"]+)"/.exec(build.attrs);
    assert.ok(named, 'the build hit rectangle does not name its panel');
    assert.ok(panels.has(named[1]), `the build hit rectangle names the panel ${named[1]}, which is not drawn`);
    assert.ok(inside(build.box, panels.get(named[1])),
      `the build hit rectangle is drawn outside the ${named[1]} panel: ${at(build.box)} is not inside ${at(panels.get(named[1]))}`);
    assert.ok(inside(build.box, { x: 0, y: 0, w: viewport.width, h: viewport.height }),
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

const overlaps = (a, b) => a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01
  && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01;

for (const viewport of OWNER_SIZES) {
  const where = `${viewport.width}x${viewport.height}`;
  test(`T-017 A2 (${where}): every panel is inside the viewport and no two panels overlap`, () => {
    const walked = walk(demoScreen({ state: demoState(), viewport }).svg);
    const panels = panelBoxes(walked);
    assert.deepEqual([...panels.keys()].sort(), [...PANELS].sort(), 'the board does not draw all seven panels');
    const screen = { x: 0, y: 0, w: viewport.width, h: viewport.height };
    for (const [name, box] of panels) {
      assert.ok(box.w > 0 && box.h > 0, `the ${name} panel has no area: ${at(box)}`);
      assert.ok(inside(box, screen), `the ${name} panel is drawn outside the viewport: ${at(box)} is not inside ${at(screen)}`);
    }
    const names = [...panels.keys()];
    for (let i = 0; i < names.length; i += 1) {
      for (let j = i + 1; j < names.length; j += 1) {
        assert.equal(overlaps(panels.get(names[i]), panels.get(names[j])), false,
          `the ${names[i]} and ${names[j]} panels overlap: ${at(panels.get(names[i]))} against ${at(panels.get(names[j]))}`);
      }
    }
  });
}
