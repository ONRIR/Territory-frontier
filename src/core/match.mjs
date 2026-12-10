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

import { createState, advance, mapController } from './simulation.mjs';
import { MAP_WIDTH, MAP_HEIGHT } from './dials.mjs';
import { decide } from './ai.mjs';
import { key, neighbors } from './hex.mjs';
import { nationUpkeep, nationYield } from './economy.mjs';
import { powerOf } from './combat.mjs';
import { recordsAt, UNIT_TYPES } from './army.mjs';

/**
 * The density is the dials' and not the harness's (T-021, D-010, D-012): `dials.mjs` is the one place
 * `MAP_WIDTH` and `MAP_HEIGHT` are declared, and the harness reads them from there.
 */
export const MATCH_SETUP = Object.freeze({ width: MAP_WIDTH, height: MAP_HEIGHT, seed: 7, players: ['p1', 'p2'], budget: 150 });
export const STEP_LIMIT = 40;

/**
 * Can this nation still gain a tile? A nation gains ground two ways and only two: `expand` onto unowned
 * land it borders, or `move` onto an enemy tile it can beat. Its army can only grow while its income can
 * keep the men (T-008's D-004: a unit costs gold every step for ever), so the force it will ever have is
 * its army at that cap.
 *
 * `cannotRecover` is therefore the narrow question "is there no legal path back", not a count of tiles or
 * steps: no unowned land on its border, an army already at the income's cap, and no adjacent enemy tile
 * that army could beat. Measured on the demo map at seed 7: the loser sits on one tile, recruits to its cap
 * every step, and its whole army loses to the stack holding the next tile along, for seventy-five steps
 * (`evidence/probe-policy.mjs`, and the numbers are in D-008).
 */
export function cannotRecover(state, playerId) {
  const tiles = state.ownership.ownedTiles(playerId);
  if (tiles.length === 0) return true;

  // Room to grow: unowned land on its border means `expand` can still take a tile.
  const grows = tiles.some((tile) => neighbors(tile.q, tile.r).some((neighbour) => {
    const other = state.map.tiles.get(key(neighbour.q, neighbour.r));
    return other !== undefined && other.terrain !== 'water' && state.ownership.ownerOf(other) === null;
  }));
  if (grows) return false;

  // Room to arm: a unit costs 25 gold to raise and 1 a step to keep, so while the bill can still rise by
  // one and the income covers it, the army is not at its ceiling.
  const crop = nationYield({ map: state.map, ownership: state.ownership, playerId, taxLevel: state.taxLevels[playerId], buildings: state.buildings });
  const bill = nationUpkeep({ map: state.map, ownership: state.ownership, playerId, buildings: state.buildings, units: state.units });
  if (crop.ok && bill.ok) {
    const cheapest = Math.min(...Object.values(UNIT_TYPES).map((row) => row.upkeep));
    if (bill.upkeep.gold + cheapest <= crop.yield.gold) return false;
  }

  // A fight it could win: its whole army, on the tile it stands on, against each enemy tile it borders.
  for (const tile of tiles) {
    const force = recordsAt(state.units, playerId, tile);
    if (force.length === 0) continue;
    for (const neighbour of neighbors(tile.q, tile.r)) {
      const target = state.map.tiles.get(key(neighbour.q, neighbour.r));
      if (!target || target.terrain === 'water') continue;
      const owner = state.ownership.ownerOf(target);
      if (owner === null || owner === playerId) continue;
      const attacking = powerOf({ map: state.map, ownership: state.ownership, buildings: state.buildings, playerId, tile: state.map.tiles.get(key(tile.q, tile.r)), units: force, role: 'attacker' });
      const defending = powerOf({ map: state.map, ownership: state.ownership, buildings: state.buildings, playerId: owner, tile: target, units: recordsAt(state.units, owner, target), role: 'defender' });
      if (!attacking.ok || !defending.ok) continue;
      if (attacking.P >= defending.P) return false;
    }
  }
  return true;
}

/**
 * Is the match over, and who won?
 *
 * Two endings, and both are the owner's own rule (D-004: total control, a surrender, or a peace vote):
 * map control, or a surrender - a nation with no legal path back is beaten, and the rule only fires when
 * the other nation can still gain ground, so a mutual stalemate is a draw rather than a surrender.
 */
export function decided(state) {
  const controller = mapController({ map: state.map, ownership: state.ownership });
  if (controller !== null) return { winner: controller, reason: 'map control' };
  const players = Object.keys(state.taxLevels);
  for (const playerId of players) {
    if (!cannotRecover(state, playerId)) continue;
    const other = players.find((id) => id !== playerId);
    if (other === undefined || cannotRecover(state, other)) continue;
    return { winner: other, reason: 'surrender' };
  }
  return null;
}

/**
 * Play a whole match. Returns the final state, the step it stopped on, the decision if there was one, and
 * every command the engine refused - which must be none (A2).
 */
export function runMatch({ seed = MATCH_SETUP.seed, steps = STEP_LIMIT, setup = {}, muster = false } = {}) {
  // The seed is the harness's parameter, not only the setup's: a run asked for a seed must be that seed,
  // or every measurement reports the demo seed's match under a different name.
  const state = createState({ ...MATCH_SETUP, ...setup, seed });
  const players = Object.keys(state.taxLevels);
  const refusals = [];
  const log = [];

  for (let round = 0; round < steps; round += 1) {
    const orders = [];
    // T-029 (D-003, as narrowed): when the match is asked to muster, it sends each nation's muster point on the tile it
    // started from, before its orders. The AI never sends it, so `decide` stays byte-identical and T-028's golden is
    // untouched - what the AI should do with a muster is its own task. Off by default: the harness's measured record
    // (T-014, A3's drawn set) is a record of this match as it was, and a rule added later does not silently rewrite it.
    if (muster) {
      for (const playerId of players) {
        const home = state.ownership.startOf(playerId);
        if (home && state.ownership.ownerOf(home) === playerId) orders.push({ type: 'muster', playerId, tile: { q: home.q, r: home.r } });
      }
    }
    for (const playerId of players) orders.push(...decide(state, playerId, seed, orders));
    // One step is one tick until the tick stops being the step (T-021, D-012): the harness advances the
    // match through the clock rather than calling the step engine directly, so the loop that plays a
    // match is the same call the page's loop will make.
    const { outcomes } = advance({ state, commands: orders, ticks: 1 });
    for (const outcome of outcomes) if (!outcome.ok) refusals.push(outcome);
    // Each nation's gold as it stands after the step, so a test can assert "never negative at any step"
    // against the step it happened in rather than against the final state. Gold is the LEDGER's balance
    // (T-008 D-004); the treasury holds resource stocks and has no gold row at all, which is why filtering
    // the treasury for 'gold' produced an empty map and an assertion that never ran (T-013 O-8, corrected).
    const gold = {};
    for (const playerId of players) gold[playerId] = state.ledger.balanceOf(playerId);
    log.push({ tick: state.tick, orders: orders.length, outcomes, gold });
    const result = decided(state);
    if (result) return { state, steps: state.tick, result, refusals, log };
  }
  // T-014's D-004, the owner's 14:45 ruling: a match not decided within the step limit ends as a DRAW - the
  // third of his three endings - so the harness reports it rather than returning null, and a caller cannot
  // mistake a stalemate for a match still running. The ground each nation holds is part of the record.
  const ground = Object.fromEntries(players.map((playerId) => [playerId, state.ownership.ownedTiles(playerId).length]));
  return { state, steps: state.tick, result: { winner: null, reason: 'draw at the step limit', ground }, refusals, log };
}

/**
 * A3's evidence: play the seeds the record measures, and report every one of them - the outcome, the step,
 * the reason and the ground each nation holds at the limit - so a seed that does not decide is printed
 * next to the ones that do rather than dropped from the table.
 */
export function reportMatches(seeds = [7, 5, 11, 23], steps = STEP_LIMIT) {
  return seeds.map((seed) => {
    const match = runMatch({ seed, steps });
    return {
      seed,
      outcome: match.result.winner ? 'decided' : 'draw',
      step: match.result.winner ? match.steps : steps,
      reason: match.result.reason,
      winner: match.result.winner,
      tiles: {
        p1: match.state.ownership.ownedTiles('p1').length,
        p2: match.state.ownership.ownedTiles('p2').length,
      },
      refusals: match.refusals.length,
    };
  });
}
