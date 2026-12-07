import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap, tilesInOrder } from '../../src/core/map.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { expand } from '../../src/core/expansion.mjs';
import { serializeState } from '../../src/core/serialize.mjs';
import { createRng, pick } from '../../src/core/rng.mjs';

const SEED = 987654321;
const PLAYERS = ['p1', 'p2', 'p3'];

/**
 * One scripted game: generate, set the starts, then 300 steps of expansion and transfer drawn
 * from a seeded generator. Nothing reads a clock or Math.random, so two runs must agree byte for
 * byte (D-006).
 */
function runScript({ seed = SEED, steps = 300 } = {}) {
  const map = generateMap({ width: 16, height: 12, seed });
  const ownership = createOwnership();
  const ledger = createLedger(Object.fromEntries(PLAYERS.map((p) => [p, 400])));
  const rng = createRng(seed + 7);
  const land = tilesInOrder(map).filter((t) => t.terrain !== 'water');

  for (const playerId of PLAYERS) {
    ownership.setStart(playerId, pick(rng, land), map);
  }

  for (let step = 0; step < steps; step += 1) {
    const tile = pick(rng, land);
    if (rng() < 0.7) {
      expand({ map, ownership, ledger, playerId: pick(rng, PLAYERS), tile });
    } else {
      const owner = ownership.ownerOf(tile);
      const from = owner === null ? pick(rng, PLAYERS) : owner;
      ownership.transfer(tile, from, pick(rng, PLAYERS));
    }
  }
  return { map, ownership, ledger };
}

const text = (state) => serializeState(state);

test('the same seed and script produce byte-identical state', () => {
  const first = text(runScript());
  const second = text(runScript());
  const third = text(runScript());

  assert.equal(typeof first, 'string');
  assert.ok(first.length > 1000, `the serialized state is only ${first.length} bytes: nothing happened`);
  assert.ok(first.includes('tile:'), 'the serialized state holds no tiles');
  assert.ok(/^player:/m.test(first), 'the serialized state holds no players');
  assert.equal(first, second, 'two runs of the same script produced different bytes');
  assert.equal(third, first, 'a third run of the same script produced different bytes');
});

test('a one-step difference produces a different state', () => {
  const state = runScript();
  const base = text(state);

  // One more step, and one that must change something: move an owned tile to a player who does
  // not own it. Every other step of the script is unchanged.
  const owned = state.ownership.entries()[0];
  assert.ok(owned, 'the script owned no tiles, so there is nothing to move');
  const [tileKey, owner] = owned;
  const [q, r] = tileKey.split(',').map(Number);
  const to = PLAYERS.find((p) => p !== owner);
  const moved = state.ownership.transfer({ q, r }, owner, to);
  assert.equal(moved.ok, true, `the one-step difference was refused: ${moved.reason}`);
  assert.equal(moved.noop, false, 'the one-step difference did nothing');

  assert.notEqual(text(state), base, 'one extra step produced identical bytes');

  // A different seed is also a one-step difference, at step zero.
  assert.notEqual(text(runScript({ seed: SEED + 1 })), text(runScript()), 'a different seed produced identical bytes');
});
