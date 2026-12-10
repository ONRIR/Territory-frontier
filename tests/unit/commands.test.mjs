/**
 * T-011 - the command list (D-002). Shape validation before any rule runs, and the text line the log
 * writes, which has to read back as the same object.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { COMMAND_TYPES, COMMAND_TOKENS, validateCommand, commandLine, parseCommandLine } from '../../src/core/commands.mjs';

const PLAYERS = ['p1', 'p2'];
const tile = { q: 3, r: 4 };

test('the eight types are in the list and nothing else is', () => {
  // T-029 (D-003): `muster` is the seventh. T-031 (D-001): `attack` is the eighth, and the guard moves with the list it holds.
  assert.deepEqual([...COMMAND_TYPES], ['expand', 'build', 'upgrade', 'end-step', 'recruit', 'move', 'muster', 'attack']);
  const refused = validateCommand({ type: 'siege', playerId: 'p1', tile });
  assert.equal(refused.ok, false);
  assert.match(refused.reason, /^malformed: /);
  assert.match(refused.reason, /not one of expand, build, upgrade, end-step, recruit, move, muster/);
});

test('a well-formed command of each type passes, with and without the match\'s nation list', () => {
  const commands = [
    { type: 'expand', playerId: 'p1', tile },
    { type: 'build', playerId: 'p1', tile, building: 'warehouse', level: 1 },
    { type: 'upgrade', playerId: 'p2', tile },
    { type: 'end-step', playerId: 'p2' },
    { type: 'recruit', playerId: 'p1', tile, unit: 'infantry', count: 3 },
    { type: 'move', playerId: 'p2', from: tile, to: { q: 4, r: 4 }, unit: 'tanks', count: 2 },
    { type: 'muster', playerId: 'p1', tile },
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
    [{ type: 'recruit', playerId: 'p1', tile, unit: 'infantry', count: 0 }, /positive integer count/],
    [{ type: 'recruit', playerId: 'p1', tile, unit: 'infantry' }, /recruit takes/],
    [{ type: 'move', playerId: 'p1', from: tile, to: { q: 4, r: 4 }, unit: 'tanks', count: 1.5 }, /positive integer count/],
    [{ type: 'move', playerId: 'p1', from: tile, to: { q: 4, r: 4, s: 1 }, unit: 'tanks', count: 1 }, /a to tile is \{q, r\}/],
  ];
  for (const [command, pattern] of cases) {
    const verdict = validateCommand(command, { players: PLAYERS });
    assert.equal(verdict.ok, false, JSON.stringify(command));
    assert.match(verdict.reason, /^malformed: /, JSON.stringify(command));
    assert.match(verdict.reason, pattern);
  }
});

test('the text line reads back as the same command, for all eight types', () => {
  const commands = [
    { type: 'expand', playerId: 'p1', tile: { q: 3, r: 4 } },
    { type: 'build', playerId: 'p2', tile: { q: -2, r: 7 }, building: 'iron-mine', level: 5 },
    { type: 'upgrade', playerId: 'p1', tile: { q: 0, r: 0 } },
    { type: 'end-step', playerId: 'p2' },
    { type: 'recruit', playerId: 'p1', tile: { q: 3, r: 4 }, unit: 'artillery', count: 2 },
    { type: 'move', playerId: 'p2', from: { q: -2, r: 7 }, to: { q: -1, r: 7 }, unit: 'special-forces', count: 1 },
    { type: 'muster', playerId: 'p1', tile: { q: 5, r: -3 } },
    { type: 'attack', playerId: 'p1', target: { q: 4, r: -2 }, ratio: 50 },
  ];
  for (const command of commands) {
    assert.deepEqual(parseCommandLine(commandLine(command)), command);
  }
  assert.equal(commandLine(commands[0]), 'expand p1 3,4');
  assert.equal(commandLine(commands[1]), 'build p2 -2,7 iron-mine 5');
  assert.equal(commandLine(commands[3]), 'end-step p2');
  // T-012's D-007: the tile is one token, so a recruit is 5 and a move is 6, counting the command word.
  assert.equal(commandLine(commands[4]), 'recruit p1 3,4 artillery 2');
  assert.equal(commandLine(commands[5]), 'move p2 -2,7 -1,7 special-forces 1');
  assert.equal(commandLine(commands[6]), 'muster p1 5,-3');
  assert.equal(COMMAND_TOKENS.recruit, 5);
  assert.equal(COMMAND_TOKENS.move, 6);
  for (const command of commands) {
    assert.equal(commandLine(command).split(/\s+/).length, COMMAND_TOKENS[command.type], command.type);
  }
});

test('a trailing token is refused, not dropped (R-1 note 2)', () => {
  assert.throws(() => parseCommandLine('expand p1 3,4 5'), /expand takes 3 tokens, got 4/);
  assert.throws(() => parseCommandLine('build p1 3,4 city 1 junk'), /build takes 5 tokens, got 6/);
  assert.throws(() => parseCommandLine('end-step p1 p2'), /end-step takes 2 tokens, got 3/);
  assert.throws(() => parseCommandLine('expand p1'), /malformed: /);
});

test('a line that is not a command throws rather than guessing', () => {
  // Rewritten for T-012's O-6: a recruit line is a command now, so what this pins is the token count
  // and the refusal of a unit the table does not have.
  assert.deepEqual(parseCommandLine('recruit p1 3,4 infantry 2'), { type: 'recruit', playerId: 'p1', tile: { q: 3, r: 4 }, unit: 'infantry', count: 2 });
  assert.throws(() => parseCommandLine('recruit p1 3,4'), /recruit takes 5 tokens, got 3/);
  assert.throws(() => parseCommandLine('siege p1 3,4'), /not a command line/);
  assert.throws(() => parseCommandLine('build p1 3,4 temple 1'), /malformed: /);
  assert.throws(() => parseCommandLine(''), /not a command line/);
  assert.throws(() => commandLine({ type: 'recruit', playerId: 'p1' }), /malformed: /);
});
