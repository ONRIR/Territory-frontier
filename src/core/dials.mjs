/**
 * The dials (T-021, D-006, D-010, D-012).
 *
 * The numbers the owner asked to be able to change, in one module and nowhere else: the map's
 * density, the march pace, the growth rate, the cap, the decision cadence, and the clock each of
 * them is measured in. Constants only - no function, no state, no dependencies - because almost every
 * module depends on this one, and the moment it reads a state it becomes a cycle in the module
 * graph (D-006).
 *
 * A test holds the rule rather than the numbers: it reads every file under `src/` and fails if any
 * of these eleven names is declared anywhere but here, and it checks the arithmetic the owner's
 * points imply so that a dial moved without its consequence being thought about is a red gate.
 */

/**
 * His density, as a changeable constant and not a buried number (D-010). 24 and 18 until stage 4
 * moves both to 72 and 54 in the commit that pays for them - the worker, the cadence and the
 * step's per-order payment (D-012) - so that the suite's cost does not follow the game's density.
 */
export const MAP_WIDTH = 24;
export const MAP_HEIGHT = 18;

/** The clock every dial below is measured in: ten 100 ms ticks a second, 300 to a 30-second step. */
export const TICKS_PER_SECOND = 10;
export const TICKS_PER_STEP = 300;

/** One hop of a march every 17 ticks: a 72-wide map is crossed in about two minutes (D-007). */
export const MARCH_TICKS_PER_HEX = 17;

/** Tile-seconds one man costs to raise: at the measured 150 tiles, half a man a second (2.3). */
export const TILE_SECONDS_PER_MAN = 300;

/**
 * His cap of 2026-12-09: one raised man per tile. The area alternative is three names beside it, so
 * the two can be played side by side instead of argued about (D-008): `GARRISON_CAP_TOTAL_PER_TILE`
 * is the area mode's ceiling per owned tile, `GARRISON_CAP_STACK_PER_TILE` the stack it allows, and
 * `GARRISON_CAP_MODE` chooses between them.
 */
export const GARRISON_CAP_PER_TILE = 1;
export const GARRISON_CAP_STACK_PER_TILE = 3;
export const GARRISON_CAP_MODE = 'per-tile';
export const GARRISON_CAP_TOTAL_PER_TILE = 1;

/**
 * How often one nation's decision runs, in seconds (D-009). The cadence in force until he sets it is
 * the 30-second cycle the economy already settles on; the floor is the measured worst decision, 3.4
 * to 5.5 seconds once the AI's own orders have grown the nation.
 */
export const AI_DECISION_SECONDS = 30;

/**
 * The expansion front (T-031, D-003, D-005). `FRONT_HEXES_PER_GAME_SECOND` is a hypothesis with no video behind it: two
 * seconds of game time for a plain hex, chosen so that a match crosses today's map in about fourteen game-minutes, and
 * stage 2 calibrates it. `FRONT_HEX_COST` is what a plain hex takes from the budget, so a dearer hex costs
 * `FRONT_HEX_COST * FRONT_TERRAIN_COST[terrain]`. `FRONT_LOSS_SHARE` scales the men the attacker pays per hex.
 * `NEIGHBOUR_WEIGHT` and the terrain costs are the priority's coefficients, ours and untried.
 */
export const FRONT_HEXES_PER_GAME_SECOND = 0.5;
export const FRONT_HEX_COST = 1;
export const FRONT_LOSS_SHARE = 1;
export const NEIGHBOUR_WEIGHT = 0.35;
export const FRONT_TERRAIN_COST = Object.freeze({ plains: 1, river: 1, forest: 1.5, desert: 1.5, mountains: 2 });
