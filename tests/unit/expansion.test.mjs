import test from 'node:test';
import assert from 'node:assert/strict';
import { key } from '../../src/core/hex.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { canExpand, expansionCost, expand } from '../../src/core/expansion.mjs';
import { serializeState } from '../../src/core/serialize.mjs';

/** A hand-built map, so a test can put exactly the terrain it needs where it needs it. */
function mapOf(specs) {
  const tiles = new Map();
  for (const s of specs) {
    const tile = {
      q: s.q, r: s.r, terrain: s.terrain || 'plains', population: s.population ?? 5, resource: s.resource ?? 0,
    };
    tiles.set(key(tile.q, tile.r), tile);
  }
  return {
    width: 20, height: 20, seed: 0, tiles, totals: { population: 0, resource: 0, byTerrain: {} },
  };
}

/** A line of plains tiles from 0,0 outwards, resource 0 unless stated. */
function line(length, resource = 0) {
  return Array.from({ length }, (_, i) => ({ q: i, r: 0, resource }));
}

test('a non-adjacent tile is refused with a reason', () => {
  const map = mapOf(line(6));
  const ownership = createOwnership();
  const ledger = createLedger({ p1: 1000 });
  ownership.claim({ q: 0, r: 0 }, 'p1');

  const verdict = canExpand({ map, ownership, ledger, playerId: 'p1', tile: { q: 4, r: 0 } });
  assert.equal(verdict.ok, false);
  assert.match(verdict.reason, /not adjacent/);
});

test('a player with no tiles may expand only onto its start tile', () => {
  const map = mapOf(line(4));
  const ownership = createOwnership();
  const ledger = createLedger({ p1: 1000 });
  ownership.setStart('p1', { q: 2, r: 0 }, map);

  assert.equal(canExpand({ map, ownership, ledger, playerId: 'p1', tile: { q: 2, r: 0 } }).ok, true);
  const other = canExpand({ map, ownership, ledger, playerId: 'p1', tile: { q: 3, r: 0 } });
  assert.equal(other.ok, false);
  assert.match(other.reason, /start tile/);
});

test('a player with no start tile can never expand', () => {
  const map = mapOf(line(3));
  const ownership = createOwnership();
  const ledger = createLedger({ p9: 1000 });
  const verdict = canExpand({ map, ownership, ledger, playerId: 'p9', tile: { q: 0, r: 0 } });
  assert.equal(verdict.ok, false);
  assert.match(verdict.reason, /no start tile/);
  assert.equal(expand({ map, ownership, ledger, playerId: 'p9', tile: { q: 0, r: 0 } }).ok, false);
  assert.equal(ownership.totalOwned(), 0);
});

test('water is refused for land expansion', () => {
  const map = mapOf([{ q: 0, r: 0 }, { q: 1, r: 0, terrain: 'water' }]);
  const ownership = createOwnership();
  const ledger = createLedger({ p1: 1000 });
  ownership.claim({ q: 0, r: 0 }, 'p1');
  const verdict = canExpand({ map, ownership, ledger, playerId: 'p1', tile: { q: 1, r: 0 } });
  assert.equal(verdict.ok, false);
  assert.match(verdict.reason, /water/);
});

test('the first tile costs a positive integer', () => {
  const map = mapOf(line(3));
  const ownership = createOwnership();
  const ledger = createLedger({ p1: 100 });
  ownership.setStart('p1', { q: 0, r: 0 }, map);

  const cost = expansionCost({ map, ownership, playerId: 'p1', tile: { q: 0, r: 0 } });
  assert.ok(Number.isInteger(cost), `the first tile cost ${cost}, which is not an integer`);
  assert.ok(cost >= 1, `the first tile cost ${cost}, which is not positive`);

  const result = expand({ map, ownership, ledger, playerId: 'p1', tile: { q: 0, r: 0 } });
  assert.equal(result.ok, true);
  assert.equal(result.cost, cost);
  assert.equal(ledger.balanceOf('p1'), 100 - cost, 'the balance did not fall by exactly the quoted cost');
  assert.equal(ownership.ownerOf({ q: 0, r: 0 }), 'p1');
});

test('cost grows with distance', () => {
  const map = mapOf(line(8));
  const ownership = createOwnership();
  ownership.claim({ q: 0, r: 0 }, 'p1');

  // The clamp is deliberate: distance 0 and distance 1 cost the same (D-003, O-9).
  const first = expansionCost({ map, ownership, playerId: 'p1', tile: { q: 0, r: 0 } });
  const adjacent = expansionCost({ map, ownership, playerId: 'p1', tile: { q: 1, r: 0 } });
  assert.equal(first, adjacent, 'the clamp should make a first tile and an adjacent tile cost the same');

  // Growth is asserted only for distance >= 1, which is what the clamp allows.
  let previous = adjacent;
  for (const q of [2, 3, 4, 5, 6]) {
    const cost = expansionCost({ map, ownership, playerId: 'p1', tile: { q, r: 0 } });
    assert.ok(cost > previous, `cost at distance ${q} is ${cost}, not greater than ${previous}`);
    previous = cost;
  }
});

test('cost grows with terrain difficulty', () => {
  const map = mapOf([
    { q: 0, r: 0 },
    { q: 1, r: 0, terrain: 'plains' },
    { q: -1, r: 0, terrain: 'mountains' },
    { q: 0, r: 1, terrain: 'forest' },
  ]);
  const ownership = createOwnership();
  ownership.claim({ q: 0, r: 0 }, 'p1');

  const plains = expansionCost({ map, ownership, playerId: 'p1', tile: { q: 1, r: 0 } });
  const forest = expansionCost({ map, ownership, playerId: 'p1', tile: { q: 0, r: 1 } });
  const mountains = expansionCost({ map, ownership, playerId: 'p1', tile: { q: -1, r: 0 } });
  assert.ok(forest > plains, `forest ${forest} should cost more than plains ${plains}`);
  assert.ok(mountains > forest, `mountains ${mountains} should cost more than forest ${forest}`);
});

test('a richer tile costs more at the same distance and terrain', () => {
  const map = mapOf([
    { q: 0, r: 0 },
    { q: 1, r: 0, terrain: 'plains', resource: 0 },
    { q: -1, r: 0, terrain: 'plains', resource: 12 },
  ]);
  const ownership = createOwnership();
  ownership.claim({ q: 0, r: 0 }, 'p1');

  const poor = expansionCost({ map, ownership, playerId: 'p1', tile: { q: 1, r: 0 } });
  const rich = expansionCost({ map, ownership, playerId: 'p1', tile: { q: -1, r: 0 } });
  assert.ok(rich > poor, `resource 12 costs ${rich} and resource 0 costs ${poor}: the value term does nothing`);
});

test('expanding deducts exactly the quoted cost', () => {
  const map = mapOf(line(5));
  const ownership = createOwnership();
  const ledger = createLedger({ p1: 500, p2: 500 });
  ownership.setStart('p1', { q: 0, r: 0 }, map);

  let balance = 500;
  for (const tile of [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 2, r: 0 }]) {
    const quoted = expansionCost({ map, ownership, playerId: 'p1', tile });
    const result = expand({ map, ownership, ledger, playerId: 'p1', tile });
    assert.equal(result.ok, true, `expansion to ${key(tile.q, tile.r)} failed: ${result.reason}`);
    balance -= quoted;
    assert.equal(result.cost, quoted);
    assert.equal(ledger.balanceOf('p1'), balance, `balance after ${key(tile.q, tile.r)} is not exact`);
  }
  assert.equal(ownership.countFor('p1'), 3);
  assert.equal(ledger.balanceOf('p2'), 500, 'another player was charged');

  // Exactly enough money is enough: the boundary is >= cost, not > cost.
  const target = { q: 3, r: 0 };
  const exact = expansionCost({ map, ownership, playerId: 'p1', tile: target });
  const poor = createLedger({ p1: exact });
  const exactResult = expand({ map, ownership, ledger: poor, playerId: 'p1', tile: target });
  assert.equal(exactResult.ok, true, `a balance exactly equal to the cost ${exact} was refused: ${exactResult.reason}`);
  assert.equal(exactResult.cost, exact);
  assert.equal(poor.balanceOf('p1'), 0, 'a balance equal to the cost did not end at zero');
  assert.equal(ownership.ownerOf(target), 'p1');
});

test('a first move may not take a start tile another player already owns', () => {
  const map = mapOf(line(4));
  const ownership = createOwnership();
  const ledger = createLedger({ p1: 500, p2: 500 });
  const tile = { q: 1, r: 0 };

  // p2's start tile is taken by p1 first, so it is owned when p2 tries its first move.
  assert.deepEqual(ownership.setStart('p2', tile, map), { ok: true });
  assert.deepEqual(ownership.setStart('p1', { q: 0, r: 0 }, map), { ok: true });
  assert.equal(expand({ map, ownership, ledger, playerId: 'p1', tile: { q: 0, r: 0 } }).ok, true);
  assert.equal(expand({ map, ownership, ledger, playerId: 'p1', tile }).ok, true);
  assert.equal(ownership.ownerOf(tile), 'p1');

  const before = serializeState({ map, ownership, ledger });
  const verdict = canExpand({ map, ownership, ledger, playerId: 'p2', tile });
  assert.equal(verdict.ok, false, 'a first move onto an owned tile was allowed');
  assert.match(verdict.reason, /already owned by p1/);

  const result = expand({ map, ownership, ledger, playerId: 'p2', tile });
  assert.equal(result.ok, false);
  assert.equal(serializeState({ map, ownership, ledger }), before, 'a refused first move changed the state');
  assert.equal(ledger.balanceOf('p2'), 500, 'a refused first move charged p2');
  assert.equal(ownership.ownerOf(tile), 'p1', 'a refused first move took the tile from its owner');
});

test('an unaffordable expansion changes nothing', () => {
  const map = mapOf(line(4));
  const ownership = createOwnership();
  const ledger = createLedger({ p1: 1 });
  ownership.setStart('p1', { q: 0, r: 0 }, map);

  const before = serializeState({ map, ownership, ledger });
  const verdict = canExpand({ map, ownership, ledger, playerId: 'p1', tile: { q: 0, r: 0 } });
  assert.equal(verdict.ok, false);
  assert.match(verdict.reason, /cannot pay/);

  const result = expand({ map, ownership, ledger, playerId: 'p1', tile: { q: 0, r: 0 } });
  assert.equal(result.ok, false);
  assert.equal(serializeState({ map, ownership, ledger }), before, 'a refused expansion changed the state');
  assert.equal(ledger.balanceOf('p1'), 1);
  assert.equal(ownership.totalOwned(), 0);

  // One short of the price is still refused, so the boundary is exactly the quoted cost.
  const cost = expansionCost({ map, ownership, playerId: 'p1', tile: { q: 0, r: 0 } });
  const short = createLedger({ p1: cost - 1 });
  const shortBefore = serializeState({ map, ownership, ledger: short });
  const shortResult = expand({ map, ownership, ledger: short, playerId: 'p1', tile: { q: 0, r: 0 } });
  assert.equal(shortResult.ok, false, `a balance of ${cost - 1} was allowed to pay ${cost}`);
  assert.equal(serializeState({ map, ownership, ledger: short }), shortBefore, 'a refused expansion changed the state');
  assert.equal(short.balanceOf('p1'), cost - 1);
  assert.equal(ownership.totalOwned(), 0);
});
