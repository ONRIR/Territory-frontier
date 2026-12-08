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

const VIEWPORTS = [{ width: 390, height: 844 }, { width: 844, height: 390 }];
const PANELS = ['mapArea', 'strip', 'card', 'leaderboard', 'actionBar', 'rail', 'minimap', 'toast'];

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
  const tagRe = /<g\b([^>]*)>|<\/g>|<rect\b([^>]*)\/>|<text\b([^>]*)>([^<]*)<\/text>|<polygon\b([^>]*)\/>/g;
  const stack = [{ attrs: '', dx: 0, dy: 0 }];
  const rects = [];
  const texts = [];
  const polygons = [];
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
    if (m[5] !== undefined) {
      const pts = [...(/points="([^"]*)"/.exec(m[5])?.[1] ?? '').matchAll(/(-?[\d.]+),(-?[\d.]+)/g)]
        .map((p) => ({ x: Number(p[1]) + top.dx, y: Number(p[2]) + top.dy }));
      polygons.push({ attrs: m[5], points: pts, stack: stack.slice(1) });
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
  return { rects, texts, polygons, groups };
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
    assert.deepEqual([...panels.keys()].sort(), [...PANELS].sort(), 'the board does not draw all eight panels');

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
    for (const name of PANELS) {
      if (name === 'mapArea') {
        // T-017: the band is the one panel whose content is the drawing itself - the map, not text - so it is
        // checked by what it has to contain rather than by a string. Its frame has to hold every tile the
        // drawing paints, or the frame is a rectangle behind a map that spills past it.
        const band = panels.get('mapArea');
        const tiles = walked.polygons;
        assert.ok(tiles.length > 300, `the drawing paints ${tiles.length} tiles, too few to be the map`);
        for (const tile of tiles) {
          assert.ok(tile.points.length >= 3, 'a tile is not a polygon');
          for (const point of tile.points) {
            assert.ok(point.x >= band.x - 0.01 && point.x <= band.x + band.w + 0.01
              && point.y >= band.y - 0.01 && point.y <= band.y + band.h + 0.01,
              `a map tile at ${point.x},${point.y} is drawn outside the map band ${at(band)}`);
          }
        }
        continue;
      }
      assert.ok((perPanel.get(name) ?? 0) > 0, `the ${name} panel drew no strings`);
    }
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

  test(`T-016 (${where}): the bar reports the selected nation's numbers, so another nation's settlement does not speak for it`, () => {
    const state = richState();
    const forecast = demoScreen({ state, viewport }).svg;
    const chip = (svg) => [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)]
      .filter((m) => m[1].includes('data-resource="gold" data-part="delta"'))
      .map((m) => m[2]);
    const deltas = (svg) => [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)]
      .filter((m) => m[1].includes('data-part="delta"'))
      .map((m) => `${/data-resource="([a-z]+)"/.exec(m[1])[1]}=${m[2]}`).join(' ');
    assert.equal(chip(forecast).length, 1, 'the screen draws no gold chip delta');
    const drawnForecast = chip(forecast)[0];
    assert.notEqual(drawnForecast, formatDelta(0), 'the forecast is 0 on this board, so it could not tell the two readings apart');

    // A-106, Main at 05:26 on 2026-12-08. The reading this test used to carry was that a chip prints a movement
    // rather than the forecast, so another nation settling could not make it lie. T-025's A4 and D-004 make every delta
    // a per-turn estimate, and the engine defines gold's estimate as the settlement's own net, so that reading has no
    // meaning now and this test stops pretending to check it. What still holds, and still matters, is whose numbers the
    // bar carries - so the two properties below replace it, and this test is named for them.

    // (1) The selection decides whose numbers these are: two nations on different tax levels draw different deltas.
    const other = demoScreen({ state: richState(), viewport, selected: { playerId: 'p2' } }).svg;
    assert.notEqual(deltas(other), deltas(forecast),
      'two nations on different taxes drew the same deltas, so the bar is not reporting the selected nation');

    // (2) A settlement by a nation that is not selected leaves the selected nation's deltas exactly as they were.
    // Before A-106 the movement override fired for any nation's settlement and replaced p1's forecast with p2's
    // movement of zero - the lie the old assertion could not see, because it asserted that zero.
    const goldBefore = state.ledger.balanceOf('p1');
    const after = demoScreen({ state, viewport, commands: [{ type: 'end-step', playerId: 'p2' }] });
    const settled = after.outcomes.find((entry) => entry.type === 'end-step' && entry.playerId === 'p2');
    assert.ok(settled && settled.ok, 'p2 did not settle, so this board does not discriminate');
    assert.equal(after.state.ledger.balanceOf('p1'), goldBefore, 'p1 moved gold, so this board cannot tell the two readings apart');
    assert.equal(deltas(after.svg), deltas(forecast),
      "another nation's settlement changed the deltas the bar reports for the selected nation");

    // (3) The selected nation's own settlement prints that settlement's movement. It cannot be asserted to *change* the
    // number: the engine defines gold's estimate as the settlement's net, so on a clean settlement they are the same
    // number by construction. The identity is the honest assertion, and it still fails if the chip prints another
    // nation's movement, or a stale one.
    const own = richState();
    const ownBefore = own.ledger.balanceOf('p1');
    const ownAfter = demoScreen({ state: own, viewport, commands: [{ type: 'end-step', playerId: 'p1' }] });
    assert.ok(ownAfter.outcomes.some((entry) => entry.ok && entry.type === 'end-step' && entry.playerId === 'p1'),
      'p1 did not settle, so this board does not discriminate');
    assert.equal(chip(ownAfter.svg)[0], formatDelta(ownAfter.state.ledger.balanceOf('p1') - ownBefore),
      "the gold chip does not print the movement the selected nation's own settlement made");

    const refused = demoScreen({ state: richState(), viewport, commands: [{ type: 'build', playerId: 'p1', tile: { q: 0, r: 0 }, building: 'fortress' }] });
    assert.ok(refused.refused.length > 0, 'the build was accepted, so this is not the refused-command case');
    assert.equal(chip(refused.svg)[0], drawnForecast, 'a refused command changed the chip\'s delta away from the forecast');
  });
}
