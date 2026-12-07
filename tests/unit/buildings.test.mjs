import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap, tileAt, tilesInOrder } from '../../src/core/map.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { serializeState } from '../../src/core/serialize.mjs';
import { createTreasury, nationYield, nationUpkeep, stocksOf, stepEconomy } from '../../src/core/economy.mjs';
import {
  BASE_COST,
  BUILDING_TABLE,
  BUILDING_TYPES,
  MAX_LEVEL,
  costOf,
  createBuildings,
  ladderOf,
} from '../../src/core/buildings.mjs';

/** A world with p1 and p2 each holding `tilesPerPlayer` land tiles and a start tile. */
function fixture({ players = ['p1', 'p2'], tilesPerPlayer = 60, seed = 7, gold = { p1: 100, p2: 100 } } = {}) {
  const map = generateMap({ width: 24, height: 18, seed });
  const ownership = createOwnership();
  const land = tilesInOrder(map).filter((tile) => tile.terrain !== 'water');
  let cursor = 0;
  for (const playerId of players) {
    const start = land[cursor];
    assert.equal(ownership.setStart(playerId, start, map).ok, true);
    assert.equal(ownership.claim(start, playerId, map).ok, true);
    cursor += 1;
    let claimed = 1;
    while (claimed < tilesPerPlayer && cursor < land.length) {
      if (ownership.claim(land[cursor], playerId, map).ok) claimed += 1;
      cursor += 1;
    }
  }
  const ledger = createLedger(gold);
  const treasury = createTreasury();
  const buildings = createBuildings();
  const state = { map, ownership, ledger, treasury, buildings };
  const tilesOf = (playerId) => ownership.ownedTiles(playerId).map((tile) => tileAt(map, tile.q, tile.r));
  return { map, ownership, ledger, treasury, buildings, state, tilesOf };
}

test('A1: a build costs the record price and the four refusals change no byte', () => {
  const world = fixture({ tilesPerPlayer: 12, gold: { p1: 1000, p2: 100 } });
  const [tileA, tileB, tileC] = world.tilesOf('p1');
  const playerId = 'p1';

  // The byte form carries the buildings, in D-004's form, order and position - asserted before any
  // refusal, so the byte-identity check below cannot pass against a serialiser that writes none.
  const first = world.buildings.build({ ...world.state, playerId, tile: tileA, type: 'city' });
  assert.equal(first.ok, true, first.reason);
  assert.equal(first.cost, costOf('city', 1));
  assert.equal(world.ledger.balanceOf(playerId), 1000 - first.cost);
  assert.deepEqual(world.buildings.buildingAt(tileA), { playerId, type: 'city', level: 1 });

  const lines = serializeState(world.state).split('\n');
  const buildingLines = lines.filter((line) => line.startsWith('building:'));
  assert.equal(buildingLines.length, 1, 'exactly one building must be in the byte form');
  assert.match(buildingLines[0], /^building:[^:]+:-?\d+,-?\d+:[a-z-]+:\d+$/, `D-004's form: ${buildingLines[0]}`);
  assert.equal(buildingLines[0], `building:${playerId}:${tileA.q},${tileA.r}:city:1`);
  const lastResource = lines.findLastIndex((line) => line.startsWith('resource:'));
  const lastBuilding = lines.findLastIndex((line) => line.startsWith('building:'));
  const firstStart = lines.findIndex((line) => line.startsWith('start:'));
  assert.ok(lastResource < lines.indexOf(buildingLines[0]), 'building lines must follow the resource lines');
  assert.ok(lastBuilding < firstStart, 'building lines must come before the start-tile lines');

  // Order: two players' buildings, sorted by player and then by tile in map order.
  const [p2Tile] = world.tilesOf('p2');
  assert.equal(world.buildings.build({ ...world.state, playerId: 'p2', tile: p2Tile, type: 'warehouse' }).ok, true);
  const ordered = serializeState(world.state).split('\n').filter((line) => line.startsWith('building:'));
  assert.deepEqual(
    ordered.map((line) => line.split(':')[1]),
    ['p1', 'p2'],
    'building lines are not sorted by player',
  );

  const before = serializeState(world.state);

  // 1. a tile the nation does not own
  const [p2Owned] = world.tilesOf('p2');
  const notOwned = world.buildings.build({ ...world.state, playerId, tile: p2Owned, type: 'city' });
  assert.equal(notOwned.ok, false, 'building on an unowned tile must be refused');
  assert.match(notOwned.reason, /does not own|belongs to/);
  assert.equal(serializeState(world.state), before, 'a refused build on an unowned tile changed the bytes');

  // 2. a tile that already carries a building
  const occupied = world.buildings.build({ ...world.state, playerId, tile: tileA, type: 'factory' });
  assert.equal(occupied.ok, false, 'building on an occupied tile must be refused');
  assert.match(occupied.reason, /already carries a city at level 1/);
  assert.equal(serializeState(world.state), before, 'a refused build on an occupied tile changed the bytes');

  // 3. a level above five
  const tooHigh = world.buildings.build({ ...world.state, playerId, tile: tileC, type: 'city', level: 6 });
  assert.equal(tooHigh.ok, false, 'a level above five must be refused');
  assert.match(tooHigh.reason, /1 to 5/);
  assert.equal(serializeState(world.state), before, 'a refused level changed the bytes');

  // 4. a cost it cannot pay
  const poor = fixture({ tilesPerPlayer: 12, gold: { p1: 10, p2: 100 } });
  const [poorTile] = poor.tilesOf('p1');
  const poorBefore = serializeState(poor.state);
  const cannotPay = poor.buildings.build({ ...poor.state, playerId: 'p1', tile: poorTile, type: 'airport', level: 5 });
  assert.equal(cannotPay.ok, false, 'a build the nation cannot pay for must be refused');
  assert.match(cannotPay.reason, /cannot pay/);
  assert.equal(serializeState(poor.state), poorBefore, 'a refused build the nation cannot pay for changed the bytes');
  assert.equal(poor.buildings.buildingAt(poorTile), null);

  // And an upgrade on a tile with no building is refused rather than creating one (A2's third clause).
  const empty = world.buildings.upgrade({ ...world.state, playerId, tile: tileB });
  assert.equal(empty.ok, false);
  assert.match(empty.reason, /no building to upgrade/);
  assert.equal(serializeState(world.state), before, 'a refused upgrade changed the bytes');
  assert.equal(world.buildings.buildingAt(tileB), null);
});

test('A2: each level costs more, level five is the last, and upgrading nothing is refused', () => {
  for (const type of BUILDING_TYPES) {
    const ladder = ladderOf(type);
    assert.equal(ladder.length, MAX_LEVEL);
    for (let index = 1; index < ladder.length; index += 1) {
      assert.ok(ladder[index] > ladder[index - 1], `${type}'s level ${index + 1} does not cost more than level ${index}`);
    }
    assert.equal(ladder[0], BASE_COST[type], `${type}'s level 1 is not its base cost`);
    // The closed form, walked independently of the module's own helper.
    for (let level = 1; level <= MAX_LEVEL; level += 1) {
      assert.equal(
        costOf(type, level),
        Math.ceil((BASE_COST[type] * 3 ** (level - 1)) / 2 ** (level - 1)),
        `${type} at level ${level} is not D-002's closed form`,
      );
    }
  }
  assert.deepEqual(ladderOf('city'), [30, 45, 68, 102, 152], "the record's cheapest ladder");
  assert.deepEqual(ladderOf('airport'), [60, 90, 135, 203, 304], "the record's dearest ladder");

  const world = fixture({ tilesPerPlayer: 12, gold: { p1: 5000, p2: 100 } });
  const [tile] = world.tilesOf('p1');
  const playerId = 'p1';
  // Up to level 5 by upgrading, paying the difference between two levels each time.
  assert.equal(world.buildings.build({ ...world.state, playerId, tile, type: 'city' }).ok, true);
  let balance = world.ledger.balanceOf(playerId);
  for (let level = 2; level <= MAX_LEVEL; level += 1) {
    const step = world.buildings.upgrade({ ...world.state, playerId, tile });
    assert.equal(step.ok, true, step.reason);
    assert.equal(step.cost, costOf('city', level) - costOf('city', level - 1), 'an upgrade is not the difference of two levels');
    assert.equal(world.ledger.balanceOf(playerId), balance - step.cost);
    balance = world.ledger.balanceOf(playerId);
    assert.equal(world.buildings.buildingAt(tile).level, level);
  }
  // Level 5 is the last: a sixth is refused, not clamped, and nothing is charged.
  const before = serializeState(world.state);
  const sixth = world.buildings.upgrade({ ...world.state, playerId, tile });
  assert.equal(sixth.ok, false);
  assert.match(sixth.reason, /already at level 5/);
  assert.equal(serializeState(world.state), before, 'a refused sixth level changed the bytes');
  assert.equal(world.buildings.buildingAt(tile).level, 5);
  // The whole ladder cost the level-5 price, which is what D-002 says a level-5 building costs.
  assert.equal(5000 - world.ledger.balanceOf(playerId), costOf('city', 5));
});

test('A3: the economy moves by the record amount and the tiles own yield does not', () => {
  const world = fixture({ tilesPerPlayer: 60, gold: { p1: 100_000, p2: 100 } });
  const tiles = world.tilesOf('p1');
  const playerId = 'p1';
  const tileHalf = nationYield({ map: world.map, ownership: world.ownership, playerId, taxLevel: 'medium' });
  assert.equal(tileHalf.ok, true);

  let placed = 0;
  for (const type of BUILDING_TYPES) {
    for (let level = 1; level <= MAX_LEVEL; level += 1) {
      const tile = tiles[placed];
      const yieldBefore = nationYield({ ...world.state, playerId, taxLevel: 'medium' }).yield;
      const upkeepBefore = nationUpkeep({ ...world.state, playerId }).upkeep;
      const built = world.buildings.build({ ...world.state, playerId, tile, type, level });
      assert.equal(built.ok, true, built.reason);
      const yieldAfter = nationYield({ ...world.state, playerId, taxLevel: 'medium' }).yield;
      const upkeepAfter = nationUpkeep({ ...world.state, playerId }).upkeep;
      placed += 1;

      const row = BUILDING_TABLE[type];
      for (const resource of Object.keys(yieldBefore)) {
        const expected = resource === row.produces ? row.rate * level : 0;
        assert.equal(
          yieldAfter[resource] - yieldBefore[resource],
          expected,
          `${type} at level ${level} moved ${resource} by the wrong amount`,
        );
      }
      assert.equal(
        upkeepAfter.gold - upkeepBefore.gold,
        row.upkeep * level,
        `${type} at level ${level} did not add its stated upkeep`,
      );
      assert.equal(upkeepAfter.food, upkeepBefore.food, 'a building moved the food upkeep');
    }
  }
  assert.equal(placed, BUILDING_TYPES.length * MAX_LEVEL);

  // The tiles' own contribution did not move: the same state with no buildings is the same numbers.
  const tileHalfAfter = nationYield({ map: world.map, ownership: world.ownership, playerId, taxLevel: 'medium' });
  assert.deepEqual(tileHalfAfter.yield, tileHalf.yield, "a building changed the tiles' own yield");

  // The six that wait produce exactly zero, asserted rather than skipped.
  const waiting = BUILDING_TYPES.filter((type) => BUILDING_TABLE[type].produces === null);
  assert.equal(waiting.length, 6);
  for (const type of waiting) {
    assert.equal(BUILDING_TABLE[type].rate, 0, `${type} has a rate but no resource to produce`);
    assert.ok(BUILDING_TABLE[type].waits, `${type} produces nothing and does not say what it waits for`);
  }
});

test('A4: every building adds upkeep and an unpaid upkeep idles the buildings', () => {
  // Every type at every level adds its stated upkeep, and the total is the sum over buildings.
  const world = fixture({ tilesPerPlayer: 60, gold: { p1: 100_000, p2: 100 } });
  const tiles = world.tilesOf('p1');
  const playerId = 'p1';
  const bare = nationUpkeep({ ...world.state, playerId }).upkeep.gold;
  let expected = bare;
  let placed = 0;
  for (const type of BUILDING_TYPES) {
    for (let level = 1; level <= MAX_LEVEL; level += 1) {
      assert.equal(world.buildings.build({ ...world.state, playerId, tile: tiles[placed], type, level }).ok, true);
      placed += 1;
      expected += BUILDING_TABLE[type].upkeep * level;
      assert.equal(nationUpkeep({ ...world.state, playerId }).upkeep.gold, expected, 'the upkeep total is not the sum over buildings');
    }
  }

  // A nation that cannot pay its full upkeep: pays nothing, its buildings idle, no stock below zero,
  // and the refusal names the shortfall. The food upkeep is still charged - it is the population's.
  const upkeep = nationUpkeep({ ...world.state, playerId }).upkeep.gold;
  assert.ok(upkeep > 0);
  world.ledger.debit(playerId, world.ledger.balanceOf(playerId) - (upkeep - 1));
  const stocksBefore = stocksOf({ ...world.state, playerId });
  const tilesOnly = nationYield({ map: world.map, ownership: world.ownership, playerId, taxLevel: 'medium' }).yield;
  const settled = stepEconomy({ ...world.state, playerId, taxLevel: 'medium' });

  assert.equal(settled.ok, false, 'a nation short of its upkeep must be refused');
  assert.equal(settled.idle, true);
  assert.equal(settled.short, 1);
  assert.match(settled.reason, /cannot pay/);
  assert.deepEqual(settled.yield, tilesOnly, 'the buildings must not produce when the upkeep is unpaid');
  assert.equal(settled.upkeep.gold, upkeep);
  assert.equal(world.ledger.balanceOf(playerId), upkeep - 1, 'an unpaid upkeep must charge nothing');
  for (const [resource, amount] of Object.entries(stocksOf({ ...world.state, playerId }))) {
    assert.ok(Number.isInteger(amount) && amount >= 0, `${resource} went to ${amount}`);
  }
  assert.equal(stocksBefore.gold, world.ledger.balanceOf(playerId));

  // And when the upkeep is affordable it is paid in full and the buildings do produce.
  world.ledger.credit(playerId, 1000);
  const paid = stepEconomy({ ...world.state, playerId, taxLevel: 'medium' });
  assert.equal(paid.ok, true, paid.reason);
  assert.equal(paid.idle, false);
  assert.equal(paid.upkeep.gold, upkeep);
  assert.ok(paid.yield.gold > tilesOnly.gold, 'the buildings produced nothing while their upkeep was paid');
});
