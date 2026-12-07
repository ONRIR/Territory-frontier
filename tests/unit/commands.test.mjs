/**
 * T-011 - the command list (D-002). Shape validation before any rule runs, and the text line the log
 * writes, which has to read back as the same object.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { COMMAND_TYPES, validateCommand, commandLine, parseCommandLine } from '../../src/core/commands.mjs';

const PLAYERS = ['p1', 'p2'];
const tile = { q: 3, r: 4 };

test('the four types are in the list and nothing else is', () => {
  assert.deepEqual([...COMMAND_TYPES], ['expand', 'build', 'upgrade', 'end-step']);
  const refused = validateCommand({ type: 'recruit', playerId: 'p1', tile });
  assert.equal(refused.ok, false);
  assert.match(refused.reason, /^malformed: /);
  assert.match(refused.reason, /not one of expand, build, upgrade, end-step/);
});

test('a well-formed command of each type passes, with and without the match\'s nation list', () => {
  const commands = [
    { type: 'expand', playerId: 'p1', tile },
    { type: 'build', playerId: 'p1', tile, building: 'warehouse', level: 1 },
    { type: 'upgrade', playerId: 'p2', tile },
    { type: 'end-step', playerId: 'p2' },
  ];
  for (const command of commands) {
    assert.deepEqual(validateCommand(command), { ok: true }, JSON.stringify(command));
    assert.deepEqual(validateCommand(command, { players: PLAYERS }), { ok: true });
  }
});

test('every malformed command is refused with a reason that starts malformed:', () => {
  const cases = [
    [null, /object/],
    [[], /object/],
    [{ type: 'expand' }, /player id/],
    [{ type: 'expand', playerId: 'p3', tile }, /not a nation/],
    [{ type: 'expand', playerId: 'p1' }, /tile/],
    [{ type: 'expand', playerId: 'p1', tile: { q: 1.5, r: 2 } }, /integer q and r/],
    [{ type: 'expand', playerId: 'p1', tile: { q: 1, r: 2, s: 3 } }, /a tile is \{q, r\}/],
    [{ type: 'expand', playerId: 'p1', tile, level: 1 }, /expand takes/],
    [{ type: 'build', playerId: 'p1', tile, building: 'temple', level: 1 }, /twelve building types/],
    [{ type: 'build', playerId: 'p1', tile, building: 'city', level: 6 }, /1 to 5/],
    [{ type: 'build', playerId: 'p1', tile, building: 'city' }, /build takes/],
    [{ type: 'end-step', playerId: 'p1', tile }, /end-step takes/],
  ];
  for (const [command, pattern] of cases) {
    const verdict = validateCommand(command, { players: PLAYERS });
    assert.equal(verdict.ok, false, JSON.stringify(command));
    assert.match(verdict.reason, /^malformed: /, JSON.stringify(command));
    assert.match(verdict.reason, pattern);
  }
});

test('the text line reads back as the same command, for all four types', () => {
  const commands = [
    { type: 'expand', playerId: 'p1', tile: { q: 3, r: 4 } },
    { type: 'build', playerId: 'p2', tile: { q: -2, r: 7 }, building: 'iron-mine', level: 5 },
    { type: 'upgrade', playerId: 'p1', tile: { q: 0, r: 0 } },
    { type: 'end-step', playerId: 'p2' },
  ];
  for (const command of commands) {
    assert.deepEqual(parseCommandLine(commandLine(command)), command);
  }
  assert.equal(commandLine(commands[0]), 'expand p1 3,4');
  assert.equal(commandLine(commands[1]), 'build p2 -2,7 iron-mine 5');
  assert.equal(commandLine(commands[3]), 'end-step p2');
});

test('a trailing token is refused, not dropped (R-1 note 2)', () => {
  assert.throws(() => parseCommandLine('expand p1 3,4 5'), /expand takes 3 tokens, got 4/);
  assert.throws(() => parseCommandLine('build p1 3,4 city 1 junk'), /build takes 5 tokens, got 6/);
  assert.throws(() => parseCommandLine('end-step p1 p2'), /end-step takes 2 tokens, got 3/);
  assert.throws(() => parseCommandLine('expand p1'), /malformed: /);
});

test('a line that is not a command throws rather than guessing', () => {
  assert.throws(() => parseCommandLine('recruit p1 3,4'), /not a command line/);
  assert.throws(() => parseCommandLine('build p1 3,4 temple 1'), /malformed: /);
  assert.throws(() => parseCommandLine(''), /not a command line/);
  assert.throws(() => commandLine({ type: 'recruit', playerId: 'p1' }), /malformed: /);
});
