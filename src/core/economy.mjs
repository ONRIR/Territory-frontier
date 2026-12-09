/**
 * The economy (T-008, A1-A4): the nine resources, the income a nation's own territory produces, the
 * upkeep it pays and the tax level that trades income against stability.
 *
 * The decisions this module implements: D-001 (the table, the seven yields and the stock row),
 * D-002 (three tax levels and stability), D-003 (one owner per resource), D-004 (the treasury and the
 * byte form), D-005 (the match length, and the budget T-009 and T-012 inherit).
 *
 * Every amount is an integer, nothing reads a clock, and every function is a pure function of the
 * state it is given. The map is immutable, so population is summed from it on every read and has no
 * counter anywhere (D-003).
 */

import { tileAt } from './map.mjs';
import { armyUpkeep } from './army.mjs';

/** D-001's table, in the record's order. A row with `stock: true` is not a yield. */
export const RESOURCE_TABLE = Object.freeze({
  population: Object.freeze({ stock: true, field: 'population', funds: 'labour' }),
  gold: Object.freeze({ field: 'population', rate: 'tax', terrains: null, funds: 'financing' }),
  food: Object.freeze({
    field: 'population',
    numerator: 1,
    denominator: 3,
    terrains: Object.freeze(['plains', 'forest', 'river']),
    funds: 'population',
  }),
  iron: Object.freeze({
    field: 'resource',
    numerator: 1,
    denominator: 1,
    terrains: Object.freeze(['mountains']),
    funds: 'industry',
  }),
  minerals: Object.freeze({ field: 'resource', numerator: 1, denominator: 2, terrains: null, funds: 'development' }),
  oil: Object.freeze({
    field: 'resource',
    numerator: 1,
    denominator: 1,
    terrains: Object.freeze(['desert']),
    funds: 'fuel',
  }),
  energy: Object.freeze({ field: 'population', numerator: 1, denominator: 8, terrains: null, funds: 'running facilities' }),
  uranium: Object.freeze({
    field: 'resource',
    numerator: 1,
    denominator: 1,
    terrains: Object.freeze(['mountains']),
    minimum: 9,
    funds: 'special technologies',
  }),
  research: Object.freeze({ field: 'population', numerator: 1, denominator: 12, terrains: null, funds: 'technology' }),
});

/** The nine, in the record's order. */
export const RESOURCES = Object.freeze(Object.keys(RESOURCE_TABLE));

/** The eight a nation earns: the nine less the stock. */
export const INCOME_RESOURCES = Object.freeze(RESOURCES.filter((resource) => !RESOURCE_TABLE[resource].stock));

/** The seven the treasury holds, in the order the byte form writes them (D-004). */
export const TREASURY_RESOURCES = Object.freeze(
  RESOURCES.filter((resource) => !RESOURCE_TABLE[resource].stock && RESOURCE_TABLE[resource].rate !== 'tax'),
);

/** D-002's three levels and the stability base. */
export const TAX = Object.freeze({
  base: 60,
  levels: Object.freeze({
    low: Object.freeze({ gold: 25, stability: 10 }),
    medium: Object.freeze({ gold: 40, stability: 0 }),
    high: Object.freeze({ gold: 55, stability: -15 }),
  }),
});

export const TAX_LEVELS = Object.freeze(Object.keys(TAX.levels));

/** D-001's upkeep half. */
export const UPKEEP = Object.freeze({
  gold: Object.freeze({ perTile: 1, perTileDivisor: 2, perPopulation: 1, perPopulationDivisor: 100 }),
  food: Object.freeze({ perTile: 0, perTileDivisor: 1, perPopulation: 1, perPopulationDivisor: 10 }),
});

/** Which store owns a resource (D-001's ownership table, D-003's rule). */
export function ownerOf(resource) {
  if (!Object.hasOwn(RESOURCE_TABLE, resource)) return null;
  if (resource === 'gold') return 'ledger';
  if (resource === 'population') return 'tiles';
  return 'treasury';
}

/** One tax level, or a refusal - a fourth value is refused, never clamped (A3). */
export function taxOf(level) {
  if (!Object.hasOwn(TAX.levels, level)) {
    return { ok: false, reason: `the tax level must be one of ${TAX_LEVELS.join(', ')}, got ${JSON.stringify(level)}` };
  }
  return { ok: true, level: TAX.levels[level] };
}

/** Stability is the base plus the level's delta, clamped to 0..100 (D-002). */
export function stabilityOf(level) {
  const tax = taxOf(level);
  if (!tax.ok) return tax;
  return { ok: true, stability: Math.min(100, Math.max(0, TAX.base + tax.level.stability)) };
}

/** The yield of one tile, the tax level already resolved. */
function yieldOfTile(tile, level) {
  const out = {};
  for (const resource of INCOME_RESOURCES) {
    const row = RESOURCE_TABLE[resource];
    if (row.rate === 'tax') {
      out[resource] = Math.floor((tile.population * level.gold) / 100);
      continue;
    }
    if (row.terrains !== null && !row.terrains.includes(tile.terrain)) {
      out[resource] = 0;
      continue;
    }
    if (row.minimum !== undefined && tile[row.field] < row.minimum) {
      out[resource] = 0;
      continue;
    }
    out[resource] = Math.floor((tile[row.field] * row.numerator) / row.denominator);
  }
  return out;
}

/** One tile's yield of the eight income resources (D-001's rates). */
export function tileYield(tile, taxLevel) {
  const tax = taxOf(taxLevel);
  if (!tax.ok) return tax;
  return { ok: true, yield: yieldOfTile(tile, tax.level) };
}

/** The tiles a nation owns, read from the map every time. */
function tilesOf({ map, ownership, playerId }) {
  return ownership.ownedTiles(playerId).map((tile) => tileAt(map, tile.q, tile.r));
}

/** Population is the tiles' (D-003): the sum of the tiles the nation owns, with no counter. */
export function nationPopulation({ map, ownership, playerId }) {
  return tilesOf({ map, ownership, playerId }).reduce((sum, tile) => sum + tile.population, 0);
}

/**
 * The gross income a nation's holdings produce at a tax level (A2, A4): a sum of per-tile floors, so
 * the tile half is exactly additive over disjoint territory, plus what its buildings produce (T-009's
 * D-003). With no `buildings` argument the numbers are the tile half alone.
 */
export function nationYield({ map, ownership, playerId, taxLevel, buildings }) {
  const tax = taxOf(taxLevel);
  if (!tax.ok) return tax;
  const totals = Object.fromEntries(INCOME_RESOURCES.map((resource) => [resource, 0]));
  for (const tile of tilesOf({ map, ownership, playerId })) {
    const one = yieldOfTile(tile, tax.level);
    for (const resource of INCOME_RESOURCES) totals[resource] += one[resource];
  }
  if (buildings) {
    for (const [resource, amount] of Object.entries(buildings.productionOf(playerId))) {
      if (!Object.hasOwn(totals, resource)) return { ok: false, reason: `${resource} is not an income resource` };
      totals[resource] += amount;
    }
  }
  return { ok: true, yield: totals };
}

/**
 * What the state costs to run (D-001): ceilings on the totals, so the net is not additive, plus the gold
 * a nation's buildings cost at their levels (T-009's D-003).
 */
export function nationUpkeep({ map, ownership, playerId, buildings, units }) {
  const tiles = tilesOf({ map, ownership, playerId });
  const population = tiles.reduce((sum, tile) => sum + tile.population, 0);
  const upkeep = {};
  for (const resource of Object.keys(UPKEEP)) {
    const row = UPKEEP[resource];
    upkeep[resource] =
      Math.ceil((tiles.length * row.perTile) / row.perTileDivisor) +
      Math.ceil((population * row.perPopulation) / row.perPopulationDivisor);
  }
  if (buildings) upkeep.gold += buildings.upkeepOf(playerId);
  // T-012's D-001: an army costs gold a step, and it is charged here so the same all-or-nothing rule
  // that idles an unpayable building idles an unpayable army. No `units`, no change to the bytes.
  if (units) upkeep.gold += armyUpkeep(units, playerId);
  return { ok: true, upkeep };
}

/**
 * The net: a yield less an upkeep, key for key. **The one place an upkeep key is subtracted from a yield key** - T-027's
 * A1 and O-3 name this function, and `tests/unit/income-one-home.test.mjs` fails if the shape appears anywhere else.
 */
function netOf(gross, upkeep) {
  const income = { ...gross };
  for (const resource of Object.keys(upkeep)) income[resource] = gross[resource] - upkeep[resource];
  return income;
}

/** The net: the yield less the upkeep, for the two resources upkeep covers. */
export function nationIncome({ map, ownership, playerId, taxLevel, buildings, units }) {
  const gross = nationYield({ map, ownership, playerId, taxLevel, buildings });
  if (!gross.ok) return gross;
  // T-015's O-5: the army's upkeep is part of the bill `stepEconomy` charges, so a forecast that leaves `units`
  // out is a second arithmetic - it printed an income the settlement and the ledger did not agree with as soon as
  // a nation owned a unit.
  const cost = nationUpkeep({ map, ownership, playerId, buildings, units });
  if (!cost.ok) return cost;
  return { ok: true, income: netOf(gross.yield, cost.upkeep), yield: gross.yield, upkeep: cost.upkeep };
}

/**
 * What a step that cannot pay its bill produces (T-009's D-005): the tiles' yield alone - every building's production is
 * zero - with the food upkeep still charged, because it is the population's and not the buildings', and the gold upkeep
 * not charged, because the buildings and the army are what idled. `upkeep` is the full bill the refusal is about, which
 * is what the refusal reports and what its `short` is measured against.
 *
 * T-027: this is the idling answer's one home. The refusal branch reads it instead of writing a second copy of the
 * arithmetic, and the number it produces is the number the branch produced before the change, byte for byte.
 */
export function idleIncome({ map, ownership, playerId, taxLevel, buildings, units }) {
  const tiles = nationYield({ map, ownership, playerId, taxLevel });
  if (!tiles.ok) return tiles;
  const bill = nationUpkeep({ map, ownership, playerId, buildings, units });
  if (!bill.ok) return bill;
  return {
    ok: true,
    income: netOf(tiles.yield, { food: bill.upkeep.food }),
    yield: tiles.yield,
    upkeep: bill.upkeep,
  };
}

/**
 * The treasury holds the seven resources that are neither gold nor population (D-004), with the
 * ledger's idiom and the ledger's refusals: integers only, a debit beyond the balance refused rather
 * than clamped, and a credit or debit naming another store's resource refused naming that store.
 */
export function createTreasury(initial = {}) {
  const stock = new Map();

  function held(resource) {
    if (!TREASURY_RESOURCES.includes(resource)) {
      const owner = ownerOf(resource);
      if (owner === null) return `${resource} is not one of the nine resources`;
      return `the treasury does not hold ${resource}; the ${owner} does`;
    }
    return null;
  }

  function row(playerId) {
    const id = String(playerId);
    if (!stock.has(id)) stock.set(id, new Map(TREASURY_RESOURCES.map((resource) => [resource, 0])));
    return stock.get(id);
  }

  for (const [playerId, amounts] of Object.entries(initial)) {
    for (const [resource, amount] of Object.entries(amounts)) {
      const refusal = held(resource);
      if (refusal !== null) throw new Error(refusal);
      if (!Number.isInteger(amount) || amount < 0) {
        throw new Error(`${resource} for ${playerId} must be a non-negative integer, got ${amount}`);
      }
      row(playerId).set(resource, amount);
    }
  }

  /** A read, and only a read: a nation the treasury has never seen holds zero and gains no row. */
  function balanceOf(playerId, resource) {
    const refusal = held(resource);
    if (refusal !== null) throw new Error(refusal);
    const amounts = stock.get(String(playerId));
    return amounts === undefined ? 0 : amounts.get(resource);
  }

  function credit(playerId, resource, amount) {
    const refusal = held(resource);
    if (refusal !== null) return { ok: false, reason: refusal };
    if (!Number.isInteger(amount) || amount < 0) {
      return { ok: false, reason: `credit of ${resource} needs a non-negative integer, got ${amount}` };
    }
    row(playerId).set(resource, balanceOf(playerId, resource) + amount);
    return { ok: true, balance: balanceOf(playerId, resource) };
  }

  function debit(playerId, resource, amount) {
    const refusal = held(resource);
    if (refusal !== null) return { ok: false, reason: refusal };
    if (!Number.isInteger(amount) || amount < 0) {
      return { ok: false, reason: `debit of ${resource} needs a non-negative integer, got ${amount}` };
    }
    const current = balanceOf(playerId, resource);
    if (current < amount) {
      return { ok: false, reason: `${playerId} has ${current} ${resource}, cannot pay ${amount}`, balance: current };
    }
    row(playerId).set(resource, current - amount);
    return { ok: true, balance: current - amount };
  }

  /** Sorted player ids the treasury knows, for the byte form (D-004). */
  function players() {
    return [...stock.keys()].sort((a, b) => a.localeCompare(b));
  }

  /** Sorted [playerId, resource, amount] triples, every player and all seven, for the serializer. */
  function entries() {
    const out = [];
    for (const playerId of players()) {
      for (const resource of TREASURY_RESOURCES) out.push([playerId, resource, balanceOf(playerId, resource)]);
    }
    return out;
  }

  return { balanceOf, credit, debit, players, entries };
}

/** All nine a nation holds, each read from its one owner (A1, D-003). */
export function stocksOf({ map, ownership, ledger, treasury, playerId }) {
  const stocks = {
    gold: ledger.balanceOf(playerId),
    population: nationPopulation({ map, ownership, playerId }),
  };
  for (const resource of TREASURY_RESOURCES) stocks[resource] = treasury.balanceOf(playerId, resource);
  return stocks;
}

/** What a cost would be short of, without changing anything. */
export function canAfford(state, cost) {
  const entries = Object.entries(cost ?? {});
  if (entries.length === 0) return { ok: false, reason: 'a cost needs at least one resource' };
  for (const [resource, amount] of entries) {
    if (!Object.hasOwn(RESOURCE_TABLE, resource)) return { ok: false, reason: `${resource} is not one of the nine resources` };
    if (!Number.isInteger(amount) || amount < 0) {
      return { ok: false, reason: `a cost of ${resource} needs a non-negative integer, got ${amount}` };
    }
    if (resource === 'population') {
      return { ok: false, reason: 'population is not spent by this module; T-012 says where a recruited man comes from' };
    }
  }
  const stocks = stocksOf(state);
  const short = entries
    .filter(([resource, amount]) => stocks[resource] < amount)
    .map(([resource, amount]) => ({ resource, short: amount - stocks[resource] }));
  if (short.length > 0) return { ok: false, reason: `${state.playerId} cannot pay ${short.map((s) => `${s.short} more ${s.resource}`).join(', ')}`, short };
  return { ok: true, stocks };
}

/**
 * Spend a cost, all of it or none of it (A1, D-003). Every resource is checked before any is debited,
 * so a refusal leaves every stock byte-identical.
 */
export function spend(state, cost) {
  const affordable = canAfford(state, cost);
  if (!affordable.ok) return affordable;
  for (const [resource, amount] of Object.entries(cost)) {
    if (resource === 'gold') state.ledger.debit(state.playerId, amount);
    else state.treasury.debit(state.playerId, resource, amount);
  }
  return { ok: true, stocks: stocksOf(state) };
}

/**
 * Apply a step's income: a positive amount credits, a negative one debits, and a debit that would
 * take a stock below zero is refused rather than clamped (A1). T-011 calls this with `nationIncome`.
 */
export function applyIncome(state, income) {
  const entries = Object.entries(income ?? {});
  if (entries.length === 0) return { ok: false, reason: 'an income needs at least one resource' };
  for (const [resource, amount] of entries) {
    if (!Object.hasOwn(RESOURCE_TABLE, resource)) return { ok: false, reason: `${resource} is not one of the nine resources` };
    if (!Number.isInteger(amount)) return { ok: false, reason: `income of ${resource} must be an integer, got ${amount}` };
    if (resource === 'population') return { ok: false, reason: 'population is a stock of the tiles; nothing credits it' };
  }
  const stocks = stocksOf(state);
  for (const [resource, amount] of entries) {
    if (amount < 0 && stocks[resource] + amount < 0) {
      return { ok: false, reason: `${state.playerId} has ${stocks[resource]} ${resource}, cannot pay ${-amount}` };
    }
  }
  for (const [resource, amount] of entries) {
    if (amount === 0) continue;
    if (resource === 'gold') {
      if (amount > 0) state.ledger.credit(state.playerId, amount);
      else state.ledger.debit(state.playerId, -amount);
    } else if (amount > 0) {
      state.treasury.credit(state.playerId, resource, amount);
    } else {
      state.treasury.debit(state.playerId, resource, -amount);
    }
  }
  return { ok: true, stocks: stocksOf(state) };
}

/**
 * One step's economy for one nation (T-009's D-005): pay the upkeep whole or not at all.
 *
 *  - affordable: the buildings produce, and the income is the full yield less both upkeeps - charged here,
 *    once, and applied by `applyIncome`; the ledger is not debited separately (T-015: it used to be, which
 *    charged the gold upkeep twice);
 *  - short: nothing is paid, every building idles, so the yield is the tiles' alone, the gold upkeep is
 *    not charged, the food upkeep still is (it is the population's, not the buildings'), and no stock
 *    goes below zero. The refusal names the shortfall.
 *
 * T-011's step engine calls this once per nation per step; nothing here ticks.
 */
export function stepEconomy({ map, ownership, ledger, treasury, buildings, units, playerId, taxLevel }) {
  const full = nationUpkeep({ map, ownership, playerId, buildings, units });
  if (!full.ok) return full;
  const balance = ledger.balanceOf(playerId);
  if (balance < full.upkeep.gold) {
    // T-027: the idling answer comes from its one home (`idleIncome`) rather than from a second copy of the arithmetic
    // written here (T-015's O-7). The number is unchanged: it is D-005's rule, and the refusal golden in
    // `tests/unit/income-one-home.test.mjs` is what proves it did not move.
    const idle = idleIncome({ map, ownership, playerId, taxLevel, buildings, units });
    if (!idle.ok) return idle;
    return {
      ok: false,
      reason: `${playerId} has ${balance} gold, cannot pay ${full.upkeep.gold} upkeep`,
      idle: true,
      short: full.upkeep.gold - balance,
      upkeep: idle.upkeep,
      yield: idle.yield,
      income: idle.income,
    };
  }
  // T-015: the upkeep is charged once, inside the income below, and `applyIncome` credits that net. There used
  // to be a `ledger.debit(playerId, full.upkeep.gold)` here as well, so gold moved by gross less twice the
  // upkeep while the settlement reported gross less once. The AI had always planned against the one-debit
  // arithmetic (`ai.mjs`: balance - spend + gross - upkeep), which is what the double charge contradicted.
  //
  // T-020: the settlement takes its income from `nationIncome` rather than rebuilding it. The three lines that used
  // to stand here called `nationYield` and then subtracted two charges BY NAME, `gold` and `food`, which is the same
  // answer as `nationIncome`'s only for as long as `UPKEEP` carries exactly those two keys - they agreed by
  // coincidence, not by construction, which is how the double charge and the missing army upkeep both survived a
  // green gate. `nationIncome` subtracts every key the upkeep object carries, so a charge added to `UPKEEP` reaches
  // the settlement, the card and the ledger without a second edit here. The returned shape is unchanged.
  const net = nationIncome({ map, ownership, playerId, taxLevel, buildings, units });
  if (!net.ok) return net;
  return { ok: true, idle: false, upkeep: net.upkeep, yield: net.yield, income: net.income };
}
