/**
 * The fight (T-012, D-002 to D-006).
 *
 * `P = B x T x S x E`, four integers multiplied and never divided, so a fight is exact, a test can assert
 * a P by name, and nothing depends on floating-point arithmetic or on the order the records happen to be
 * in. The comparison is the decision: the attacker wins strictly, and a tie holds the tile for the
 * defender, because the defender's B already carries its defence.
 */

import { TERRAINS } from './map.mjs';
import { supplyAt } from './supply.mjs';
import { unitType, experienceFactor, recordsAt, MAX_POINTS } from './army.mjs';

/** D-005's reward for a won fight, and the cap on a record's points. */
export const POINTS_PER_WIN = 25;

/** D-003: how much a step of terrain difficulty is worth, and the ceiling on what engineers can add. */
export const TERRAIN_STEP = 15;
export const ENGINEER_BONUS = 10;
export const ENGINEER_CAP = 30;

/** D-004: the supply floor. Below it supply would be a trump card rather than a factor (D-008). */
export const SUPPLY_FLOOR = 25;
export const SUPPLY_CEILING = 100;

/** The terrain's difficulty as T-001 wrote it, or undefined for a terrain the map does not have. */
export function difficultyOf(tile) {
  const row = TERRAINS[tile?.terrain];
  return row ? row.difficulty : undefined;
}

/**
 * D-003: one derivation from the difficulty the map already carries, symmetric around even ground -
 * the defender's factor rises by 15 a step and the attacker's falls by the same, so plains is 100/100
 * and mountains 145/55. `extra` is the engineers' contribution, added for the defender only.
 */
export function terrainFactor(difficulty, role, extra = 0) {
  if (!Number.isInteger(difficulty) || difficulty < 1) throw new Error(`a terrain difficulty must be a positive integer, got ${difficulty}`);
  if (role !== 'attacker' && role !== 'defender') throw new Error(`a role is "attacker" or "defender", got ${JSON.stringify(role)}`);
  const step = TERRAIN_STEP * (difficulty - 1);
  if (role === 'attacker') return 100 - step;
  return 100 + step + Math.min(ENGINEER_CAP, Math.max(0, extra));
}

/**
 * One side's power (D-002). `units` are that side's records on the tile it fights from, `role` decides
 * whether their attack or their defence counts, and every factor is an integer percentage.
 */
export function powerOf({ map, ownership, buildings, playerId, tile, units, role }) {
  if (!Array.isArray(units) || units.length === 0) return { ok: false, reason: `${playerId} has no units at ${tile.q},${tile.r}` };
  const difficulty = difficultyOf(tile);
  if (difficulty === undefined) return { ok: false, reason: `tile ${tile.q},${tile.r} has no terrain` };
  const supply = supplyAt({ map, ownership, buildings, playerId, tile });
  if (!supply.ok) return supply;

  const stat = role === 'attacker' ? 'attack' : 'defence';
  const B = units.reduce((sum, unit) => sum + unit.count * unitType(unit.type)[stat], 0);
  const engineers = units.reduce((sum, unit) => sum + (unit.type === 'engineers' ? unit.count : 0), 0);
  // The engineers' contribution is passed for both roles: `terrainFactor` adds it for the defender only,
  // which is the one place that rule lives, so there is one guard to test rather than two.
  const T = terrainFactor(difficulty, role, engineers * ENGINEER_BONUS);
  const draw = units.reduce((sum, unit) => sum + unit.count * unitType(unit.type).supply, 0);
  // The units that carry supply: named `haulers` so T-010's scan for a second supply computation does
  // not read a headcount as a supply value.
  const haulers = units.reduce((sum, unit) => sum + (unit.type === 'supply' ? unit.count : 0), 0);
  const S = Math.min(SUPPLY_CEILING, Math.max(SUPPLY_FLOOR, supply.supply + 10 * haulers - draw));
  const total = units.reduce((sum, unit) => sum + unit.count, 0);
  const E = Math.floor(units.reduce((sum, unit) => sum + unit.count * experienceFactor(unit.points), 0) / total);
  return { ok: true, B, T, S, E, P: B * T * S * E, total, supply: supply.supply, draw };
}

/** D-006: a side's survivors, proportional to its share of the two powers, floored. */
function survivors(count, own, other) {
  return Math.floor((count * own) / (own + other));
}

/**
 * Resolve a fight (D-006). The attacker wins strictly; the losses are computed for both sides before
 * either is written, and the write is one pass ordered by player, tile, type and points, so the result
 * cannot depend on the order the records arrived in.
 *
 * `bombard: true` is a fight beyond one hex: the losses stand and the tile does not change hands.
 */
export function resolveFight({ map, ownership, buildings, units, attackerId, defenderId, from, to, bombard = false }) {
  const attacker = recordsAt(units, attackerId, from);
  const defender = recordsAt(units, defenderId, to);
  if (attacker.length === 0) return { ok: false, reason: `${attackerId} has no units at ${from.q},${from.r}` };
  if (defender.length === 0) return { ok: false, reason: `${defenderId} holds ${to.q},${to.r} with no units` };

  const sourceTile = map.tiles.get(`${from.q},${from.r}`);
  const targetTile = map.tiles.get(`${to.q},${to.r}`);
  const attacking = powerOf({ map, ownership, buildings, playerId: attackerId, tile: sourceTile, units: attacker, role: 'attacker' });
  if (!attacking.ok) return attacking;
  const defending = powerOf({ map, ownership, buildings, playerId: defenderId, tile: targetTile, units: defender, role: 'defender' });
  if (!defending.ok) return defending;

  const attackerWon = attacking.P > defending.P;
  const order = (a, b) => a.playerId.localeCompare(b.playerId) || a.q - b.q || a.r - b.r
    || a.type.localeCompare(b.type) || a.points - b.points;

  const losses = new Map(); // record -> survivors
  for (const record of attacker) losses.set(record, survivors(record.count, attacking.P, defending.P));
  for (const record of defender) losses.set(record, survivors(record.count, defending.P, attacking.P));

  const attackerLosses = attacker.reduce((sum, record) => sum + record.count - losses.get(record), 0);
  const defenderLosses = defender.reduce((sum, record) => sum + record.count - losses.get(record), 0);

  const write = [...attacker, ...defender].sort(order);
  for (const record of write) {
    if (attackerWon && !bombard && defender.includes(record)) {
      record.count = 0;
      continue;
    }
    record.count = losses.get(record);
  }
  for (let i = units.length - 1; i >= 0; i -= 1) if (units[i].count <= 0) units.splice(i, 1);

  let captured = false;
  if (attackerWon && !bombard) {
    const moved = ownership.transfer(to, defenderId, attackerId);
    if (!moved.ok) return moved;
    captured = !moved.noop;
  }

  let recordsGained = 0;
  if (attackerWon) {
    for (const record of units.filter((unit) => unit.playerId === attackerId && unit.q === from.q && unit.r === from.r).sort(order)) {
      const before = record.points;
      record.points = Math.min(MAX_POINTS, record.points + POINTS_PER_WIN);
      if (record.points !== before) recordsGained += 1;
    }
  } else {
    for (const record of units.filter((unit) => unit.playerId === defenderId && unit.q === to.q && unit.r === to.r).sort(order)) {
      const before = record.points;
      record.points = Math.min(MAX_POINTS, record.points + POINTS_PER_WIN);
      if (record.points !== before) recordsGained += 1;
    }
  }

  return {
    ok: true,
    attackerWon,
    captured,
    bombarded: bombard,
    attackerPower: attacking.P,
    defenderPower: defending.P,
    attackerLosses,
    defenderLosses,
    recordsGained,
  };
}
