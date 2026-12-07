/**
 * T-017a's A8, on states built here rather than on the demo, plus A1's "from the owner map" and A2's
 * "continuous, no gap at a tile join" read off the same states.
 *
 * The demo has no enclave, so a walker that only ever met the demo would pass while a nation with a hole in it
 * drew a chord across its own hole. Two named states reach the two branches A8 names:
 *
 * - **the hole**: a radius-2 board where nation `a` holds the six tiles around a centre owned by `b`, so `a`'s
 *   boundary is an outer ring and an inner ring around a tile it does not own;
 * - **the second holding**: a radius-2 board where nation `a` holds two tiles that do not touch, so `a`'s
 *   boundary is two rings and the walk must not join them.
 *
 * A ring belongs to a region, not to an edge (D-007): an edge between two nations bounds both, so it is traced in
 * both paths, and the tests below count the points each nation's path has, not the segments in the list.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { boundaries, mergeBorders } from '../../src/render/overlay.mjs';
import { tileCenter } from '../../src/render/layout.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { key, ring } from '../../src/core/hex.mjs';

const SIZE = 1;
const CENTRE = { q: 0, r: 0 };

const tile = (q, r) => ({ q, r, terrain: 'plains', population: 10, resource: 2 });

/** A hexagonal board of `radius` rings around the centre, the way the map builder lays one out. */
function board(radius) {
  const tiles = [{ q: CENTRE.q, r: CENTRE.r }];
  for (let step = 1; step <= radius; step += 1) tiles.push(...ring(CENTRE, step));
  return tiles;
}

function mapOf(tiles) {
  const built = new Map();
  for (const t of tiles) built.set(key(t.q, t.r), tile(t.q, t.r));
  return { width: 9, height: 9, seed: 1, tiles: built };
}

function ownershipOf(map, claims) {
  const ownership = createOwnership();
  for (const [q, r, player] of claims) {
    const t = map.tiles.get(key(q, r));
    assert.ok(t, `the state has no tile at ${key(q, r)}`);
    const claimed = ownership.claim(t, player);
    assert.ok(claimed.ok, claimed.reason);
  }
  return ownership;
}

/** The overlay's own grouping rule: each side of a segment belongs to the owner of the tile on that side. */
function bordersOf(map, ownership) {
  const { segments } = boundaries({ map, ownership, size: SIZE });
  const ownerAt = (k) => {
    const t = k ? map.tiles.get(k) : null;
    return t ? ownership.ownerOf(t) : null;
  };
  const borders = mergeBorders(segments, (segment) => ({ from: ownerAt(segment.from), to: ownerAt(segment.to) }));
  return { segments, borders, ownerAt };
}

const groupOf = (borders, owner) => borders.find((b) => b.owner === (owner ?? ''));

/** The subpaths of a merged path's `d`, with whether each closes. */
function subpaths(d) {
  return d.split('M ').filter((chunk) => chunk.trim().length).map((chunk) => {
    const closed = chunk.trim().endsWith('Z');
    const points = chunk.replace('Z', '').trim().split(' L ').map((pair) => {
      const [x, y] = pair.trim().split(/\s+/).map(Number);
      return { x, y };
    });
    return { closed, points };
  });
}

const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const round3 = (n) => Math.round(n * 1000) / 1000;

/** Every step of a ring, the closing one included: each is one hex edge long, so no chord is drawn. */
function assertOneEdgePerStep(points, where) {
  for (let i = 0; i < points.length; i += 1) {
    const step = dist(points[i], points[(i + 1) % points.length]);
    assert.equal(round3(step), round3(SIZE), `${where}: step ${i} is ${step}, not one hex edge`);
  }
}

test('A1: a lone nation is one closed ring, and the map outline is a path of its own', () => {
  const map = mapOf(board(1));
  const ownership = ownershipOf(map, [[0, 0, 'a']]);
  const { borders } = bordersOf(map, ownership);

  const a = groupOf(borders, 'a');
  assert.ok(a, 'the nation has no border path');
  assert.equal(a.rings, 1, 'one holding is one ring');
  assert.equal(a.closedRings, 1, 'the ring is closed');
  const [only] = subpaths(a.d);
  assert.equal(only.points.length, 6, 'a lone hexagon is six corners');
  assert.equal(only.closed, true);
  assertOneEdgePerStep(only.points, 'lone nation');

  // The rest of the board is unowned, so its outline is drawn as the rim's own path and never as a nation's.
  const rim = groupOf(borders, null);
  assert.ok(rim, 'the unowned ground lost its outline');
  assert.ok(rim.points > 0);
});

test('A8 hole: a nation holding a ring around another owner draws two closed rings, the hole included', () => {
  const map = mapOf(board(2));
  const hole = ring(CENTRE, 1).map((t) => [t.q, t.r, 'a']);
  const ownership = ownershipOf(map, [...hole, [0, 0, 'b']]);
  const { borders, segments, ownerAt } = bordersOf(map, ownership);

  const a = groupOf(borders, 'a');
  assert.ok(a, 'the enclosing nation has no border path');
  assert.equal(a.rings, 2, 'a nation with a hole is two rings, not one walk');
  assert.equal(a.closedRings, 2, 'both rings close');

  const rings = subpaths(a.d);
  assert.equal(rings.length, 2);
  const lengths = rings.map((r) => r.points.length).sort((x, y) => x - y);
  assert.deepEqual(lengths, [6, 18], 'the hole is six corners and the outside is eighteen');

  // The hole ring is the one around the centre tile: every corner of it is one hex radius from that tile's
  // centre. A walk that cut the corner would put a point further out.
  const centre = tileCenter(map.tiles.get(key(0, 0)), { size: SIZE });
  const holeRing = rings.find((r) => r.points.length === 6);
  for (const point of holeRing.points) {
    assert.equal(round3(dist(point, centre)), round3(SIZE), 'the hole ring is not the centre tile\'s corners');
  }
  for (const [i, r] of rings.entries()) {
    assert.equal(r.closed, true, `ring ${i} is open`);
    assertOneEdgePerStep(r.points, `hole state ring ${i}`);
  }

  // The enclosed nation is a ring too, and every edge between the two is traced in both paths.
  const b = groupOf(borders, 'b');
  assert.equal(b.rings, 1);
  assert.equal(b.closedRings, 1);
  const shared = segments.filter((s) => {
    const sides = [ownerAt(s.from), ownerAt(s.to)].sort();
    return sides[0] === 'a' && sides[1] === 'b';
  });
  assert.ok(shared.length > 0, 'the state has no shared edge');
  assert.equal(a.points, 24, 'a traces its eighteen outer edges and the six around the hole');
});

test('A8 second holding: a nation in two separated territories draws two rings and joins nothing', () => {
  const map = mapOf(board(2));
  const ownership = ownershipOf(map, [[0, 0, 'a'], [2, -1, 'a']]);
  const { borders } = bordersOf(map, ownership);

  const a = groupOf(borders, 'a');
  assert.equal(a.rings, 2, 'two holdings are two rings');
  assert.equal(a.closedRings, 2, 'both close');

  const rings = subpaths(a.d);
  assert.deepEqual(rings.map((r) => r.points.length).sort((x, y) => x - y), [6, 6]);
  const centres = [[0, 0], [2, -1]].map(([q, r]) => tileCenter(map.tiles.get(key(q, r)), { size: SIZE }));
  for (const [i, r] of rings.entries()) {
    assert.equal(r.closed, true, `ring ${i} is open`);
    assertOneEdgePerStep(r.points, `two holdings ring ${i}`);
    // Every corner of a ring belongs to one holding, so no ring may span both.
    const homes = new Set(r.points.map((p) => centres.findIndex((c) => round3(dist(p, c)) === round3(SIZE))));
    assert.equal(homes.size, 1, `ring ${i} mixes both holdings`);
    assert.ok(!homes.has(-1), `ring ${i} has a corner that belongs to neither holding`);
  }
});
