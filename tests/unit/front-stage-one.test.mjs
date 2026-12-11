/**
 * T-031 - A4 and A9: stage 1 is empty ground. One nation and no opponent; nothing from stages 2 to 6 is in the module, and
 * the area cap is neither read nor presented as the curve.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import * as dials from '../../src/core/dials.mjs';
import { createState, step } from '../../src/core/simulation.mjs';
import { key, neighbors } from '../../src/core/hex.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const FRONT = readFileSync(`${ROOT}src/core/front.mjs`, 'utf8');

test('A4: one nation on empty ground takes its target with a single order, and takes only land', () => {
  const state = createState({ width: 24, height: 18, seed: 7, players: ['p1'], budget: 5000 });
  const home = state.ownership.ownedTiles('p1')[0];
  // The order's target must be on the border; the front then runs on its own until that tile is taken.
  const near = neighbors(home.q, home.r).find((n) => state.map.tiles.get(key(n.q, n.r))?.terrain !== 'water' && state.map.tiles.has(key(n.q, n.r)));
  const issued = step({ state, commands: [{ type: 'attack', playerId: 'p1', target: near, ratio: 100 }] });
  assert.equal(issued.outcomes[0].ok, true, JSON.stringify(issued.outcomes[0]));
  const sizes = [state.ownership.countFor('p1')];
  for (let tick = 0; tick < 5; tick += 1) {
    step({ state, commands: [] });
    sizes.push(state.ownership.countFor('p1'));
  }
  assert.ok(sizes[sizes.length - 1] >= sizes[0], 'ground only grows');
  assert.ok(state.ownership.countFor('p1') > 1, 'with no further order');
  for (const tile of state.ownership.ownedTiles('p1')) assert.notEqual(state.map.tiles.get(key(tile.q, tile.r)).terrain, 'water');
  assert.equal(new Set(state.ownership.entries().map(([, owner]) => owner)).size, 1, 'no opponent owns anything');
  assert.equal(state.front.p1.target, null, 'the target ended the front');
});

test('A4: nothing from stages 2 to 6 is in the module: no cap, no second nation, no march, no weapons, no combat', () => {
  const importLines = FRONT.split('\n').filter((line) => /^\s*import\b/.test(line));
  const from = importLines.map((line) => line.match(/from '\.\/([a-z]+)\.mjs'/)[1]).sort();
  assert.deepEqual(from, ['clock', 'dials', 'hex', 'map'], 'the module reads the dials, the clock, the hexes and the map, and nothing else');
  const dialImport = importLines.find((line) => line.includes('dials.mjs'));
  assert.ok(!/GARRISON|MARCH|AI_DECISION|TILE_SECONDS/.test(dialImport), 'no cap, march, decision or muster dial is read');
  assert.ok(!/garrisonLimits|musterTick|resolveFight|recruit/.test(FRONT.replace(/\/\*[\s\S]*?\*\//g, '')), 'no cap, muster, fight or recruit call');
});

test('A4 (O-2): no dial was added for the cap curve - the garrison dials are the four that were there', () => {
  assert.deepEqual(Object.keys(dials).filter((name) => /GARRISON/.test(name)).sort(), [
    'GARRISON_CAP_MODE',
    'GARRISON_CAP_PER_TILE',
    'GARRISON_CAP_STACK_PER_TILE',
    'GARRISON_CAP_TOTAL_PER_TILE',
  ]);
  assert.equal(dials.MARCH_TICKS_PER_HEX, 17, 'A8: the march pace is untouched');
  assert.equal(dials.MAP_WIDTH * dials.MAP_HEIGHT, 432, 'A8: the density is untouched');
});

test('A9: the module states the area mode as a baseline and never as the curve', () => {
  assert.match(FRONT, /linear `'area'` cap mode is the baseline a slower curve has to beat/);
  assert.ok(!/answers? (his )?item 4|area\^0\.6/.test(FRONT), 'the module does not claim the curve');
});

test('A1 (O-7): an order whose target is taken by the gold path ends, and the front does not run on across the map', () => {
  const state = createState({ width: 24, height: 18, seed: 7, players: ['p1'], budget: 5000 });
  const home = state.ownership.ownedTiles('p1')[0];
  const near = neighbors(home.q, home.r).find((n) => state.map.tiles.get(key(n.q, n.r))?.terrain !== 'water' && state.map.tiles.has(key(n.q, n.r)));
  assert.equal(step({ state, commands: [{ type: 'attack', playerId: 'p1', target: near, ratio: 100 }], front: false }).outcomes[0].ok, true);
  assert.deepEqual(state.front.p1.target, near, 'the order stands while the front is off');
  // The target is bought the way `expand` buys it, before the front has taken a single hex.
  const bought = step({ state, commands: [{ type: 'expand', playerId: 'p1', tile: near }], front: false });
  assert.equal(bought.outcomes[0].ok, true, JSON.stringify(bought.outcomes[0]));
  const before = state.ownership.countFor('p1');
  for (let tick = 0; tick < 60; tick += 1) step({ state, commands: [] });
  assert.equal(state.front.p1.target, null, 'the order is over once its target is ours');
  assert.ok(state.ownership.countFor('p1') - before <= 15, `at most one tick's budget after the target was ours, got ${state.ownership.countFor('p1') - before}`);
});
