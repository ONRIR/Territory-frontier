/**
 * The match harness (T-013, D-004).
 *
 * Two AI nations, one engine, one step at a time. The nations decide **in order**, and each is handed the
 * orders the one before it has already committed, so the second nation plans against the state it will
 * actually meet and never issues a command the engine will refuse (D-002, O-1).
 *
 * The same seed is the same match: `decide` takes no clock and no `Math.random`, and the engine is already
 * deterministic, so a replay needs the arguments and nothing else.
 */

import { createState, step, mapController } from './simulation.mjs';
import { decide } from './ai.mjs';

export const MATCH_SETUP = Object.freeze({ width: 24, height: 18, seed: 7, players: ['p1', 'p2'], budget: 150 });
export const STEP_LIMIT = 40;

/**
 * Is the match over, and who won? Map control is the definition (D-004); a nation with no tiles has no
 * income and cannot come back, so that is the second clause.
 */
export function decided(state) {
  const controller = mapController({ map: state.map, ownership: state.ownership });
  if (controller !== null) return { winner: controller, reason: 'map control' };
  const players = Object.keys(state.taxLevels);
  for (const playerId of players) {
    if (state.ownership.ownedTiles(playerId).length > 0) continue;
    const other = players.find((id) => id !== playerId);
    return { winner: other ?? null, reason: 'no tiles and no income' };
  }
  return null;
}

/**
 * Play a whole match. Returns the final state, the step it stopped on, the decision if there was one, and
 * every command the engine refused - which must be none (A2).
 */
export function runMatch({ seed = MATCH_SETUP.seed, steps = STEP_LIMIT, setup = {} } = {}) {
  const state = createState({ ...MATCH_SETUP, ...setup });
  const players = Object.keys(state.taxLevels);
  const refusals = [];
  const log = [];

  for (let round = 0; round < steps; round += 1) {
    const orders = [];
    for (const playerId of players) orders.push(...decide(state, playerId, seed, orders));
    const { outcomes } = step({ state, commands: orders });
    for (const outcome of outcomes) if (!outcome.ok) refusals.push(outcome);
    log.push({ tick: state.tick, orders: orders.length, outcomes });
    const result = decided(state);
    if (result) return { state, steps: state.tick, result, refusals, log };
  }
  return { state, steps: state.tick, result: null, refusals, log };
}
