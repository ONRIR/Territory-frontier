/**
 * A3 and A4: the three kinds of unit mark sit on the right tiles, the coast is a partition, and an
 * icon the camera cannot see is not drawn (D-004, D-005).
 *
 * The partition and the tie-break are asserted on maps built for them: the demo has no water tile
 * with owned neighbours from two nations, so a test that ran only against the demo would pass under
 * a per-nation implementation that put two marks on one hex (O-5).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { demoWorld, DEMO } from '../../src/ui/screen.mjs';
import { createCamera, fitCamera, visibleTiles } from '../../src/render/camera.mjs';
import { buildOverlay, coastalWater, unitIcons } from '../../src/render/overlay.mjs';
import { key, neighbors } from '../../src/core/hex.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';

const VIEWPORT = { width: 844, height: 390 };

function makeMap(tiles, width = 9, height = 9) {
  const built = new Map();
  for (const tile of tiles) {
    built.set(key(tile.q, tile.r), {
      q: tile.q,
      r: tile.r,
      terrain: tile.terrain || 'plains',
      population: tile.population ?? 10,
      resource: tile.resource ?? 2,
    });
  }
  return { width, height, seed: 1, tiles: built };
}

/**
 * One water tile at (0, 0) with the land around it, and the neighbours each nation holds. The
 * fixture is the list of owned tiles, so what the partition should do is readable from the test.
 */
function coastFixture({ p1: p1Tiles, p2: p2Tiles }) {
  const tiles = [{ q: 0, r: 0, terrain: 'water' }];
  for (const tile of [...p1Tiles, ...p2Tiles]) tiles.push({ q: tile.q, r: tile.r, terrain: 'plains' });
  const map = makeMap(tiles);
  const ownership = createOwnership();
  for (const tile of p1Tiles) assert.ok(ownership.claim(tile, 'p1', map).ok, `p1 cannot claim ${tile.q},${tile.r}`);
  for (const tile of p2Tiles) assert.ok(ownership.claim(tile, 'p2', map).ok, `p2 cannot claim ${tile.q},${tile.r}`);
  return { map, ownership };
}

/** Owned neighbours of the water tile, counted independently of the module. */
function neighboursByNation(map, ownership, tile) {
  const counts = new Map();
  for (const n of neighbors(tile.q, tile.r)) {
    const other = map.tiles.get(key(n.q, n.r));
    if (!other) continue;
    const owner = ownership.ownerOf(other);
    if (owner === null) continue;
    counts.set(owner, (counts.get(owner) || 0) + 1);
  }
  return counts;
}

function waterTilesWithCoast(map, ownership) {
  const out = [];
  for (const tile of map.tiles.values()) {
    if (tile.terrain !== 'water') continue;
    if (neighboursByNation(map, ownership, tile).size > 0) out.push(tile);
  }
  return out;
}

test('A3: the coast belongs to one nation, the one with the most owned neighbours, ties to the lower id', () => {
  // Three against two: the majority wins.
  const majority = coastFixture({
    p1: [{ q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: 1 }],
    p2: [{ q: -1, r: 0 }, { q: -1, r: 1 }],
  });
  const majorityCoast = coastalWater(majority);
  assert.equal(majorityCoast.size, 1, 'the fixture has exactly one coastal water tile');
  assert.equal(majorityCoast.get('0,0'), 'p1', 'the nation with three neighbours did not get the tile');

  // Two against two: the tie goes to the lower id.
  const tie = coastFixture({
    p1: [{ q: 1, r: 0 }, { q: 0, r: 1 }],
    p2: [{ q: -1, r: 0 }, { q: 0, r: -1 }],
  });
  const tieCoast = coastalWater(tie);
  assert.equal(tieCoast.get('0,0'), 'p1', 'the tie did not go to the lower player id');

  // And the other way round, so the rule is not "always p1".
  const reversed = coastFixture({
    p1: [{ q: 1, r: 0 }, { q: 0, r: 1 }],
    p2: [{ q: -1, r: 0 }, { q: 0, r: -1 }, { q: -1, r: 1 }],
  });
  assert.equal(coastalWater(reversed).get('0,0'), 'p2', 'the nation with three neighbours did not get the tile');

  // The demo, as the "every water tile is in exactly one set" check: each coastal tile is present
  // once and belongs to the nation the counts say it should.
  const { map, ownership } = demoWorld(DEMO);
  const demoCoast = coastalWater({ map, ownership });
  const expected = waterTilesWithCoast(map, ownership);
  assert.equal(demoCoast.size, expected.length, 'a water tile with a coast is missing from the partition, or listed twice');
  for (const tile of expected) {
    const counts = neighboursByNation(map, ownership, tile);
    const best = [...counts.entries()].sort((a, b) => (b[1] - a[1]) || String(a[0]).localeCompare(String(b[0])))[0][0];
    assert.equal(demoCoast.get(key(tile.q, tile.r)), best, `the demo's ${tile.q},${tile.r} went to the wrong nation`);
  }
});

test('A3: land, sea and air marks sit on the right tiles, and the same inputs place them the same way', () => {
  const { map, ownership } = demoWorld(DEMO);
  const camera = fitCamera(map, VIEWPORT, DEMO.padding);
  const coast = coastalWater({ map, ownership });
  const seaKeys = new Set([...coast.keys()]);
  const { icons } = unitIcons({ map, ownership, camera, viewport: VIEWPORT, seed: DEMO.seed });

  assert.ok(icons.length > 0, 'the demo draws no icons at all');
  for (const icon of icons) {
    const tile = map.tiles.get(icon.tile);
    assert.ok(tile, `${icon.kind} icon on a tile that is not on the map`);
    if (icon.kind === 'sea') {
      assert.equal(tile.terrain, 'water', 'a sea mark is on land');
      assert.equal(coast.get(icon.tile), icon.playerId, 'a sea mark is on water that is not that nation’s coast');
    } else {
      assert.notEqual(tile.terrain, 'water', `a ${icon.kind} mark is on water`);
      assert.equal(ownership.ownerOf(tile), icon.playerId, `a ${icon.kind} mark is on someone else's land`);
    }
  }

  // One mark per hex, at most.
  const perHex = new Map();
  for (const icon of icons) perHex.set(`${icon.kind}|${icon.tile}`, (perHex.get(`${icon.kind}|${icon.tile}`) || 0) + 1);
  for (const [at, count] of perHex) assert.equal(count, 1, `${at} carries ${count} marks`);

  // Deterministic: the same seed is the same placement, and a different seed is a different one.
  const again = unitIcons({ map, ownership, camera, viewport: VIEWPORT, seed: DEMO.seed });
  assert.deepEqual(again.icons, icons, 'the same seed placed the icons differently');
  const other = unitIcons({ map, ownership, camera, viewport: VIEWPORT, seed: DEMO.seed + 977 });
  const at = (list) => list.map((icon) => `${icon.kind}|${icon.tile}`).sort().join(',');
  assert.notEqual(at(other.icons), at(icons), 'a different seed placed the icons identically');

  // Every nation on the demo has a coast, so every nation has at least one sea mark.
  const seaOwners = new Set(icons.filter((icon) => icon.kind === 'sea').map((icon) => icon.playerId));
  assert.deepEqual([...seaOwners].sort(), ['p1', 'p2']);
  assert.ok(seaKeys.size >= 2);
});

test('A3: a nation with no coast gets no sea mark at all', () => {
  const map = makeMap([
    { q: 0, r: 0 }, { q: 1, r: 0 }, { q: 0, r: 1 }, { q: -1, r: 0 },
  ]);
  const ownership = createOwnership();
  assert.ok(ownership.claim({ q: 0, r: 0 }, 'p1', map).ok);
  const camera = createCamera({ center: { x: 0, y: 0 }, size: 10 });
  const { icons } = unitIcons({ map, ownership, camera, viewport: { width: 400, height: 400 }, seed: 3 });
  assert.ok(icons.length > 0, 'the fixture draws nothing');
  assert.ok(!icons.some((icon) => icon.kind === 'sea'), 'a nation with no coast was given a sea mark');
  assert.ok(icons.some((icon) => icon.kind === 'land') && icons.some((icon) => icon.kind === 'air'));
});

test('A4: an icon whose tile is off screen is not drawn, and the drawn set is the visible subset', () => {
  const { map, ownership } = demoWorld(DEMO);
  const whole = fitCamera(map, VIEWPORT, DEMO.padding);
  const full = unitIcons({ map, ownership, camera: whole, viewport: VIEWPORT, seed: DEMO.seed }).icons;

  const zoomedSize = 30;
  const centre = { x: whole.center.x, y: whole.center.y };
  const zoomed = createCamera({ center: centre, size: zoomedSize });
  const drawn = buildOverlay({ map, ownership, camera: zoomed, viewport: VIEWPORT, seed: DEMO.seed }).icons;
  const visible = new Set(visibleTiles(map, zoomed, VIEWPORT).map((t) => key(t.q, t.r)));

  const expected = full.filter((icon) => visible.has(icon.tile));
  assert.ok(expected.length < full.length, 'the zoomed camera culled nothing, so the test proves nothing');
  assert.deepEqual(
    drawn.map((icon) => `${icon.kind}|${icon.tile}`).sort(),
    expected.map((icon) => `${icon.kind}|${icon.tile}`).sort(),
    'the drawn icons are not exactly the visible subset of the full set',
  );
  for (const icon of drawn) assert.ok(visible.has(icon.tile), `${icon.tile} is drawn but off screen`);
});
