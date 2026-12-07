/**
 * A9 and A10: byte-identical output, and a draw list ordered by row then column whatever order
 * the tiles were claimed in.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap, tilesInOrder } from '../../src/core/map.mjs';
import { key, toOffset } from '../../src/core/hex.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { expand } from '../../src/core/expansion.mjs';
import { fitCamera } from '../../src/render/camera.mjs';
import { buildScene } from '../../src/render/scene.mjs';
import { toSvg } from '../../src/render/svg.mjs';

const VIEWPORT = { width: 844, height: 390 };

const MAP = { width: 14, height: 10, seed: 4242 };

/**
 * The claims one scripted game makes, in the order it made them. The same list is then replayed
 * into a fresh ownership forwards or backwards, so the two ownerships hold the same tiles in a
 * different insertion order - which is exactly what A9 asks the output to ignore.
 */
function claims() {
  const map = generateMap(MAP);
  const scratch = createOwnership();
  const ledger = createLedger({ p1: 900, p2: 900 });
  const land = tilesInOrder(map).filter((t) => t.terrain !== 'water');
  for (const playerId of ['p1', 'p2']) {
    const start = land[Math.floor(land.length / (playerId === 'p1' ? 3 : 1.5))];
    if (scratch.setStart(playerId, start, map).ok) expand({ map, ownership: scratch, ledger, playerId, tile: start });
  }
  for (const playerId of ['p1', 'p2']) {
    for (const tile of land) {
      if (scratch.countFor(playerId) >= 10) break;
      expand({ map, ownership: scratch, ledger, playerId, tile });
    }
  }
  return { map, entries: scratch.entries() };
}

function state({ order = 'forward', seed = MAP.seed } = {}) {
  const { map, entries } = claims();
  const ownership = createOwnership();
  const list = order === 'reverse' ? [...entries].reverse() : entries;
  for (const [k, playerId] of list) ownership.claim(map.tiles.get(k), playerId, map);
  const drawn = seed === MAP.seed ? map : generateMap({ ...MAP, seed });
  const camera = fitCamera(drawn, VIEWPORT, 6);
  return { map: drawn, ownership, scene: buildScene({ map: drawn, ownership, camera, viewport: VIEWPORT }) };
}

test('the same inputs produce a byte-identical SVG', () => {
  const first = state();
  const again = state();
  const reversed = state({ order: 'reverse' });
  const other = state({ seed: 4343 });

  const a = toSvg(first.scene);
  const b = toSvg(again.scene);
  const c = toSvg(reversed.scene);
  const d = toSvg(other.scene);

  assert.equal(a, b, 'two builds of the same scene differ');
  assert.equal(a, c, 'the SVG changed when the tiles were claimed in a different order');
  assert.notEqual(a, d, 'a different seed produced the same SVG');
  assert.ok(a.startsWith('<svg '), 'the output does not start with an svg element');
  assert.ok(a.endsWith('</svg>\n'), 'the output does not end with a closing svg element and a newline');
  assert.equal((a.match(/<polygon /g) || []).length, first.scene.shapes.length);
  assert.ok(!a.includes('-0.00'), 'the output contains -0.00');
  for (const match of a.matchAll(/points="([^"]+)"/g)) {
    for (const pair of match[1].split(' ')) {
      assert.match(pair, /^-?\d+\.\d{2},-?\d+\.\d{2}$/, `the point ${pair} is not two decimals per coordinate`);
    }
  }
});

test('the draw list is ordered by row then column whatever order tiles were claimed', () => {
  for (const order of ['forward', 'reverse']) {
    const { scene, map } = state({ order });
    assert.ok(scene.shapes.length > 100, `only ${scene.shapes.length} shapes were drawn`);
    const seen = new Set();
    let previous = null;
    for (const shape of scene.shapes) {
      const { row, col } = toOffset(shape.tile);
      assert.ok(Number.isInteger(shape.tile.q) && Number.isInteger(shape.tile.r), 'a shape does not name its tile');
      const k = key(shape.tile.q, shape.tile.r);
      assert.ok(!seen.has(k), `the tile ${k} is drawn twice`);
      seen.add(k);
      assert.ok(map.tiles.has(k), `the shape ${k} is not on the map`);
      if (previous !== null) {
        const ordered = row > previous.row || (row === previous.row && col > previous.col);
        assert.ok(ordered, `the shape ${k} (row ${row}, col ${col}) comes after row ${previous.row}, col ${previous.col}`);
      }
      previous = { row, col };
    }
    assert.equal(seen.size, scene.shapes.length);
  }
});
