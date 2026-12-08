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
import { nationIncome, nationUpkeep } from '../core/economy.mjs';
import { recordsOf } from '../core/army.mjs';

/** The six resources the strip carries, in the order it draws them (A4). */
export const CHIP_RESOURCES = Object.freeze([
  Object.freeze({ id: 'population', label: 'POPULATION' }),
  Object.freeze({ id: 'money', label: 'MONEY' }),
  Object.freeze({ id: 'power', label: 'POWER' }),
  Object.freeze({ id: 'tanks', label: 'TANKS' }),
  Object.freeze({ id: 'ships', label: 'SHIPS' }),
  Object.freeze({ id: 'planes', label: 'PLANES' }),
]);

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

/** An owned tile touches water when any on-grid neighbour is water (D-004, the ships row). */
function touchesWater(map, tile) {
  for (const n of neighborsOnGrid(tile.q, tile.r, map.width, map.height)) {
    const other = map.tiles.get(key(n.q, n.r));
    if (other && other.terrain === 'water') return true;
  }
  return false;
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
  let mountains = 0;
  let mountainResource = 0;
  let power = 0;
  let ships = 0;
  for (const tile of owned) {
    population += tile.population;
    resource += tile.resource;
    if (tile.terrain === 'mountains') {
      mountains += 1;
      mountainResource += tile.resource;
    }
    if (tile.terrain === 'mountains' || tile.terrain === 'forest') power += 1;
    if (touchesWater(map, tile)) ships += 1;
  }
  return { tiles: owned.length, population, resource, mountains, mountainResource, power, ships };
}

const floor = Math.floor;

/**
 * The six chips' numbers. Value and delta per row of the table in D-004, except the money chip: T-014's D-005
 * makes it the treasury, so its value is the ledger's balance and its delta is the gold the economy nets each
 * step - not the tiles' production estimate, which ignores upkeep, buildings and the tax level (O-9).
 */
function resourcesFor(totals, { gold = 0, goldDelta = 0 } = {}) {
  const byId = {
    population: { value: totals.population, delta: floor(totals.population / 20) },
    money: { value: gold, delta: goldDelta },
    power: { value: totals.power, delta: totals.mountains },
    tanks: { value: floor(totals.population / 2500), delta: floor(totals.population / 20000) },
    ships: { value: totals.ships, delta: totals.ships },
    planes: { value: floor(totals.mountainResource / 2), delta: floor(totals.mountains / 2) },
  };
  return CHIP_RESOURCES.map((resource) => ({
    id: resource.id,
    label: resource.label,
    value: byId[resource.id].value,
    delta: byId[resource.id].delta,
  }));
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
  state, map, ownership, turn = 0, selectedId, selectedTile = null, goldDelta = null, notice = null,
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
  const buildings = view ? view.buildings : createBuildings();
  const units = view ? view.units : [];
  const taxLevels = view ? view.taxLevels : {};
  const taxOf = (playerId) => taxLevels[playerId] ?? 'medium';

  const totals = new Map(playerIds.map((id) => [id, totalsFor({ map: map_, ownership: ownership_, playerId: id })]));
  const selectedTotals = totals.get(chosen);
  const selectedIncome = nationIncome({ map: map_, ownership: ownership_, playerId: chosen, taxLevel: taxOf(chosen), buildings, units });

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
    resources: resourcesFor(selectedTotals, {
      gold: ledger.balanceOf(chosen),
      // T-014's D-005 as O-12 corrected it: when a step ran, the chip's delta is the movement the ledger
      // actually made - balance after less balance before - and never the settlement's reported net, which
      // was one upkeep short until T-015 removed the second debit. T-015's O-7 is still open on the one
      // place the two can differ. With no step to measure, the nation's net income stands in.
      goldDelta: goldDelta === null ? (selectedIncome.ok ? selectedIncome.income.gold : 0) : goldDelta,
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
