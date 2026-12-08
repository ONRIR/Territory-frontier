/**
 * The step engine (T-011).
 *
 * One function advances a match by exactly one step: it applies an ordered command list, records each
 * command's outcome, settles the economy for the nations that ended their step, and advances the tick.
 * `ok` in an outcome means "this took effect", not "this went well": an idle settlement is applied at
 * the tiles-only rate and is `ok: true` with a shortfall (D-003), while `ok: false` means nothing was
 * written (D-004).
 */

import { generateMap, tilesInOrder } from './map.mjs';
import { createOwnership } from './ownership.mjs';
import { createLedger } from './ledger.mjs';
import { createBuildings } from './buildings.mjs';
import { createTreasury, stepEconomy, applyIncome } from './economy.mjs';
import { expand } from './expansion.mjs';
import { validateCommand } from './commands.mjs';
import { recruit, move } from './army.mjs';
import { attritionFor } from './attrition.mjs';

/** The tax level every nation starts at, until a later command changes it (D-001). */
const DEFAULT_TAX = 'medium';

/**
 * A match from a seed alone (D-001): the map from the seed, one start tile per nation by the demo's
 * spread rule, empty stores, tick 0. A replay needs nothing but these arguments and the log.
 */
export function createState({ width, height, seed, players, budget }) {
  if (!Array.isArray(players) || players.length === 0) throw new Error('a match needs at least one nation');
  if (!Number.isInteger(budget) || budget < 0) throw new Error(`a match needs an integer budget, got ${budget}`);
  const map = generateMap({ width, height, seed });
  const ownership = createOwnership();
  const ledger = createLedger(Object.fromEntries(players.map((playerId) => [playerId, budget])));
  const treasury = createTreasury(Object.fromEntries(players.map((playerId) => [playerId, {}])));
  const buildings = createBuildings();
  const land = tilesInOrder(map).filter((tile) => tile.terrain !== 'water');

  players.forEach((playerId, index) => {
    const start = land[Math.floor((land.length * (index + 1)) / (players.length + 1))];
    if (!start) throw new Error(`the map has no land for ${playerId}`);
    const started = ownership.setStart(playerId, start, map);
    if (!started.ok) throw new Error(`${playerId} cannot start at ${start.q},${start.r}: ${started.reason}`);
    const claimed = expand({ map, ownership, ledger, playerId, tile: start });
    if (!claimed.ok) throw new Error(`${playerId} cannot pay for its start tile: ${claimed.reason}`);
  });

  const taxLevels = Object.fromEntries(players.map((playerId) => [playerId, DEFAULT_TAX]));
  return { map, ownership, ledger, treasury, buildings, units: [], taxLevels, tick: 0 };
}

/** Apply one well-formed command through the module that owns its rule. */
function applyCommand(state, command, settled) {
  const { playerId } = command;
  switch (command.type) {
    case 'expand':
      return expand({ map: state.map, ownership: state.ownership, ledger: state.ledger, playerId, tile: command.tile });
    case 'build':
      return state.buildings.build({
        map: state.map,
        ownership: state.ownership,
        ledger: state.ledger,
        treasury: state.treasury,
        playerId,
        tile: command.tile,
        type: command.building,
        level: command.level,
      });
    case 'recruit':
      return recruit(state, command);
    case 'move':
      return move(state, command);
    case 'upgrade':
      return state.buildings.upgrade({
        map: state.map,
        ownership: state.ownership,
        ledger: state.ledger,
        treasury: state.treasury,
        playerId,
        tile: command.tile,
      });
    default: {
      // end-step (D-003): one settlement per nation per step.
      if (settled.has(playerId)) return { ok: false, reason: `${playerId} has already settled this step` };
      const economy = stepEconomy({
        map: state.map,
        ownership: state.ownership,
        ledger: state.ledger,
        treasury: state.treasury,
        buildings: state.buildings,
        units: state.units,
        playerId,
        taxLevel: state.taxLevels[playerId],
      });
      if (!economy.ok && !economy.idle) return { ok: false, reason: economy.reason };
      const applied = applyIncome(
        { map: state.map, ownership: state.ownership, ledger: state.ledger, treasury: state.treasury, playerId },
        economy.income,
      );
      if (!applied.ok) return { ok: false, reason: applied.reason };
      settled.add(playerId);
      return economy.idle
        ? { ok: true, idle: true, shortfall: economy.short, income: economy.income, upkeep: economy.upkeep }
        : { ok: true, idle: false, income: economy.income, upkeep: economy.upkeep };
    }
  }
}

/**
 * One step (A1, A2, D-003, D-004). Mutates `state` in place and returns that same object with the
 * outcome of every command, in order; the tick advances by exactly one whatever happened.
 */
export function step({ state, commands = [], attrition: attritionEnabled = true }) {
  if (!state || typeof state !== 'object') throw new Error('step needs a state');
  if (!Array.isArray(commands)) throw new Error('step needs an array of commands');
  const players = Object.keys(state.taxLevels ?? {});
  const settled = new Set();
  const outcomes = [];
  commands.forEach((command, index) => {
    const checked = validateCommand(command, { players });
    if (!checked.ok) {
      outcomes.push({ index, type: command?.type ?? null, playerId: command?.playerId ?? null, ok: false, reason: checked.reason });
      return;
    }
    const applied = applyCommand(state, command, settled);
    // `applied` is spread first: a rule's return carries its own facts (`unit`, `count`, `attacked`),
    // and `type` in an outcome means the type of the command at this index, for every outcome.
    outcomes.push({ index, playerId: command.playerId, ...applied, type: command.type });
  });

  // T-018 (D-001, as revised): a force with no friendly path home loses a man a step. One call site, after the commands and
  // before the tick, so every rule that moves a unit sees the attrition of the step it was ordered in.
  // `attrition: false` is for the AI's own probes: a probe asks what one order does, not what a whole step does, and a
  // probe that ran the per-step attrition would strip a man from every pocket tile on every candidate it considered,
  // draining the force it was reasoning about and making orders it had just proved legal illegal a probe later.
  const attrition = [];
  for (const playerId of attritionEnabled ? players : []) {
    const lost = attritionFor({ map: state.map, ownership: state.ownership, playerId, units: state.units });
    if (lost.lost > 0) attrition.push({ playerId, ...lost });
  }

  state.tick += 1;
  return { state, outcomes, tick: state.tick, attrition };
}

/**
 * The owner's win condition, as a pure derived predicate (D-007): the nation that owns every tile that
 * has an owner, or null. Derived, so it is in neither the state nor the byte form.
 */
export function mapController({ map, ownership }) {
  if (!map || typeof map.tiles?.has !== 'function') throw new Error('mapController needs a map');
  if (!ownership || typeof ownership.ownerOf !== 'function') throw new Error('mapController needs an ownership');
  const owners = new Set();
  for (const tile of tilesInOrder(map)) {
    const owner = ownership.ownerOf(tile);
    if (owner !== null) owners.add(owner);
    if (owners.size > 1) return null;
  }
  if (owners.size === 0) return null;
  return [...owners][0];
}
