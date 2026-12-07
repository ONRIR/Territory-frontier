/**
 * A5: the page draws the overlay, it is the build's own output, and nothing in it is remote or
 * copied. The label's words are checked against the leaderboard's here, at the page level, so the
 * two places cannot drift apart without a failing test (O-4).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildPage, PAGE_MODULES } from '../../demo/build.mjs';
import { OVERLAY_FONT, OVERLAY_INK, OVERLAY_PANEL, OVERLAY_STROKE } from '../../src/render/overlay-svg.mjs';
import { FONT, INK, PANEL, PANEL_STROKE } from '../../src/ui/draw.mjs';
import { demoWorld, DEMO, demoScreen } from '../../src/ui/screen.mjs';
import { buildSnapshot, nationName } from '../../src/ui/snapshot.mjs';

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const pagePath = join(root, 'demo', 'index.html');
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

function overlayFragment(svg) {
  const start = svg.indexOf('<g data-overlay-root="1"');
  assert.ok(start >= 0, 'the screen has no overlay fragment');
  // D-006 put the scene inside a moving group and the map's band beside it, so the overlay is no longer the
  // last group before `</svg>`. Its own nesting is counted instead of guessing what follows it.
  let depth = 0;
  const tags = /<g\b|<\/g>/g;
  tags.lastIndex = start;
  let match = tags.exec(svg);
  while (match !== null) {
    if (match[0] === '</g>') {
      depth -= 1;
      if (depth === 0) return svg.slice(start, match.index + 4);
    } else {
      depth += 1;
    }
    match = tags.exec(svg);
  }
  assert.fail('the overlay fragment never closes');
}

test('A5: the committed page is the build, carries the overlay, and nothing in it is remote or copied', () => {
  assert.ok(existsSync(pagePath), 'demo/index.html is missing; run node demo/build.mjs');
  const committed = readFileSync(pagePath, 'utf8');
  assert.equal(committed, buildPage({ root }), 'demo/index.html differs from what demo/build.mjs produces; run node demo/build.mjs');

  const world = demoWorld(DEMO);
  const screen = demoScreen(world);
  const overlay = overlayFragment(screen);

  for (const group of ['borders', 'labels', 'icons']) {
    assert.ok(overlay.includes(`data-overlay="${group}"`), `the overlay has no ${group} layer`);
  }
  for (const kind of ['land', 'sea', 'air']) {
    assert.ok(overlay.includes(`data-kind="${kind}"`), `the overlay draws no ${kind} mark`);
  }
  // T-017a's D-001: the border is one merged <path> per owner, and no <line> survives beside it.
  assert.ok(/<path[^>]*data-owner="/.test(overlay), 'the overlay draws no merged border path');
  assert.ok(!/<line /.test(overlay), 'a per-segment <line> border survives beside the merged path');

  // Every element in the overlay is one of our own shapes: no image, no <use>, no <foreignObject>.
  const tags = new Set([...overlay.matchAll(/<([a-zA-Z]+)[\s/>]/g)].map((m) => m[1]));
  for (const tag of tags) {
    assert.ok(['g', 'line', 'path', 'circle', 'rect', 'text'].includes(tag), `the overlay contains a <${tag}>`);
  }

  // Nothing remote, nothing embedded, nothing copied: no URL but the SVG namespace, no data: URI,
  // no font file, no image file - in the page and in every module it inlines.
  const sources = [committed, ...PAGE_MODULES.map((name) => readFileSync(join(root, 'src', name), 'utf8'))];
  for (const source of sources) {
    const withoutNamespace = source.split(SVG_NAMESPACE).join('');
    assert.ok(!/https?:\/\//.test(withoutNamespace), 'a source carries a remote URL');
    assert.ok(!/data:[a-z]+\//i.test(source), 'a source carries a data: URI');
    assert.ok(!/\.(woff2?|ttf|otf|eot)\b/i.test(source), 'a source names a font file');
    assert.ok(!/\.(png|jpe?g|gif|webp|bmp|svg)\b/i.test(source), 'a source names an image file');
    assert.ok(!/url\(/i.test(source), 'a source carries a url() reference');
    assert.ok(!/<image\b/i.test(source), 'a source draws an <image>');
  }
});

test('A5: every label prints the name its leaderboard row prints', () => {
  const world = demoWorld(DEMO);
  const screen = demoScreen(world);
  const overlay = overlayFragment(screen);
  const snapshot = buildSnapshot({ map: world.map, ownership: world.ownership, turn: DEMO.turn });
  const leaderboard = new Map(snapshot.nations.map((nation) => [nation.id, nation]));

  const names = [...overlay.matchAll(/<text[^>]*data-part="name"[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
  assert.equal(names.length, snapshot.nations.length, 'the page draws a different number of labels than there are nations');

  // The leaderboard's own rows, taken from the drawing rather than from the snapshot, so the check
  // is that the two places print the same words.
  const rows = screen.split('<g data-leaderboard-row="').slice(1).map((chunk) => chunk.slice(0, chunk.indexOf('</g>')));
  assert.equal(rows.length, snapshot.nations.length, 'the page draws a different number of leaderboard rows than there are nations');

  for (const nation of snapshot.nations) {
    assert.equal(nation.name, nationName(nation.id), `the leaderboard name for ${nation.id} is not nationName`);
    assert.ok(names.includes(nation.name), `no label prints ${nation.name}`);
    assert.ok(rows.some((row) => row.includes(`>${nation.name}</text>`)), `no leaderboard row prints ${nation.name}`);
  }
  for (const label of snapshot.nations) {
    assert.ok(leaderboard.has(label.id));
  }
});

test('A5: the inlined page script runs and draws the overlay', () => {
  const committed = readFileSync(pagePath, 'utf8');
  const open = '<script type="module">';
  const script = committed.slice(committed.indexOf(open) + open.length, committed.lastIndexOf('</script>'));
  assert.ok(script.length > 0, 'the page has no inline module script');

  // A stub document and a stub window are enough: the page's whole drawing is one function call
  // (T-003 D-010), and since T-017 the size it draws at comes from the window it is given. Running it
  // catches the one thing string checks cannot - two inlined modules declaring the same name.
  const stub = { innerHTML: '', getElementById() { return stub; } };
  stub.documentElement = { clientWidth: 844, clientHeight: 390 };
  const win = { innerWidth: 844, innerHeight: 390, document: stub, addEventListener() {} };
  const draw = new Function('document', 'window', script);
  draw(stub, win);
  assert.ok(stub.innerHTML.includes('data-overlay-root="1"'), 'the page script drew no overlay');
  assert.ok(stub.innerHTML.includes('data-overlay="labels"'), 'the page script drew no labels');
  assert.ok(stub.innerHTML.includes('data-leaderboard-row'), 'the page script drew no leaderboard');
});

test('A5: the overlay draws in the chrome\'s own surfaces, not a second palette', () => {
  // `src/render/` may not read from `src/ui/`, so the overlay restates four surfaces; this is the
  // test that keeps the restatement equal to the original.
  assert.equal(OVERLAY_PANEL, PANEL);
  assert.equal(OVERLAY_STROKE, PANEL_STROKE);
  assert.equal(OVERLAY_INK, INK);
  assert.equal(OVERLAY_FONT, FONT);
});
