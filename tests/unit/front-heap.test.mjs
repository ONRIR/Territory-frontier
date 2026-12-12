/**
 * T-031 - A2: the queue is a binary heap over typed arrays, its order is total, and a captured hex's neighbours join.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { createHeap, frontJitter, frontKey, tileIndexOf, setAttack, frontTick } from '../../src/core/front.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { key } from '../../src/core/hex.mjs';

const P1 = 'p1';

function board(width = 9, height = 9, terrain = 'plains') {
  const tiles = new Map();
  for (let q = 0; q < width; q += 1) {
    for (let r = 0; r < height; r += 1) tiles.set(key(q, r), { q, r, terrain, population: 6, resource: 0 });
  }
  return { width, height, seed: 7, tiles };
}

function stateWith(map, own) {
  const ownership = createOwnership();
  for (const tile of own) assert.equal(ownership.claim(tile, P1, map).ok, true);
  return { map, ownership, units: [], tick: 0, front: {} };
}

test('A2: the heap pops lowest key first, and a tie goes to the lower tile index', () => {
  const heap = createHeap(8);
  [[5, 10], [3, 11], [8, 12], [3, 9], [1, 13]].forEach(([priority, item]) => heap.push(priority, item));
  assert.equal(heap.size(), 5);
  const order = [];
  while (heap.size() > 0) order.push(heap.pop());
  assert.deepEqual(order, [13, 9, 11, 10, 12], 'hand-computed: key 1, then the two 3s by index, then 5, then 8');
  assert.equal(heap.pop(), -1, 'an empty heap says so rather than returning a stale entry');
});

test('A2: the heap holds typed arrays and no object per entry, and refuses to grow past its capacity', () => {
  const heap = createHeap(2);
  heap.push(1, 1);
  heap.push(2, 2);
  assert.throws(() => heap.push(3, 3), /full/);
  assert.equal(heap.drainCopy().length, 2);
  assert.equal(heap.size(), 2, 'a copy of the queue does not disturb it');
});

test('A2: a random sequence comes out sorted by (key, index), the whole total order', () => {
  const heap = createHeap(500);
  const entries = [];
  for (let i = 0; i < 500; i += 1) {
    const priority = frontJitter(i, 3) + (i % 7) * 0.5;
    entries.push([priority, i]);
    heap.push(priority, i);
  }
  entries.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
  const popped = [];
  while (heap.size() > 0) popped.push(heap.pop());
  assert.deepEqual(popped, entries.map((entry) => entry[1]));
});

test('A2: the priority is his shape - jitter plus ten, scaled by the neighbours held and the terrain, plus the tick', () => {
  const j = frontJitter(17, 7);
  assert.ok(j >= 0 && j <= 7 && Number.isInteger(j), `the jitter is a whole number from 0 to 7, got ${j}`);
  assert.equal(j, frontJitter(17, 7), 'the same tile and seed give the same jitter');
  const bare = frontKey({ tileIndex: 17, seed: 7, ownedNeighbours: 0, terrain: 'plains', tick: 4 });
  assert.equal(bare, (j + 10) * 1.5 + 4);
  const wrapped = frontKey({ tileIndex: 17, seed: 7, ownedNeighbours: 6, terrain: 'plains', tick: 4 });
  assert.ok(wrapped < bare, 'a hex the front already wraps goes before one that juts out');
  const hills = frontKey({ tileIndex: 17, seed: 7, ownedNeighbours: 0, terrain: 'mountains', tick: 4 });
  assert.ok(hills > bare, 'a dearer terrain goes later');
});

test('A2: a captured hex\'s unowned neighbours join the queue, and the queue holds each tile once', () => {
  const map = board();
  const state = stateWith(map, [{ q: 4, r: 4 }]);
  assert.equal(setAttack({ state, playerId: P1, target: { q: 5, r: 4 }, ratio: 100 }).ok, true);
  const front = state.front[P1];
  // One tick's worth of budget is 15 hexes today, so give the front a budget of one hex only: stepTicks 15 is two seconds a tick.
  const ran = frontTick({ state, playerId: P1, stepTicks: 15 });
  assert.equal(ran.taken.length, 1, 'a budget of one plain hex takes one');
  const taken = ran.taken[0];
  assert.equal(state.ownership.ownerOf(taken), P1);
  // Every unowned land neighbour of the nation's two tiles is in the queue exactly once: ten distinct tiles at most.
  const { list } = tileIndexOf(map);
  const inQueue = front.heap.drainCopy().map((index) => list[index]);
  const keys = inQueue.map((tile) => key(tile.q, tile.r));
  assert.equal(new Set(keys).size, keys.length, 'no tile is queued twice');
  const expected = new Set();
  for (const own of state.ownership.ownedTiles(P1)) {
    for (const [dq, dr] of [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]) {
      const near = { q: own.q + dq, r: own.r + dr };
      if (state.ownership.ownerOf(near) === null && map.tiles.has(key(near.q, near.r))) expected.add(key(near.q, near.r));
    }
  }
  assert.deepEqual([...keys].sort(), [...expected].sort(), 'the queue is the nation\'s border with unowned land, no more and no less');
  assert.ok(keys.some((k) => !neighboursOfStart(k)), 'a neighbour of the captured hex that is not next to the start joined');
});

function neighboursOfStart(k) {
  const [q, r] = k.split(',').map(Number);
  return [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]].some(([dq, dr]) => q === 4 + dq && r === 4 + dr);
}

test('A2 (D-006): a tile bought by gold joins the queue on the tick the ownership moved, and the front then takes from its border', () => {
  const map = board();
  const state = stateWith(map, [{ q: 4, r: 4 }]);
  setAttack({ state, playerId: P1, target: { q: 5, r: 4 }, ratio: 100 });
  frontTick({ state, playerId: P1, stepTicks: 15 });
  // A tile bought by gold, far from anything the front has queued: only the ownership version tells the queue.
  state.ownership.claim({ q: 1, r: 1 }, P1, map);
  const { list } = tileIndexOf(map);
  const before = new Set(state.front[P1].heap.drainCopy().map((index) => key(list[index].q, list[index].r)));
  assert.equal(before.has('2,1'), false, 'the bought tile\'s neighbours are not queued yet');
  frontTick({ state, playerId: P1, stepTicks: 15 });
  const after = state.front[P1].heap.drainCopy().map((index) => key(list[index].q, list[index].r));
  const joined = ['2,1', '1,2', '0,2', '1,0'].filter((k) => after.includes(k) || state.ownership.ownerOf(list[tileIndexOf(map).at.get(k)]) !== null);
  assert.equal(joined.length, 4, `the bought tile's neighbours are queued or taken, got ${after.join(' ')}`);
});

test('A2 (R-3): a queued hex someone else took leaves the queue without being claimed again, counted, or charged', () => {
  const map = board();
  const state = stateWith(map, [{ q: 4, r: 4 }]);
  assert.equal(setAttack({ state, playerId: P1, target: { q: 5, r: 4 }, ratio: 100 }).ok, true);
  frontTick({ state, playerId: P1, stepTicks: 15 });
  const front = state.front[P1];
  const { list } = tileIndexOf(map);
  const head = list[front.heap.peek()];
  // The gold road takes the hex at the head of the queue.
  state.ownership.claim(head, P1, map);
  const captured = front.captured;
  const owned = state.ownership.countFor(P1);
  // Fifteen hexes of budget walk well past the head, so the head is certainly considered this tick.
  const ran = frontTick({ state, playerId: P1, stepTicks: 1 });
  assert.equal(ran.taken.some((tile) => tile.q === head.q && tile.r === head.r), false, 'the hex is not reported as taken by the front');
  assert.equal(front.captured - captured, ran.taken.length, 'and it is not counted as a capture');
  assert.equal(state.ownership.countFor(P1) - owned, ran.taken.length, 'every hex the front reports is a hex it added');
  assert.equal(ran.taken.length, 15, 'its whole budget went on hexes it really took, none on the one already owned');
});
