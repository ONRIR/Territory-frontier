/**
 * T-018 (D-001 as revised): siege and attrition, and the pocket a recruit cannot be sent into.
 *
 * The rule under test: a force with no friendly path home loses a man a step, and no recruit goes into a pocket. Home is the
 * nation's start tile while it holds it, otherwise the largest connected component it holds, ties broken by the lowest tile
 * id (Main's ruling, 2026-12-08 07:41 EET). The named two-component case is here: start tile taken, a nation holding two
 * pieces, the smaller one attrits and the larger one does not.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { createTreasury } from '../../src/core/economy.mjs';
import { createBuildings } from '../../src/core/buildings.mjs';
import { step } from '../../src/core/simulation.mjs';
import { recruit } from '../../src/core/army.mjs';
import { key, neighborsOnGrid } from '../../src/core/hex.mjs';
import { tilesInOrder } from '../../src/core/map.mjs';
import { attritionFor, homeOf, pocketTiles } from '../../src/core/attrition.mjs';

/** A flat `width` x `height` board of plains, with the population a recruit needs. */
function board(width = 5, height = 5, population = 6) {
  const tiles = new Map();
  for (let q = 0; q < width; q += 1) {
    for (let r = 0; r < height; r += 1) tiles.set(`${q},${r}`, { q, r, terrain: 'plains', population, resource: 'none' });
  }
  return { width, height, seed: 7, tiles };
}

function stateOn(map) {
  return {
    map,
    ownership: createOwnership(),
    ledger: createLedger({ p1: 1000, p2: 1000 }),
    treasury: createTreasury({ p1: {}, p2: {} }),
    buildings: createBuildings(),
    units: [],
    taxLevels: { p1: 'medium', p2: 'medium' },
    tick: 0,
  };
}

/** The tiles one step away from `tile`, on this board. */
function around(map, tile) {
  return neighborsOnGrid(tile.q, tile.r, map.width, map.height)
    .map((n) => map.tiles.get(key(n.q, n.r)))
    .filter(Boolean);
}

/** The first tile in map order that is neither in `avoid` nor touching anything in it - the seed of a separate piece. */
function farFrom(map, avoid) {
  const touching = new Set();
  for (const tile of avoid) for (const n of around(map, tile)) touching.add(key(n.q, n.r));
  const taken = new Set(avoid.map((tile) => key(tile.q, tile.r)));
  return tilesInOrder(map).find((tile) => {
    const k = key(tile.q, tile.r);
    return !taken.has(k) && !touching.has(k);
  });
}

test('home is the start tile while the nation holds it', () => {
  const map = board();
  const state = stateOn(map);
  const start = map.tiles.get('2,2');
  state.ownership.claim(start, 'p1', map);
  state.ownership.setStart('p1', start, map);

  const home = homeOf({ map, ownership: state.ownership, playerId: 'p1' });
  assert.deepEqual({ q: home.q, r: home.r }, { q: 2, r: 2 });
});

test('a nation that holds nothing has no home and no pocket', () => {
  const map = board();
  const state = stateOn(map);
  assert.equal(homeOf({ map, ownership: state.ownership, playerId: 'p1' }), null);
  assert.deepEqual([...pocketTiles({ map, ownership: state.ownership, playerId: 'p1' })], []);
});

test('a piece with no friendly path home is a pocket', () => {
  const map = board();
  const state = stateOn(map);
  const home = map.tiles.get('0,0');
  const next = around(map, home)[0];
  const cut = farFrom(map, [home, next]);
  for (const tile of [home, next, cut]) state.ownership.claim(tile, 'p1', map);
  state.ownership.setStart('p1', home, map);

  const pockets = pocketTiles({ map, ownership: state.ownership, playerId: 'p1' });
  assert.deepEqual([...pockets], [key(cut.q, cut.r)]);
});

test('start tile taken: the smaller of two pieces attrits and the larger one does not', () => {
  const map = board();
  const state = stateOn(map);
  const start = map.tiles.get('2,2');
  const one = around(map, start)[0];
  const two = around(map, start).find((tile) => key(tile.q, tile.r) !== key(one.q, one.r));
  const small = farFrom(map, [start, one, two]);
  for (const tile of [start, one, two, small]) state.ownership.claim(tile, 'p1', map);
  state.ownership.setStart('p1', start, map);
  // The start tile changes hands: p1 now holds a piece of three and a piece of one.
  assert.equal(state.ownership.transfer(start, 'p1', 'p2').ok, true);

  const home = homeOf({ map, ownership: state.ownership, playerId: 'p1' });
  assert.ok([one, two].some((tile) => key(tile.q, tile.r) === key(home.q, home.r)), 'home is inside the larger piece');
  assert.deepEqual([...pocketTiles({ map, ownership: state.ownership, playerId: 'p1' })], [key(small.q, small.r)]);

  // Men in both pieces: only the cut-off piece loses one.
  state.units = [
    { playerId: 'p1', q: one.q, r: one.r, count: 4, type: 'infantry' },
    { playerId: 'p1', q: small.q, r: small.r, count: 2, type: 'infantry' },
  ];
  const lost = attritionFor({ map, ownership: state.ownership, playerId: 'p1', units: state.units });
  assert.equal(lost.lost, 1);
  assert.deepEqual(lost.tiles, [key(small.q, small.r)]);
  assert.equal(state.units.find((u) => key(u.q, u.r) === key(one.q, one.r)).count, 4, 'the larger piece does not attrit');
  assert.equal(state.units.find((u) => key(u.q, u.r) === key(small.q, small.r)).count, 1);
});

test('two pieces of the same size: the tie goes to the lowest tile id, and the other piece is the pocket', () => {
  const map = board();
  const state = stateOn(map);
  const start = map.tiles.get('2,2');
  const first = map.tiles.get('0,4');
  const second = map.tiles.get('4,0');
  for (const tile of [start, first, second]) state.ownership.claim(tile, 'p1', map);
  state.ownership.setStart('p1', start, map);
  assert.equal(state.ownership.transfer(start, 'p1', 'p2').ok, true);

  const home = homeOf({ map, ownership: state.ownership, playerId: 'p1' });
  assert.deepEqual({ q: home.q, r: home.r }, { q: 0, r: 4 }, 'the lowest tile id wins the tie');
  assert.deepEqual([...pocketTiles({ map, ownership: state.ownership, playerId: 'p1' })], [key(4, 0)]);
});

test('a record reduced to zero is removed from the board', () => {
  const map = board();
  const state = stateOn(map);
  const home = map.tiles.get('0,0');
  const cut = farFrom(map, [home]);
  for (const tile of [home, cut]) state.ownership.claim(tile, 'p1', map);
  state.ownership.setStart('p1', home, map);
  state.units = [{ playerId: 'p1', q: cut.q, r: cut.r, count: 1, type: 'infantry' }];

  const lost = attritionFor({ map, ownership: state.ownership, playerId: 'p1', units: state.units });
  assert.equal(lost.lost, 1);
  assert.equal(state.units.length, 0);
});

test('a recruit into a pocket is refused, and the same recruit at home is not', () => {
  const map = board();
  const state = stateOn(map);
  const home = map.tiles.get('0,0');
  const cut = farFrom(map, [home]);
  for (const tile of [home, cut]) state.ownership.claim(tile, 'p1', map);
  state.ownership.setStart('p1', home, map);

  const inPocket = recruit(state, { type: 'recruit', playerId: 'p1', tile: { q: cut.q, r: cut.r }, unit: 'infantry', count: 1 });
  assert.equal(inPocket.ok, false);
  assert.match(inPocket.reason, /cut off from p1's home/);
  assert.equal(state.units.length, 0, 'a refused recruit places nobody');

  const atHome = recruit(state, { type: 'recruit', playerId: 'p1', tile: { q: home.q, r: home.r }, unit: 'infantry', count: 1 });
  assert.equal(atHome.ok, true);
  assert.equal(state.units.length, 1);
});

test('a step attrits once, and a probe step can be asked not to', () => {
  const map = board();
  const state = stateOn(map);
  const home = map.tiles.get('0,0');
  const cut = farFrom(map, [home]);
  for (const tile of [home, cut]) state.ownership.claim(tile, 'p1', map);
  state.ownership.setStart('p1', home, map);
  state.units = [{ playerId: 'p1', q: cut.q, r: cut.r, count: 3, type: 'infantry' }];

  const probed = step({ state, commands: [], attrition: false });
  assert.deepEqual(probed.attrition, []);
  assert.equal(state.units[0].count, 3, 'a probe does not drain the force it is reasoning about');

  const played = step({ state, commands: [] });
  assert.equal(played.attrition.length, 1);
  assert.equal(played.attrition[0].lost, 1);
  assert.equal(state.units[0].count, 2);
});
