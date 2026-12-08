/**
 * A7, A8, and the drawing half of A9 to A11: what the screen actually puts in the document.
 *
 * The strip criteria are proved twice on purpose. `hud-layout.test.mjs` proves the rectangles do
 * not collide; this file proves the words are there at all, because a strip of empty boxes that
 * never overlap is exactly the failure the owner named.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { fittedMapRect, layoutHud, MIN_TYPE } from '../../src/ui/layout.mjs';
import { fitCamera } from '../../src/render/camera.mjs';
import { drawHud } from '../../src/ui/draw.mjs';
import { RESOURCE_ROWS, buildSnapshot } from '../../src/ui/snapshot.mjs';
import { DEMO, demoWorld, demoScreen, demoState } from '../../src/ui/screen.mjs';
import { PAGE_MODULES, buildPage } from '../../demo/build.mjs';

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const VIEWPORT = DEMO.viewport;

const contents = (svg) => new Set([...svg.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]));

function assertStrings(svg, expected) {
  const drawn = contents(svg);
  for (const string of expected) {
    assert.ok(drawn.has(string), `the screen never draws "${string}" as text`);
  }
}

test('A9, A10, A11: every string a panel carries is a drawn text element with that content', () => {
  const world = demoWorld(DEMO);
  const svg = demoScreen({ ...world, viewport: VIEWPORT });
  assertStrings(svg, [
    'TERRITORY FRONTIER',
    `TURN ${DEMO.turn}`,
    'RESEARCH', 'DIPLOMACY', 'MORE',
    // T-025 A1: the bar's labels are the engine's nine rows' own, so this list asks the table the bar is drawn from
    // rather than naming a set of its own.
    ...RESOURCE_ROWS.map((row) => row.label),
    'INCOME/TURN', 'ARMY', 'UPKEEP',
    'CITY', 'FACTORY', 'PORT', 'DEFENSE POST', 'MISSILE SILO',
    'ATTACK', 'EXPAND', 'FORTIFY', 'SUPPLY', 'RETREAT',
    'MAP', 'ARMY', 'NAVY', 'BUILD', 'STATS',
  ]);

  // The control case: the same layout with no strings drawn must fail, or this test proves nothing.
  const silent = svg.replace(/<text [^>]*>[^<]*<\/text>/g, '');
  assert.notEqual(silent, svg, 'the control case removed nothing');
  assert.throws(() => assertStrings(silent, ['TERRITORY FRONTIER']), 'a screen that draws no text passed the check');

  // No drawn string is below the stated floor, whatever the layout said.
  for (const match of svg.matchAll(/<text [^>]*font-size="(\d+)"[^>]*>/g)) {
    assert.ok(Number(match[1]) >= MIN_TYPE, `the screen draws text at ${match[1]}px, below the ${MIN_TYPE}px floor`);
  }
});

test('A7: the same viewport and snapshot produce a byte-identical SVG', () => {
  const world = demoWorld(DEMO);
  const first = demoScreen({ ...world, viewport: VIEWPORT });
  const second = demoScreen({ ...world, viewport: VIEWPORT });
  assert.equal(first, second, 'two calls with the same inputs produced different strings');
  assert.equal(demoScreen({ ...world, viewport: { ...VIEWPORT } }), first, 'a fresh viewport object changed the string');

  const laterTurn = demoScreen({ ...world, turn: DEMO.turn + 1, viewport: VIEWPORT });
  assert.notEqual(laterTurn, first, 'a different turn number produced the same string');

  const snapshot = buildSnapshot({ map: world.map, ownership: world.ownership, turn: DEMO.turn });
  const hud = layoutHud({ viewport: VIEWPORT, resources: snapshot.resources });
  const forward = drawHud({ hud, snapshot });
  const reversed = drawHud({ hud, snapshot: { ...snapshot, nations: [...snapshot.nations].reverse() } });
  assert.notEqual(reversed, forward, 'a different leaderboard order produced the same string');
});

test('A8: the page is the build\'s own output and nothing in it is remote or copied', () => {
  const page = readFileSync(join(root, 'demo', 'index.html'), 'utf8');
  assert.equal(page, buildPage({ root }), 'demo/index.html is not what demo/build.mjs produces; run node demo/build.mjs');

  // The SVG namespace is a name, not a fetch; every other URL would be a remote reference.
  const NAMESPACE = 'http://www.w3.org/2000/svg';
  const sources = [['demo/index.html', page],
    ...PAGE_MODULES.map((name) => [`src/${name}`, readFileSync(join(root, 'src', name), 'utf8')])];
  for (const [name, text] of sources) {
    const rest = text.split(NAMESPACE).join('');
    assert.equal(/https?:\/\//.test(rest), false, `${name} references a remote URL`);
    for (const needle of ['@font-face', '<image', '.woff', '.ttf', '.png', '.jpg', '.jpeg', '<link', 'src=', 'href=', 'fetch(', ';base64']) {
      assert.equal(text.includes(needle), false, `${name} contains ${needle}`);
    }
    // A data URI is `data:` plus a media type. The word alone appears in the comment that forbids
    // them, so the test looks for the thing itself rather than for the word.
    assert.equal(/data:[a-z]+\//i.test(text), false, `${name} embeds a data URI`);
  }

  assert.equal((page.match(/<script/g) || []).length, 1, 'the page has more than one script element');
  // What the page draws is the function it calls, so the drawing is checked on the export rather
  // than on the page's text, which holds source code and no SVG.
  const svg = demoScreen({ ...demoWorld(DEMO), viewport: VIEWPORT });
  assert.ok(svg.includes('data-screen="1"'), 'the screen export draws no screen');
  assert.ok(/data-leaderboard-row="1"/.test(svg), 'the screen export draws no leaderboard');
});

/* ------------------------------------------------------------------- T-007: the page, measured
 *
 * The layout tests prove the rectangles; these prove the document is drawn at them. A page that
 * computed the bands and then drew the panels somewhere else would pass every layout test.
 */

/** The rectangle the page's own tile polygons cover, read out of the drawing. */
function drawnMapRect(svg) {
  const group = svg.match(/<svg[^>]*data-map="1">([\s\S]*?)<\/svg>/);
  assert.ok(group, 'the page has no map group to measure');
  const xs = [];
  const ys = [];
  for (const match of group[1].matchAll(/<polygon points="([^"]+)"/g)) {
    for (const pair of match[1].trim().split(' ')) {
      const [x, y] = pair.split(',').map(Number);
      xs.push(x);
      ys.push(y);
    }
  }
  assert.ok(xs.length > 6, `the map group draws ${xs.length} coordinates, too few to be tiles`);
  return {
    x: Math.min(...xs),
    y: Math.min(...ys),
    w: Math.max(...xs) - Math.min(...xs),
    h: Math.max(...ys) - Math.min(...ys),
  };
}

test('A3: the page draws the map at the fitted rectangle and every panel at the layout\'s own', () => {
  for (const viewport of [{ width: 844, height: 390 }, { width: 390, height: 844 }]) {
    const world = demoWorld(DEMO);
    const svg = demoScreen({ ...world, viewport });
    const camera = fitCamera(world.map, viewport, DEMO.padding);
    const mapRect = fittedMapRect({ map: world.map, camera, viewport });
    const hud = layoutHud({ viewport, rows: DEMO.players.length, mapRect });
    const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 0.02,
      `${what} at ${viewport.width}x${viewport.height}: the page has ${a}, the fit and the layout say ${b}`);

    const drawn = drawnMapRect(svg);
    near(drawn.x, mapRect.x, 'the drawn map\'s left edge');
    near(drawn.y, mapRect.y, 'the drawn map\'s top edge');
    near(drawn.w, mapRect.w, 'the drawn map\'s width');
    near(drawn.h, mapRect.h, 'the drawn map\'s height');

    for (const [name, panel] of Object.entries(hud.panels)) {
      const tag = svg.match(new RegExp(`<rect x="([-\\d.]+)" y="([-\\d.]+)" width="([-\\d.]+)" height="([-\\d.]+)"[^>]*data-panel="${name}"`));
      assert.ok(tag, `the page draws no ${name} panel at ${viewport.width}x${viewport.height}`);
      const [x, y, w, h] = tag.slice(1, 5).map(Number);
      near(x, panel.x, `${name}.x`);
      near(y, panel.y, `${name}.y`);
      near(w, panel.w, `${name}.w`);
      near(h, panel.h, `${name}.h`);
    }
  }
});

test('A-107: no drawn word is squeezed below six pixels, at every viewport the suite draws', () => {
  for (const viewport of [VIEWPORT, { width: 393, height: 852 }, { width: 360, height: 800 }]) {
    const { svg } = demoScreen({ state: demoState(), viewport });
    const drawn = [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)];
    assert.ok(drawn.length > 40, `${viewport.width}x${viewport.height} drew ${drawn.length} strings, too few to have checked`);
    for (const [, attrs, content] of drawn) {
      const found = /textLength="([\d.]+)"/.exec(attrs);
      assert.ok(found, `"${content}" is drawn without a textLength`);
      const width = Number(found[1]);
      // A single digit is legitimately narrow - the reviewer's scan of this drawing found only single digits besides the
      // rail. A word is not: this catches the class where arithmetic left a label box with nothing in it, which is how
      // MAP, ARMY, NAVY, BUILD and STATS came to be drawn three pixels wide at 393x852 while every box looked right.
      if (/^\d$/.test(content.trim())) continue;
      assert.ok(width >= 6, `"${content}" is drawn ${width} pixels wide at ${viewport.width}x${viewport.height}`);
    }
  }
});
