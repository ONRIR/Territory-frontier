/**
 * Adversarial: A5 to A11, checked against oracles the implementation does not use.
 *
 * Culling is compared with a polygon clipper written here, the draw list with its own sort, the
 * colours with their own table, and the page is actually run rather than compared as text.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { generateMap, tilesInOrder, TERRAIN_NAMES } from '../../src/core/map.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { expand } from '../../src/core/expansion.mjs';
import { key, toOffset } from '../../src/core/hex.mjs';
import { tilePolygon, polygonIntersectsRect } from '../../src/render/layout.mjs';
import { createCamera, visibleTiles, visibleRect, fitCamera } from '../../src/render/camera.mjs';
import { TERRAIN_COLORS, PLAYER_COLORS, playerColor } from '../../src/render/palette.mjs';
import { buildScene } from '../../src/render/scene.mjs';
import { toSvg } from '../../src/render/svg.mjs';
import { buildPage } from '../../demo/build.mjs';

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

/* ---------------------------------------------------------------- an independent clipper */

const atX = (a, b, x) => ({ x, y: a.y + (b.y - a.y) * ((x - a.x) / (b.x - a.x)) });
const atY = (a, b, y) => ({ y, x: a.x + (b.x - a.x) * ((y - a.y) / (b.y - a.y)) });

function clipPolygon(poly, inside, cut) {
  const out = [];
  for (let i = 0; i < poly.length; i += 1) {
    const cur = poly[i];
    const prev = poly[(i - 1 + poly.length) % poly.length];
    const curIn = inside(cur);
    const prevIn = inside(prev);
    if (curIn) {
      if (!prevIn) out.push(cut(prev, cur));
      out.push(cur);
    } else if (prevIn) {
      out.push(cut(prev, cur));
    }
  }
  return out;
}

function area(poly) {
  let sum = 0;
  for (let i = 0; i < poly.length; i += 1) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

/** Does the polygon overlap the rectangle's interior? Clipped area, not a bounding box. */
function overlapsInterior(poly, rect) {
  const steps = [
    [(p) => p.x >= rect.x0, (a, b) => atX(a, b, rect.x0)],
    [(p) => p.x <= rect.x1, (a, b) => atX(a, b, rect.x1)],
    [(p) => p.y >= rect.y0, (a, b) => atY(a, b, rect.y0)],
    [(p) => p.y <= rect.y1, (a, b) => atY(a, b, rect.y1)],
  ];
  let out = poly;
  for (const [inside, cut] of steps) {
    if (out.length < 3) return false;
    out = clipPolygon(out, inside, cut);
  }
  return out.length >= 3 && area(out) > 1e-9;
}

function lcg(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('A5: culling equals an independent clip for 150 random cameras', () => {
  const map = generateMap({ width: 18, height: 14, seed: 606 });
  const all = tilesInOrder(map);
  const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const tile of all) {
    for (const p of tilePolygon(tile, { size: 1 })) {
      bounds.minX = Math.min(bounds.minX, p.x);
      bounds.maxX = Math.max(bounds.maxX, p.x);
      bounds.minY = Math.min(bounds.minY, p.y);
      bounds.maxY = Math.max(bounds.maxY, p.y);
    }
  }

  const rand = lcg(20261207);
  let nonEmpty = 0;
  let partial = 0;

  for (let i = 0; i < 150; i += 1) {
    const size = 5 + rand() * 45;
    const viewport = rand() < 0.5 ? { width: 844, height: 390 } : { width: 390, height: 844 };
    const camera = createCamera({
      center: {
        x: (bounds.minX + rand() * (bounds.maxX - bounds.minX)) * size,
        y: (bounds.minY + rand() * (bounds.maxY - bounds.minY)) * size,
      },
      size,
    });
    const rect = visibleRect(camera, viewport);
    const drawn = visibleTiles(map, camera, viewport).map((t) => key(t.q, t.r));

    const expected = all
      .filter((tile) => overlapsInterior(tilePolygon(tile, { size }), rect))
      .map((t) => key(t.q, t.r));

    assert.deepEqual(drawn.slice().sort(), expected.slice().sort(), `camera ${i} draws a different set than the clipper`);

    // and the set agrees with the predicate the module exposes
    for (const tile of all) {
      const byPredicate = polygonIntersectsRect(tilePolygon(tile, { size }), rect);
      const byClipper = overlapsInterior(tilePolygon(tile, { size }), rect);
      assert.equal(byPredicate, byClipper, `camera ${i}, tile ${key(tile.q, tile.r)}: predicate and clipper disagree`);
    }

    if (drawn.length) nonEmpty += 1;
    if (drawn.length && drawn.length < all.length) partial += 1;

    // ordering: row then column, strictly increasing
    const ordered = visibleTiles(map, camera, viewport).map((t) => toOffset(t));
    for (let j = 1; j < ordered.length; j += 1) {
      const prev = ordered[j - 1];
      const cur = ordered[j];
      assert.ok(cur.row > prev.row || (cur.row === prev.row && cur.col > prev.col), `camera ${i} is out of order at ${j}`);
    }
  }

  assert.ok(nonEmpty > 140, `only ${nonEmpty} of 150 cameras saw anything`);
  assert.ok(partial > 100, `only ${partial} cameras saw a strict subset, so the test is weak`);
});

test('A6: the fitted camera draws everything, and zooming in draws fewer in proportion to area', () => {
  const map = generateMap({ width: 40, height: 40, seed: 99 });
  const viewport = { width: 844, height: 390 };
  const total = map.tiles.size;
  const fitted = fitCamera(map, viewport, 8);

  const atFit = visibleTiles(map, fitted, viewport).length;
  assert.equal(atFit, total, `the fitted camera draws ${atFit} of ${total} tiles`);

  const counts = [atFit];
  for (const zoom of [2, 4]) {
    const camera = createCamera({ center: fitted.center, size: fitted.size * zoom });
    const count = visibleTiles(map, camera, viewport).length;
    counts.push(count);
    assert.ok(count < counts[counts.length - 2], `zoom ${zoom} did not draw fewer tiles than the previous step`);
    const ratio = (count * zoom * zoom) / total;
    assert.ok(ratio > 0.5 && ratio < 2, `at zoom ${zoom} count*zoom^2/total is ${ratio.toFixed(3)}, outside a factor of two of 1`);
  }
  assert.ok(counts[0] > counts[1] && counts[1] > counts[2], 'the counts are not strictly falling');
});

function paintedScene() {
  const map = generateMap({ width: 12, height: 10, seed: 4242 });
  const ownership = createOwnership();
  const ledger = createLedger({ p1: 900, p2: 900 });
  const land = tilesInOrder(map).filter((t) => t.terrain !== 'water');
  for (const [i, player] of ['p1', 'p2'].entries()) {
    const start = land[Math.floor((land.length * (i + 1)) / 3)];
    assert.equal(ownership.setStart(player, start, map).ok, true);
    expand({ map, ownership, ledger, playerId: player, tile: start });
    for (const tile of land) {
      if (ownership.countFor(player) >= 12) break;
      expand({ map, ownership, ledger, playerId: player, tile });
    }
  }
  return { map, ownership, ledger };
}

test('A7/A8: colours come from the palette, owned tiles take the owner colour, and nothing else does', () => {
  const produced = new Set(TERRAIN_NAMES);
  const colours = new Set();
  for (const terrain of produced) {
    const colour = TERRAIN_COLORS[terrain];
    assert.match(colour, /^#[0-9a-f]{6}$/, `terrain ${terrain} has no valid colour`);
    assert.equal(colours.has(colour), false, `two terrains share ${colour}`);
    colours.add(colour);
  }
  assert.equal(colours.size, 6, `the palette covers ${colours.size} terrains, not six`);
  assert.equal(new Set(PLAYER_COLORS).size, PLAYER_COLORS.length, 'two player colours are equal');
  assert.notEqual(playerColor('p1', ['p1', 'p2']), playerColor('p2', ['p1', 'p2']), 'two players share a colour');
  assert.equal(playerColor('p9', ['p1', 'p9']), playerColor('p9', ['p9', 'p1']), 'the player colour depends on input order');
  const ninth = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9'];
  assert.equal(playerColor('p9', ninth), playerColor('p1', ninth), 'the ninth player does not repeat the first, as D-003 says');

  const { map, ownership } = paintedScene();
  const viewport = { width: 844, height: 390 };
  const scene = buildScene({ map, ownership, camera: fitCamera(map, viewport, 8), viewport });
  const ids = [...new Set(ownership.entries().map(([, o]) => o))].sort();

  let owned = 0;
  let unowned = 0;
  for (const shape of scene.shapes) {
    if (shape.owner === null) {
      unowned += 1;
      assert.equal(shape.fill, TERRAIN_COLORS[shape.terrain], `${shape.tile.q},${shape.tile.r} is unowned but not its terrain colour`);
    } else {
      owned += 1;
      assert.equal(shape.fill, playerColor(shape.owner, ids), `${shape.tile.q},${shape.tile.r} is not in its owner's colour`);
      assert.notEqual(shape.fill, TERRAIN_COLORS[shape.terrain]);
    }
  }
  assert.ok(owned > 10 && unowned > 10, `the scene has ${owned} owned and ${unowned} unowned tiles`);
  assert.equal(scene.stats.owned, owned, 'the scene stats disagree with the shapes');
});

test('A9/A10: byte-identical output across build orders, and a row-then-column draw list', () => {
  const map = generateMap({ width: 10, height: 8, seed: 777 });
  const land = tilesInOrder(map).filter((t) => t.terrain !== 'water');
  const viewport = { width: 844, height: 390 };
  const camera = fitCamera(map, viewport, 8);

  const forward = createOwnership();
  const backward = createOwnership();
  for (const tile of land.slice(0, 30)) forward.claim(tile, tile.q % 2 === 0 ? 'p1' : 'p2');
  for (const tile of land.slice(0, 30).reverse()) backward.claim(tile, tile.q % 2 === 0 ? 'p1' : 'p2');

  const a = toSvg(buildScene({ map, ownership: forward, camera, viewport }));
  const b = toSvg(buildScene({ map, ownership: backward, camera, viewport }));
  const again = toSvg(buildScene({ map, ownership: forward, camera, viewport }));
  assert.equal(a, again, 'the same inputs produced two different strings');
  assert.equal(a, b, 'two insertion orders produced different strings');

  const otherMap = generateMap({ width: 10, height: 8, seed: 778 });
  const c = toSvg(buildScene({ map: otherMap, ownership: forward, camera: fitCamera(otherMap, viewport, 8), viewport }));
  assert.notEqual(a, c, 'a different seed produced the same string');

  // the draw list, read back out of the string
  const tiles = [...a.matchAll(/data-tile="(-?\d+),(-?\d+)"/g)].map((m) => ({ q: Number(m[1]), r: Number(m[2]) }));
  assert.ok(tiles.length > 20, 'the string names too few tiles');
  const offsets = tiles.map((t) => toOffset(t));
  for (let i = 1; i < offsets.length; i += 1) {
    const prev = offsets[i - 1];
    const cur = offsets[i];
    assert.ok(cur.row > prev.row || (cur.row === prev.row && cur.col > prev.col), `the draw list is out of order at ${i}`);
  }
  assert.equal(new Set(tiles.map((t) => key(t.q, t.r))).size, tiles.length, 'a tile is drawn twice');
  for (const tile of tiles) assert.ok(map.tiles.has(key(tile.q, tile.r)), `${key(tile.q, tile.r)} is not on the map`);
});

test('A11: the committed page runs on its own and draws a map, with nothing fetched', () => {
  const page = readFileSync(join(root, 'demo', 'index.html'), 'utf8');
  assert.equal(page, buildPage({ root }), 'demo/index.html is not what demo/build.mjs produces');

  // the only URL in the page is the SVG namespace, which is a name, not a fetch
  const urls = [...page.matchAll(/https?:\/\/[^"'\s)]+/g)].map((m) => m[0]);
  for (const url of urls) assert.equal(url, 'http://www.w3.org/2000/svg', `the page references ${url}`);
  for (const needle of ['<img', 'data:', '@font-face', '.png', '.jpg', '.woff', '<link']) {
    assert.equal(page.includes(needle), false, `the page contains ${needle}`);
  }
  assert.equal((page.match(/<script/g) || []).length, 1, 'the page has more than one script element');

  // run it: a page whose text is right but whose script throws draws nothing, which is the
  // failure this test exists for
  const script = page.match(/<script type="module">([\s\S]*?)<\/script>/);
  assert.ok(script, 'the page has no inline module script');
  let written = null;
  const document = { getElementById: (id) => ({ set innerHTML(v) { written = v; assert.equal(id, 'map'); } }) };
  // T-017's O-2: the page sizes its drawing from the element's own client box, with the window's inner size as the
  // fallback, and it binds its listeners on the window. A browser has all of that, so the sandbox gives the page the
  // window a phone gives it - one size, stated once, agreeing whichever reading the page takes.
  document.documentElement = { clientWidth: 844, clientHeight: 390 };
  const window = { innerWidth: 844, innerHeight: 390, document, addEventListener() {} };
  vm.runInNewContext(script[1], { document, window, console }, { timeout: 30000 });

  assert.equal(typeof written, 'string', 'the page script wrote nothing into #map');
  assert.ok(written.startsWith('<svg'), 'the page did not write an SVG');
  const declared = Number((written.match(/data-shapes="(\d+)"/) || [])[1]);
  const polygons = written.match(/<polygon /g) || [];
  assert.equal(polygons.length, declared, 'data-shapes disagrees with the number of polygons');
  assert.ok(polygons.length > 300, `the page draws only ${polygons.length} tiles`);
  for (const points of [...written.matchAll(/points="([^"]+)"/g)].map((m) => m[1])) {
    assert.equal(points.split(' ').length, 6, 'a polygon does not have six points');
  }
  const owners = [...written.matchAll(/data-owner="([^"]*)"/g)].map((m) => m[1]);
  assert.ok(owners.filter((o) => o === 'p1').length > 10 && owners.filter((o) => o === 'p2').length > 10, 'the demo does not paint two players');
  assert.ok(written.includes('data-terrain="water"'), 'the demo map draws no water, so it is not the generated map');
});
