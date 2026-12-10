/**
 * The muster (T-029, D-001 to D-004).
 *
 * Forces grow with territory and resources over time: each tick a nation's pool gains `unitsPerTick(ownedTiles)`, a man
 * costs `MUSTER_UNITS_PER_MAN` of them, and the man is raised at the first tile with room in a walk outward from the
 * nation's muster point. The pool's unit is a tenth of a tile-second and not a whole one (D-001), so the increment is a
 * whole number at both tick sizes the dials describe - `300 * ownedTiles` today and `ownedTiles` at the 100 ms tick - and
 * nothing is floored per tick: the remainder below a man stays in the counter.
 *
 * The rate is compared in these units and never in seconds (O-4): a second is a float at the dials' tick, and the counter
 * exists so that the comparison can be exact.
 *
 * The cap is the owner's one man a tile (2026-12-09), with the area alternative he asked to compare against beside it
 * behind `GARRISON_CAP_MODE` (D-008) - one branch over three dials, so the two modes can be played side by side instead of
 * argued about. `mode` is that branch made explicit: it defaults to the dial, and a caller that passes one is playing the
 * other mode, which is what lets A4 run both against the same fixture. The cap counts the men the MUSTER raised on a tile,
 * not every man standing there (2.3: "of the raised kind"): a recruited stack is a different road to an army, and counting
 * it would leave the muster with nothing to do in a match where the AI recruits first - measured, and it did.
 *
 * The pool holds at most one man's worth and never banks a burst (D-004): while every owned tile is full the counter stops
 * at `MUSTER_UNITS_PER_MAN`, and the tick a tile frees the banked man goes out and the count resumes from zero.
 */

// One statement per line: the page's build strips these line by line, and a multi-line one is a statement it cannot strip.
import { TICKS_PER_SECOND, TILE_SECONDS_PER_MAN, GARRISON_CAP_PER_TILE } from './dials.mjs';
import { GARRISON_CAP_STACK_PER_TILE, GARRISON_CAP_TOTAL_PER_TILE, GARRISON_CAP_MODE } from './dials.mjs';
import { STEP_SECONDS, STEP_TICKS_NOW } from './clock.mjs';
import { key, distance } from './hex.mjs';
import { recordsAt, recruit } from './army.mjs';

/** What the muster raises: the cheapest line unit, exactly as a `recruit` would (2.3). Everything else still comes from `recruit`. */
export const MUSTER_UNIT = 'infantry';

/** The counter's unit: a tenth of a tile-second, so that one tick's growth is a whole number at both tick sizes (D-001). */
export const MUSTER_UNITS_PER_TILE_SECOND = TICKS_PER_SECOND;

/** One raised man, in the counter's units: 300 tile-seconds is 3000 of them. */
export const MUSTER_UNITS_PER_MAN = TILE_SECONDS_PER_MAN * MUSTER_UNITS_PER_TILE_SECOND;

/**
 * What one tick adds to a nation's pool, in the counter's units (D-001, O-1, O-4).
 *
 * It is the same quantity as `ownedTiles * MUSTER_UNITS_PER_TILE_SECOND * secondsPerTick(stepTicks)`, evaluated in the
 * order that keeps it exact: multiply before dividing, so neither 0.1 nor any other second enters the arithmetic. That is
 * what makes it a whole number at both tick sizes, and it is the only place the increment is computed - a second path
 * that multiplied by a seconds figure would put the float back without any test looking at it (N-1).
 */
export function unitsPerTick(ownedTiles, stepTicks = STEP_TICKS_NOW) {
  if (!Number.isInteger(ownedTiles) || ownedTiles < 0) {
    throw new Error(`unitsPerTick needs a non-negative whole number of owned tiles, got ${JSON.stringify(ownedTiles)}`);
  }
  if (!Number.isInteger(stepTicks) || stepTicks < 1) {
    throw new Error(`unitsPerTick needs a positive whole number of ticks a step, got ${JSON.stringify(stepTicks)}`);
  }
  return (ownedTiles * MUSTER_UNITS_PER_TILE_SECOND * STEP_SECONDS) / stepTicks;
}

/** The men the player holds on one tile, of every type. */
export function menAt(units, playerId, tile) {
  return recordsAt(units, playerId, tile).reduce((sum, record) => sum + record.count, 0);
}

/**
 * How many men the MUSTER raised on a tile - the cap's own subject (2.3: "one man per tile, of the raised kind").
 *
 * A recruited stack on a tile is not the muster's business, so it does not fill the tile for the muster; the two grow a
 * nation's army by different roads. The stored count is read through the men actually standing there, so a raised man who
 * dies or marches off frees his tile by himself rather than leaving a count that says otherwise for ever.
 */
export function raisedOn(state, playerId, tile) {
  const stored = state.musterRaised?.[playerId]?.[key(tile.q, tile.r)] ?? 0;
  return Math.min(stored, menAt(state.units, playerId, tile));
}

/** Record one man the muster raised on a tile, healing the count against the men present first. */
function noteRaised(state, playerId, tile) {
  if (!state.musterRaised) state.musterRaised = {};
  if (!state.musterRaised[playerId]) state.musterRaised[playerId] = {};
  state.musterRaised[playerId][key(tile.q, tile.r)] = raisedOn(state, playerId, tile) + 1;
}

/**
 * The ceilings the mode in force puts on this nation (2.3, D-008): how many men one tile may hold, and how many the
 * nation may hold in total. Under `'per-tile'` the ceiling is per tile and the nation's total is unbounded, because the
 * tiles bound it; under `'area'` the total is `ceil(ownedTiles * GARRISON_CAP_TOTAL_PER_TILE)` and one tile may stack up
 * to `GARRISON_CAP_STACK_PER_TILE`.
 */
export function garrisonLimits({ ownership, playerId, mode = GARRISON_CAP_MODE }) {
  if (mode === 'area') {
    return {
      perTile: GARRISON_CAP_STACK_PER_TILE,
      total: Math.ceil(ownership.countFor(playerId) * GARRISON_CAP_TOTAL_PER_TILE),
    };
  }
  return { perTile: GARRISON_CAP_PER_TILE, total: Number.POSITIVE_INFINITY };
}

/**
 * The nation's own land, nearest the centre first and then by tile key (A3, D-002): a breadth-first walk stated as an
 * order rather than as a queue, so a replay reproduces it exactly and a full centre tile never throttles the army.
 */
export function spillOrder({ ownership, playerId, centre }) {
  if (!centre) return [];
  return ownership
    .ownedTiles(playerId)
    .map(({ q, r }) => ({ q, r }))
    .sort((a, b) => (distance(centre, a) - distance(centre, b)) || (a.q - b.q) || (a.r - b.r));
}

/**
 * Set or move a nation's muster point (A2, D-003). One owned land tile; the refusal is this rule's own words, so a tile
 * the nation does not own and a water tile are told apart from a malformed command.
 */
export function setMusterPoint({ map, ownership, playerId, tile }) {
  const land = map?.tiles?.get(key(tile?.q, tile?.r));
  if (!land) return { ok: false, reason: `tile ${tile?.q},${tile?.r} is not on the map` };
  if (land.terrain === 'water') return { ok: false, reason: `tile ${key(tile.q, tile.r)} is water; a muster point is a land tile` };
  const owner = ownership.ownerOf(tile);
  if (owner !== playerId) {
    return {
      ok: false,
      reason: owner === null
        ? `${playerId} does not own ${key(tile.q, tile.r)}, so it cannot muster there`
        : `${key(tile.q, tile.r)} is ${owner}'s, so ${playerId} cannot muster there`,
    };
  }
  return { ok: true, tile: { q: tile.q, r: tile.r } };
}

/** Which of the nation's tiles will take a man now, and how many men it holds in total. */
function roomFor({ state, playerId, mode }) {
  const centre = state.musterCentre?.[playerId] ?? null;
  const limits = garrisonLimits({ ownership: state.ownership, playerId, mode });
  const tiles = spillOrder({ ownership: state.ownership, playerId, centre });
  let total = 0;
  const open = [];
  for (const tile of tiles) {
    const raised = raisedOn(state, playerId, tile);
    total += raised;
    if (raised < limits.perTile) open.push(tile);
  }
  return { open, total, limits };
}

/**
 * Raise one man at the first tile with room in the spill order, paid for through the recruit the engine already has
 * (2.3: "paying the recruit price through the same `spend`"). A tile the engine refuses - no people left to raise from, a
 * pocket cut off from home - is passed over rather than ending the walk, so a nation is not stalled for ever by the tile
 * nearest its centre.
 */
function placeOne({ state, playerId, mode }) {
  const { open, total, limits } = roomFor({ state, playerId, mode });
  if (total >= limits.total) return { ok: false, reason: `${playerId} is at its ceiling of ${limits.total} men` };
  for (const tile of open) {
    const raised = recruit(state, { type: 'recruit', playerId, tile: { q: tile.q, r: tile.r }, unit: MUSTER_UNIT, count: 1 });
    if (raised.ok) {
      noteRaised(state, playerId, tile);
      return { ok: true, tile: { q: tile.q, r: tile.r }, cost: raised.cost };
    }
  }
  return { ok: false, reason: `${playerId} has no tile that will take a man` };
}

/**
 * One tick of growth for one nation (A1, A5). The pool gains `unitsPerTick`, a man goes out whenever the pool holds a
 * man's worth and a tile will take him, and while every owned tile is full the pool stops at one man's worth.
 *
 * A nation with no muster point grows nothing: the point is a command, and a nation that never sent one has not said
 * where its army should gather (D-003).
 */
export function musterTick({ state, playerId, mode = GARRISON_CAP_MODE }) {
  const centre = state.musterCentre?.[playerId] ?? null;
  if (!centre) return { raised: 0, tile: null, counter: state.muster?.[playerId] ?? 0, reason: `${playerId} has no muster point` };
  const increment = unitsPerTick(state.ownership.countFor(playerId));
  if (!state.muster) state.muster = {};
  let counter = state.muster[playerId] ?? 0;
  let raised = 0;
  let tile = null;

  const { open, total, limits } = roomFor({ state, playerId, mode });
  if (open.length === 0 || total >= limits.total) {
    // Nothing will take a man: the pool holds at one man's worth rather than banking a burst (D-004).
    counter = Math.min(counter + increment, MUSTER_UNITS_PER_MAN);
  } else if (counter >= MUSTER_UNITS_PER_MAN) {
    // A tile has freed: the banked man goes out and the count resumes from zero (A5, D-004).
    const placed = placeOne({ state, playerId, mode });
    if (placed.ok) {
      raised += 1;
      tile = placed.tile;
      counter = 0;
    } else {
      counter = Math.min(counter, MUSTER_UNITS_PER_MAN);
    }
  } else {
    counter += increment;
    while (counter >= MUSTER_UNITS_PER_MAN) {
      const placed = placeOne({ state, playerId, mode });
      if (!placed.ok) {
        counter = Math.min(counter, MUSTER_UNITS_PER_MAN);
        break;
      }
      counter -= MUSTER_UNITS_PER_MAN;
      raised += 1;
      tile = placed.tile;
    }
  }

  state.muster[playerId] = counter;
  return { raised, tile, counter };
}
