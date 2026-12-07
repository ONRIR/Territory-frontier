/**
 * The command list (T-011, D-002).
 *
 * A command is a plain object with a type, a player and its arguments. This module validates the shape
 * and writes the canonical text line; it never touches a state, so a malformed command and a rule's
 * refusal stay distinguishable - the validator's reasons all start `malformed:`.
 */

import { BUILDING_TYPES, MAX_LEVEL } from './buildings.mjs';

/** D-002: the four types whose rules exist. `recruit` and `move` arrive with T-012. */
export const COMMAND_TYPES = Object.freeze(['expand', 'build', 'upgrade', 'end-step']);

const KEYS = Object.freeze({
  expand: 'playerId,tile,type',
  build: 'building,level,playerId,tile,type',
  upgrade: 'playerId,tile,type',
  'end-step': 'playerId,type',
});

function malformed(what) {
  return { ok: false, reason: `malformed: ${what}` };
}

/**
 * Check a command's shape before anything is applied. `players` is the match's nation list when the
 * caller has one; a command for a nation the match does not know is malformed, not refused.
 */
export function validateCommand(command, { players } = {}) {
  if (!command || typeof command !== 'object' || Array.isArray(command)) return malformed('a command must be an object');
  const { type, playerId } = command;
  if (!COMMAND_TYPES.includes(type)) {
    return malformed(`${JSON.stringify(type)} is not one of ${COMMAND_TYPES.join(', ')}`);
  }
  if (typeof playerId !== 'string' || playerId.length === 0) return malformed('a command needs a player id');
  if (players !== undefined && (!Array.isArray(players) || !players.includes(playerId))) {
    return malformed(`${playerId} is not a nation in this match`);
  }
  const keys = Object.keys(command).sort().join(',');
  if (keys !== KEYS[type]) {
    return malformed(`${type} takes ${KEYS[type]}, got ${keys}`);
  }
  if (type === 'end-step') return { ok: true };

  const tile = command.tile;
  if (!tile || typeof tile !== 'object' || Array.isArray(tile)) return malformed('a command needs a tile');
  if (!Number.isInteger(tile.q) || !Number.isInteger(tile.r)) return malformed('a tile needs integer q and r');
  const tileKeys = Object.keys(tile).sort().join(',');
  if (tileKeys !== 'q,r') return malformed(`a tile is {q, r}, got {${tileKeys}}`);

  if (type === 'build') {
    if (!BUILDING_TYPES.includes(command.building)) {
      return malformed(`${JSON.stringify(command.building)} is not one of the twelve building types`);
    }
    if (!Number.isInteger(command.level) || command.level < 1 || command.level > MAX_LEVEL) {
      return malformed(`a building's level must be an integer from 1 to ${MAX_LEVEL}, got ${JSON.stringify(command.level)}`);
    }
  }
  return { ok: true };
}

/** The canonical text line for a command (D-006). The inverse of `parseCommandLine`. */
export function commandLine(command) {
  const checked = validateCommand(command);
  if (!checked.ok) throw new Error(checked.reason);
  const tile = command.tile ? `${command.tile.q},${command.tile.r}` : null;
  switch (command.type) {
    case 'expand':
      return `expand ${command.playerId} ${tile}`;
    case 'upgrade':
      return `upgrade ${command.playerId} ${tile}`;
    case 'build':
      return `build ${command.playerId} ${tile} ${command.building} ${command.level}`;
    default:
      return `end-step ${command.playerId}`;
  }
}

/** Read one command line back. Throws on a line that is not a command - a log is data, not a guess. */
export function parseCommandLine(line) {
  if (typeof line !== 'string') throw new Error('a command line must be a string');
  const parts = line.trim().split(/\s+/);
  const [type, playerId] = parts;
  // A line carries exactly the tokens its type names (R-1 note 2): a trailing token is refused, not
  // ignored, because a log is data and a parser that drops what it does not understand is guessing.
  const tokens = { expand: 3, upgrade: 3, build: 5, 'end-step': 2 };
  if (tokens[type] !== undefined && parts.length !== tokens[type]) {
    throw new Error(`malformed: ${type} takes ${tokens[type]} tokens, got ${parts.length} (in "${line}")`);
  }
  const tileAt = (text) => {
    const [q, r] = text.split(',');
    return { q: Number(q), r: Number(r) };
  };
  let command;
  if (type === 'expand' || type === 'upgrade') {
    command = { type, playerId, tile: tileAt(parts[2] ?? '') };
  } else if (type === 'build') {
    command = { type, playerId, tile: tileAt(parts[2] ?? ''), building: parts[3], level: Number(parts[4]) };
  } else if (type === 'end-step') {
    command = { type, playerId };
  } else {
    throw new Error(`not a command line: ${line}`);
  }
  const checked = validateCommand(command);
  if (!checked.ok) throw new Error(`${checked.reason} (in "${line}")`);
  return command;
}
