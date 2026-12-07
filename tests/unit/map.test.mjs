import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap, mapTotals, TERRAINS, TERRAIN_NAMES, tilesInOrder } from '../../src/core/map.mjs';

test('same seed produces the same map', () => {
  const a = generateMap({ width: 11, height: 8, seed: 2024 });
  const b = generateMap({ width: 11, height: 8, seed: 2024 });
  assert.equal(a.tiles.size, b.tiles.size);
  for (const [k, tile] of a.tiles) {
    assert.deepEqual(b.tiles.get(k), tile, `tile ${k} differs between two runs of the same seed`);
  }
  assert.deepEqual(a.totals, b.totals);
});

test('different seeds produce different maps', () => {
  const a = generateMap({ width: 11, height: 8, seed: 1 });
  const b = generateMap({ width: 11, height: 8, seed: 2 });
  const differing = [...a.tiles.entries()].filter(([k, tile]) => {
    const other = b.tiles.get(k);
    return other.terrain !== tile.terrain || other.population !== tile.population || other.resource !== tile.resource;
  });
  assert.ok(differing.length > a.tiles.size / 4, `only ${differing.length} tiles differ between seeds`);
});

test('terrains come from the six design types', () => {
  for (const size of [[3, 2], [9, 7], [24, 18]]) {
    const map = generateMap({ width: size[0], height: size[1], seed: 77 });
    for (const tile of map.tiles.values()) {
      assert.ok(TERRAIN_NAMES.includes(tile.terrain), `unknown terrain ${tile.terrain}`);
    }
  }
});

test('every map larger than a few tiles has more than one terrain', () => {
  for (const size of [[3, 2], [9, 7], [24, 18]]) {
    for (const seed of [1, 2, 3, 101, 5000]) {
      const map = generateMap({ width: size[0], height: size[1], seed });
      const seen = new Set([...map.tiles.values()].map((t) => t.terrain));
      assert.ok(seen.size > 1, `${size[0]}x${size[1]} seed ${seed} produced only ${[...seen].join(',')}`);
    }
  }
});

test('population and resources are integers within bounds', () => {
  const map = generateMap({ width: 13, height: 10, seed: 8 });
  for (const tile of map.tiles.values()) {
    const bounds = TERRAINS[tile.terrain];
    assert.ok(Number.isInteger(tile.population), `population is not an integer on ${tile.q},${tile.r}`);
    assert.ok(Number.isInteger(tile.resource), `resource is not an integer on ${tile.q},${tile.r}`);
    assert.ok(tile.population >= bounds.population[0] && tile.population <= bounds.population[1]);
    assert.ok(tile.resource >= bounds.resource[0] && tile.resource <= bounds.resource[1]);
  }
});

test('totals equal the sum over every tile, overall and per terrain', () => {
  const map = generateMap({ width: 13, height: 10, seed: 8 });
  const expected = { population: 0, resource: 0 };
  const perTerrain = {};
  for (const name of TERRAIN_NAMES) perTerrain[name] = { population: 0, resource: 0, tiles: 0 };
  for (const tile of tilesInOrder(map)) {
    expected.population += tile.population;
    expected.resource += tile.resource;
    perTerrain[tile.terrain].population += tile.population;
    perTerrain[tile.terrain].resource += tile.resource;
    perTerrain[tile.terrain].tiles += 1;
  }
  assert.deepEqual(mapTotals(map), map.totals, 'mapTotals disagrees with the returned totals');
  assert.equal(map.totals.population, expected.population);
  assert.equal(map.totals.resource, expected.resource);
  assert.deepEqual(map.totals.byTerrain, perTerrain);
  assert.ok(Number.isInteger(map.totals.population) && Number.isInteger(map.totals.resource));
  const summedPopulation = TERRAIN_NAMES.reduce((n, name) => n + perTerrain[name].population, 0);
  const summedResource = TERRAIN_NAMES.reduce((n, name) => n + perTerrain[name].resource, 0);
  assert.equal(summedPopulation, map.totals.population, 'per-terrain population does not add up');
  assert.equal(summedResource, map.totals.resource, 'per-terrain resource does not add up');
});
