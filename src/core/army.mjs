/**
 * The land army (T-012, D-001, D-005, D-007).
 *
 * Eight unit types, one table, integers only. This module owns what a unit *is* - its type, its stack on
 * a tile, its experience - and the two commands that change the army: `recruit` and `move`. What happens
 * when a move meets another nation's tile is `combat.mjs`.
 *
 * Two types are priced for their effect on a factor rather than for their attributes: `supply` for the
 * supply factor and `engineers` for the terrain factor (D-001). Their attack and defence are deliberately
 * poor, and a reader comparing columns alone would conclude engineers are a worse infantry.
 */

import { key } from './hex.mjs';
import { pocketTiles } from './attrition.mjs';
import { tileAt } from './map.mjs';
import { distance } from './hex.mjs';
import { spend } from './economy.mjs';
import { resolveFight } from './combat.mjs';

/** D-001's table. Cost, attack, defence, speed (hexes a step), range (hexes), supply draw, gold upkeep. */
export const UNIT_TYPES = Object.freeze({
  infantry: Object.freeze({ cost: 25, attack: 6, defence: 8, speed: 1, range: 1, supply: 1, upkeep: 1 }),
  recon: Object.freeze({ cost: 25, attack: 3, defence: 4, speed: 3, range: 4, supply: 1, upkeep: 1 }),
  supply: Object.freeze({ cost: 30, attack: 1, defence: 4, speed: 2, range: 1, supply: 0, upkeep: 1 }),
  engineers: Object.freeze({ cost: 30, attack: 2, defence: 10, speed: 1, range: 1, supply: 1, upkeep: 1 }),
  'anti-air': Object.freeze({ cost: 40, attack: 4, defence: 9, speed: 1, range: 2, supply: 1, upkeep: 1 }),
  artillery: Object.freeze({ cost: 45, attack: 12, defence: 3, speed: 1, range: 3, supply: 2, upkeep: 2 }),
  tanks: Object.freeze({ cost: 50, attack: 14, defence: 10, speed: 2, range: 1, supply: 3, upkeep: 2 }),
  'special-forces': Object.freeze({ cost: 50, attack: 9, defence: 7, speed: 2, range: 1, supply: 2, upkeep: 2 }),
});

export const UNIT_TYPE_NAMES = Object.freeze(Object.keys(UNIT_TYPES));

/** The table row for a type, or undefined for a type that is not in it - every caller refuses on undefined. */
export function unitType(type) {
  return typeof type === 'string' && Object.hasOwn(UNIT_TYPES, type) ? UNIT_TYPES[type] : undefined;
}

/** D-005: the four boundaries section 4.3 draws, and the five levels they make. */
export const POINTS_PER_LEVEL = 25;
export const MAX_POINTS = 100;
export const ARMY_MAX_LEVEL = 5;

/** D-005: 0-24 level 1, 25-49 level 2, 50-74 level 3, 75-99 level 4, 100 level 5. */
export function experienceLevel(points) {
  if (!Number.isInteger(points) || points < 0 || points > MAX_POINTS) {
    throw new Error(`experience points must be an integer from 0 to ${MAX_POINTS}, got ${points}`);
  }
  return 1 + Math.min(ARMY_MAX_LEVEL - 1, Math.floor(points / POINTS_PER_LEVEL));
}

/** D-005: 100, 110, 120, 135, 150 per cent for levels 1 to 5 - 1.5x at the top, deliberately limited. */
export function experienceFactor(points) {
  return [100, 110, 120, 135, 150][experienceLevel(points) - 1];
}

/** Every record the player has on a tile, in the order the state holds them. */
export function recordsAt(units, playerId, tile) {
  return units.filter((unit) => unit.playerId === playerId && unit.q === tile.q && unit.r === tile.r);
}

/** How many of one type the player has on a tile. */
export function countAt(units, playerId, tile, type) {
  const record = units.find((unit) => unit.playerId === playerId && unit.q === tile.q && unit.r === tile.r && unit.type === type);
  return record ? record.count : 0;
}

/** Every record the player has anywhere. */
export function recordsOf(units, playerId) {
  return units.filter((unit) => unit.playerId === playerId);
}

/** The gold a nation's army costs per step (D-001). `nationUpkeep` adds this to the buildings' bill. */
export function armyUpkeep(units, playerId) {
  return recordsOf(units, playerId).reduce((sum, unit) => sum + unit.count * UNIT_TYPES[unit.type].upkeep, 0);
}

/**
 * Add `count` of `type` to the player's stack on a tile, merging into the record already there.
 *
 * Merging is a weighted average of the two records' points, floored - the byte form allows one record per
 * tile and type (T-011's D-005), so a join has to state one experience for the joined stack rather than
 * keep two. A record that did not exist starts at 0 points.
 */
function joinStack(units, { playerId, tile, type, count, points = 0 }) {
  const existing = units.find((unit) => unit.playerId === playerId && unit.q === tile.q && unit.r === tile.r && unit.type === type);
  if (!existing) {
    units.push({ playerId, q: tile.q, r: tile.r, type, count, points });
    return;
  }
  const total = existing.count + count;
  existing.points = Math.floor((existing.count * existing.points + count * points) / total);
  existing.count = total;
}

/** Remove `count` of `type` from the stack, deleting the record when the last one leaves. */
function leaveStack(units, { playerId, tile, type, count }) {
  const index = units.findIndex((unit) => unit.playerId === playerId && unit.q === tile.q && unit.r === tile.r && unit.type === type);
  if (index < 0) return;
  const record = units[index];
  record.count -= count;
  if (record.count <= 0) units.splice(index, 1);
}

const refuse = (reason) => ({ ok: false, reason });

/**
 * `recruit <player> <q>,<r> <type> <count>` (D-007), refusals in the record's order: unknown type,
 * a count that is not a positive integer, a tile that is not on the map or is water, a tile the player
 * does not own, the tile's population as a ceiling, and then the cost through the economy's
 * all-or-nothing spend. Nothing is written before the last check passes.
 */
export function recruit(state, command, pockets = null) {
  const { playerId, tile, count } = command;
  const type = command.unit;
  const row = unitType(type);
  if (!row) return refuse(`${JSON.stringify(type)} is not a unit type; the eight are ${UNIT_TYPE_NAMES.join(', ')}`);
  if (!Number.isInteger(count) || count < 1) return refuse(`a recruit needs a positive integer count, got ${count}`);
  const land = tileAt(state.map, tile?.q, tile?.r);
  if (!land) return refuse(`tile ${tile?.q},${tile?.r} is not on the map`);
  if (land.terrain === 'water') return refuse(`tile ${key(tile.q, tile.r)} is water; land units need land`);
  if (state.ownership.ownerOf(tile) !== playerId) {
    return refuse(`${playerId} does not own ${key(tile.q, tile.r)}, so it cannot recruit there`);
  }
  // T-018 (D-001): a tile cut off from its nation's home is a pocket, and no recruit goes into one. The rule lives here so the
  // refusal is the engine's own and the AI's legality-by-construction keeps working: a refused recruit is a command the AI
  // will not issue once it asks the engine.
  const pocketSet = pockets ?? pocketTiles({ map: state.map, ownership: state.ownership, playerId });
  if (pocketSet.has(key(tile.q, tile.r))) {
    return refuse(`${key(tile.q, tile.r)} is cut off from ${playerId}'s home; no recruit can reach it`);
  }
  if (land.population < count) {
    return refuse(`${key(tile.q, tile.r)} holds ${land.population} people, cannot raise ${count} recruits`);
  }
  const paid = spend({ map: state.map, ownership: state.ownership, ledger: state.ledger, treasury: state.treasury, playerId }, { gold: row.cost * count });
  if (!paid.ok) return refuse(paid.reason);
  joinStack(state.units, { playerId, tile, type, count });
  return { ok: true, unit: type, count, cost: row.cost * count };
}

/**
 * `move <player> <q>,<r> <toQ>,<toR> <type> <count>` (D-007).
 *
 * The destination is classified before anything limits the move, because speed and range answer different
 * questions: speed is how far a unit walks, range is how far it shoots. A move onto the player's own tile
 * or onto another nation's tile at distance 1 is limited by speed; a move onto another nation's tile
 * beyond one hex is limited by range alone. A type whose range is 1 can never bombard.
 */
export function move(state, command) {
  const { playerId, from, to, count } = command;
  const type = command.unit;
  const row = unitType(type);
  if (!row) return refuse(`${JSON.stringify(type)} is not a unit type; the eight are ${UNIT_TYPE_NAMES.join(', ')}`);
  if (!Number.isInteger(count) || count < 1) return refuse(`a move needs a positive integer count, got ${count}`);
  const source = tileAt(state.map, from?.q, from?.r);
  if (!source) return refuse(`tile ${from?.q},${from?.r} is not on the map`);
  const target = tileAt(state.map, to?.q, to?.r);
  if (!target) return refuse(`tile ${to?.q},${to?.r} is not on the map`);
  if (state.ownership.ownerOf(from) !== playerId) {
    return refuse(`${playerId} does not own ${key(from.q, from.r)}, so it has nothing to move from there`);
  }
  if (countAt(state.units, playerId, from, type) < count) {
    return refuse(`${key(from.q, from.r)} holds ${countAt(state.units, playerId, from, type)} ${type}, cannot move ${count}`);
  }

  const steps = distance(from, to);
  const owner = state.ownership.ownerOf(to);

  // The destination first: water and unowned land are refused before any limit is read.
  if (target.terrain === 'water') return refuse(`tile ${key(to.q, to.r)} is water; land units need land`);
  if (owner === null) {
    return refuse(`${key(to.q, to.r)} is unowned; taking it is expand's job, not a move`);
  }

  if (owner === playerId) {
    if (steps > row.speed) return refuse(`${type} moves ${row.speed} hexes a step, ${key(to.q, to.r)} is ${steps} away`);
    const record = state.units.find((unit) => unit.playerId === playerId && unit.q === from.q && unit.r === from.r && unit.type === type);
    joinStack(state.units, { playerId, tile: to, type, count, points: record.points });
    leaveStack(state.units, { playerId, tile: from, type, count });
    return { ok: true, joined: true, from: key(from.q, from.r), to: key(to.q, to.r), unit: type, count };
  }

  // Another nation's tile.
  if (steps === 1) {
    // A tile nobody is holding is a walk-in (T-013's D-007, the requester's ruling): the group takes the
    // tile with no fight, no loss on either side and no experience points, because there is nobody to
    // fight. Without it a tile whose stack was destroyed could never change hands, and map control - the
    // owner's win condition - would be unreachable.
    if (recordsAt(state.units, owner, to).length === 0) {
      const record = state.units.find((unit) => unit.playerId === playerId && unit.q === from.q && unit.r === from.r && unit.type === type);
      const moving = Math.min(count, record ? record.count : 0);
      state.ownership.transfer(to, owner, playerId);
      if (moving > 0) {
        joinStack(state.units, { playerId, tile: to, type, count: moving, points: record.points });
        leaveStack(state.units, { playerId, tile: from, type, count: moving });
      }
      return { ok: true, captured: true, undefended: true, from: key(from.q, from.r), to: key(to.q, to.r), unit: type, count: moving };
    }
    const fight = resolveFight({ map: state.map, ownership: state.ownership, buildings: state.buildings, units: state.units, attackerId: playerId, defenderId: owner, from, to });
    if (!fight.ok) return fight;
    if (fight.captured) {
      // The group that advances is what survived the fight, not the count that was ordered forward: a
      // capture after heavy losses moves the survivors, and a capture by a group that was wiped out
      // moves nobody - the tile changes hands and stays empty.
      const record = state.units.find((unit) => unit.playerId === playerId && unit.q === from.q && unit.r === from.r && unit.type === type);
      const moving = Math.min(count, record ? record.count : 0);
      if (moving > 0) {
        joinStack(state.units, { playerId, tile: to, type, count: moving, points: record.points });
        leaveStack(state.units, { playerId, tile: from, type, count: moving });
      }
    }
    return { ok: true, attacked: true, ...fight };
  }

  if (steps > row.range) {
    return refuse(`${type} shoots ${row.range} hexes, ${key(to.q, to.r)} is ${steps} away`);
  }
  const fight = resolveFight({ map: state.map, ownership: state.ownership, buildings: state.buildings, units: state.units, attackerId: playerId, defenderId: owner, from, to, bombard: true });
  if (!fight.ok) return fight;
  return { ok: true, bombarded: true, ...fight };
}
