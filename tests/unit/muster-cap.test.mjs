/**
 * T-029 - A4: the cap is the owner's one man a tile, and the area alternative is separated from it by the same fixture.
 *
 * The mode is a parameter with the dial as its default (D-008's "played side by side"), so both modes run against one
 * fixture here rather than against two that could drift apart.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { createTreasury } from '../../src/core/economy.mjs';
import { createBuildings } from '../../src/core/buildings.mjs';
import { advance } from '../../src/core/simulation.mjs';
import { garrisonLimits, menAt, musterTick, raisedOn, MUSTER_UNITS_PER_MAN } from '../../src/core/muster.mjs';
import { GARRISON_CAP_MODE, GARRISON_CAP_PER_TILE, GARRISON_CAP_STACK_PER_TILE, GARRISON_CAP_TOTAL_PER_TILE } from '../../src/core/dials.mjs';

const P1 = 'p1';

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
    ledger: createLedger({ p1: 5000, p2: 5000 }),
    treasury: createTreasury({ p1: {}, p2: {} }),
    buildings: createBuildings(),
    units: [],
    taxLevels: { p1: 'medium', p2: 'medium' },
    muster: { p1: 0, p2: 0 },
    musterCentre: { p1: null, p2: null },
    musterRaised: { p1: {}, p2: {} },
    tick: 0,
  };
}

function nationOn(map, tiles) {
  const state = stateOn(map);
  for (const tile of tiles) {
    const claimed = state.ownership.claim(tile, P1, map);
    if (!claimed.ok) throw new Error(`fixture cannot claim ${tile.q},${tile.r}: ${claimed.reason}`);
  }
  state.musterCentre[P1] = { q: tiles[0].q, r: tiles[0].r };
  return state;
}

const THREE = [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 0, r: 1 }];

test('the mode in force is the dial, and the two modes read the three constants differently', () => {
  const map = board();
  const state = nationOn(map, THREE);
  const byDefault = garrisonLimits({ ownership: state.ownership, playerId: P1 });
  const byDial = garrisonLimits({ ownership: state.ownership, playerId: P1, mode: GARRISON_CAP_MODE });
  assert.deepEqual(byDefault, byDial, 'the default is the dial and not a second rule');
  assert.equal(byDial.perTile, GARRISON_CAP_PER_TILE, 'his one man a tile');
  assert.equal(byDial.total, Number.POSITIVE_INFINITY, 'under his cap the tiles are the ceiling');

  const area = garrisonLimits({ ownership: state.ownership, playerId: P1, mode: 'area' });
  assert.equal(area.perTile, GARRISON_CAP_STACK_PER_TILE, 'the area mode allows a stack on one tile');
  assert.equal(area.total, Math.ceil(THREE.length * GARRISON_CAP_TOTAL_PER_TILE), 'and its total is the same ceiling, distributed');
  assert.equal(area.total, 3, 'three tiles are a ceiling of three men');
});

test('A4: the three-tile fixture passes under area - three men on one tile, the nation exactly at its total', () => {
  const map = board();
  const state = nationOn(map, THREE);
  // Twelve ticks at 900 units a tick is ten thousand eight hundred units: three men and a remainder, raised through the
  // engine's own rate rather than by writing the counter, because the counter is what the engine produces.
  for (let tick = 0; tick < 12; tick += 1) musterTick({ state, playerId: P1, mode: 'area' });
  assert.equal(menAt(state.units, P1, THREE[0]), 3, 'all three stand on the centre tile, which the area mode allows');
  assert.equal(state.units.reduce((sum, unit) => sum + unit.count, 0), 3, 'and the nation is exactly at its total of 3');

  // At its total, the ceiling refuses a fourth man however full the pool gets.
  for (let tick = 0; tick < 12; tick += 1) musterTick({ state, playerId: P1, mode: 'area' });
  assert.equal(state.units.reduce((sum, unit) => sum + unit.count, 0), 3, 'the nation is at its ceiling, so no fourth man is raised');
  assert.equal(state.muster[P1], MUSTER_UNITS_PER_MAN, 'and the pool holds at one man worth rather than banking');
});

test('A4: the same fixture fails under per-tile - the centre takes one man and the spill moves on', () => {
  const map = board();
  const state = nationOn(map, THREE);
  for (let tick = 0; tick < 12; tick += 1) musterTick({ state, playerId: P1, mode: 'per-tile' });
  assert.equal(menAt(state.units, P1, THREE[0]), 1, 'the centre tile takes one, not three - this is the separation');
  assert.equal(menAt(state.units, P1, THREE[1]), 1, 'the second man went to the next tile in the walk');
  assert.equal(menAt(state.units, P1, THREE[2]), 1, 'and the third to the one after it');
  assert.equal(state.units.reduce((sum, unit) => sum + unit.count, 0), 3, 'the same three men, spread instead of stacked');
});

test('A4: under per-tile a second man on the same tile is refused, and the pool holds at one man worth', () => {
  const map = board();
  const state = nationOn(map, [THREE[0]]);
  // Twenty-four ticks at 300 units each: the tenth reaches a man, and the tile is full from then on, so the pool climbs to
  // one man's worth and stops there rather than banking the rest.
  for (let tick = 0; tick < 24; tick += 1) musterTick({ state, playerId: P1, mode: 'per-tile' });
  assert.equal(menAt(state.units, P1, THREE[0]), 1, 'one man, because the tile is full after him');
  assert.equal(state.units.reduce((sum, unit) => sum + unit.count, 0), 1, 'and no second man stands there');
  assert.equal(state.muster[P1], MUSTER_UNITS_PER_MAN, 'the rest of the pool stops at one man worth rather than banking');
});

test('A4: the engine own tick uses the dial, and a refused placement writes no man', () => {
  const map = board();
  const state = nationOn(map, THREE);
  advance({ state, commands: [], ticks: 12 });
  // The dial is 'per-tile' today, so the engine spreads the three men one a tile - the same shape as the per-tile fixture.
  assert.equal(menAt(state.units, P1, THREE[0]), 1, 'the engine raised onto the centre tile');
  assert.equal(menAt(state.units, P1, THREE[1]), 1, 'and onto the next tile in the walk');
  assert.equal(state.units.reduce((sum, unit) => sum + unit.count, 0), 3, 'three men in total, the ceiling of three tiles');
  assert.equal(state.units.every((unit) => unit.count >= 1), true, 'no record carries a refused count');
});

test('A4: the cap counts men of the raised kind, so a recruited stack does not fill the tile for the muster', () => {
  const map = board();
  const state = nationOn(map, [THREE[0]]);
  state.units.push({ playerId: P1, q: 0, r: 0, type: 'infantry', count: 3, points: 0 }); // recruited, not raised
  for (let tick = 0; tick < 12; tick += 1) musterTick({ state, playerId: P1, mode: 'per-tile' });
  assert.equal(raisedOn(state, P1, THREE[0]), 1, 'the muster placed its own man on a tile a recruited stack already stood on');
  assert.equal(menAt(state.units, P1, THREE[0]), 4, 'the stack and the raised man are both there, and the cap is the raised one');
});
