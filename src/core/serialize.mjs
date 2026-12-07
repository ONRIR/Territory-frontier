/**
 * The canonical byte form (D-006, A12).
 *
 * "Byte-identical" only means something against a defined sequence: every collection is sorted
 * by its key, nothing is a float, nothing reads a clock, and a missing value is a dash.
 */

import { key } from './hex.mjs';
import { tilesInOrder } from './map.mjs';
import { TREASURY_RESOURCES } from './economy.mjs';
import { experienceLevel, MAX_POINTS } from './army.mjs';

/**
 * The unit lines' shape and order (T-011's D-005, T-012's D-005): `playerId`, `q`, `r`, `type`, `count`,
 * then the unit's `points` and the `level` those points earn, sorted by the first five, with a duplicate
 * `(playerId, q, r, type)` refused rather than printed twice - the sort could order the two lines, but the
 * model would not mean two stacks.
 *
 * The level is written, not left to the reader, because A5 asks for it in the byte form; the points stay
 * the only stored fact, and `parseUnitLine` refuses a line whose level is not the one its points earn.
 */
function unitLines(units) {
  if (!Array.isArray(units)) throw new Error('units must be an array of records');
  const seen = new Set();
  const lines = [];
  for (const unit of units) {
    if (!unit || typeof unit !== 'object') throw new Error('a unit record must be an object');
    const { playerId, q, r, type, count } = unit;
    if (typeof playerId !== 'string' || playerId.length === 0) throw new Error('a unit record needs a player id');
    if (!Number.isInteger(q) || !Number.isInteger(r)) throw new Error(`a unit record needs integer q and r, got ${q},${r}`);
    if (typeof type !== 'string' || type.length === 0) throw new Error('a unit record needs a type');
    if (!Number.isInteger(count) || count < 1) throw new Error(`a unit record needs a positive integer count, got ${count}`);
    const points = unit.points === undefined ? 0 : unit.points;
    if (!Number.isInteger(points) || points < 0 || points > MAX_POINTS) {
      throw new Error(`a unit record needs integer points from 0 to ${MAX_POINTS}, got ${unit.points}`);
    }
    const id = `${playerId}:${q},${r}:${type}`;
    if (seen.has(id)) throw new Error(`two unit records share ${id}; one stack per tile and type`);
    seen.add(id);
    lines.push({ playerId, q, r, type, count, points });
  }
  return lines
    .sort((a, b) => a.playerId.localeCompare(b.playerId) || a.q - b.q || a.r - b.r
      || a.type.localeCompare(b.type) || a.count - b.count)
    .map((unit) => `unit:${unit.playerId}:${unit.q},${unit.r}:${unit.type}:${unit.count}:${unit.points}:${experienceLevel(unit.points)}`);
}

/**
 * `treasury` and `buildings` are optional (T-008's D-004, T-009's D-004): a caller that passes none gets exactly the byte form T-001..T-007
 * had, and a caller that passes one gets the seven `resource:` lines between the player lines and the
 * start lines. Gold is the `player:` line the ledger already writes, and population is the map's own
 * tile lines, so neither is written twice.
 */
export function serializeState({ map, ownership, ledger, treasury, buildings, tick, units }) {
  const lines = [];
  // T-011's D-005: the tick is the state's identity in time, so it is the first line when it is given.
  if (tick !== undefined) {
    if (!Number.isInteger(tick) || tick < 0) throw new Error(`a tick must be a non-negative integer, got ${tick}`);
    lines.push(`tick:${tick}`);
  }
  lines.push(`map:${map.width}x${map.height}:${map.seed}`);
  for (const tile of tilesInOrder(map)) {
    const owner = ownership.ownerOf(tile);
    lines.push(
      `tile:${tile.q},${tile.r}:${tile.terrain}:${tile.population}:${tile.resource}:${owner === null ? '-' : owner}`,
    );
  }
  for (const [playerId, balance] of ledger.entries()) {
    lines.push(`player:${playerId}:${balance}`);
  }
  if (treasury) {
    // The player set is stated, not discovered by reading (O-5): every nation the ledger knows, the
    // treasury knows, or the ownership gave a start tile is written, whether or not anything has read
    // its stocks. A read must never be able to change these bytes.
    const players = new Set(ledger.entries().map(([playerId]) => String(playerId)));
    for (const playerId of treasury.players()) players.add(playerId);
    for (const [playerId] of ownership.startEntries()) players.add(String(playerId));
    const ordered = [...players].sort((a, b) => a.localeCompare(b));
    for (const playerId of ordered) {
      for (const resource of TREASURY_RESOURCES) {
        lines.push(`resource:${playerId}:${resource}:${treasury.balanceOf(playerId, resource)}`);
      }
    }
  }
  if (buildings) {
    for (const building of buildings.entries()) {
      lines.push(`building:${building.playerId}:${building.q},${building.r}:${building.type}:${building.level}`);
    }
  }
  if (units !== undefined) lines.push(...unitLines(units));
  for (const [playerId, tileKey] of ownership.startEntries()) {
    lines.push(`start:${playerId}:${tileKey}`);
  }
  return lines.join('\n');
}

/**
 * Read one unit line back (T-012's A5). The inverse of `unitLines`: the level must be the one the points
 * earn, so a hand-written or hand-edited state cannot carry a level its points do not justify. A refusal
 * starts `malformed:`, the same prefix every other refusal of a written form uses.
 */
export function parseUnitLine(line) {
  const text = String(line ?? '').trim();
  const parts = text.split(':');
  if (parts.length !== 7 || parts[0] !== 'unit') {
    return { ok: false, reason: `malformed: a unit line is unit:<player>:<q>,<r>:<type>:<count>:<points>:<level>, got "${text}"` };
  }
  const [, playerId, tileText, type, countText, pointsText, levelText] = parts;
  const [q, r] = tileText.split(',').map(Number);
  const count = Number(countText);
  const points = Number(pointsText);
  const level = Number(levelText);
  if (typeof playerId !== 'string' || playerId.length === 0) return { ok: false, reason: `malformed: a unit line needs a player id (in "${text}")` };
  if (!Number.isInteger(q) || !Number.isInteger(r)) return { ok: false, reason: `malformed: a unit line needs integer q and r, got ${tileText} (in "${text}")` };
  if (typeof type !== 'string' || type.length === 0) return { ok: false, reason: `malformed: a unit line needs a type (in "${text}")` };
  if (!Number.isInteger(count) || count < 1) return { ok: false, reason: `malformed: a unit line needs a positive integer count, got ${countText} (in "${text}")` };
  if (!Number.isInteger(points) || points < 0 || points > MAX_POINTS) return { ok: false, reason: `malformed: a unit line needs integer points from 0 to ${MAX_POINTS}, got ${pointsText} (in "${text}")` };
  const earned = experienceLevel(points);
  if (level !== earned) {
    return { ok: false, reason: `malformed: ${points} points is level ${earned}, the line says ${levelText} (in "${text}")` };
  }
  return { ok: true, unit: { playerId, q, r, type, count, points } };
}

export { key };
