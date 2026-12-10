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
import { createTreasury } from './economy.mjs';
import { settleStep, isStepBoundary, STEP_TICKS_NOW } from './clock.mjs';
import { musterTick, setMusterPoint } from './muster.mjs';
import { frontTick, setAttack } from './front.mjs';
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
  // T-029 (D-001, D-003): the muster pool in the counter's units, and the muster point each nation chose - null until it
  // sends one, so a nation that never sent the command grows nothing. Both are derived from (seed, log) and the tick, so
  // neither is in the byte form (serialize.mjs), and the replay test proves that rather than assuming it.
  const muster = Object.fromEntries(players.map((playerId) => [playerId, 0]));
  const musterCentre = Object.fromEntries(players.map((playerId) => [playerId, null]));
  // How many men the muster raised on each tile: the cap's own subject (2.3, "of the raised kind"). Empty until the first
  // man is raised, and read back through the men standing there so a raised man who dies or marches off frees his tile.
  const musterRaised = Object.fromEntries(players.map((playerId) => [playerId, {}]));
  // T-031 (D-001): `front` is empty until a nation sends an `attack`, derived from (seed, log, tick) and not in the byte form.
  return { map, ownership, ledger, treasury, buildings, units: [], taxLevels, muster, musterCentre, musterRaised, front: {}, tick: 0 };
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
    case 'muster': {
      // T-029 (D-003): the centre is player intent, so it is a command like the rest - validated here, logged like the
      // rest, and reproduced by a replay from (seed, log) with nothing else.
      const set = setMusterPoint({ map: state.map, ownership: state.ownership, playerId, tile: command.tile });
      if (!set.ok) return set;
      if (!state.musterCentre) state.musterCentre = {};
      state.musterCentre[playerId] = set.tile;
      return { ok: true, centre: set.tile };
    }
    case 'attack':
      // T-031 (D-001): the order is player intent, so it is a command like the rest - validated, logged and replayed.
      return setAttack({ state, playerId, target: command.target, ratio: command.ratio });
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
      // end-step (D-003): one settlement per nation per step. The command asks for it and the tick loop
      // performs it through the clock (T-021, 2.1), so the economy is reached from the clock rather than
      // from the command that requested it; the refusal and the outcome it produces are unchanged.
      if (settled.has(playerId)) return { ok: false, reason: `${playerId} has already settled this step` };
      return { ok: true, settlement: playerId };
    }
  }
}

/**
 * The clock's primitive (T-021, 2.1): run `ticks` ticks of one match, applying each tick's commands in
 * order and settling the nations that ended their step. `step()` is this over a single tick, so the
 * harness, the AI's probes and every scenario test keep the call they already had.
 *
 * A command's `at` is the tick it was issued on: it is applied on that tick, and a command naming an
 * earlier tick is refused rather than applied late - a command is validated before anything is
 * written (D-002). A command with no `at` was issued now and is applied on the first tick of the call.
 * A command whose tick has not come yet is left for a later call and counted in `pending`, so nothing
 * is dropped in silence.
 *
 * `windowsClosed` counts the settlement windows this call closed: zero for a single tick, one for a
 * step's worth of ticks. Nothing settles on that count yet - the end-step command asks for its own
 * settlement - and it is what the page's loop will read when the tick stops being the step (D-012).
 */
export function advance({ state, commands = [], ticks = 1, attrition: attritionEnabled = true, muster: musterEnabled = true, front: frontEnabled = true }) {
  if (!state || typeof state !== 'object') throw new Error('advance needs a state');
  if (!Array.isArray(commands)) throw new Error('advance needs an array of commands');
  if (!Number.isInteger(ticks) || ticks < 1) {
    throw new Error(`advance needs a positive whole number of ticks, got ${JSON.stringify(ticks)}`);
  }
  const players = Object.keys(state.taxLevels ?? {});
  const first = state.tick;
  const last = first + ticks;
  const outcomes = [];
  const attrition = [];
  const mustered = [];
  const fronts = [];
  let windowsClosed = 0;

  // Where each command belongs: its own tick when it carries a well-formed `at` that is not in the
  // past, otherwise the first tick of this call - so a malformed or stale `at` is refused by the
  // validator, in the tick it was meant for, rather than dropped by the scheduler.
  const scheduled = commands.map((command, index) => {
    const at = command?.at;
    if (Number.isInteger(at) && at >= last) return { command, index, at: null };
    const usable = Number.isInteger(at) && at >= first;
    return { command, index, at: usable ? at : first };
  });
  const pending = scheduled.filter((entry) => entry.at === null).length;

  for (let tick = first; tick < last; tick += 1) {
    const settled = new Set();
    for (const { command, index, at } of scheduled) {
      if (at !== tick) continue;
      const checked = validateCommand(command, { players, tick });
      if (!checked.ok) {
        outcomes.push({ index, type: command?.type ?? null, playerId: command?.playerId ?? null, ok: false, reason: checked.reason });
        continue;
      }
      const applied = applyCommand(state, command, settled);
      if (applied.settlement !== undefined) {
        const settlement = settleStep({ state, playerId: applied.settlement, settled });
        outcomes.push({ index, playerId: command.playerId, ...settlement, type: command.type });
        continue;
      }
      // `applied` is spread first: a rule's return carries its own facts (`unit`, `count`, `attacked`),
      // and `type` in an outcome means the type of the command at this index, for every outcome.
      outcomes.push({ index, playerId: command.playerId, ...applied, type: command.type });
    }

    // T-029 (A1, A5): the muster grows once a tick, after the tick's commands, so a `muster` sent on a tick is the point
    // that tick's growth spills from. It is inside the loop rather than beside the step for exactly the reason O-6 gave:
    // a rule that runs per step when it is written per tick is green only while a step is one tick.
    // `muster: false` is for the AI's own probes, for the same reason `attrition: false` is: a probe asks what one order
    // does, not what a whole tick grows, and a probe that mustered would hand the AI men the live state has not raised -
    // which is exactly how its move orders came to be refused (measured at seed 7).
    if (musterEnabled) for (const playerId of players) mustered.push({ playerId, ...musterTick({ state, playerId }) });

    // T-031 (A1, D-003): the front runs inside the tick, after the tick's commands and beside the muster, for the same
    // reason the muster does: a rule written per tick and run per step is green only while a step is one tick. A nation
    // with no attack order costs one property read. `front: false` is for the AI's probes, as `muster: false` is.
    if (frontEnabled && state.front) {
      for (const playerId of players) {
        const ran = frontTick({ state, playerId });
        if (ran.taken.length > 0) fronts.push({ playerId, tick, taken: ran.taken });
      }
    }
    state.tick += 1;
    if (isStepBoundary(state.tick)) windowsClosed += 1;
  }

  // T-018 (D-001, as revised): a force with no friendly path home loses a man a STEP, and this call sits outside the tick
  // loop for exactly that reason (O-6). One `advance` call is one step, so a call over a step's 300 ticks costs one man and
  // not 300; the first version of this stage had the loop inside, which was green only because every caller passed
  // `ticks: 1`. It is still after the commands and after the tick, so every rule that moves a unit sees the attrition of
  // the step it was ordered in.
  // `attrition: false` is for the AI's own probes: a probe asks what one order does, not what a whole step does, and a
  // probe that ran the per-step attrition would strip a man from every pocket tile on every candidate it considered,
  // draining the force it was reasoning about and making orders it had just proved legal illegal a probe later.
  for (const playerId of attritionEnabled ? players : []) {
    const lost = attritionFor({ map: state.map, ownership: state.ownership, playerId, units: state.units });
    if (lost.lost > 0) attrition.push({ playerId, ...lost });
  }

  return { state, outcomes, tick: state.tick, attrition, mustered, fronts, windowsClosed, pending };
}

/**
 * One step (A1, A2, D-003, D-004): `advance` over a single tick. Mutates `state` in place and returns
 * that same object with the outcome of every command, in order; the tick advances by exactly one
 * whatever happened.
 */
export function step({ state, commands = [], attrition: attritionEnabled = true, muster: musterEnabled = true, front: frontEnabled = true }) {
  return advance({ state, commands, ticks: STEP_TICKS_NOW, attrition: attritionEnabled, muster: musterEnabled, front: frontEnabled });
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
