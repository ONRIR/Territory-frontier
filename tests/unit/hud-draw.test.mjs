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

import { layoutHud, MIN_TYPE } from '../../src/ui/layout.mjs';
import { drawHud } from '../../src/ui/draw.mjs';
import { buildSnapshot } from '../../src/ui/snapshot.mjs';
import { DEMO, demoWorld, demoScreen } from '../../src/ui/screen.mjs';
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
    'POPULATION', 'MONEY', 'POWER', 'TANKS', 'SHIPS', 'PLANES',
    'INCOME/TURN', 'MANPOWER', 'STABILITY',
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
  const hud = layoutHud({ viewport: VIEWPORT });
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
