/**
 * The command list (T-011, D-002).
 *
 * A command is a plain object with a type, a player and its arguments. This module validates the shape
 * and writes the canonical text line; it never touches a state, so a malformed command and a rule's
 * refusal stay distinguishable - a shape the engine cannot read starts `malformed:`, and a command
 * naming a tick the match has already left is refused in its own words rather than called malformed.
 *
 * A command may carry `at`, the tick it was issued on (T-021, 2.1): it is applied on that tick and a
 * command naming an earlier one is refused. The text line does not carry the tick yet - the log's own
 * shape change is stage 3's, and until then a line is the command without its stamp.
 */

import { BUILDING_TYPES, MAX_LEVEL } from './buildings.mjs';
import { FRONT_RATIOS } from './front.mjs';

/** D-002: the eight types whose rules exist. `recruit` and `move` landed with T-012, `muster` with T-029, `attack` with T-031. */
export const COMMAND_TYPES = Object.freeze(['expand', 'build', 'upgrade', 'end-step', 'recruit', 'move', 'muster', 'attack']);


const KEYS = Object.freeze({
  expand: 'playerId,tile,type',
  build: 'building,level,playerId,tile,type',
  upgrade: 'playerId,tile,type',
  'end-step': 'playerId,type',
  recruit: 'count,playerId,tile,type,unit',
  move: 'count,from,playerId,to,type,unit',
  muster: 'playerId,tile,type',
  attack: 'playerId,ratio,target,type',
});

/** The tokens a line of each type carries, counting the command word (T-012's D-007: 5 and 6). */
export const COMMAND_TOKENS = Object.freeze({ expand: 3, upgrade: 3, build: 5, 'end-step': 2, recruit: 5, move: 6, muster: 3, attack: 4 });

function malformed(what) {
  return { ok: false, reason: `malformed: ${what}` };
}

/**
 * Check a command's shape before anything is applied. `players` is the match's nation list when the
 * caller has one; a command for a nation the match does not know is malformed, not refused.
 */
export function validateCommand(command, { players, tick } = {}) {
  if (!command || typeof command !== 'object' || Array.isArray(command)) return malformed('a command must be an object');
  const { type, playerId, at } = command;
  if (!COMMAND_TYPES.includes(type)) {
    return malformed(`${JSON.stringify(type)} is not one of ${COMMAND_TYPES.join(', ')}`);
  }
  if (typeof playerId !== 'string' || playerId.length === 0) return malformed('a command needs a player id');
  if (players !== undefined && (!Array.isArray(players) || !players.includes(playerId))) {
    return malformed(`${playerId} is not a nation in this match`);
  }
  // `at` is the tick the command was issued on, and it is not one of the type's own keys.
  if (at !== undefined && (!Number.isInteger(at) || at < 0)) {
    return malformed(`\`at\` is the tick a command was issued on, a whole number from 0, got ${JSON.stringify(at)}`);
  }
  const { at: _at, ...payload } = command;
  const keys = Object.keys(payload).sort().join(',');
  if (keys !== KEYS[type]) {
    return malformed(`${type} takes ${KEYS[type]}, got ${keys}`);
  }
  // A command is applied on its own tick; one naming a tick the match has left is refused, not applied
  // late (T-021, 2.1). This is a refusal rather than a shape error: the command is well formed and late.
  if (at !== undefined && Number.isInteger(tick) && at < tick) {
    return { ok: false, reason: `${playerId}'s ${type} was issued at tick ${at} and the match is at tick ${tick}` };
  }
  if (type === 'end-step') return { ok: true };

  // A tile is `{q, r}` and nothing else. `move` has two of them, named `from` and `to`.
  const checkTile = (value, label) => {
    const what = label ? `${label} tile` : 'tile';
    if (!value || typeof value !== 'object' || Array.isArray(value)) return `a command needs a ${what}`;
    if (!Number.isInteger(value.q) || !Number.isInteger(value.r)) return `a ${what} needs integer q and r`;
    const keys = Object.keys(value).sort().join(',');
    if (keys !== 'q,r') return `a ${what} is {q, r}, got {${keys}}`;
    return null;
  };
  const tileProblem = type === 'move'
    ? checkTile(command.from, 'from') ?? checkTile(command.to, 'to')
    : type === 'attack'
      ? checkTile(command.target, 'target')
      : checkTile(command.tile, '');
  if (tileProblem) return malformed(tileProblem);

  if (type === 'recruit' || type === 'move') {
    if (!Number.isInteger(command.count) || command.count < 1) {
      return malformed(`a ${type} needs a positive integer count, got ${JSON.stringify(command.count)}`);
    }
    if (typeof command.unit !== 'string' || command.unit.length === 0) {
      return malformed(`a ${type} needs a unit type in \`unit\` - \`type\` is the command's own`);
    }
  }

  if (type === 'attack' && !FRONT_RATIOS.includes(command.ratio)) {
    return malformed(`an attack's ratio is a percent of the army, one of ${FRONT_RATIOS.join(', ')}, got ${JSON.stringify(command.ratio)}`);
  }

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
  const from = command.from ? `${command.from.q},${command.from.r}` : null;
  switch (command.type) {
    case 'expand':
      return `expand ${command.playerId} ${tile}`;
    case 'upgrade':
      return `upgrade ${command.playerId} ${tile}`;
    case 'build':
      return `build ${command.playerId} ${tile} ${command.building} ${command.level}`;
    case 'recruit':
      return `recruit ${command.playerId} ${tile} ${command.unit} ${command.count}`;
    case 'move':
      return `move ${command.playerId} ${from} ${command.to.q},${command.to.r} ${command.unit} ${command.count}`;
    case 'muster':
      // T-029 (D-003): the muster point is a command like the rest, so it round-trips through the log's own line.
      return `muster ${command.playerId} ${tile}`;
    case 'attack':
      // T-031 (D-001): the order is a target and a force ratio, and it round-trips through the log's own line.
      return `attack ${command.playerId} ${command.target.q},${command.target.r} ${command.ratio}`;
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
  const tokens = COMMAND_TOKENS;
  if (tokens[type] !== undefined && parts.length !== tokens[type]) {
    throw new Error(`malformed: ${type} takes ${tokens[type]} tokens, got ${parts.length} (in "${line}")`);
  }
  const tileAt = (text) => {
    const [q, r] = text.split(',');
    return { q: Number(q), r: Number(r) };
  };
  let command;
  if (type === 'expand' || type === 'upgrade' || type === 'muster') {
    command = { type, playerId, tile: tileAt(parts[2] ?? '') };
  } else if (type === 'build') {
    command = { type, playerId, tile: tileAt(parts[2] ?? ''), building: parts[3], level: Number(parts[4]) };
  } else if (type === 'attack') {
    command = { type, playerId, target: tileAt(parts[2] ?? ''), ratio: Number(parts[3]) };
  } else if (type === 'end-step') {
    command = { type, playerId };
  } else if (type === 'recruit') {
    command = { type, playerId, tile: tileAt(parts[2] ?? ''), unit: parts[3], count: Number(parts[4]) };
  } else if (type === 'move') {
    command = { type, playerId, from: tileAt(parts[2] ?? ''), to: tileAt(parts[3] ?? ''), unit: parts[4], count: Number(parts[5]) };
  } else {
    throw new Error(`not a command line: ${line}`);
  }
  const checked = validateCommand(command);
  if (!checked.ok) throw new Error(`${checked.reason} (in "${line}")`);
  return command;
}
