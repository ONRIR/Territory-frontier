/**
 * The pace to total control, as D-005 states it. Run: node loop/tasks/T-008-economy/evidence/pace.mjs
 *
 * D-005's table has to be re-runnable, not a number a reader has to trust. This is the script the
 * record's table comes from, and the method is fixed here so the table cannot drift from it:
 *
 *  - the map is `generateMap({ width: 24, height: 18, seed: 7 })`; land is every non-water tile (400);
 *  - a one-tile start is the land tile with the highest population, ties in map order;
 *  - a forty-tile start is the demo map's own p1 territory (`demoWorld(DEMO)`), which is the opening
 *    position D-001 measures - 40 tiles, 222 population. Revision 1 of this script grew a start
 *    territory from the richest tiles instead, which gave it 40 tiles of far more population than the
 *    opening position has, and that is why its numbers were higher than a reader who used the demo's
 *    territory got;
 *  - the ledger starts at `reserve` gold and the treasury empty;
 *  - one step is: credit the net gold `nationIncome` reports at the medium tax level (the yield less
 *    the upkeep, so upkeep is charged before anything is bought), then repeatedly take the cheapest
 *    adjacent unowned tile the balance covers, ties in map order, until nothing is affordable;
 *  - the match is over when the nation owns every land tile; the step it happens on is the answer.
 *
 * Nothing is spent on buildings or units, so this is the fastest a nation can cover the map, not a
 * prediction of a real match.
 */

import { generateMap, tilesInOrder } from '../../../../src/core/map.mjs';
import { createOwnership } from '../../../../src/core/ownership.mjs';
import { createLedger } from '../../../../src/core/ledger.mjs';
import { neighbors } from '../../../../src/core/hex.mjs';
import { expand, expansionCost } from '../../../../src/core/expansion.mjs';
import { createTreasury, nationIncome } from '../../../../src/core/economy.mjs';
import { DEMO, demoWorld } from '../../../../src/ui/screen.mjs';

const MAP = generateMap({ width: 24, height: 18, seed: 7 });
const LAND = tilesInOrder(MAP).filter((tile) => tile.terrain !== 'water');
const ORDER = new Map(LAND.map((tile, index) => [`${tile.q},${tile.r}`, index]));
const byMapOrder = (a, b) => ORDER.get(`${a.q},${a.r}`) - ORDER.get(`${b.q},${b.r}`);

export function pace({ startTiles = 1, reserve = 0, taxLevel = 'medium' } = {}) {
  const ownership = createOwnership();
  const ledger = createLedger({ p1: reserve });
  const treasury = createTreasury();
  const state = { map: MAP, ownership, ledger, treasury, playerId: 'p1' };

  if (startTiles === 1) {
    const seedTile = [...LAND].sort((a, b) => b.population - a.population || byMapOrder(a, b))[0];
    ownership.setStart('p1', seedTile, MAP);
    ownership.claim(seedTile, 'p1', MAP);
  } else {
    // The demo's own p1 territory: the opening position D-001 measures, claimed whole.
    const demo = demoWorld(DEMO);
    const tiles = demo.ownership.ownedTiles('p1').map((tile) => MAP.tiles.get(`${tile.q},${tile.r}`));
    if (tiles.length !== startTiles) throw new Error(`the demo's p1 territory is ${tiles.length} tiles, not ${startTiles}`);
    for (const tile of tiles) ownership.claim(tile, 'p1', MAP);
    const start = demo.ownership.startOf('p1');
    ownership.setStart('p1', MAP.tiles.get(`${start.q},${start.r}`), MAP);
  }

  const marks = [];
  let step = 0;
  while (ownership.countFor('p1') < LAND.length && step < 500) {
    const income = nationIncome({ ...state, taxLevel });
    ledger.credit('p1', income.income.gold);
    let taken = 0;
    for (;;) {
      const frontier = LAND.filter(
        (tile) => ownership.ownerOf(tile) === null && neighbors(tile.q, tile.r).some((n) => ownership.ownerOf(n) === 'p1'),
      )
        .map((tile) => ({ tile, cost: expansionCost({ map: MAP, ownership, playerId: 'p1', tile }) }))
        .sort((a, b) => a.cost - b.cost || byMapOrder(a.tile, b.tile));
      if (frontier.length === 0 || ledger.balanceOf('p1') < frontier[0].cost) break;
      const taken1 = expand({ map: MAP, ownership, ledger, playerId: 'p1', tile: frontier[0].tile });
      if (!taken1.ok) break;
      taken += 1;
    }
    step += 1;
    marks.push({ step, owned: ownership.countFor('p1'), taken, gold: ledger.balanceOf('p1'), net: income.income.gold });
  }
  return { startTiles, reserve, taxLevel, land: LAND.length, steps: step, marks };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(`land tiles: ${LAND.length}`);
  for (const startTiles of [1, 40]) {
    for (const reserve of [0, 100]) {
      const run = pace({ startTiles, reserve });
      const first = run.marks.slice(0, 6).map((m) => `${m.owned}`).join(', ');
      console.log(
        `start ${String(startTiles).padStart(2)} tiles, reserve ${String(reserve).padStart(3)}: ` +
          `tiles after step 1 ${String(run.marks[0].owned).padStart(3)}, total control at step ${run.steps}, ` +
          `first steps ${first}`,
      );
    }
  }
}
