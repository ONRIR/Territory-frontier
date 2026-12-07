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

/**
 * A map with the named nations, each holding `tilesPerPlayer` land tiles in map order and a start tile,
 * a ledger holding `balances` and a treasury holding `stocks`. A nation named in `players` but not in
 * `balances` has a start tile and tiles and no ledger entry - the case O-5 is about.
 */
function fixture({ players = ['p1'], tilesPerPlayer = 12, seed = 7, balances = { p1: 0 }, stocks = {} } = {}) {
  const map = generateMap({ width: 24, height: 18, seed });
  const ownership = createOwnership();
  const land = tilesInOrder(map).filter((tile) => tile.terrain !== 'water');
  let cursor = 0;
  for (const playerId of players) {
    const start = land[cursor];
    const set = ownership.setStart(playerId, start, map);
    assert.equal(set.ok, true, set.reason);
    assert.equal(ownership.claim(start, playerId, map).ok, true);
    cursor += 1;
    let claimed = 1;
    while (claimed < tilesPerPlayer && cursor < land.length) {
      if (ownership.claim(land[cursor], playerId, map).ok) claimed += 1;
      cursor += 1;
    }
  }
  const ledger = createLedger(balances);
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
  // p1 has a balance and stocks, p2 has a zero balance, and p3 has a start tile, tiles and no ledger
  // entry at all - the nation a read used to be able to write into the byte form (O-5).
  const world = fixture({
    players: ['p1', 'p2', 'p3'],
    tilesPerPlayer: 12,
    balances: { p1: 100, p2: 0 },
    stocks: { p1: { food: 20, iron: 5 } },
  });
  const state = stateFor(world, 'p1');

  // The byte form carries the seven stocks, in D-004's form and order, between the player balance
  // lines and the start-tile lines, for every nation - including p3, which nothing has read (O-4).
  const lines = serializeState(world).split('\n');
  const resourceLines = lines.filter((line) => line.startsWith('resource:'));
  const playerLines = lines.filter((line) => line.startsWith('player:'));
  const startLines = lines.filter((line) => line.startsWith('start:'));
  assert.equal(resourceLines.length, 3 * TREASURY_RESOURCES.length, 'every nation needs all seven resource lines');
  for (const line of resourceLines) {
    assert.match(line, /^resource:[^:]+:[a-z]+:\d+$/, `D-004's line form is resource:<player>:<resource>:<amount>: ${line}`);
  }
  const lastPlayer = lines.lastIndexOf(playerLines[playerLines.length - 1]);
  const firstResource = lines.indexOf(resourceLines[0]);
  const lastResource = lines.indexOf(resourceLines[resourceLines.length - 1]);
  const firstStart = lines.indexOf(startLines[0]);
  assert.ok(lastPlayer < firstResource, 'the resource lines must follow the player balance lines');
  assert.ok(lastResource < firstStart, 'the resource lines must come before the start-tile lines');
  assert.deepEqual(
    resourceLines.map((line) => line.split(':').slice(1, 3).join(':')),
    ['p1', 'p2', 'p3'].flatMap((playerId) => TREASURY_RESOURCES.map((resource) => `${playerId}:${resource}`)),
    "the resource lines are not the record's order within each nation, nations sorted",
  );
  assert.ok(resourceLines.includes('resource:p3:food:0'), 'a nation nothing has read must still be written');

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

  // A spend the nation can pay moves exactly what it costs, in both stores, and exactly those lines.
  // A fresh world, so the two lines a spend of 10 gold and 5 food moves are the only two that change.
  const spendWorld = fixture({ players: ['p1', 'p2'], balances: { p1: 100, p2: 0 }, stocks: { p1: { food: 20 } } });
  const beforeSpend = serializeState(spendWorld).split('\n');
  assert.ok(beforeSpend.includes('player:p1:100'));
  assert.ok(beforeSpend.includes('resource:p1:food:20'));
  const paid = spend(stateFor(spendWorld, 'p1'), { gold: 10, food: 5 });
  assert.equal(paid.ok, true, paid.reason);
  const afterSpend = serializeState(spendWorld).split('\n');
  assert.equal(afterSpend.length, beforeSpend.length, 'a spend changed the number of lines');
  const changed = afterSpend.filter((line, index) => line !== beforeSpend[index]);
  assert.deepEqual(changed, ['player:p1:90', 'resource:p1:food:15'], 'a spend of 10 gold and 5 food must change exactly those two lines');

  // A refused spend on a nation nothing has read leaves the bytes alone, and a read alone writes
  // nothing: the treasury's player set is a fact about the state, not about who has been asked (O-5).
  const p3 = stateFor(world, 'p3');
  const beforeP3 = serializeState(world);
  assert.equal(world.treasury.players().includes('p3'), false, 'p3 has no treasury row until it is credited');
  const p3Refused = spend(p3, { gold: 5 });
  assert.equal(p3Refused.ok, false);
  assert.match(p3Refused.reason, /cannot pay/);
  stocksOf(p3);
  canAfford(p3, { iron: 1 });
  assert.equal(serializeState(world), beforeP3, 'a refused spend or a read changed the serialised state');
  assert.equal(world.treasury.players().includes('p3'), false, 'a read created a treasury row');
  assert.equal(world.treasury.balanceOf('p3', 'iron'), 0);

  assert.equal(stocksOf(state).gold, 140, 'p1 has 100 from the ledger and 40 credited');
  assert.equal(canAfford(state, { gold: 141 }).ok, false);
  assert.equal(canAfford(state, { gold: 140 }).ok, true);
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
