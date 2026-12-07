/**
 * Adversarial checks on T-008's byte form (A1), written by the Reviewer.
 *
 * The first test is the anti-vacuity guard: A1's "the refused spend leaves the serialised state
 * byte-identical" only means something if the serialised state carries the stocks. Without it the
 * assertion passes against a serialiser that writes nothing about them.
 *
 * The second test is the case the economy suite does not reach: a nation that owns land but has not
 * been credited yet. Reading its stocks must not change the bytes, and a refused spend must leave
 * them identical.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap, tilesInOrder } from '../../src/core/map.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { TREASURY_RESOURCES, createTreasury, spend, stocksOf } from '../../src/core/economy.mjs';
import { serializeState } from '../../src/core/serialize.mjs';

function world({ players = ['p1'], gold = {}, stocks = {} } = {}) {
  const map = generateMap({ width: 24, height: 18, seed: 7 });
  const ownership = createOwnership();
  const land = tilesInOrder(map).filter((tile) => tile.terrain !== 'water');
  players.forEach((playerId, i) => {
    const tile = land[i * 3];
    const start = ownership.setStart(playerId, tile, map);
    const claim = ownership.claim(tile, playerId, map);
    if (!start.ok || !claim.ok) throw new Error(`fixture: ${start.reason ?? claim.reason}`);
  });
  return { map, ownership, ledger: createLedger(gold), treasury: createTreasury(stocks) };
}

const linesOf = (state) => state.split('\n');

test('A1: the serialised state carries the seven treasury stocks, in the recorded form', () => {
  const w = world({ players: ['p1'], gold: { p1: 100 }, stocks: { p1: { food: 20 } } });
  const state = { ...w, playerId: 'p1' };
  const bytes = serializeState(w);
  const lines = linesOf(bytes);

  const resourceLines = lines.filter((line) => line.startsWith('resource:'));
  assert.equal(resourceLines.length, TREASURY_RESOURCES.length, 'the byte form does not write one line per treasury resource');
  assert.deepEqual(
    resourceLines,
    TREASURY_RESOURCES.map((resource) => `resource:p1:${resource}:${resource === 'food' ? 20 : 0}`),
    "the resource lines are not D-004's form, order, or amounts",
  );

  // D-004's position: after the player balance lines and before the start-tile lines.
  const lastPlayer = lines.findLastIndex((line) => line.startsWith('player:'));
  const firstResource = lines.findIndex((line) => line.startsWith('resource:'));
  const firstStart = lines.findIndex((line) => line.startsWith('start:'));
  assert.ok(lastPlayer < firstResource, 'the resource lines come before the player balance lines');
  assert.ok(firstResource < firstStart, 'the resource lines come after the start-tile lines');

  // A successful spend moves exactly the line it should, so the lines are live and not decoration.
  const paid = spend(state, { gold: 10, food: 5 });
  assert.equal(paid.ok, true, paid.reason);
  const after = linesOf(serializeState(w));
  const changed = after.filter((line, i) => line !== lines[i]);
  assert.deepEqual(changed.sort(), ['player:p1:90', 'resource:p1:food:15'], 'a successful spend did not move exactly its two lines');
});

test('A1: a refused spend leaves the bytes identical for a nation that has not been credited yet', () => {
  const w = world({ players: ['p1', 'p3'], gold: { p1: 100 } });
  const state = { ...w, playerId: 'p3' };
  const before = serializeState(w);
  const p3Before = linesOf(before).filter((line) => line.startsWith('resource:p3:')).length;

  const refused = spend(state, { gold: 5 });
  assert.equal(refused.ok, false, 'a nation with no gold paid a gold cost');
  assert.equal(serializeState(w), before, 'a refused spend changed the serialised state');
  assert.equal(
    linesOf(serializeState(w)).filter((line) => line.startsWith('resource:p3:')).length,
    p3Before,
    'reading a nation\u2019s stocks wrote its treasury rows into the byte form',
  );

  // And a read on its own must not be a write: the ledger's balanceOf does not insert, and D-004
  // says the treasury copies the ledger's idiom.
  const fresh = world({ players: ['p1'], gold: { p1: 1 } });
  const playersBefore = [...fresh.treasury.players()];
  stocksOf({ ...fresh, playerId: 'nobody' });
  assert.deepEqual([...fresh.treasury.players()], playersBefore, 'a read of the treasury changed the players it knows');
});
