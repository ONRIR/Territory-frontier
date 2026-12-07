/**
 * T-010 - supply. One test per acceptance criterion, named for it, plus O-1's level reach.
 *
 * The fixtures are synthetic strips rather than generated maps: the floor's onset is 23 steps
 * away and the default map is 24 wide by 18 tall, so a generated map carries that distance on
 * one axis only and the pin would depend on which terrain the generator drew (R-0-plan note 1).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { key, toAxial } from '../../src/core/hex.mjs';
import { generateMap } from '../../src/core/map.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createBuildings } from '../../src/core/buildings.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { createTreasury } from '../../src/core/economy.mjs';
import * as supplyModule from '../../src/core/supply.mjs';

const { supplyAt } = supplyModule;

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** A flat all-plains map of the given offset size, so distance is the only variable. */
function strip(width, height = 1) {
  const tiles = new Map();
  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const { q, r } = toAxial({ col, row });
      tiles.set(key(q, r), { q, r, terrain: 'plains', population: 8, resource: 2 });
    }
  }
  return { width, height, seed: 0, tiles };
}

/** The tile at an offset column on row 0. */
function atColumn(map, col) {
  return toAxial({ col, row: 0 });
}

/** A nation that owns the columns in `columns`, on a map. */
function nationOn(map, columns) {
  const ownership = createOwnership();
  for (const col of columns) ownership.claim(atColumn(map, col), 'p1', map);
  return ownership;
}

/** A nation with 5000 gold in hand, an empty treasury and an empty building store. */
function world(map, columns) {
  return {
    map,
    ownership: nationOn(map, columns),
    buildings: createBuildings(),
    ledger: createLedger({ p1: 5000 }),
    treasury: createTreasury({ p1: {} }),
  };
}

/** Place a source through T-009's own build, so the fixture is a real building and not a stub. */
function place(w, tile, level = 1, type = 'warehouse') {
  return w.buildings.build({
    map: w.map, ownership: w.ownership, ledger: w.ledger, treasury: w.treasury,
    playerId: 'p1', tile, type, level,
  });
}

/** The supply of a tile in this world. */
function supplyOf(w, tile) {
  return supplyAt({ map: w.map, ownership: w.ownership, buildings: w.buildings, playerId: 'p1', tile });
}

test('A1: the value is deterministic, in range, and an unowned tile has none', () => {
  const map = generateMap({ width: 24, height: 18, seed: 7 });
  const ownership = createOwnership();
  const buildings = createBuildings();
  const ledger = createLedger({ p1: 5000 });
  const treasury = createTreasury({ p1: {} });

  // A connected blob grown outwards from the start tile: a real territory, not a strip.
  const start = { q: 6, r: 6 };
  assert.equal(ownership.claim(start, 'p1', map).ok, true);
  const steps = [{ q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 }, { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 }];
  const claimed = [start];
  for (let i = 0; i < claimed.length && claimed.length < 60; i += 1) {
    for (const s of steps) {
      if (claimed.length >= 60) break;
      const t = { q: claimed[i].q + s.q, r: claimed[i].r + s.r };
      if (ownership.claim(t, 'p1', map).ok) claimed.push(t);
    }
  }
  assert.ok(claimed.length >= 20, `the fixture claimed ${claimed.length} tiles`);

  assert.equal(buildings.build({
    map, ownership, ledger, treasury, playerId: 'p1', tile: claimed[0], type: 'warehouse',
  }).ok, true);

  const values = new Set();
  let above = 0;
  for (const tile of claimed) {
    const first = supplyAt({ map, ownership, buildings, playerId: 'p1', tile });
    const second = supplyAt({ map, ownership, buildings, playerId: 'p1', tile });
    assert.deepEqual(first, second, 'the same state gives the same value');
    assert.equal(first.ok, true);
    assert.equal(Number.isInteger(first.supply), true, 'the value is an integer');
    assert.ok(first.supply >= 10 && first.supply <= 100, `${key(tile.q, tile.r)} is ${first.supply}`);
    if (first.supply > 10) above += 1;
    values.add(first.supply);
  }
  assert.ok(above > 0, 'some tile is above the floor');
  assert.ok(values.size > 3, `the value varies over the territory, saw ${[...values].join(',')}`);

  // A tile the nation does not own has no value: refused with a reason, never given a number.
  // The tile is taken from the map itself, so this is the ownership refusal and not the
  // off-the-map one.
  const unowned = [...map.tiles.values()].find((t) => ownership.ownerOf(t) === null);
  assert.ok(unowned, 'the fixture leaves tiles unowned');
  assert.equal(ownership.ownerOf(unowned), null);
  const refused = supplyAt({ map, ownership, buildings, playerId: 'p1', tile: unowned });
  assert.equal(refused.ok, false);
  assert.equal(typeof refused.reason, 'string');
  assert.equal('supply' in refused, false, 'a refusal carries no number');

  // A tile that is not on the map, and a missing store, are refusals too.
  assert.equal(supplyAt({ map, ownership, buildings, playerId: 'p1', tile: { q: 99, r: 99 } }).ok, false);
  assert.equal(supplyAt({ map, ownership, buildings: null, playerId: 'p1', tile: start }).ok, false);
});

test('A2: a source is full, distance costs four a step, and isolation is the floor', () => {
  const columns = [];
  for (let col = 0; col <= 26; col += 1) columns.push(col);
  const w = world(strip(30), columns);
  assert.equal(place(w, atColumn(w.map, 0)).ok, true);
  const value = (col) => {
    const got = supplyOf(w, atColumn(w.map, col));
    assert.equal(got.ok, true);
    return got.supply;
  };

  // A source's own tile is full; every step costs exactly four.
  assert.equal(value(0), 100, 'a tile carrying a source is full');
  assert.equal(value(1), 96);
  assert.equal(value(2), 92);
  assert.equal(value(10), 60);
  // The floor's onset, pinned on both sides: 22 steps is 12, 23 steps is the floor.
  assert.equal(value(22), 12, '22 steps is still above the floor');
  assert.equal(value(23), 10, '23 steps has reached the floor');
  assert.equal(value(26), 10);

  // A second source: the best of the two, not the nearest.
  assert.equal(place(w, atColumn(w.map, 20)).ok, true);
  assert.equal(value(20), 100);
  assert.equal(value(21), 96);
  assert.equal(value(19), 96, 'the tile between two sources takes the better one');

  // Isolation: a nation holding two blocks with a gap between them. The far block is four steps
  // from the source in a straight line and unreachable through owned land, so it is the floor -
  // a crow-flies distance would answer 84.
  const split = world(strip(30), [0, 1, 2, 10, 11, 12, 13]);
  assert.equal(place(split, atColumn(split.map, 0)).ok, true);
  assert.equal(supplyOf(split, atColumn(split.map, 12)).supply, 10, 'an owned tile no source reaches through owned land is the floor');
  assert.equal(supplyOf(split, atColumn(split.map, 2)).supply, 92, 'the connected block keeps its value');

  // A building that is not one of the three sources supplies nothing: a city on an owned tile
  // leaves the nation at the floor, so the source list is load-bearing rather than decorative.
  const cityWorld = world(strip(10), [0, 1, 2]);
  assert.equal(place(cityWorld, atColumn(cityWorld.map, 0), 1, 'city').ok, true);
  assert.equal(supplyOf(cityWorld, atColumn(cityWorld.map, 0)).supply, 10, 'a city is not a supply source');
  assert.equal(supplyOf(cityWorld, atColumn(cityWorld.map, 2)).supply, 10);

  // A source the nation does not own supplies nothing for it: p2's warehouse two steps from
  // p1's land is a source for p2 and invisible to p1, which stays at the floor next door. The
  // walk's ownership filter is what enforces it; the source list filters by ownership as well,
  // as a second guard, and deleting that second guard alone changes no answer.
  const abroad = strip(10);
  const splitOwners = createOwnership();
  for (const col of [0, 1, 2]) splitOwners.claim(atColumn(abroad, col), 'p1', abroad);
  for (const col of [4, 5, 6]) splitOwners.claim(atColumn(abroad, col), 'p2', abroad);
  const strangerLedger = createLedger({ p1: 5000, p2: 5000 });
  const strangerTreasury = createTreasury({ p1: {}, p2: {} });
  const strangers = createBuildings();
  assert.equal(strangers.build({
    map: abroad, ownership: splitOwners, ledger: strangerLedger, treasury: strangerTreasury,
    playerId: 'p2', tile: atColumn(abroad, 4), type: 'warehouse',
  }).ok, true, 'p2 builds on its own land');
  const nextDoor = supplyAt({ map: abroad, ownership: splitOwners, buildings: strangers, playerId: 'p1', tile: atColumn(abroad, 2) });
  assert.equal(nextDoor.ok, true);
  assert.equal(nextDoor.supply, 10, "p2's warehouse two steps away gives p1 nothing");
  const theirs = supplyAt({ map: abroad, ownership: splitOwners, buildings: strangers, playerId: 'p2', tile: atColumn(abroad, 5) });
  assert.equal(theirs.supply, 96, 'and it is a source for its own nation');

  // A nation with no source is at the floor everywhere, and the floor is not zero.
  const bare = world(strip(10), [0, 1, 2]);
  assert.equal(supplyOf(bare, atColumn(bare.map, 0)).supply, 10, 'no source means the floor, not zero');
  assert.ok(supplyOf(bare, atColumn(bare.map, 0)).supply > 0);
});

test('O-1: a source\'s level buys free steps of reach, and a level-1 source buys none', () => {
  const columns = [];
  for (let col = 0; col < 40; col += 1) columns.push(col);

  const ladder = (level) => {
    const w = world(strip(40), columns);
    assert.equal(place(w, atColumn(w.map, 0), level).ok, true);
    return (col) => supplyOf(w, atColumn(w.map, col)).supply;
  };
  const one = ladder(1);
  const three = ladder(3);
  const five = ladder(5);

  // Level 3 holds full value for its own tile and the two steps beyond it, then falls by four.
  assert.equal(three(0), 100);
  assert.equal(three(2), 100, 'a level-3 source holds full value for two steps');
  assert.equal(three(3), 96, 'the third step is where it starts to fall');
  assert.equal(three(4), 92);

  // Higher level, never worse, at every tile.
  for (let col = 0; col < 40; col += 1) {
    assert.ok(three(col) >= one(col), `level 3 is not worse than level 1 at ${col}`);
    assert.ok(five(col) >= three(col), `level 5 is not worse than level 3 at ${col}`);
  }

  // The reach moves out by exactly the free steps.
  assert.equal(one(22), 12);
  assert.equal(one(23), 10);
  assert.equal(three(24), 12, 'a level-3 source reaches 24 steps before the floor');
  assert.equal(three(25), 10);
  assert.equal(five(26), 12, 'a level-5 source reaches 26 steps before the floor');
  assert.equal(five(27), 10);
});

test('A3: one exported entry point and no second supply computation in src', () => {
  // Exactly one export, and it is the function T-012 calls. Read from the module itself, so a
  // second export added later fails here rather than passing against a hand-written list.
  assert.deepEqual(Object.keys(supplyModule), ['supplyAt']);

  // The scan's rule: a file that *defines* a supply function fails; a file that imports and holds
  // the value passes. Asserted on the detector itself so the rule is pinned, not implied.
  // A declaration whose initialiser calls supplyAt is a caller, not a computation: T-012 will
  // write `const supply = supplyAt({ ... })` and that must pass.
  const definesSupply = (source) => (
    /(?:^|\n)\s*(?:export\s+)?(?:async\s+)?function\s+\w*[Ss]upply\w*/.test(source)
    || /(?:^|\n)\s*(?:export\s+)?(?:const|let|var)\s+\w*[Ss]upply\w*\s*=(?![^\n]*\bsupplyAt\s*\()/.test(source)
  );
  assert.equal(definesSupply("import { supplyAt } from './supply.mjs';\nconst v = supplyAt({ tile });\nexport function power(v) { return v.supply; }"), false, 'an importer that holds the value passes');
  assert.equal(definesSupply("import { supplyAt } from './supply.mjs';\nconst supply = supplyAt({ map, ownership, buildings, playerId, tile });\nif (supply.supply < 50) retreat();"), false, 'a variable named supply holding the call passes');
  assert.equal(definesSupply('export function supplyAt(x) { return x; }'), true);
  assert.equal(definesSupply('export const supplyOf = (tile) => 100;'), true);
  assert.equal(definesSupply('function computeSupply(tile) { return 1; }'), true);
  assert.equal(definesSupply('  const supply = 100;'), true, 'a stored supply value is a computation too');
  assert.equal(definesSupply('const supply = 100 + 4;'), true);

  // And the tree: no file under src/ other than supply.mjs defines one.
  const files = readdirSync(join(ROOT, 'src'), { recursive: true })
    .filter((f) => typeof f === 'string' && f.endsWith('.mjs'))
    .map((f) => join('src', f))
    .filter((f) => !f.endsWith('core/supply.mjs'));
  assert.ok(files.length > 5, `the scan found ${files.length} files`);
  const offenders = files.filter((f) => definesSupply(readFileSync(join(ROOT, f), 'utf8')));
  assert.deepEqual(offenders, [], `these files compute supply themselves: ${offenders.join(', ')}`);

  // The entry point answers, and it is the one every other test uses.
  const w = world(strip(10), [0, 1, 2]);
  assert.equal(place(w, atColumn(w.map, 0)).ok, true);
  assert.deepEqual(supplyOf(w, atColumn(w.map, 1)), { ok: true, supply: 96 });
});
