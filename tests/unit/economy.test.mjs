import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateMap, tileAt, tilesInOrder } from '../../src/core/map.mjs';
import { key } from '../../src/core/hex.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { serializeState } from '../../src/core/serialize.mjs';
import { DEMO, demoWorld } from '../../src/ui/screen.mjs';
import {
  RESOURCE_TABLE,
  RESOURCES,
  TREASURY_RESOURCES,
  TAX,
  TAX_LEVELS,
  UPKEEP,
  createTreasury,
  nationPopulation,
  nationYield,
  nationUpkeep,
  nationIncome,
  stabilityOf,
  taxOf,
  stocksOf,
  canAfford,
  spend,
  applyIncome,
  ownerOf,
} from '../../src/core/economy.mjs';

/** A map with the named nations each holding `tilesPerPlayer` land tiles, in map order. */
function fixture({ players = ['p1'], tilesPerPlayer = 12, seed = 7, gold = 0, stocks = {} } = {}) {
  const map = generateMap({ width: 24, height: 18, seed });
  const ownership = createOwnership();
  const land = tilesInOrder(map).filter((tile) => tile.terrain !== 'water');
  let cursor = 0;
  for (const playerId of players) {
    let claimed = 0;
    while (claimed < tilesPerPlayer && cursor < land.length) {
      if (ownership.claim(land[cursor], playerId, map).ok) claimed += 1;
      cursor += 1;
    }
  }
  const ledger = createLedger(Object.fromEntries(players.map((playerId) => [playerId, gold])));
  const treasury = createTreasury(stocks);
  return { map, ownership, ledger, treasury, players };
}

const stateFor = (world, playerId) => ({
  map: world.map,
  ownership: world.ownership,
  ledger: world.ledger,
  treasury: world.treasury,
  playerId,
});

/** A map carrying a nation's tiles twice - the originals and a copy translated by 1000 columns. */
function doubledMapOf(map, ownership, playerId) {
  const tiles = ownership.ownedTiles(playerId).map((tile) => tileAt(map, tile.q, tile.r));
  const carried = new Map();
  for (const tile of tiles) carried.set(key(tile.q, tile.r), tile);
  for (const tile of tiles) carried.set(key(tile.q + 1000, tile.r), { ...tile, q: tile.q + 1000 });
  const doubled = { width: map.width + 1000, height: map.height, seed: map.seed, tiles: carried };
  return { map: doubled, ownership: ownershipOf(doubled, [...carried.values()], 'x') };
}

/** An ownership holding exactly `tiles` for one player, for the additivity assertions. */
function ownershipOf(map, tiles, playerId) {
  const ownership = createOwnership();
  for (const tile of tiles) ownership.claim(tile, playerId, map);
  return ownership;
}

test('A1: every stock is a non-negative integer and a refused spend changes no byte', () => {
  const world = fixture({ players: ['p1', 'p2'], tilesPerPlayer: 12, gold: 100, stocks: { p1: { food: 20, iron: 5 } } });
  const state = stateFor(world, 'p1');

  const credited = applyIncome(state, { gold: 40, food: 7, iron: 3, research: 2 });
  assert.equal(credited.ok, true, credited.reason);

  const stocks = stocksOf(state);
  assert.deepEqual(Object.keys(stocks).sort(), [...RESOURCES].sort(), 'stocksOf must answer for all nine');
  for (const [resource, amount] of Object.entries(stocks)) {
    assert.ok(Number.isInteger(amount), `${resource} is not an integer: ${amount}`);
    assert.ok(amount >= 0, `${resource} is negative: ${amount}`);
  }
  const tiles = world.ownership.ownedTiles('p1').map((tile) => tileAt(world.map, tile.q, tile.r));
  const tileSum = tiles.reduce((sum, tile) => sum + tile.population, 0);
  assert.equal(stocks.population, tileSum, "population's balance is the tiles' sum");
  assert.equal(nationPopulation(state), tileSum);
  assert.equal(stocks.gold, world.ledger.balanceOf('p1'), "gold's balance is the ledger's");
  assert.equal(stocks.iron, 8);

  // A spend larger than the stock: refused, and the serialised state is byte-identical.
  const before = serializeState(world);
  const refused = spend(state, { gold: 10_000 });
  assert.equal(refused.ok, false);
  assert.match(refused.reason, /cannot pay/);
  assert.equal(serializeState(world), before, 'a refused spend changed the serialised state');

  // Short in one resource, affordable in another: nothing moves, including the one it could pay.
  const partial = spend(state, { iron: 1, oil: 3 });
  assert.equal(partial.ok, false, 'a cost short in oil must be refused');
  assert.equal(stocksOf(state).iron, 8, 'a refused all-or-nothing spend debited the resource it could pay');
  assert.equal(serializeState(world), before, 'a refused spend changed the serialised state');

  // A debit that would take a stock below zero is refused rather than clamped.
  const overdrawn = applyIncome(state, { gold: -10_000 });
  assert.equal(overdrawn.ok, false);
  assert.match(overdrawn.reason, /cannot pay/);
  assert.equal(serializeState(world), before, 'a refused income changed the serialised state');

  // Population is the tiles', so the treasury refuses to touch it and spend refuses to cost it.
  const populationSpend = spend(state, { population: 1 });
  assert.equal(populationSpend.ok, false);
  assert.match(populationSpend.reason, /T-012/);
  assert.equal(world.treasury.credit('p1', 'population', 1).ok, false);
  assert.match(world.treasury.credit('p1', 'population', 1).reason, /the tiles do/);
  assert.match(world.treasury.debit('p1', 'gold', 1).reason, /the ledger does/);
  assert.equal(serializeState(world), before, 'a refused store change changed the serialised state');

  // A spend the nation can pay moves exactly what it costs, in both stores.
  const paid = spend(state, { gold: 10, iron: 2 });
  assert.equal(paid.ok, true, paid.reason);
  assert.equal(stocksOf(state).gold, 130);
  assert.equal(stocksOf(state).iron, 6);
  assert.equal(canAfford(state, { gold: 131 }).ok, false);
  assert.equal(canAfford(state, { gold: 130 }).ok, true);
});

test('A2: the yield is a pure, additive function of the tiles a nation owns', () => {
  const world = fixture({ players: ['p1'], tilesPerPlayer: 12 });
  const state = stateFor(world, 'p1');

  const first = nationYield({ ...state, taxLevel: 'medium' });
  const second = nationYield({ ...state, taxLevel: 'medium' });
  assert.equal(first.ok, true, first.reason);
  assert.deepEqual(second, first, 'the yield is not pure: two calls on one state disagreed');
  const upkeepFirst = nationUpkeep(state);
  assert.deepEqual(nationUpkeep(state), upkeepFirst, 'the upkeep is not pure');

  const empty = nationYield({ map: world.map, ownership: world.ownership, playerId: 'nobody', taxLevel: 'medium' });
  assert.equal(empty.ok, true);
  for (const resource of Object.keys(empty.yield)) {
    assert.equal(empty.yield[resource], 0, `a nation with no tiles earns ${resource}`);
  }
  assert.deepEqual(nationUpkeep({ map: world.map, ownership: world.ownership, playerId: 'nobody' }).upkeep, { gold: 0, food: 0 });

  // Additivity: the yield of a territory is the sum of the yields of any partition of it.
  const tiles = world.ownership.ownedTiles('p1').map((tile) => tileAt(world.map, tile.q, tile.r));
  const half = tiles.slice(0, 6);
  const rest = tiles.slice(6);
  const partA = nationYield({ map: world.map, ownership: ownershipOf(world.map, half, 'x'), playerId: 'x', taxLevel: 'medium' });
  const partB = nationYield({ map: world.map, ownership: ownershipOf(world.map, rest, 'x'), playerId: 'x', taxLevel: 'medium' });
  const whole = nationYield({ map: world.map, ownership: ownershipOf(world.map, tiles, 'x'), playerId: 'x', taxLevel: 'medium' });
  for (const resource of Object.keys(whole.yield)) {
    assert.equal(
      partA.yield[resource] + partB.yield[resource],
      whole.yield[resource],
      `${resource} is not additive over disjoint territory`,
    );
  }

  // Twice the same land: a second map carrying the same tiles translated by 1000 columns, owned whole.
  const doubledWorld = doubledMapOf(world.map, world.ownership, 'p1');
  const doubledMap = doubledWorld.map;
  const doubledOwnership = doubledWorld.ownership;
  const doubled = nationYield({ map: doubledMap, ownership: doubledOwnership, playerId: 'x', taxLevel: 'medium' });
  for (const resource of Object.keys(whole.yield)) {
    assert.equal(doubled.yield[resource], 2 * whole.yield[resource], `${resource} did not double with the same land twice`);
  }

  // The net is not additive: upkeep takes a ceiling on the totals, so doubling the land doubles the
  // yield and not the net. The identity below holds for any territory - the difference between the
  // doubled net and twice the single net is exactly the upkeep the ceilings did not double.
  const single = nationIncome({ ...state, taxLevel: 'medium' });
  const doubledIncome = nationIncome({ map: doubledMap, ownership: doubledOwnership, playerId: 'x', taxLevel: 'medium' });
  assert.equal(doubledIncome.yield.gold, 2 * single.yield.gold);
  assert.equal(doubledIncome.upkeep.gold, Math.ceil(24 / 2) + Math.ceil((2 * nationPopulation(state)) / 100));
  assert.equal(single.income.gold, single.yield.gold - single.upkeep.gold);
  assert.equal(
    doubledIncome.income.gold - 2 * single.income.gold,
    2 * single.upkeep.gold - doubledIncome.upkeep.gold,
    'the net doubled, so the ceilings are not being taken',
  );

  // On the demo map's 40-tile territory the ceilings bite, which is the case the criterion is about:
  // 23 gold upkeep becomes 45, not 46, so a net of 47 becomes 95, not 94.
  const demo = demoWorld(DEMO);
  const demoState = { map: demo.map, ownership: demo.ownership, playerId: 'p1' };
  const demoIncome = nationIncome({ ...demoState, taxLevel: 'medium' });
  assert.equal(demoIncome.upkeep.gold, 23);
  assert.equal(demoIncome.income.gold, 47);
  const demoDoubled = doubledMapOf(demo.map, demo.ownership, 'p1');
  const demoDoubledIncome = nationIncome({ map: demoDoubled.map, ownership: demoDoubled.ownership, playerId: 'x', taxLevel: 'medium' });
  assert.equal(demoDoubledIncome.yield.gold, 140, 'the doubled territory must earn twice the yield');
  assert.equal(demoDoubledIncome.upkeep.gold, 45, 'doubling 40 tiles and 222 people costs 45 to run, not 46');
  assert.equal(demoDoubledIncome.income.gold, 95, 'the doubled net must be 2 * 47 + 1, not 2 * 47');
});

test('A3: the three tax levels move gold up and stability down, and a fourth is refused', () => {
  assert.deepEqual([...TAX_LEVELS], ['low', 'medium', 'high'], 'the tax level must take exactly three values');

  // The fixture D-002 states: the demo map's p1 territory, seed 7, 40 tiles, 222 population.
  const { map, ownership } = demoWorld(DEMO);
  const state = { map, ownership, playerId: 'p1' };
  assert.equal(ownership.countFor('p1'), 40);
  assert.equal(nationPopulation(state), 222);

  const gold = (level) => nationYield({ ...state, taxLevel: level }).yield.gold;
  const stability = (level) => stabilityOf(level).stability;
  assert.deepEqual([gold('low'), gold('medium'), gold('high')], [39, 70, 104]);
  assert.deepEqual([stability('low'), stability('medium'), stability('high')], [70, 60, 45]);

  // Each direction separately, with the other held still.
  assert.ok(gold('low') < gold('medium'), 'gold did not rise from low to medium');
  assert.ok(gold('medium') < gold('high'), 'gold did not rise from medium to high');
  assert.ok(stability('low') > stability('medium'), 'stability did not fall from low to medium');
  assert.ok(stability('medium') > stability('high'), 'stability did not fall from medium to high');

  // A fourth value is refused, not clamped to the nearest level.
  const fourth = taxOf('extreme');
  assert.equal(fourth.ok, false);
  assert.match(fourth.reason, /low, medium, high/);
  assert.equal(fourth.level, undefined, 'a refused level must not come back as a clamped one');
  assert.equal(stabilityOf('extreme').ok, false);
  assert.equal(stabilityOf('extreme').stability, undefined);
  assert.equal(nationYield({ ...state, taxLevel: 'extreme' }).ok, false);
  assert.equal(nationYield({ ...state, taxLevel: 'High' }).ok, false);
  assert.equal(nationYield({ ...state, taxLevel: undefined }).ok, false);
});

test('A4: every rate the code uses is the rate the record states', () => {
  const records = new URL('../../loop/tasks/T-008-economy/decisions/', import.meta.url);
  const blocks = (file) =>
    [...readFileSync(new URL(file, records), 'utf8').matchAll(/```json\n([\s\S]*?)```/g)].map((match) => JSON.parse(match[1]));

  // D-001 carries the resource table and the upkeep table; D-002 carries the levels and the base.
  const d001 = blocks('D-001-the-nine-resources.md');
  const table = d001.find((block) => block.gold && block.gold.rate === 'tax');
  const upkeepTable = d001.find((block) => block.gold && block.gold.perTile !== undefined);
  const d002 = blocks('D-002-the-tax-levels-and-stability.md').find((block) => block.levels);
  assert.ok(table && upkeepTable && d002, 'the records no longer carry the tables this test parses');

  // The record's rows are the module's rows. The stock row is compared by its marker alone: the
  // record's row carries no tile field name, and the module's needs one for `nationPopulation`.
  assert.deepEqual(RESOURCES, Object.keys(table), "the module's resource order is not the record's");
  assert.equal(table.population.stock, true);
  assert.equal(RESOURCE_TABLE.population.stock, true);
  assert.equal(table.population.field, undefined, 'the stock row grew a field; A4 no longer knows which rows are yields');
  let yieldRows = 0;
  for (const [resource, row] of Object.entries(table)) {
    if (row.stock) continue;
    yieldRows += 1;
    for (const field of ['field', 'numerator', 'denominator', 'terrains', 'minimum', 'funds']) {
      if (field in row) assert.deepEqual(RESOURCE_TABLE[resource][field], row[field], `${resource}.${field} is not the record's`);
      else assert.equal(RESOURCE_TABLE[resource][field], undefined, `${resource}.${field} is in the code but not the record`);
    }
  }
  assert.equal(yieldRows, 8, 'the record must state eight income resources: gold plus seven yields');
  assert.equal(TREASURY_RESOURCES.length, 7);

  // D-002's levels and base are the module's.
  assert.equal(TAX.base, d002.base);
  assert.deepEqual(Object.keys(TAX.levels), Object.keys(d002.levels));
  for (const [level, row] of Object.entries(d002.levels)) {
    assert.equal(TAX.levels[level].gold, row.gold, `${level}'s gold rate is not the record's`);
    assert.equal(TAX.levels[level].stability, row.stability, `${level}'s stability delta is not the record's`);
  }

  // D-001's upkeep is the module's.
  assert.deepEqual(Object.keys(UPKEEP).sort(), Object.keys(upkeepTable).sort());
  for (const [resource, row] of Object.entries(upkeepTable)) {
    assert.deepEqual(UPKEEP[resource], row, `${resource} upkeep is not the record's`);
  }

  // And the income the module reports is the income the record's own rates produce from the tiles.
  const { map, ownership } = demoWorld(DEMO);
  for (const playerId of ['p1', 'p2']) {
    const tiles = ownership.ownedTiles(playerId).map((tile) => tileAt(map, tile.q, tile.r));
    for (const level of Object.keys(d002.levels)) {
      const expected = {};
      for (const [resource, row] of Object.entries(table)) {
        if (row.stock) continue;
        let total = 0;
        for (const tile of tiles) {
          if (row.rate === 'tax') {
            total += Math.floor((tile.population * d002.levels[level].gold) / 100);
            continue;
          }
          if (row.terrains !== null && !row.terrains.includes(tile.terrain)) continue;
          if (row.minimum !== undefined && tile[row.field] < row.minimum) continue;
          total += Math.floor((tile[row.field] * row.numerator) / row.denominator);
        }
        expected[resource] = total;
      }
      const reported = nationYield({ map, ownership, playerId, taxLevel: level });
      assert.equal(reported.ok, true, reported.reason);
      assert.deepEqual(reported.yield, expected, `${playerId} at ${level} is not what the records' rates give`);
    }
  }

  // Each resource's income has a stated source: a row with a field and a rate, or the tax level's.
  for (const resource of RESOURCES) {
    if (RESOURCE_TABLE[resource].stock) {
      assert.equal(ownerOf(resource), 'tiles', `${resource} is a stock and must be the tiles'`);
      continue;
    }
    assert.ok(RESOURCE_TABLE[resource].field, `${resource} has no stated source`);
    assert.ok(RESOURCE_TABLE[resource].funds, `${resource} states no use`);
    assert.ok(['ledger', 'treasury'].includes(ownerOf(resource)));
  }
});
