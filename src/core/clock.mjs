/**
 * The clock (T-021, D-003, D-012).
 *
 * Time enters the engine here and nowhere else. The tick counter is the only clock - nothing in this
 * module reads a wall clock, so a replay is still `(seed, log)` (D-003) - and every duration is read
 * from `dials.mjs` rather than written into whichever module happens to need it.
 *
 * Today one step is one tick (T-011 A1: a step advances the tick by exactly one), so `step()` is
 * `advance` over a single tick and the tick counter is the step counter. `TICKS_PER_STEP` names the
 * window a step is measured in once the tick becomes the 100 ms tick the dials describe; the
 * settlement below is already written against that window rather than against the step counter, so
 * the split moves one call site instead of moving the economy's reach.
 *
 * The march's arrival arithmetic joins this module with the march itself (stage 5).
 */

import { TICKS_PER_SECOND, TICKS_PER_STEP } from './dials.mjs';
import { stepEconomy, applyIncome } from './economy.mjs';

/** One tick, and one step, in seconds. */
export const TICK_SECONDS = 1 / TICKS_PER_SECOND;
export const STEP_SECONDS = TICKS_PER_STEP / TICKS_PER_SECOND;

/**
 * How many ticks one step is today (T-011 A1: a step advances the tick by exactly one). It is a constant rather than a
 * literal in `step()` so that the day the tick stops being the step, one number moves and every per-second rate follows
 * instead of every rate being re-derived by hand (T-029, D-001).
 */
export const STEP_TICKS_NOW = 1;

/**
 * How much game time one tick is, in seconds (T-029, D-001): 30 today, and 0.1 when the tick is the dials' 100 ms tick.
 * Every per-second rate reads the tick through this function rather than assuming a tick is a second, and `stepTicks` is
 * how many ticks a step is - `STEP_TICKS_NOW` for the match as it is played - so both sizes are reachable from a test
 * today rather than only on the day the constant moves. It is derived from `STEP_SECONDS` and the dials rather than
 * written as a second home for the same conversion.
 */
export function secondsPerTick(stepTicks = STEP_TICKS_NOW) {
  if (!Number.isInteger(stepTicks) || stepTicks < 1) {
    throw new Error(`secondsPerTick needs a positive whole number of ticks a step, got ${JSON.stringify(stepTicks)}`);
  }
  return STEP_SECONDS / stepTicks;
}

/** Whole ticks for a duration in seconds, to the nearest tick the engine can represent. */
export function ticksFor(seconds) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) {
    throw new Error(`ticksFor needs a finite, non-negative number of seconds, got ${JSON.stringify(seconds)}`);
  }
  return Math.round(seconds * TICKS_PER_SECOND);
}

/** A tick count as seconds. The inverse of `ticksFor`, and exact for the dials' own values. */
export function secondsFor(ticks) {
  if (!Number.isInteger(ticks) || ticks < 0) {
    throw new Error(`secondsFor needs a non-negative integer tick count, got ${JSON.stringify(ticks)}`);
  }
  return ticks / TICKS_PER_SECOND;
}

/** Is this tick the close of a settlement window? Tick 0 starts the first window; it does not close one. */
export function isStepBoundary(tick) {
  return tick > 0 && tick % TICKS_PER_STEP === 0;
}

/** Which step a tick falls in, counting from zero. */
export function stepOf(tick) {
  if (!Number.isInteger(tick) || tick < 0) {
    throw new Error(`stepOf needs a non-negative integer tick, got ${JSON.stringify(tick)}`);
  }
  return Math.floor(tick / TICKS_PER_STEP);
}

/**
 * Settle one nation, once, at the step's boundary (D-003): the economy is reached from the clock
 * rather than from the command that asked for it, and a nation that has already settled this step
 * is refused rather than settled twice. Returns the outcome the caller records for that command.
 */
export function settleStep({ state, playerId, settled }) {
  if (!settled || typeof settled.has !== 'function') throw new Error("settleStep needs the step's settled set");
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
