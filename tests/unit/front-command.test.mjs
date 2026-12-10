/**
 * T-031 - A1: an attack order is a target plus a force ratio. Its shape, its log line, and the rule's own refusals.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { validateCommand, commandLine, parseCommandLine, COMMAND_TOKENS } from '../../src/core/commands.mjs';
import { serializeLog, parseLog } from '../../src/core/commandlog.mjs';
import { advance } from '../../src/core/simulation.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { key } from '../../src/core/hex.mjs';

const P1 = 'p1';
const ok = { type: 'attack', playerId: P1, target: { q: 4, r: -2 }, ratio: 50 };

test('A1: a well-formed attack passes and any other shape is malformed in its own words', () => {
  assert.equal(validateCommand(ok).ok, true);
  const bad = [
    [{ ...ok, ratio: 60 }, /ratio is a percent of the army/],
    [{ ...ok, ratio: '50' }, /ratio/],
    [{ ...ok, ratio: undefined }, /ratio is a percent/],
    [{ type: 'attack', playerId: P1, tile: { q: 1, r: 1 }, ratio: 50 }, /attack takes/],
    [{ ...ok, target: { q: 1.5, r: 0 } }, /integer q and r/],
    [{ ...ok, target: { q: 1, r: 0, s: 2 } }, /\{q, r\}/],
    [{ ...ok, target: null }, /target tile/],
  ];
  for (const [command, pattern] of bad) {
    const verdict = validateCommand(command);
    assert.equal(verdict.ok, false, JSON.stringify(command));
    assert.match(verdict.reason, /^malformed: /);
    assert.match(verdict.reason, pattern);
  }
  for (const ratio of [25, 50, 75, 100]) assert.equal(validateCommand({ ...ok, ratio }).ok, true, `ratio ${ratio}`);
});

test('A1: the order round-trips through the log\'s own line, singly and inside a whole log', () => {
  assert.equal(COMMAND_TOKENS.attack, 4);
  assert.equal(commandLine(ok), 'attack p1 4,-2 50');
  assert.deepEqual(parseCommandLine(commandLine(ok)), ok);
  assert.throws(() => parseCommandLine('attack p1 4,-2 50 extra'), /takes 4 tokens/);
  assert.throws(() => parseCommandLine('attack p1 4,-2 60'), /ratio/);
  const log = [{ tick: 1, commands: [ok] }, { tick: 2, commands: [{ ...ok, target: { q: 0, r: 0 }, ratio: 100 }, { type: 'end-step', playerId: P1 }] }];
  assert.deepEqual(parseLog(serializeLog(log)), log);
});

function fixture() {
  const tiles = new Map();
  for (let q = 0; q < 6; q += 1) for (let r = 0; r < 6; r += 1) tiles.set(key(q, r), { q, r, terrain: q === 5 && r === 5 ? 'water' : 'plains', population: 6, resource: 0 });
  const map = { width: 6, height: 6, seed: 7, tiles };
  const ownership = createOwnership();
  ownership.claim({ q: 2, r: 2 }, P1, map);
  ownership.claim({ q: 0, r: 0 }, 'p2', map);
  return { map, ownership, units: [], tick: 0, taxLevels: { p1: 'medium', p2: 'medium' }, front: {} };
}

test('A1: the rule refuses a target that is water, owned, off the map or not on the border, and writes nothing', () => {
  const state = fixture();
  const cases = [
    [{ q: 5, r: 5 }, /water/],
    [{ q: 2, r: 2 }, /already owns/],
    [{ q: 0, r: 0 }, /p2's/],
    [{ q: 9, r: 9 }, /not on the map/],
    [{ q: 4, r: 4 }, /does not border/],
  ];
  for (const [target, pattern] of cases) {
    const ran = advance({ state, commands: [{ type: 'attack', playerId: P1, target, ratio: 100 }], ticks: 1 });
    assert.equal(ran.outcomes[0].ok, false, JSON.stringify(target));
    assert.match(ran.outcomes[0].reason, pattern);
    assert.equal(ran.outcomes[0].type, 'attack');
    assert.equal(state.front[P1], undefined, 'a refused order writes nothing');
  }
});

test('A1: an accepted order sets the target and ratio, a second order replaces them, and the front then moves with no further order', () => {
  const state = fixture();
  const first = advance({ state, commands: [{ type: 'attack', playerId: P1, target: { q: 3, r: 2 }, ratio: 50 }], ticks: 1 });
  assert.equal(first.outcomes[0].ok, true, JSON.stringify(first.outcomes[0]));
  assert.equal(first.outcomes[0].type, 'attack');
  assert.ok(state.ownership.countFor(P1) > 1, 'the same tick\'s front took ground, with no other command');
  const open = [...state.map.tiles.values()].find((tile) => tile.terrain !== 'water' && state.ownership.ownerOf(tile) === null
    && [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]].some(([dq, dr]) => state.ownership.ownerOf({ q: tile.q + dq, r: tile.r + dr }) === P1));
  assert.ok(open, 'the map still has unowned land on the nation\'s border');
  const second = advance({ state, commands: [{ type: 'attack', playerId: P1, target: { q: open.q, r: open.r }, ratio: 75 }], ticks: 1 });
  assert.equal(second.outcomes[0].ok, true, JSON.stringify(second.outcomes[0]));
  assert.equal(state.front[P1].ratio, 75, 'sending it again replaces the ratio');
  assert.equal(state.front[P1].committed, 0, 'and the men committed are recomputed from the army: none here');
});
