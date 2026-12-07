/**
 * A2: one label per visible nation, inside its own territory and inside the visible rectangle, no
 * two overlapping, and the words on it are the leaderboard's own (D-002, D-007, O-4).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { demoWorld, DEMO } from '../../src/ui/screen.mjs';
import { createCamera, fitCamera, visibleTiles } from '../../src/render/camera.mjs';
import { buildOverlay } from '../../src/render/overlay.mjs';
import { tileCenter, pixelToTile } from '../../src/render/layout.mjs';
import { playerColor } from '../../src/render/palette.mjs';
import { buildSnapshot, nationName } from '../../src/ui/snapshot.mjs';
import { formatValue } from '../../src/ui/format.mjs';
import { distance, key } from '../../src/core/hex.mjs';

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
