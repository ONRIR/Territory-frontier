/**
 * A2: one label per visible nation, inside its own territory and inside the visible rectangle, no
 * two overlapping, and the words on it are the leaderboard's own (D-002, D-007, O-4).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

import { demoWorld, DEMO } from '../../src/ui/screen.mjs';
import { createCamera, fitCamera, visibleTiles } from '../../src/render/camera.mjs';
import { buildOverlay } from '../../src/render/overlay.mjs';
import { overlayToSvg } from '../../src/render/overlay-svg.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { tileCenter, pixelToTile, rowCol } from '../../src/render/layout.mjs';
import { playerColor } from '../../src/render/palette.mjs';
import { buildSnapshot, nationName } from '../../src/ui/snapshot.mjs';
import { formatValue } from '../../src/ui/format.mjs';
import { distance, key, toAxial } from '../../src/core/hex.mjs';

const { map, ownership } = demoWorld(DEMO);

/** Every nation with at least one tile the camera can see, and the tiles it has in view. */
function visibleByNation(camera, viewport) {
  const visible = new Set(visibleTiles(map, camera, viewport).map((t) => key(t.q, t.r)));
  const out = new Map();
  for (const [k, owner] of ownership.entries()) {
    if (!visible.has(k)) continue;
    if (!out.has(owner)) out.set(owner, new Set());
    out.get(owner).add(k);
  }
  return out;
}

const playerIds = [...new Set(ownership.entries().map(([, owner]) => owner))].sort();

/**
 * The three cameras A2 names. The third is zoomed in and centred on the tile of `p1` farthest from
 * `p2`'s territory, which puts `p2` entirely off screen - and the test asserts that precondition, so
 * the camera cannot quietly stop testing the culled reading of A2 (O-5's lesson).
 */
function cameras() {
  const p2 = ownership.ownedTiles('p2').map((t) => map.tiles.get(key(t.q, t.r)));
  const centroid = {
    q: p2.reduce((sum, tile) => sum + tile.q, 0) / p2.length,
    r: p2.reduce((sum, tile) => sum + tile.r, 0) / p2.length,
  };
  const farthest = ownership.ownedTiles('p1')
    .map((t) => map.tiles.get(key(t.q, t.r)))
    .map((tile) => ({ tile, away: distance(tile, centroid) }))
    .sort((a, b) => (b.away - a.away) || (a.tile.q - b.tile.q) || (a.tile.r - b.tile.r))[0].tile;
  const zoomedSize = 36;
  return [
    { name: 'landscape', camera: fitCamera(map, { width: 844, height: 390 }, DEMO.padding), viewport: { width: 844, height: 390 } },
    { name: 'portrait', camera: fitCamera(map, { width: 390, height: 844 }, DEMO.padding), viewport: { width: 390, height: 844 } },
    {
      name: 'zoomed',
      camera: createCamera({ center: tileCenter(farthest, { size: zoomedSize }), size: zoomedSize }),
      viewport: { width: 844, height: 390 },
    },
  ];
}

function overlayFor(camera, viewport) {
  return buildOverlay({ map, ownership, camera, viewport, nameOf: nationName, formatValue, seed: DEMO.seed });
}

test('A2: one label per visible nation, inside its own territory, and no two overlap', () => {
  for (const { name, camera, viewport } of cameras()) {
    const visible = visibleByNation(camera, viewport);
    const overlay = overlayFor(camera, viewport);
    const dx = viewport.width / 2 - camera.center.x;
    const dy = viewport.height / 2 - camera.center.y;

    if (name === 'zoomed') {
      assert.ok(!visible.has('p2'), 'the zoomed camera is meant to leave p2 with nothing on screen');
    }
    assert.deepEqual(
      overlay.labels.map((label) => label.playerId).sort(),
      [...visible.keys()].sort(),
      `${name}: the label set is not the visible nation set`,
    );
    assert.equal(overlay.stats.flaggedLabels, 0, `${name}: a label fell back to the flagged placement`);

    for (const label of overlay.labels) {
      const anchor = label.anchor.split(',').map(Number);
      const anchorTile = map.tiles.get(key(anchor[0], anchor[1]));
      assert.ok(anchorTile, `${name}: ${label.playerId} is anchored on a tile that is not on the map`);
      assert.equal(ownership.ownerOf(anchorTile), label.playerId, `${name}: ${label.playerId} is anchored on someone else's tile`);
      assert.ok(visible.get(label.playerId).has(label.anchor), `${name}: ${label.playerId} is anchored on a tile the camera cannot see`);

      // The box lies inside the visible rectangle...
      assert.ok(label.box.x >= 0 && label.box.y >= 0, `${name}: ${label.playerId}'s box starts off screen`);
      assert.ok(label.box.x + label.box.w <= viewport.width, `${name}: ${label.playerId}'s box runs off the right edge`);
      assert.ok(label.box.y + label.box.h <= viewport.height, `${name}: ${label.playerId}'s box runs off the bottom edge`);

      // ...and every corner of it sits on a tile that nation owns.
      const corners = [
        { x: label.box.x + 1e-6, y: label.box.y + 1e-6 },
        { x: label.box.x + label.box.w - 1e-6, y: label.box.y + 1e-6 },
        { x: label.box.x + label.box.w - 1e-6, y: label.box.y + label.box.h - 1e-6 },
        { x: label.box.x + 1e-6, y: label.box.y + label.box.h - 1e-6 },
      ];
      for (const corner of corners) {
        const tile = pixelToTile({ x: corner.x - dx, y: corner.y - dy }, { size: camera.size });
        const held = map.tiles.get(key(tile.q, tile.r));
        assert.ok(held, `${name}: ${label.playerId}'s box corner is off the map`);
        assert.equal(ownership.ownerOf(held), label.playerId, `${name}: ${label.playerId}'s box corner is on a tile it does not own`);
      }
    }

    for (let i = 0; i < overlay.labels.length; i += 1) {
      for (let j = i + 1; j < overlay.labels.length; j += 1) {
        const a = overlay.labels[i].box;
        const b = overlay.labels[j].box;
        const disjoint = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
        assert.ok(disjoint, `${name}: ${overlay.labels[i].playerId} and ${overlay.labels[j].playerId} overlap`);
      }
    }
  }
});

test('A2: a label carries the nation name the leaderboard shows, its value and its colour', () => {
  const { camera, viewport } = cameras()[0];
  const overlay = overlayFor(camera, viewport);
  const snapshot = buildSnapshot({ map, ownership, turn: DEMO.turn, selectedId: playerIds[0] });
  const leaderboard = new Map(snapshot.nations.map((nation) => [nation.id, nation]));

  assert.equal(overlay.labels.length, playerIds.length, 'the whole map is in view, so every nation is labelled');
  for (const label of overlay.labels) {
    const row = leaderboard.get(label.playerId);
    assert.ok(row, `the leaderboard has no row for ${label.playerId}`);
    // O-4: the name is the leaderboard's, not the raw id and not a second table.
    assert.equal(label.name, nationName(label.playerId), `${label.playerId}'s label does not carry nationName`);
    assert.equal(label.name, row.name, `${label.playerId}'s label name differs from the leaderboard row`);
    assert.notEqual(label.name, String(label.playerId), `${label.playerId}'s label prints the raw id`);
    // D-007: the same number the leaderboard shows, from the same two fields.
    assert.equal(label.value, row.value, `${label.playerId}'s label value differs from the leaderboard's`);
    assert.equal(label.text, formatValue(row.value), `${label.playerId}'s drawn text differs from the formatted value`);
    assert.equal(label.color, playerColor(label.playerId, playerIds), `${label.playerId}'s swatch is not its palette colour`);
    assert.equal(label.swatch.w, label.swatch.h, 'the swatch is not square');
    assert.ok(label.swatch.x >= label.box.x && label.swatch.x + label.swatch.w <= label.box.x + label.box.w,
      'the swatch sits outside its own box');
  }
});

/* ------------------------------------------------- A1's fixture, and what A2 has to hold

 * A1: two nations whose territories interleave closely enough that their label boxes genuinely
 * compete for the same place, on a map where the code before the fix puts the two boxes on top of
 * each other and the code after it does not. The map is the column pattern D-002 measured: bands of
 * two columns per nation, period 4, so each nation's band is wide enough for a box and the two
 * bands' boxes land in the same place. A checkerboard was measured and cannot do this - a
 * three-column box's corners land on mixed parity, neither nation finds an acceptable box, both
 * fall back, and the guard is never asked.
 */

const FIXTURE = { width: 14, height: 9, size: 10, viewport: { width: 900, height: 420 } };

function interleavedWorld() {
  const tiles = new Map();
  for (let row = 0; row < FIXTURE.height; row += 1) {
    for (let col = 0; col < FIXTURE.width; col += 1) {
      const { q, r } = toAxial({ col, row });
      tiles.set(key(q, r), { q, r, terrain: 'plains', population: 10, resource: 2 });
    }
  }
  const map = { width: FIXTURE.width, height: FIXTURE.height, seed: 1, tiles };
  const ownership = createOwnership();
  for (let row = 0; row < FIXTURE.height; row += 1) {
    for (let col = 0; col < FIXTURE.width; col += 1) {
      const { q, r } = toAxial({ col, row });
      ownership.claim(tiles.get(key(q, r)), col % 4 < 2 ? 'p2' : 'p1');
    }
  }
  const middle = toAxial({ col: 3, row: 4 });
  const camera = createCamera({
    center: tileCenter(tiles.get(key(middle.q, middle.r)), { size: FIXTURE.size }),
    size: FIXTURE.size,
  });
  return { map, ownership, camera, viewport: FIXTURE.viewport };
}

test('A1: two nations whose territories interleave get boxes that do not overlap', () => {
  const { map, ownership, camera, viewport } = interleavedWorld();
  const overlay = buildOverlay({
    map, ownership, camera, viewport, nameOf: nationName, formatValue, seed: 1,
  });
  const dx = viewport.width / 2 - camera.center.x;
  const dy = viewport.height / 2 - camera.center.y;

  // Both nations are labelled and neither fell back. Asserted first: a fixture where a label falls
  // back never asks the guard, so it would pass a disjointness check while testing nothing.
  assert.deepEqual(overlay.labels.map((label) => label.playerId).sort(), ['p1', 'p2'],
    'the fixture is meant to label both nations');
  assert.equal(overlay.stats.flaggedLabels, 0, 'a label fell back, so the guard was never asked');

  // Each box is on screen and on its own nation's tiles.
  for (const label of overlay.labels) {
    assert.ok(label.box.x >= 0 && label.box.y >= 0
      && label.box.x + label.box.w <= viewport.width
      && label.box.y + label.box.h <= viewport.height, `${label.playerId}'s box is off screen`);
    const corners = [
      { x: label.box.x + 1e-6, y: label.box.y + 1e-6 },
      { x: label.box.x + label.box.w - 1e-6, y: label.box.y + 1e-6 },
      { x: label.box.x + label.box.w - 1e-6, y: label.box.y + label.box.h - 1e-6 },
      { x: label.box.x + 1e-6, y: label.box.y + label.box.h - 1e-6 },
    ];
    for (const corner of corners) {
      const tile = pixelToTile({ x: corner.x - dx, y: corner.y - dy }, { size: camera.size });
      const held = map.tiles.get(key(tile.q, tile.r));
      assert.ok(held, `${label.playerId}'s box corner is off the map`);
      assert.equal(ownership.ownerOf(held), label.playerId, `${label.playerId}'s box corner is on a tile it does not own`);
    }
  }

  // The pair competes, which is what makes the overlap test the thing that separates the two
  // placements: the territories interleave (each nation holds columns on both sides of the other),
  // and the two boxes sit within one box width of each other. Before the fix they also shared rows
  // and overlapped - p1 at 5,4 against p2 at 6,5, x overlap 8.66 and y overlap 7.00; after it p1
  // sits one row up, at 5,3, and the boxes are disjoint.
  const visible = new Set(visibleTiles(map, camera, viewport).map((tile) => key(tile.q, tile.r)));
  const columnsOf = (playerId) => {
    const cols = [...ownership.entries()]
      .filter(([k, owner]) => owner === playerId && visible.has(k))
      .map(([k]) => rowCol(map.tiles.get(k)).col);
    return { min: Math.min(...cols), max: Math.max(...cols) };
  };
  const p1Cols = columnsOf('p1');
  const p2Cols = columnsOf('p2');
  assert.ok(p2Cols.min < p1Cols.min && p2Cols.max > p1Cols.max,
    `the fixture's territories no longer interleave: p2 holds columns ${p2Cols.min}-${p2Cols.max}, p1 ${p1Cols.min}-${p1Cols.max}`);

  const [a, b] = overlay.labels;
  assert.ok(Math.abs(a.box.x - b.box.x) <= a.box.w + 1e-9, 'the fixture no longer makes the two boxes compete');

  const disjoint = a.box.x + a.box.w <= b.box.x || b.box.x + b.box.w <= a.box.x
    || a.box.y + a.box.h <= b.box.y || b.box.y + b.box.h <= a.box.y;
  assert.ok(disjoint, `${a.playerId} at ${a.anchor} and ${b.playerId} at ${b.anchor} overlap`);
});

/**
 * A2: the two layers the fix does not touch, held to the bytes they had before it. The constants
 * were taken from `fc8ebc1` - the commit T-004 was approved on, before this fix - by building the
 * demo's overlay at each viewport and hashing the border and icon layers of `overlayToSvg`'s output.
 * A later task that changes borders or icons on purpose updates the constant in the same commit that
 * changes them; nothing else may.
 */
const GOLDEN = {
  '844x390': {
    // T-017a's D-001 changed the border layer on purpose: the per-segment <line> border is replaced by one
    // merged <path> per owner, its subpaths the closed rings of that owner's boundary. The hash moved with it,
    // and the assertions below the loop say what the new layer has to be, so this is a described change rather
    // than a golden number quietly re-pinned. D-007 moved it once more: a ring is a property of a region, so an
    // edge between two nations is traced in both paths and each nation's boundary closes; the points per path
    // grew by the shared border and nothing else about the layer changed.
    borders: 'eb38388307cd52b1b264eb66d845c94c1b83b4c44ba01f647ede60043b6c53ac',
    icons: 'ac14c2ef07c32d25bdae412680afe7e4ef1ef2c7aba5384a788d4fc5f9abe723',
  },
  '390x844': {
    borders: 'b3fa035301175f8d66610e67b2eb0bf801c987782763bb9b308395e71a8d7257',
    icons: '02e8fdd8050bae7cd394de294319063be597cf7a1275bc93f75e9369bab4fdd3',
  },
};

/** One layer of the overlay fragment, from its opening group to the next layer's. */
function layerOf(fragment, name) {
  const start = fragment.indexOf(`<g data-overlay="${name}">`);
  assert.ok(start >= 0, `the overlay has no ${name} layer`);
  const next = name === 'borders' ? '<g data-overlay="icons">' : '<g data-overlay="labels">';
  const end = fragment.indexOf(next, start);
  assert.ok(end > start, `the ${name} layer is not followed by ${next}`);
  return fragment.slice(start, end).replace(/\n$/, '');
}

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

test('A2: the border and icon layers of the demo are byte-identical at both viewports', () => {
  for (const viewport of [{ width: 844, height: 390 }, { width: 390, height: 844 }]) {
    const key_ = `${viewport.width}x${viewport.height}`;
    const overlay = overlayFor(fitCamera(map, viewport, DEMO.padding), viewport);
    const fragment = overlayToSvg(overlay, { viewport });
    assert.equal(sha256(layerOf(fragment, 'borders')), GOLDEN[key_].borders, `${key_}: the border layer changed`);
    // T-017a's A2, the two assertions the old layer could not carry: no per-segment <line> survives, and the
    // layer is one <path> per owner rather than one element per edge.
    const borders = layerOf(fragment, 'borders');
    assert.equal((borders.match(/<line/g) || []).length, 0, `${key_}: a per-segment <line> border survives`);
    const owners = new Set([...borders.matchAll(/<path[^>]*data-owner="([^"]*)"[^>]*data-rings=/g)].map((m) => m[1]));
    const borderPaths = (borders.match(/<path[^>]*data-rings=/g) || []).length;
    assert.ok(owners.size >= 2, `${key_}: the demo draws at least two nations`);
    assert.equal(borderPaths, owners.size, `${key_}: the border is not one path per owner`);
    assert.equal(sha256(layerOf(fragment, 'icons')), GOLDEN[key_].icons, `${key_}: the icon layer changed`);
  }

  // Where the fix moves a label on the demo, the anchor it moved from is recorded here and in the
  // plan: at 844x390, p2 moves from 12,11 - a placement the mixed comparison was wrongly refusing -
  // to 12,14, which the portrait viewport already had. Nothing else about the labels changes.
  const landscape = overlayFor(fitCamera(map, { width: 844, height: 390 }, DEMO.padding), { width: 844, height: 390 });
  const portrait = overlayFor(fitCamera(map, { width: 390, height: 844 }, DEMO.padding), { width: 390, height: 844 });
  assert.deepEqual(landscape.labels.map((label) => `${label.playerId}@${label.anchor}`), ['p1@4,13', 'p2@12,14']);
  assert.deepEqual(portrait.labels.map((label) => `${label.playerId}@${label.anchor}`), ['p1@4,13', 'p2@12,14']);
  assert.equal(landscape.stats.flaggedLabels + portrait.stats.flaggedLabels, 0, 'a demo label fell back');
});
