// The refusal's numbers, printed so a run before the change and a run after it can be compared byte for byte.
//
//   node loop/tasks/T-027-one-home-for-the-nation-income/evidence/t027-refusal-golden.mjs
//
// The fixture is the one buildings.test.mjs A4 and simulation.test.mjs A2 use: a nation that owns a city, left one gold
// short of its bill, so the buildings produce nothing, the food upkeep is still charged and the gold upkeep is not.
// T-027's A5 asks for this to be taken before the change and asserted unchanged after it.

import { generateMap, tilesInOrder } from '../../../../src/core/map.mjs';
import { createOwnership } from '../../../../src/core/ownership.mjs';
import { createLedger } from '../../../../src/core/ledger.mjs';
import { createTreasury, stocksOf, nationUpkeep } from '../../../../src/core/economy.mjs';
import { createBuildings } from '../../../../src/core/buildings.mjs';
import { createState, step } from '../../../../src/core/simulation.mjs';

const map = generateMap({ width: 24, height: 18, seed: 7 });
const ownership = createOwnership();
const land = tilesInOrder(map).filter((tile) => tile.terrain !== 'water');
let cursor = 0;
for (const playerId of ['p1', 'p2']) {
  const start = land[cursor];
  ownership.setStart(playerId, start, map);
  ownership.claim(start, playerId, map);
  cursor += 1;
  let claimed = 1;
  while (claimed < 60 && cursor < land.length) {
    if (ownership.claim(land[cursor], playerId, map).ok) claimed += 1;
    cursor += 1;
  }
}

const state = createState({ width: 24, height: 18, seed: 7, players: ['p1', 'p2'], budget: 100 });
state.ownership = ownership;
state.map = map;
state.ledger = createLedger({ p1: 100, p2: 100 });
state.treasury = createTreasury({ food: 20, iron: 5, wood: 5, stone: 5, cloth: 5, tools: 5 });
state.buildings = createBuildings();

const firstTile = ownership.ownedTiles('p1')[0];
const built = state.buildings.build({
  map: state.map, ownership: state.ownership, ledger: state.ledger, treasury: state.treasury,
  playerId: 'p1', tile: { q: firstTile.q, r: firstTile.r }, type: 'city', level: 1,
});
if (!built.ok) throw new Error(`the fixture could not build: ${built.reason}`);

const bill = nationUpkeep({ map: state.map, ownership: state.ownership, playerId: 'p1', buildings: state.buildings }).upkeep.gold;
state.ledger.debit('p1', state.ledger.balanceOf('p1') - (bill - 1));

const before = { gold: state.ledger.balanceOf('p1'), stocks: stocksOf({ map: state.map, ownership: state.ownership, ledger: state.ledger, treasury: state.treasury, playerId: 'p1' }) };
const { outcomes } = step({ state, commands: [{ type: 'end-step', playerId: 'p1' }] });
const outcome = outcomes[0];
const after = { gold: state.ledger.balanceOf('p1'), stocks: stocksOf({ map: state.map, ownership: state.ownership, ledger: state.ledger, treasury: state.treasury, playerId: 'p1' }) };

console.log(JSON.stringify({
  ok: outcome.ok,
  idle: outcome.idle,
  shortfall: outcome.shortfall,
  income: outcome.income,
  yield: outcome.yield,
  upkeep: outcome.upkeep,
  ledgerBefore: before.gold,
  ledgerAfter: after.gold,
  stocksBefore: before.stocks,
  stocksAfter: after.stocks,
}, null, 2));
