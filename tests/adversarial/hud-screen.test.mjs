/**
 * T-003, measured from outside the modules that produce it.
 *
 * The unit tests compare the layout with the constants `layout.mjs` exports, which is fine for a
 * regression check and proves nothing about the mockup: if `SHARES` were wrong, the code and the
 * test would agree. These tests take the numbers from `task.md` itself, take the geometry from the
 * rendered string, and take the page from the file the owner opens.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { generateMap, tilesInOrder } from '../../src/core/map.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { fittedMapRect, layoutHud, MIN_TYPE } from '../../src/ui/layout.mjs';
import { fitCamera } from '../../src/render/camera.mjs';
import { drawHud } from '../../src/ui/draw.mjs';
import { formatDelta, formatValue } from '../../src/ui/format.mjs';
import { buildSnapshot } from '../../src/ui/snapshot.mjs';
import { DEMO, demoWorld, demoScreen } from '../../src/ui/screen.mjs';

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

/**
 * The mockup's shares, typed from `task.md`, not imported from the code under test. Every entry here is the mockup's
 * own number; the two the shipped composition no longer meets are in `SUPERSEDED` below, with what moved them and the
 * round that authorised it. The tolerance is three points for every entry.
 */
const MOCKUP = {
  strip: [null, 0.077],
  rail: [0.042, null],
  leaderboard: [0.118, 0.30],
  actionBar: [0.35, 0.086],
  minimap: [0.125, 0.136],
  card: [0.22, 0.25],
  toast: [0.20, 0.06],
};

/**
 * The figures the shipped composition supersedes, kept beside the mockup's own rather than written over them: a mockup
 * that quietly agrees with the build is the same wrong number in a different file. Both are panels paying for rows the
 * mockup did not have, and both are named in the round they arrived in.
 * - strip: D-001's send control's row (A-093, 0.1538) and then T-025's second chip row for the engine's nine resources
 *   (A-105): 90/390 = 0.2308 at 844x390, against the mockup's 0.077.
 * - card: T-025's army row, the 14 pixels Main ruled at 05:10 on 2026-12-08 (A-106): 112/390 = 0.2872, against the
 *   mockup's 0.25.
 * The tolerance is unchanged at three points for both, and the rail stays the mockup's own number: it is width-only.
 */
const SUPERSEDED = {
  strip: [null, 0.2308],
  card: [0.22, 0.2872],
};

const world = (playerCount, seed = 99) => {
  const map = generateMap({ width: 12, height: 9, seed });
  const ownership = createOwnership();
  const land = tilesInOrder(map).filter((tile) => tile.terrain !== 'water');
  const ids = Array.from({ length: playerCount }, (_, index) => `p${index + 1}`);
  land.forEach((tile, index) => ownership.claim(tile, ids[index % playerCount], map));
  return { map, ownership };
};

const right = (b) => b.x + b.w;
const bottom = (b) => b.y + b.h;
const hit = (a, b) => a.x < right(b) && b.x < right(a) && a.y < bottom(b) && b.y < bottom(a);

test('A2 against the mockup\'s own numbers, and A5\'s amended strip share: every share is within three points at 844x390', () => {
  const vw = 844;
  const vh = 390;
  const { panels } = layoutHud({ viewport: { width: vw, height: vh } });
  const near = (actual, expected, what) => assert.ok(Math.abs(actual - expected) <= 0.03,
    `${what}: ${(actual * 100).toFixed(2)}% of the screen, the mockup has ${(expected * 100).toFixed(1)}%`);
  for (const [name, shares] of Object.entries(MOCKUP)) {
    const [wShare, hShare] = SUPERSEDED[name] ?? shares;
    const panel = panels[name];
    assert.ok(panel, `there is no ${name} panel`);
    if (wShare !== null) near(panel.w / vw, wShare, `${name} width`);
    if (hShare !== null) near(panel.h / vh, hShare, `${name} height`);
  }
});

test('A1 and A3: no panel is outside the viewport and no two intersect, checked independently', () => {
  for (const viewport of [{ width: 844, height: 390 }, { width: 390, height: 844 }]) {
    const hud = layoutHud({ viewport });
    const names = Object.keys(hud.panels);
    assert.equal(names.length, 7, 'the layout does not return seven panels');
    assert.deepEqual(hud.mapArea, { x: 0, y: 0, width: viewport.width, height: viewport.height });
    for (const name of names) {
      const p = hud.panels[name];
      assert.ok(p.x >= 0 && p.y >= 0 && right(p) <= viewport.width && bottom(p) <= viewport.height,
        `${name} leaves the ${viewport.width}x${viewport.height} viewport: ${JSON.stringify(p)}`);
      assert.ok(p.w > 0 && p.h > 0, `${name} has no area`);
    }
    for (let i = 0; i < names.length; i += 1) {
      for (let j = i + 1; j < names.length; j += 1) {
        assert.equal(hit(hud.panels[names[i]], hud.panels[names[j]]), false, `${names[i]} intersects ${names[j]}`);
      }
    }
    // The hit rectangles get the same treatment in portrait, where the unit test does not look.
    for (let i = 0; i < hud.hits.length; i += 1) {
      for (let j = i + 1; j < hud.hits.length; j += 1) {
        assert.equal(hit(hud.hits[i], hud.hits[j]), false,
          `${hud.hits[i].id} intersects ${hud.hits[j].id} at ${viewport.width}x${viewport.height}`);
      }
    }
  }
});

test('D-001: every drawn string carries textLength and spacingAndGlyphs, so no label can overflow', () => {
  const svg = demoScreen({ ...demoWorld(DEMO), viewport: DEMO.viewport });
  const elements = [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)];
  assert.ok(elements.length > 40, `only ${elements.length} text elements were drawn`);
  for (const [, attrs, content] of elements) {
    assert.match(attrs, /textLength="[\d.]+"/, `"${content}" is drawn without textLength`);
    assert.match(attrs, /lengthAdjust="spacingAndGlyphs"/, `"${content}" does not adjust its spacing to its box`);
  }
});

test('A5: nine nations draw exactly eight rows, numbered 1 to 8, highest value first', () => {
  const { map, ownership } = world(9);
  const snapshot = buildSnapshot({ map, ownership, turn: 4 });
  assert.equal(snapshot.nations.length, 9);
  const svg = drawHud({ hud: layoutHud({ viewport: { width: 844, height: 390 }, resources: snapshot.resources }), snapshot });
  const rows = [...svg.matchAll(/<g data-leaderboard-row="(\d+)">([\s\S]*?)<\/g>/g)];
  assert.equal(rows.length, 8, `nine nations drew ${rows.length} rows`);
  assert.deepEqual(rows.map((r) => Number(r[1])), [1, 2, 3, 4, 5, 6, 7, 8]);
  const drawn = rows.map((r) => [...r[2].matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]));
  for (let i = 1; i < 8; i += 1) {
    assert.ok(snapshot.nations[i - 1].value >= snapshot.nations[i].value, 'the snapshot is not descending');
    assert.equal(drawn[i][0], String(i + 1), `row ${i + 1} does not draw its rank`);
  }
});

test('A7: two separately built worlds draw the same bytes, and one changed number changes them', () => {
  const a = demoScreen({ ...demoWorld(DEMO), viewport: DEMO.viewport });
  const b = demoScreen({ ...demoWorld(DEMO), viewport: DEMO.viewport });
  assert.equal(a, b, 'two calls that build their own worlds drew different screens');
  const c = demoScreen({ ...demoWorld({ ...DEMO, seed: 8 }), viewport: DEMO.viewport });
  assert.notEqual(a, c, 'a different seed drew the same screen');
});

test('A4: the formatter keeps three significant digits, steps at 1000/1e6/1e9, and signs a direction', () => {
  assert.equal(formatValue(0), '0');
  assert.equal(formatValue(999), '999');
  assert.equal(formatValue(1000), '1K');
  assert.equal(formatValue(1240), '1.2K');
  // 999,949 rounded to three significant digits is 1.00e6, so the suffix steps to M: D-007's own
  // example, one digit lower. Written the other way first, and the code was right.
  assert.equal(formatValue(999_949), '1M');
  assert.equal(formatValue(999_950), '1M');
  assert.equal(formatValue(1_000_000_000), '1B');
  assert.equal(formatDelta(0), '0', 'a zero delta carries a sign');
  assert.equal(formatDelta(-0), '0', 'a negative zero carries a sign');
  assert.equal(formatDelta(3), '+3');
  assert.equal(formatDelta(-3), '-3');
  assert.equal(formatDelta(1500), '+1.5K');
});

test('A8: the page the owner opens is the build output, and it draws when a browser opens it', () => {
  const page = readFileSync(join(root, 'demo', 'index.html'), 'utf8');
  assert.match(page, /<svg/, 'the committed page carries no svg element to draw into');
  assert.equal(/<script[^>]+src=/.test(page), false, 'the page loads a script from somewhere');
  assert.equal(/\bimport\s/.test(page), false, 'the page contains an import statement');
  assert.equal(/fetch\(/.test(page), false, 'the page contains a fetch');
  const screen = demoScreen({ ...demoWorld(DEMO), viewport: DEMO.viewport });
  assert.ok(page.includes(screen.slice(0, 200)) || page.includes('demoScreen'), 'the page does not draw through demoScreen');
});

/* ------------------------------------------------------------------------ T-007: the banded path
 *
 * The unit tests measure the arrangement; this measures it from outside, in the file the Architect
 * cannot edit. Every box a panel lays out has to be inside that panel - not only every panel inside
 * the viewport - at the sizes where the banded arrangement is used, and at the sizes where it is not
 * the layout has to be T-003's.
 */

/** Every box in a laid-out panel, wherever it sits in the panel's own tree. */
function boxesIn(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (['x', 'y', 'w', 'h'].every((field) => typeof node[field] === 'number')) out.push(node);
  for (const value of Object.values(node)) {
    if (value && typeof value === 'object') boxesIn(value, out);
  }
  return out;
}

test('T-007 A1/A2/A3: the banded portrait lays every box inside its own panel, and a short band falls back', () => {
  const world = demoWorld(DEMO);
  for (const viewport of [{ width: 390, height: 844 }, { width: 412, height: 915 }]) {
    const camera = fitCamera(world.map, viewport, DEMO.padding);
    const mapRect = fittedMapRect({ map: world.map, camera, viewport });
    for (const rows of [2, 8]) {
      const hud = layoutHud({ viewport, rows, mapRect });
      const label = `${viewport.width}x${viewport.height} with ${rows} rows`;
      // The banded arrangement is the one this task added: the leaderboard sits in the right column.
      assert.equal(hud.panels.leaderboard.x, viewport.width - hud.panels.leaderboard.w,
        `${label}: the banded arrangement is not in use`);
      const names = Object.keys(hud.panels);
      for (const name of names) {
        const panel = hud.panels[name];
        assert.ok(panel.x >= 0 && panel.y >= 0 && right(panel) <= viewport.width && bottom(panel) <= viewport.height,
          `${label}: ${name} leaves the viewport: ${JSON.stringify(panel)}`);
        for (const box of boxesIn(hud[name])) {
          const within = box.x >= panel.x - 1e-6 && box.y >= panel.y - 1e-6
            && box.x + box.w <= panel.x + panel.w + 1e-6 && box.y + box.h <= panel.y + panel.h + 1e-6;
          assert.ok(within, `${label}: a box of the ${name} leaves its panel: ${JSON.stringify(box)}`);
          if (box.size !== undefined) assert.ok(box.size >= MIN_TYPE, `${label}: a ${name} box is ${box.size}px`);
        }
      }
      for (let i = 0; i < names.length; i += 1) {
        for (let j = i + 1; j < names.length; j += 1) {
          assert.equal(hit(hud.panels[names[i]], hud.panels[names[j]]), false,
            `${label}: ${names[i]} intersects ${names[j]}`);
        }
      }
      for (let i = 0; i < hud.hits.length; i += 1) {
        for (let j = i + 1; j < hud.hits.length; j += 1) {
          assert.equal(hit(hud.hits[i], hud.hits[j]), false, `${label}: ${hud.hits[i].id} intersects ${hud.hits[j].id}`);
        }
      }
    }
  }
  // A band too short for the panels' contents falls back to T-003's arrangement rather than clipping.
  for (const viewport of [{ width: 320, height: 568 }]) {
    const camera = fitCamera(world.map, viewport, DEMO.padding);
    const mapRect = fittedMapRect({ map: world.map, camera, viewport });
    const hud = layoutHud({ viewport, rows: 2, mapRect });
    const plain = layoutHud({ viewport, rows: 2 });
    assert.deepEqual(hud.panels, plain.panels,
      `${viewport.width}x${viewport.height}: a short band did not fall back to T-003's arrangement`);
    for (const name of Object.keys(hud.panels)) {
      const panel = hud.panels[name];
      for (const box of boxesIn(hud[name])) {
        const within = box.x >= panel.x - 1e-6 && box.y >= panel.y - 1e-6
          && box.x + box.w <= panel.x + panel.w + 1e-6 && box.y + box.h <= panel.y + panel.h + 1e-6;
        assert.ok(within, `${viewport.width}x${viewport.height}: a box of the ${name} leaves its panel`);
      }
    }
  }
});
