/**
 * Reviewer's adversarial tests: the smallest maps, the variety guarantee at its threshold, and
 * the generator's refusals. The implementation's own tests start at 3x2.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap, mapTotals, TERRAINS, TERRAIN_NAMES, tilesInOrder } from '../../src/core/map.mjs';

test('the smallest maps generate a complete grid and nothing more', () => {
  for (const [w, h] of [[1, 1], [1, 2], [2, 1], [2, 2], [1, 5], [5, 1]]) {
    const map = generateMap({ width: w, height: h, seed: 5 });
    assert.equal(map.tiles.size, w * h, `${w}x${h} produced ${map.tiles.size} tiles`);
    for (const tile of map.tiles.values()) {
      const bounds = TERRAINS[tile.terrain];
      assert.ok(Number.isInteger(tile.population) && Number.isInteger(tile.resource));
      assert.ok(tile.population >= bounds.population[0] && tile.population <= bounds.population[1]);
      assert.ok(tile.resource >= bounds.resource[0] && tile.resource <= bounds.resource[1]);
    }
    assert.equal(map.totals.population, tilesInOrder(map).reduce((n, t) => n + t.population, 0));
    assert.equal(map.totals.resource, tilesInOrder(map).reduce((n, t) => n + t.resource, 0));
  }
});

test('every map of five or more tiles has more than one terrain, over many seeds', () => {
  for (const [w, h] of [[1, 5], [5, 1], [2, 3], [3, 2]]) {
    for (let seed = 0; seed < 60; seed += 1) {
      const map = generateMap({ width: w, height: h, seed });
      const seen = new Set([...map.tiles.values()].map((t) => t.terrain));
      assert.ok(seen.size > 1, `${w}x${h} seed ${seed} produced only ${[...seen].join(',')}`);
    }
  }
});

test('a map refuses a non-integer seed, a zero size, and a negative size', () => {
  for (const bad of [
    { width: 4, height: 4, seed: 1.5 },
    { width: 0, height: 4, seed: 1 },
    { width: 4, height: -1, seed: 1 },
    { width: 4.5, height: 4, seed: 1 },
  ]) {
    assert.throws(() => generateMap(bad), /integer|positive/, `accepted ${JSON.stringify(bad)}`);
  }
});

test('mapTotals over an empty tile set reports zeros, not undefined', () => {
  const totals = mapTotals({ tiles: new Map() });
  assert.equal(totals.population, 0);
  assert.equal(totals.resource, 0);
  for (const name of TERRAIN_NAMES) assert.equal(totals.byTerrain[name].tiles, 0);
});
