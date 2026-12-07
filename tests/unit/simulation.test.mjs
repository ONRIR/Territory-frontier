/**
 * T-011 - the step engine (D-001, D-003, D-004, D-006, D-007).
 *
 * One test per acceptance criterion, named for it, plus the idle settlement (O-1), the second end-step
 * (O-3) and the owner's map-control predicate (D-007).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { key, neighborsOnGrid } from '../../src/core/hex.mjs';
import { tilesInOrder } from '../../src/core/map.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { nationYield, nationUpkeep, createTreasury, TREASURY_RESOURCES, RESOURCES } from '../../src/core/economy.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { createState, step, mapController } from '../../src/core/simulation.mjs';
import { createBuildings } from '../../src/core/buildings.mjs';
import { generateMap } from '../../src/core/map.mjs';
import { serializeState } from '../../src/core/serialize.mjs';
import { serializeLog, parseLog, replay } from '../../src/core/commandlog.mjs';

const SETUP = { width: 24, height: 18, seed: 7, players: ['p1', 'p2'], budget: 4000 };

/** The canonical bytes of a match state. */
function bytes(state) {
  return serializeState({
    map: state.map,
    ownership: state.ownership,
    ledger: state.ledger,
    treasury: state.treasury,
    buildings: state.buildings,
    tick: state.tick,
    units: state.units,
  });
}

/** The lines that differ between two byte forms, as [before, after] pairs by position. */
function changedLines(before, after) {
  const a = before.split('\n');
  const b = after.split('\n');
  assert.equal(a.length, b.length, 'the two forms have the same number of lines');
  const changed = [];
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) changed.push([a[i], b[i]]);
  return changed;
}

/** An unowned land tile next to a tile the nation owns. */
function neighbour(state, playerId) {
  for (const tile of tilesInOrder(state.map)) {
    if (state.ownership.ownerOf(tile) !== playerId) continue;
    for (const n of neighborsOnGrid(tile.q, tile.r, state.map.width, state.map.height)) {
      const target = state.map.tiles.get(key(n.q, n.r));
      if (target && target.terrain !== 'water' && state.ownership.ownerOf(target) === null) return { q: n.q, r: n.r };
    }
  }
  throw new Error(`no free neighbour for ${playerId}`);
}

/** A nation's own tile. */
function ownTile(state, playerId) {
  return tilesInOrder(state.map).find((tile) => state.ownership.ownerOf(tile) === playerId);
}

test('A1: one step advances the tick, the same seed and log give the same bytes, and the step mutates the state it is given', () => {
  const commands = [
    { type: 'expand', playerId: 'p1', tile: neighbour(createState(SETUP), 'p1') },
    { type: 'end-step', playerId: 'p1' },
  ];

  // The same seed and the same commands give byte-identical state.
  const first = createState(SETUP);
  const second = createState(SETUP);
  const one = step({ state: first, commands });
  const two = step({ state: second, commands });
  assert.equal(one.tick, 1, 'the tick advances by exactly one');
  assert.equal(two.tick, 1);
  assert.equal(bytes(first), bytes(second));

  // The mutation contract (D-001): the step returns the object it was given, and the same object
  // serialised before and after differs by exactly the tick line.
  const held = createState(SETUP);
  const before = bytes(held);
  const returned = step({ state: held, commands: [] });
  assert.equal(returned.state, held, 'step returns the very object it was given');
  const after = bytes(held);
  const changed = changedLines(before, after);
  assert.deepEqual(changed, [['tick:0', 'tick:1']], 'a step with no commands changes only the tick line');

  // A second step on that same object lands on tick 2.
  const again = step({ state: held, commands: [] });
  assert.equal(again.tick, 2);
  assert.equal(held.tick, 2);
});

test('A2: a refused command changes nothing and does not stop the one after it', () => {
  const state = createState(SETUP);
  const owned = ownTile(state, 'p1');
  const free = neighbour(state, 'p1');
  const before = bytes(state);

  const { outcomes } = step({
    state,
    commands: [
      { type: 'expand', playerId: 'p1', tile: { q: owned.q, r: owned.r } }, // refused: already owned
      { type: 'expand', playerId: 'p1', tile: free }, // applied
      { type: 'build', playerId: 'p1', tile: free, building: 'temple', level: 1 }, // malformed
    ],
  });

  assert.equal(outcomes.length, 3);
  assert.equal(outcomes[0].ok, false);
  assert.equal(typeof outcomes[0].reason, 'string');
  assert.equal(outcomes[1].ok, true, 'the command after a refusal is applied');
  assert.equal(outcomes[2].ok, false);
  assert.match(outcomes[2].reason, /^malformed: /, 'a broken command is distinguishable from a rule refusal');

  // The state differs from the start by exactly three lines: the tick, the claimed tile, the gold.
  const changed = changedLines(before, bytes(state));
  assert.equal(changed.length, 3, JSON.stringify(changed));
  assert.deepEqual(changed[0], ['tick:0', 'tick:1']);
  assert.match(changed[1][1], new RegExp(`^tile:${free.q},${free.r}:`));
  assert.match(changed[2][1], /^player:p1:/);
});

test('A2: an idle settlement is applied, not refused (O-1)', () => {
  const state = createState(SETUP);
  const tile = ownTile(state, 'p1');
  const built = state.buildings.build({
    map: state.map,
    ownership: state.ownership,
    ledger: state.ledger,
    treasury: state.treasury,
    playerId: 'p1',
    tile,
    type: 'city',
    level: 1,
  });
  assert.equal(built.ok, true);

  // Leave the nation short of its gold upkeep.
  const upkeep = nationUpkeep({ map: state.map, ownership: state.ownership, playerId: 'p1', buildings: state.buildings });
  assert.equal(upkeep.ok, true);
  state.ledger.debit('p1', state.ledger.balanceOf('p1') - (upkeep.upkeep.gold - 1));
  assert.ok(state.ledger.balanceOf('p1') < upkeep.upkeep.gold, 'the fixture is short of its upkeep');

  const tilesOnly = nationYield({ map: state.map, ownership: state.ownership, playerId: 'p1', taxLevel: 'medium' });
  assert.equal(tilesOnly.ok, true);
  const stocksBefore = Object.fromEntries(RESOURCES.filter((r) => r !== 'population').map((r) => [r, stock(state, r)]));

  const { outcomes } = step({ state, commands: [{ type: 'end-step', playerId: 'p1' }] });
  const outcome = outcomes[0];
  assert.equal(outcome.ok, true, 'an idle settlement took effect, so it is not a refusal');
  assert.equal(outcome.idle, true);
  assert.equal(typeof outcome.shortfall, 'number');
  assert.ok(outcome.shortfall > 0, `the shortfall is named: ${outcome.shortfall}`);
  assert.deepEqual(outcome.upkeep, upkeep.upkeep, 'the outcome carries the upkeep that explains the shortfall');

  // The stocks move by exactly the tiles-only income less the food upkeep: no building produced, and
  // no gold upkeep was charged.
  assert.equal(stock(state, 'gold'), stocksBefore.gold + tilesOnly.yield.gold);
  assert.equal(stock(state, 'food'), stocksBefore.food + tilesOnly.yield.food - upkeep.upkeep.food);
  for (const resource of TREASURY_RESOURCES) {
    if (resource === 'food') continue;
    assert.equal(stock(state, resource), stocksBefore[resource], `${resource} is untouched by an idle settlement`);
  }
  for (const resource of RESOURCES.filter((r) => r !== 'population')) {
    assert.ok(stock(state, resource) >= 0, `${resource} stays at or above zero`);
  }
});

test('A2: a settlement that cannot be applied is refused and writes nothing (D-003\'s third outcome)', () => {
  // Reachable with today's rates, in a desert: a desert tile yields no food and its population still
  // eats, so a nation with an empty treasury cannot feed itself. Its gold is under its upkeep, so the
  // settlement goes idle, and the idle income's food debit would go below zero - `applyIncome` refuses
  // it and nothing is written.
  const map = generateMap({ width: 24, height: 18, seed: 7 });
  const desert = tilesInOrder(map).find((tile) => tile.terrain === 'desert' && tile.population > 0);
  assert.ok(desert, 'the fixture map has an inhabited desert');

  const ownership = createOwnership();
  assert.equal(ownership.setStart('p1', desert, map).ok, true);
  assert.equal(ownership.claim(desert, 'p1', map).ok, true);
  const state = {
    map,
    ownership,
    ledger: createLedger({ p1: 0 }),
    treasury: createTreasury({ p1: {} }),
    buildings: createBuildings(),
    units: [],
    taxLevels: { p1: 'medium' },
    tick: 0,
  };

  const tilesOnly = nationYield({ map, ownership, playerId: 'p1', taxLevel: 'medium' });
  const upkeep = nationUpkeep({ map, ownership, playerId: 'p1' });
  assert.equal(tilesOnly.yield.food, 0, 'a desert yields no food');
  assert.ok(upkeep.upkeep.food > 0, 'and its people still eat');
  assert.ok(state.ledger.balanceOf('p1') < upkeep.upkeep.gold, 'the nation is short of its gold upkeep too');

  const before = bytes(state);
  const { outcomes } = step({ state, commands: [{ type: 'end-step', playerId: 'p1' }] });
  assert.equal(outcomes[0].ok, false, 'nothing was written, so the settlement is refused');
  assert.match(outcomes[0].reason, /cannot pay/);
  assert.deepEqual(changedLines(before, bytes(state)), [['tick:0', 'tick:1']], 'only the tick moved');
});

test('O-3: a second end-step in one step is refused and settles nothing', () => {
  const state = createState(SETUP);
  const { outcomes } = step({
    state,
    commands: [{ type: 'end-step', playerId: 'p1' }, { type: 'end-step', playerId: 'p1' }],
  });
  assert.equal(outcomes[0].ok, true);
  assert.equal(outcomes[1].ok, false);
  assert.match(outcomes[1].reason, /already settled/);

  const single = createState(SETUP);
  step({ state: single, commands: [{ type: 'end-step', playerId: 'p1' }] });
  assert.equal(bytes(state), bytes(single), 'the second end-step changed nothing');
});

test('A3: a log replays to the same bytes and round-trips through its own text', () => {
  const state = createState(SETUP);
  const free1 = neighbour(state, 'p1');
  const free2 = neighbour(state, 'p2');
  const log = [
    { tick: 1, commands: [{ type: 'expand', playerId: 'p1', tile: free1 }, { type: 'end-step', playerId: 'p1' }] },
    { tick: 2, commands: [{ type: 'expand', playerId: 'p2', tile: free2 }, { type: 'end-step', playerId: 'p2' }] },
    { tick: 3, commands: [{ type: 'end-step', playerId: 'p1' }, { type: 'end-step', playerId: 'p2' }] },
  ];
  for (const entry of log) step({ state, commands: entry.commands });
  const firstRun = bytes(state);
  assert.equal(state.tick, 3);

  // The text form round-trips exactly, and a gapped log is refused by the writer as well as the
  // reader, so the two never disagree about what a log is (R-1 note 1).
  const text = serializeLog(log);
  assert.deepEqual(parseLog(text), log);
  assert.throws(() => serializeLog([{ tick: 1, commands: [] }, { tick: 3, commands: [] }]), /consecutive/);

  // Replaying from the seed through the parsed log reproduces the same bytes.
  const replayed = replay({ setup: SETUP, log: parseLog(text) });
  assert.equal(replayed.ok, true);
  assert.equal(bytes(replayed.state), firstRun);

  // Settlement order is the log's, and no rule reads another nation's stocks: the same two
  // settlements in the opposite order give the same bytes.
  const forwards = createState(SETUP);
  step({ state: forwards, commands: [{ type: 'end-step', playerId: 'p1' }, { type: 'end-step', playerId: 'p2' }] });
  const backwards = createState(SETUP);
  step({ state: backwards, commands: [{ type: 'end-step', playerId: 'p2' }, { type: 'end-step', playerId: 'p1' }] });
  assert.equal(bytes(forwards), bytes(backwards));

  // A log applied out of order is refused rather than replayed onto the wrong step.
  const outOfOrder = replay({ setup: SETUP, log: [{ tick: 2, commands: [] }] });
  assert.equal(outOfOrder.ok, false);
  assert.match(outOfOrder.reason, /does not follow tick 0/);
});

test('A4: the byte form carries the tick, the buildings, the stocks and the units', () => {
  const state = createState(SETUP);
  const base = bytes(state);

  // Only the tick differs.
  const ticked = serializeState({ ...state, tick: state.tick + 1 });
  assert.notEqual(ticked, base);
  assert.deepEqual(changedLines(base, ticked), [['tick:0', 'tick:1']]);

  // Only a building differs.
  const tile = ownTile(state, 'p1');
  const withBuilding = createState(SETUP);
  withBuilding.buildings.build({
    map: withBuilding.map,
    ownership: withBuilding.ownership,
    ledger: withBuilding.ledger,
    treasury: withBuilding.treasury,
    playerId: 'p1',
    tile: ownTile(withBuilding, 'p1'),
    type: 'warehouse',
    level: 1,
  });
  assert.notEqual(bytes(withBuilding), base);
  assert.ok(bytes(withBuilding).split('\n').some((line) => line.startsWith('building:p1:')), 'the building line is there');

  // Only a stock differs.
  const stocked = createState(SETUP);
  stocked.treasury.credit('p1', 'iron', 5);
  assert.notEqual(bytes(stocked), base);
  assert.ok(bytes(stocked).split('\n').includes(`resource:p1:iron:5`));

  // Only a unit differs.
  const withUnit = serializeState({ ...state, units: [{ playerId: 'p1', q: tile.q, r: tile.r, type: 'infantry', count: 3 }] });
  assert.notEqual(withUnit, base);
  // Rewritten for T-012's O-6: the unit line carries the points and the level the points earn.
  assert.ok(withUnit.split('\n').includes(`unit:p1:${tile.q},${tile.r}:infantry:3:0:1`));

  // Two identical states are byte-identical.
  assert.equal(bytes(createState(SETUP)), base);

  // A duplicate unit key is refused rather than written twice, and a bad record is refused.
  const twice = [{ playerId: 'p1', q: 1, r: 2, type: 'infantry', count: 1 }, { playerId: 'p1', q: 1, r: 2, type: 'infantry', count: 4 }];
  assert.throws(() => serializeState({ ...state, units: twice }), /one stack per tile and type/);
  assert.throws(() => serializeState({ ...state, units: [{ playerId: 'p1', q: 1, r: 2, type: 'infantry', count: 0 }] }), /positive integer count/);

  // A caller that passes neither gets the earlier form: no tick line, no unit lines.
  const plain = serializeState({ map: state.map, ownership: state.ownership, ledger: state.ledger, treasury: state.treasury, buildings: state.buildings });
  assert.equal(plain.split('\n').some((line) => line.startsWith('tick:')), false);
  assert.equal(plain.split('\n').some((line) => line.startsWith('unit:')), false);
  assert.match(plain.split('\n')[0], /^map:24x18:7$/);
  assert.equal(base.split('\n')[0], 'tick:0', 'with a tick given, it is the first line');
});

test('mapController: the owner\'s win condition, with one nation, two nations and unowned land (D-007)', () => {
  // Two nations, both holding tiles: nobody controls the map.
  const two = createState(SETUP);
  assert.equal(mapController({ map: two.map, ownership: two.ownership }), null);

  // One nation, with plenty of unowned land left: it owns every tile that has an owner.
  const one = createState({ ...SETUP, players: ['p1'] });
  assert.ok(tilesInOrder(one.map).some((tile) => one.ownership.ownerOf(tile) === null), 'unowned land is left');
  assert.equal(mapController({ map: one.map, ownership: one.ownership }), 'p1');

  // Nothing owned at all: no nation controls anything.
  const empty = createOwnership();
  assert.equal(mapController({ map: one.map, ownership: empty }), null);

  // A conquest that leaves one nation holding everything owned answers with it.
  const won = createState(SETUP);
  for (const tile of tilesInOrder(won.map)) {
    if (won.ownership.ownerOf(tile) === 'p2') {
      won.ownership.transfer(tile, 'p2', 'p1');
    }
  }
  assert.equal(mapController({ map: won.map, ownership: won.ownership }), 'p1');
});

/** One resource's stock, from whichever store owns it. */
function stock(state, resource) {
  if (resource === 'gold') return state.ledger.balanceOf('p1');
  return state.treasury.balanceOf('p1', resource);
}

test('O-9: every outcome\'s type is the type of its command, and a recruit names its unit apart from it', () => {
  const state = createState(SETUP);
  const ring = (tile) => neighborsOnGrid(tile.q, tile.r, state.map.width, state.map.height)
    .map((n) => state.map.tiles.get(key(n.q, n.r)))
    .filter((t) => t && t.terrain !== 'water');
  const from = ownTile(state, 'p1');
  const next = ring(from).find((tile) => state.ownership.ownerOf(tile) === null);
  state.ownership.claim(next, 'p1', state.map);
  const third = ring(next).find((tile) => state.ownership.ownerOf(tile) === null && key(tile.q, tile.r) !== key(from.q, from.r));
  state.ownership.claim(third, 'p2', state.map);
  state.units.push({ playerId: 'p2', q: third.q, r: third.r, type: 'infantry', count: 1, points: 0 });

  const at = (tile) => ({ q: tile.q, r: tile.r });
  const commands = [
    { type: 'recruit', playerId: 'p1', tile: at(from), unit: 'infantry', count: 1 },
    { type: 'move', playerId: 'p1', from: at(from), to: at(next), unit: 'infantry', count: 1 },
    { type: 'move', playerId: 'p1', from: at(next), to: at(third), unit: 'infantry', count: 1 },
    { type: 'recruit', playerId: 'p1' }, // malformed: no tile, no unit, no count
  ];
  const { outcomes } = step({ state, commands });

  assert.equal(outcomes.length, commands.length);
  outcomes.forEach((outcome, index) => {
    assert.equal(outcome.type, commands[index].type, `outcome ${index} reports the type of the command at its index`);
    assert.equal(outcome.index, index);
  });

  // The rules' own returns are spread in, and they name the unit rather than reusing `type`.
  assert.equal(outcomes[0].ok, true);
  assert.equal(outcomes[0].unit, 'infantry', 'a recruit says which unit it raised');
  assert.equal(outcomes[1].ok, true);
  assert.equal(outcomes[1].joined, true);
  assert.equal(outcomes[1].unit, 'infantry', 'a join says which unit joined');
  assert.equal(outcomes[2].ok, true);
  assert.equal(outcomes[2].attacked, true);
  assert.equal(outcomes[3].ok, false, 'a malformed command is refused');
  assert.equal(outcomes[3].type, 'recruit', 'a refusal reports its command type too');
});
