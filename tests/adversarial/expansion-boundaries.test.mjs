/**
 * Reviewer's adversarial tests for A9-A11: the water start, the exact-balance boundary on a
 * non-first expansion, the nearest-tile distance, terrain monotonicity over all four land
 * difficulties, and a refusal that leaves the whole state byte-identical.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { canExpand, expansionCost, expand } from '../../src/core/expansion.mjs';
import { serializeState } from '../../src/core/serialize.mjs';
import { key } from '../../src/core/hex.mjs';

function mapOf(specs) {
  const tiles = new Map();
  for (const s of specs) {
    const tile = { q: s.q, r: s.r, terrain: s.terrain || 'plains', population: 1, resource: s.resource ?? 0 };
    tiles.set(key(tile.q, tile.r), tile);
  }
  return { width: 20, height: 20, seed: 0, tiles, totals: { population: 0, resource: 0, byTerrain: {} } };
}

test('a start tile on water is refused, and so is an off-map start', () => {
  const map = mapOf([{ q: 0, r: 0, terrain: 'water' }, { q: 1, r: 0 }]);
  const ownership = createOwnership();
  const refusedWater = ownership.setStart('p1', { q: 0, r: 0 }, map);
  assert.equal(refusedWater.ok, false);
  assert.match(refusedWater.reason, /water/);
  assert.equal(ownership.startOf('p1'), null, 'a refused water start was recorded');
  const refusedOff = ownership.setStart('p1', { q: 40, r: 40 }, map);
  assert.equal(refusedOff.ok, false);
  assert.equal(ownership.startOf('p1'), null);
  assert.deepEqual(ownership.setStart('p1', { q: 1, r: 0 }, map), { ok: true });
});

test('the cost uses the nearest owned tile, not any owned tile', () => {
  const map = mapOf([{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 2, r: 0 }, { q: 3, r: 0 }]);
  const ownership = createOwnership();
  ownership.claim({ q: 0, r: 0 }, 'p1');
  ownership.claim({ q: 2, r: 0 }, 'p1');
  const near = expansionCost({ map, ownership, playerId: 'p1', tile: { q: 3, r: 0 } });
  const adjacentPrice = expansionCost({ map, ownership, playerId: 'p1', tile: { q: 1, r: 0 } });
  assert.equal(near, adjacentPrice, 'a target one step from an owned tile was priced as if it were far');
});

test('a balance exactly equal to the cost pays for a non-first expansion and lands on zero', () => {
  const map = mapOf([{ q: 0, r: 0 }, { q: 1, r: 0, terrain: 'mountains', resource: 12 }]);
  const ownership = createOwnership();
  ownership.claim({ q: 0, r: 0 }, 'p1');
  const target = { q: 1, r: 0 };
  const cost = expansionCost({ map, ownership, playerId: 'p1', tile: target });
  assert.ok(cost > 1);
  const ledger = createLedger({ p1: cost });
  const result = expand({ map, ownership, ledger, playerId: 'p1', tile: target });
  assert.equal(result.ok, true, `an exact balance of ${cost} was refused: ${result.reason}`);
  assert.equal(result.cost, cost);
  assert.equal(ledger.balanceOf('p1'), 0);
  assert.equal(ownership.ownerOf(target), 'p1');
  const second = expand({ map, ownership, ledger, playerId: 'p1', tile: { q: 0, r: 0 } });
  assert.equal(second.ok, false, 'an expansion was allowed with a zero balance');
});

test('cost rises with terrain difficulty across all four land terrains at equal distance and resource', () => {
  const terrains = [['plains', 1], ['forest', 2], ['desert', 3], ['mountains', 4]];
  const specs = [{ q: 0, r: 0 }];
  const dirs = [[1, 0], [0, 1], [-1, 1], [-1, 0]];
  terrains.forEach(([name], i) => specs.push({ q: dirs[i][0], r: dirs[i][1], terrain: name, resource: 4 }));
  const map = mapOf(specs);
  const ownership = createOwnership();
  ownership.claim({ q: 0, r: 0 }, 'p1');
  const costs = terrains.map(([, , ], i) => expansionCost({
    map, ownership, playerId: 'p1', tile: { q: dirs[i][0], r: dirs[i][1] },
  }));
  for (let i = 1; i < costs.length; i += 1) {
    assert.ok(costs[i] > costs[i - 1], `${terrains[i][0]} costs ${costs[i]}, not more than ${terrains[i - 1][0]} at ${costs[i - 1]}`);
  }
});

test('every refusal leaves the byte form unchanged, including the start map', () => {
  const map = mapOf([
    { q: 0, r: 0 }, { q: 1, r: 0, terrain: 'water' }, { q: 2, r: 0 },
    { q: 5, r: 5 },
  ]);
  const ownership = createOwnership();
  const ledger = createLedger({ p1: 2, p2: 100 }); // 2 < the 3 a first tile costs
  ownership.setStart('p1', { q: 0, r: 0 }, map);
  ownership.setStart('p2', { q: 5, r: 5 }, map);
  ownership.claim({ q: 5, r: 5 }, 'p2');
  const before = serializeState({ map, ownership, ledger });
  const attempts = [
    { tile: { q: 1, r: 0 } }, // water
    { tile: { q: 2, r: 0 } }, // not adjacent to p1's nothing, not p1's start
    { tile: { q: 0, r: 0 } }, // p1's start, but p1 cannot pay
    { tile: { q: 9, r: 9 } }, // not on the map
  ];
  for (const a of attempts) {
    const result = expand({ map, ownership, ledger, playerId: 'p1', tile: a.tile });
    assert.equal(result.ok, false, `expansion to ${key(a.tile.q, a.tile.r)} was allowed`);
    assert.equal(serializeState({ map, ownership, ledger }), before, `a refusal at ${key(a.tile.q, a.tile.r)} changed the state`);
  }
  assert.equal(ledger.balanceOf('p1'), 2);
  assert.equal(ownership.countFor('p1'), 0);
});
