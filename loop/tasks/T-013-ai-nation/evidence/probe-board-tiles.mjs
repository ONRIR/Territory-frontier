/**
 * The board column of D-008's A3 table, measured rather than transcribed (O-9).
 *
 * The table first carried 404 for every seed, which is seed 23's number copied into the other rows. Each
 * seed builds its own map (`createState` takes the seed), so each has its own land count. Run:
 *
 *   node loop/tasks/T-013-ai-nation/evidence/probe-board-tiles.mjs
 *
 * Prints, per seed: land tiles and total tiles. Expected: 23 -> 404, 5 -> 389, 11 -> 386, 7 -> 400 (the
 * demo map), each out of 432 tiles on the 24x18 board from MATCH_SETUP.
 */
import { createState } from '../../../../src/core/simulation.mjs';
import { MATCH_SETUP } from '../../../../src/core/match.mjs';
import { tilesInOrder } from '../../../../src/core/map.mjs';

for (const seed of [23, 5, 11, 7]) {
  const state = createState({ ...MATCH_SETUP, seed });
  const tiles = tilesInOrder(state.map);
  const land = tiles.filter((tile) => tile.terrain !== 'water').length;
  console.log(`seed ${seed}: ${land} land tiles of ${tiles.length}`);
}
