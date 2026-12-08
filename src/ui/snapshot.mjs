/**
 * The numbers the chrome shows, derived from the map (A4, A5, A6).
 *
 * D-004, stated here as well as in the decision file because this is where the next person reads
 * the numbers: **every value and every delta is a function of the tiles a player owns, and every
 * delta is a per-turn production estimate, not a measurement of the past.** There is no turn
 * history in the model yet, so nothing here can say what a resource did last turn; it says what
 * the same tiles would produce per turn. The economy task owns the real numbers and replaces the
 * table below. Two fields on the nation card, manpower and stability, are **PLACEHOLDER** and
 * marked so for the same reason: a placeholder that is declared is a debt, one that is not is a
 * lie.
 *
 * Deterministic throughout: no clock, no random, no locale. The same `{ map, ownership, turn }`
 * is the same snapshot, which is what A7's byte-identity needs.
 */

import { key, neighborsOnGrid } from '../core/hex.mjs';
import { playerColor } from '../render/palette.mjs';
import { createLedger } from '../core/ledger.mjs';
import { createBuildings } from '../core/buildings.mjs';
import { RESOURCES, RESOURCE_TABLE, UPKEEP, createTreasury, nationIncome, nationUpkeep, nationYield, stocksOf } from '../core/economy.mjs';
import { UNIT_TYPE_NAMES, armyUpkeep, countAt, recordsOf } from '../core/army.mjs';

/**
 * The bar's rows: the engine's nine, in the engine's order, each with the label and the glyph the strip draws (T-025
 * A1, A-103).
 *
 * This is the one table. The ids are `RESOURCES` rather than a list written here, so a resource added to the engine
 * appears in the bar; the label and the glyph travel **on the row**, which is what lets the shipped bar and the six-chip
 * fixture that reproduces T-017b's golden draw through the same code path while this table holds only the engine's nine
 * ids. Nothing under `src/ui/` may name a resource that is not in `RESOURCES` (A2), and no lookup by id survives anywhere
 * in the strip: the drawing reads `row.glyph`.
 */
/** The label each engine resource draws (A1). */
const RESOURCE_LABELS = Object.freeze({
  population: 'POPULATION',
  gold: 'GOLD',
  food: 'FOOD',
  iron: 'IRON',
  minerals: 'MINERALS',
  oil: 'OIL',
  energy: 'ENERGY',
  uranium: 'URANIUM',
  research: 'RESEARCH',
});

/**
 * The glyph each row carries (A1, O-3). `coin` and `bolt` are the two `GLYPHS` already holds; the other seven are path
 * shapes this task adds to it. A1 asserts each name resolves in `GLYPHS`, so a name that is not drawn is a red test
 * rather than a throw at first paint.
 */
const RESOURCE_GLYPHS = Object.freeze({
  population: 'people',
  gold: 'coin',
  food: 'grain',
  iron: 'ingot',
  minerals: 'crystal',
  oil: 'drum',
  energy: 'bolt',
  uranium: 'atom',
  research: 'flask',
});

export const RESOURCE_ROWS = Object.freeze(RESOURCES.map((id) => Object.freeze({
  id,
  label: RESOURCE_LABELS[id],
  glyph: RESOURCE_GLYPHS[id],
})));

/** D-009: a fixed table, so a name is the same on every call. Unknown ids fall back to the id. */
export const NATION_NAMES = Object.freeze({
  p1: 'AURORA',
  p2: 'BASTION',
  p3: 'CITADEL',
  p4: 'DELTA',
  p5: 'EMBER',
  p6: 'FOUNDRY',
  p7: 'GRANITE',
  p8: 'HARBOR',
});

/** The card's five build buttons: the first five of the design document's seven (D-008). */
/**
 * The card's five build buttons, in the mockup's own labels and order (T-017b round 5, Main's 04:06 call).
 *
 * `builds` names the engine's building type the button dispatches, and its absence is the point: DEFENSE POST and
 * MISSILE SILO have no engine building behind them, so they are drawn and inert, exactly as the action bar's FORTIFY,
 * SUPPLY, ATTACK and RETREAT are. Before this round the press path was inert for all five, so PORT's malformed command
 * never reached the engine; making the press live made three of them dispatch commands the engine rejects, and O-10's
 * fix put the rejection on screen. PORT keeps its label and builds a harbour, which is the same thing in the owner's
 * world and one of the engine's twelve; the other two do not press, because inventing a building to make a button work
 * is not this round's business.
 */
export const BUILD_BUTTONS = Object.freeze([
  Object.freeze({ id: 'city', label: 'CITY' }),
  Object.freeze({ id: 'factory', label: 'FACTORY' }),
  Object.freeze({ id: 'port', label: 'PORT', builds: 'harbour' }),
  Object.freeze({ id: 'defense-post', label: 'DEFENSE POST' }),
  Object.freeze({ id: 'missile-silo', label: 'MISSILE SILO' }),
]);

/** The action bar, in the order it draws them. */
export const ACTION_ENTRIES = Object.freeze([
  Object.freeze({ id: 'attack', label: 'ATTACK' }),
  Object.freeze({ id: 'expand', label: 'EXPAND' }),
  Object.freeze({ id: 'fortify', label: 'FORTIFY' }),
  Object.freeze({ id: 'supply', label: 'SUPPLY' }),
  Object.freeze({ id: 'retreat', label: 'RETREAT' }),
]);

/** The left rail, in the order it draws them. */
export const RAIL_BUTTONS = Object.freeze([
  Object.freeze({ id: 'map', label: 'MAP' }),
  Object.freeze({ id: 'army', label: 'ARMY' }),
  Object.freeze({ id: 'navy', label: 'NAVY' }),
  Object.freeze({ id: 'build', label: 'BUILD' }),
  Object.freeze({ id: 'stats', label: 'STATS' }),
]);

/** A nation's display name: the table, or the id upper-cased as the documented fallback. */
export function nationName(playerId) {
  const id = String(playerId);
  return NATION_NAMES[id] ?? id.toUpperCase();
}

function tileOf(map, tile) {
  return map.tiles.get(key(tile.q, tile.r));
}

/**
 * The six resources, one row each: what it is, how its value is derived, how its per-turn delta
 * is derived. Every row reads only `tile.population`, `tile.resource`, `tile.terrain` and the
 * tiles' neighbours, so nothing here depends on anything but the map and who owns what.
 */
function totalsFor({ map, ownership, playerId }) {
  const owned = ownership.ownedTiles(playerId).map((t) => tileOf(map, t)).filter(Boolean);
  let population = 0;
  let resource = 0;
  for (const tile of owned) {
    population += tile.population;
    resource += tile.resource;
  }
  return { tiles: owned.length, population, resource };
}

/**
 * The bar's numbers (T-025 A3, A4). Every value is `stocksOf` - population from `nationPopulation`, gold from the
 * ledger, the other seven from the treasury - and every delta is the acceptance table's own expression, called:
 *
 * - population is the one stock, so it carries no delta at all;
 * - gold is `nationIncome(...).income.gold`, which is already net of upkeep;
 * - food is `nationIncome(...).income.food` while the engine charges food upkeep and `nationYield(...).yield.food` when
 *   it stops, decided by `Object.hasOwn(UPKEEP, 'food')` at the call site rather than by a copy of the answer;
 * - the other six are `nationYield(...).yield[id]`.
 *
 * There is no arithmetic in this file that the engine does not already do. The old table invented three deltas (a floor
 * of a population, a count of mountain tiles, a count of coastal tiles) and drew four resources the engine does not have;
 * that is what this replaces.
 */
function resourceRowsFor({
  map, ownership, ledger, treasury, playerId, taxLevel, buildings, units,
}) {
  const stocks = stocksOf({ map, ownership, ledger, treasury, playerId });
  const income = nationIncome({ map, ownership, playerId, taxLevel, buildings, units });
  const produced = nationYield({ map, ownership, playerId, taxLevel, buildings });
  const foodIsCharged = Object.hasOwn(UPKEEP, 'food');
  return RESOURCE_ROWS.map((row) => {
    let delta = null;
    if (RESOURCE_TABLE[row.id].stock !== true) {
      if (row.id === 'gold') delta = income.ok ? income.income.gold : 0;
      else if (row.id === 'food') {
        delta = foodIsCharged
          ? (income.ok ? income.income.food : 0)
          : (produced.ok ? produced.yield.food : 0);
      } else delta = produced.ok ? produced.yield[row.id] : 0;
    }
    return {
      id: row.id, label: row.label, glyph: row.glyph, value: stocks[row.id], delta,
    };
  });
}

/**
 * D-008's shape, one derivation per field. T-014's D-003 removed the two PLACEHOLDER fields - manpower was
 * population / 4 and stability was 50 + Math.min(20, floor(tiles / 5)), neither of them in the model - and the
 * card draws the nation's army and the upkeep it pays instead, both read from the state.
 */
function selectedFor({ map, ownership, playerId, playerIds, totals, ledger, buildings, units, taxLevel, tile }) {
  const income = nationIncome({ map, ownership, playerId, taxLevel, buildings, units });
  const upkeep = nationUpkeep({ map, ownership, playerId, buildings, units });
  const goldIncome = income.ok ? income.income.gold : 0;
  const goldUpkeep = upkeep.ok ? upkeep.upkeep.gold : 0;
  return {
    id: playerId,
    name: nationName(playerId),
    color: playerColor(playerId, playerIds),
    population: totals.population,
    incomePerTurn: goldIncome,
    army: recordsOf(units, playerId).reduce((sum, record) => sum + record.count, 0),
    // T-025's A8: the army's own bill, from `armyUpkeep`, and the count per unit type on the selected tile from
    // `countAt`. `nationUpkeep` returns one combined number with no split, which is exactly why the card cannot
    // show the army's share of it from there.
    armyUpkeep: armyUpkeep(units, playerId),
    armyHere: UNIT_TYPE_NAMES.map((type) => ({ type, count: tile ? countAt(units, playerId, tile, type) : 0 })),
    // T-025's A8: the nation's army by type, from `recordsOf` - the same records the total above sums, split by type, so
    // the card cannot print a total its own breakdown contradicts. `armyHere` above is the same question asked of the
    // selected tile; the card draws the nation's own army, because a card that shows zeroes whenever no tile is
    // selected is a card that reports nothing.
    armyByType: UNIT_TYPE_NAMES.map((type) => ({
      type,
      count: recordsOf(units, playerId).filter((record) => record.type === type).reduce((sum, record) => sum + record.count, 0),
    })),
    upkeep: goldUpkeep,
    treasury: ledger.balanceOf(playerId),
    // T-014's A1: the card names the building standing on the selected tile, when there is one, so a build
    // the player pressed is visible on the card rather than only in the state.
    building: tile && buildings.buildingAt && buildings.buildingAt(tile) ? buildings.buildingAt(tile).type : null,
  };
}

/**
 * `{ map, ownership, turn, selectedId }` to the data every panel draws.
 *
 * `selectedId` defaults to the first player id in sorted order, so a caller that has not chosen a
 * nation yet still gets a card that describes a nation on the map rather than nothing.
 */
export function buildSnapshot({
  state, map, ownership, turn = 0, selectedId, selectedTile = null, notice = null,
} = {}) {
  // T-014's D-002: the screen is given a state, and everything it draws comes from it. The old
  // `{ map, ownership, turn }` shape still works for the tests that call the snapshot directly; it gets an
  // empty ledger, no buildings and no units, so its treasury reads 0 and its army 0 rather than inventing them.
  const view = state === undefined || state === null
    ? null
    : {
      map: state.map,
      ownership: state.ownership,
      turn: state.tick,
      ledger: state.ledger,
      treasury: state.treasury ?? createTreasury(),
      buildings: state.buildings,
      units: state.units ?? [],
      taxLevels: state.taxLevels ?? {},
    };
  const map_ = view ? view.map : map;
  const ownership_ = view ? view.ownership : ownership;
  const turn_ = view ? view.turn : turn;

  if (!map_ || !map_.tiles) throw new Error('a snapshot needs a map');
  if (!ownership_) throw new Error('a snapshot needs an ownership');
  if (!Number.isInteger(turn_)) throw new Error(`a snapshot needs an integer turn, got ${turn_}`);

  const playerIds = [...new Set(ownership_.entries().map(([, owner]) => owner))].sort();
  if (!playerIds.length) throw new Error('a snapshot needs at least one player who owns a tile');
  const chosen = selectedId === undefined ? playerIds[0] : String(selectedId);
  if (!playerIds.includes(chosen)) {
    throw new Error(`a snapshot cannot select ${chosen}; the map has ${playerIds.join(', ')}`);
  }

  const ledger = view ? view.ledger : createLedger(Object.fromEntries(playerIds.map((id) => [id, 0])));
  const treasury = view && view.treasury ? view.treasury : createTreasury();
  const buildings = view ? view.buildings : createBuildings();
  const units = view ? view.units : [];
  const taxLevels = view ? view.taxLevels : {};
  const taxOf = (playerId) => taxLevels[playerId] ?? 'medium';

  const totals = new Map(playerIds.map((id) => [id, totalsFor({ map: map_, ownership: ownership_, playerId: id })]));
  const selectedTotals = totals.get(chosen);

  const ranked = playerIds
    .map((id) => ({
      id,
      name: nationName(id),
      color: playerColor(id, playerIds),
      // D-009: the two numbers the snapshot already derives, added; ties broken by id.
      value: totals.get(id).population + totals.get(id).resource,
    }))
    .sort((a, b) => (b.value - a.value) || a.id.localeCompare(b.id))
    .map((nation, index) => ({ ...nation, rank: index + 1 }));

  return {
    turn: turn_,
    // T-025's A3: every row is the acceptance table's expression, called - the bar takes the engine's own net, which is
    // the number the table names. A-110 (Main, 2026-12-08): there is no movement parameter. It was accepted here and
    // read by nobody, so the drawn delta was always the estimate and the assertions that claimed a movement reading
    // could not fail. The card's INCOME/TURN row reads the same income from the same call.
    resources: resourceRowsFor({
      map: map_,
      ownership: ownership_,
      ledger,
      treasury,
      playerId: chosen,
      taxLevel: taxOf(chosen),
      buildings,
      units,
    }),
    nations: ranked,
    selected: selectedFor({
      map: map_,
      ownership: ownership_,
      playerId: chosen,
      playerIds,
      totals: selectedTotals,
      ledger,
      buildings,
      units,
      taxLevel: taxOf(chosen),
      tile: selectedTile,
    }),
    // T-017b's O-10: a press the rules refuse has to say why on the page, not only in the object `press` returns.
    // The toast band is the one place the layout already keeps free for a line of news, so a notice takes it - the
    // same two text slots, the same sizes, nothing moved. With no notice the band reads what it always read, which is
    // why A3's golden is untouched by this.
    toast: notice
      ? { id: 'turn-toast', title: notice.title, detail: notice.detail }
      : {
        id: 'turn-toast',
        title: `TURN ${turn_}`,
        detail: `${ranked.length} NATIONS IN PLAY`,
      },
  };
}
