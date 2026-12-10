/**
 * One AI nation (T-013).
 *
 * `decide(state, playerId, seed, pending)` returns the command list for one nation's step. It is a pure
 * function of its arguments: no clock, no `Math.random`, and every tie it meets is broken by a generator
 * seeded from the match seed, the tick and the nation (D-003).
 *
 * Six rungs, in the order D-001 argues for, each spending what the rung above it left:
 *
 *   1. settle      the settlement that pays for everything else, ordered last because it closes the step
 *   2. fight       attack where the engine's own power says the odds are mine, and walk into a tile
 *                  nobody is holding (D-007's ruling: an undefended tile is taken, no fight, no points)
 *   3. expand      free land cheapest first, tie-broken towards the enemy
 *   4. build       a surplus that is idle earns nothing
 *   5. recruit     to the army the front needs and the income can keep
 *   6. march       surplus stacks towards the enemy, so the fight rung can reach it
 *
 * Legality is by construction (D-002): every command is validated on a clone of the state advanced by the
 * orders the nations before this one have already committed, using the engine's own `step` as the oracle.
 * A command the engine would refuse is never issued.
 *
 * The money rule is D-006, and the arithmetic is the settlement's: a nation settles at
 * `balance - spend + gross - upkeep`, so a step may spend at most `balance + gross - upkeep` and the
 * settlement is never refused for want of gold. The army is capped so its upkeep stays under the gross
 * income, because a nation whose army costs more than its tiles earn is a nation digging.
 */

import { key, neighbors, distance } from './hex.mjs';
import { tilesInOrder } from './map.mjs';
import { expansionCost } from './expansion.mjs';
import { pocketTiles } from './attrition.mjs';
import { createTreasury, nationIncome, nationUpkeep, nationYield, canAfford } from './economy.mjs';
import { powerOf } from './combat.mjs';
import { recordsAt, recordsOf, UNIT_TYPES } from './army.mjs';
import { createOwnership } from './ownership.mjs';
import { createLedger } from './ledger.mjs';
import { createBuildings, BASE_COST, BUILDING_TYPES } from './buildings.mjs';
import { createRng } from './rng.mjs';
import { step } from './simulation.mjs';

/** The attack margin (D-005): 3/2, compared in integers so no float ever enters the decision. */
export const ATTACK_NUMERATOR = 3;
export const ATTACK_DENOMINATOR = 2;

/** Below this many enemy tiles the margin drops to nothing: a nation that is nearly gone cannot be waited out. */
export const NEAR_DEAD_TILES = 5;

/** The unit a nation raises when it is holding ground rather than taking it (D-005). */
export const HOLD_UNIT = 'engineers';
export const LINE_UNIT = 'infantry';

/** The army's bill stays under this share of the gross income, so lost ground does not break the settlement. */
export const ARMY_MARGIN = 0.75;

const at = (q, r) => ({ q, r });

/** A deterministic seed for one nation's tie-breaks: same match seed, tick and nation, same choices. */
function tieSeed(seed, tick, playerId) {
  let hash = 2166136261 >>> 0;
  const text = `${seed}:${tick}:${playerId}`;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash;
}

/**
 * An exact copy of a state, built from the parts' own published entries. The clone is what makes the
 * legality check honest: the engine validates against a state, so the AI needs one it may spend.
 */
export function cloneState(state) {
  const ownership = createOwnership();
  // The starts go in before the claims: `setStart` refuses a tile that already has an owner, so a clone that claimed first
  // kept no starts at all and every reader of `startOf` on a clone saw null (T-029: the AI's muster order, which sits on
  // the start tile). A start tile is claimed by its nation in the live state, so the order has to be starts, then claims.
  for (const [playerId, k] of state.ownership.startEntries()) {
    const [q, r] = k.split(',').map(Number);
    const started = ownership.setStart(playerId, { q, r }, state.map);
    if (!started.ok) throw new Error(`cannot rebuild ${playerId}'s start at ${k} in the clone: ${started.reason}`);
  }
  for (const [k, owner] of state.ownership.entries()) {
    const [q, r] = k.split(',').map(Number);
    ownership.claim({ q, r }, owner, state.map);
  }
  // Buildings are rebuilt through the module's own `build`, which charges gold and checks the tile's owner.
  // Both checks are worked around rather than skipped: the payer is a ledger with room in it, so a rebuild
  // cannot drop a building silently, and each building is placed on a throwaway ownership that gives its
  // owner the tile - because a captured tile keeps the building the previous owner raised on it, and that
  // building has to be in the clone even though its owner no longer owns the ground.
  const payer = createLedger(Object.fromEntries(Object.keys(state.taxLevels).map((playerId) => [playerId, 1_000_000_000])));
  const payerTreasury = createTreasury();
  const buildings = createBuildings();
  for (const entry of state.buildings.entries()) {
    const holder = createOwnership();
    const claimed = holder.claim({ q: entry.q, r: entry.r }, entry.playerId, state.map);
    if (!claimed.ok) throw new Error(`cannot place ${entry.type} at ${entry.q},${entry.r} in the clone: ${claimed.reason}`);
    const placed = buildings.build({
      map: state.map,
      ownership: holder,
      ledger: payer,
      treasury: payerTreasury,
      playerId: entry.playerId,
      tile: { q: entry.q, r: entry.r },
      type: entry.type,
      level: entry.level,
    });
    if (!placed.ok) throw new Error(`cannot rebuild ${entry.type} at ${entry.q},${entry.r} in the clone: ${placed.reason}`);
  }
  const ledger = createLedger(Object.fromEntries(state.ledger.entries()));
  const treasury = createTreasury();
  for (const [playerId, resource, amount] of state.treasury.entries()) treasury.credit(playerId, resource, amount);
  return {
    map: state.map,
    ownership,
    ledger,
    treasury,
    buildings,
    units: state.units.map((unit) => ({ ...unit })),
    taxLevels: { ...state.taxLevels },
    // T-029 (N-2 of the plan round): the probe's state carries the muster pool and the point, or a probe reasons about a
    // nation that never grows - and the legality check for an order would be answered against a different engine.
    muster: { ...(state.muster ?? {}) },
    musterCentre: Object.fromEntries(Object.entries(state.musterCentre ?? {}).map(([playerId, tile]) => [playerId, tile ? { q: tile.q, r: tile.r } : null])),
    musterRaised: Object.fromEntries(Object.entries(state.musterRaised ?? {}).map(([playerId, tiles]) => [playerId, { ...tiles }])),
    tick: state.tick,
  };
}
/** Every tile on the map that another nation owns. */
function enemyTiles(state, playerId) {
  return tilesInOrder(state.map).filter((tile) => {
    const owner = state.ownership.ownerOf(tile);
    return owner !== null && owner !== playerId;
  });
}

const gapTo = (tile, tiles) => (tiles.length ? Math.min(...tiles.map((other) => distance(at(tile.q, tile.r), at(other.q, other.r)))) : 0);

/**
 * T-028 (D-005): whether a tile is one the expansion rung may consider - unowned land, touching a tile this nation
 * already holds. It is exported because it is the rung's own filter and the test that pins it compares it with the
 * inline form the rung used before T-028, on the same states, tile for tile.
 */
export function isExpansionCandidate(tile, { map, ownership, playerId }) {
  if (tile.terrain === 'water') return false;
  if (ownership.ownerOf(tile) !== null) return false;
  return neighbors(tile.q, tile.r).some((neighbour) => {
    const other = map.tiles.get(key(neighbour.q, neighbour.r));
    return other ? ownership.ownerOf(other) === playerId : false;
  });
}

/** The candidate set in `tilesInOrder` order, which is the order the rung iterates and the order ties are pushed in. */
export function expansionCandidates({ map, ownership, playerId }) {
  return tilesInOrder(map).filter((tile) => isExpansionCandidate(tile, { map, ownership, playerId }));
}

/**
 * The command list for one nation's step. `pending` is what the nations before it have already committed
 * this step; it is applied to the clone first, so this nation plans against the state it will actually
 * meet (D-002, D-004).
 */
export function decide(state, playerId, seed = 0, pending = [], deps = {
  canAfford, nationYield, nationUpkeep, nationIncome, observe: () => {},
}) {
  const scratch = cloneState(state);
  if (pending.length) {
    step({ state: scratch, commands: pending, attrition: false, muster: false });
    scratch.tick = state.tick;
  }
  const rng = createRng(tieSeed(seed, state.tick, playerId));
  const orders = [];

  /** Apply a candidate on the clone through the engine. A check is not a step, so the tick is restored. */
  const tryOn = (command) => {
    const tick = scratch.tick;
    const { outcomes } = step({ state: scratch, commands: [command], attrition: false, muster: false });
    scratch.tick = tick;
    return outcomes[0];
  };
  const accepted = (command) => {
    const outcome = tryOn(command);
    if (!outcome.ok) return false;
    orders.push(command);
    refresh();
    return true;
  };

  /**
   * What the settlement will see: the balance now, the army and buildings' bill, and the tiles' gross.
   * A step may spend at most `balance + gross - upkeep`, because that is the arithmetic the settlement
   * runs (D-006): a negative net income the balance cannot cover is a refused settlement, and a refused
   * settlement is a wasted step the nation never earns back.
   */
  // T-027 (A2, D-002): the forecast asks the one function rather than rebuilding its arithmetic from two calls. The
  // binding is resolved once, so an injected engine that carries its own `nationIncome` is the one that runs, and one
  // that was injected with only the four older keys keeps working instead of throwing (O-2, D-005 of T-027).
  const incomeOf = deps.nationIncome ?? nationIncome;
  const settlementOf = () => {
    const answer = incomeOf({
      map: scratch.map,
      ownership: scratch.ownership,
      playerId,
      taxLevel: scratch.taxLevels[playerId],
      buildings: scratch.buildings,
      units: scratch.units,
    });
    const balance = scratch.ledger.balanceOf(playerId);
    if (!answer.ok) return { balance, income: 0, upkeep: 0, gross: 0 };
    // `income` is the net the settlement charges and `upkeep` the bill it is charged against. Their sum is the gross the
    // army share and the margin are measured against, so knowing it needs no second call.
    return {
      balance,
      income: answer.income.gold,
      upkeep: answer.upkeep.gold,
      gross: answer.income.gold + answer.upkeep.gold,
    };
  };
  // T-020c: one settlement per decision, reused across candidates and refreshed on every accepted order - all three
  // numbers together, because a fresh balance beside a stale bill is two sources for one quantity. The cache never
  // leaves this call, and a refused candidate leaves the state byte-identical (A13), so reuse across candidates is exact.
  let now = settlementOf();
  const refresh = () => { now = settlementOf(); };
  /**
   * The engine's own affordability test, on the shape `spend` receives (`buildings.mjs:147`): five fields and this
   * nation's id, because `scratch` carries no `playerId` and `canAfford` would ask `ledger.balanceOf(undefined)`.
   * It walks the map through `stocksOf`, so it is called once for the candidate about to be accepted, never per tile.
   */
  const affordable = (cost) => deps.canAfford({
    map: scratch.map, ownership: scratch.ownership, ledger: scratch.ledger, treasury: scratch.treasury, playerId,
  }, cost).ok;
  /** D-006's rule for the settlement itself - not a cost question, so not `canAfford` (`economy.mjs:299`). */
  const settlementWillClear = () => now.balance + now.income >= 0;

  const enemies = enemyTiles(scratch, playerId);
  const ownedTiles = () => tilesInOrder(scratch.map).filter((tile) => scratch.ownership.ownerOf(tile) === playerId);
  const mine = ownedTiles();
  const losing = enemies.length > mine.length;
  /** Among candidates that score the same, the seeded generator chooses - so a different seed is a different match. */
  const tieBreak = (tied) => (tied.length === 1 ? tied[0] : tied[Math.floor(rng() * tied.length)]);

  // Rung 2: fight, where the engine's own power says the odds are mine. A tile nobody holds is a walk-in
  // (D-007's ruling), so it is taken before any contested tile: it costs nothing and denies production.
  const fights = [];
  for (const stack of recordsOf(scratch.units, playerId)) {
    for (const neighbour of neighbors(stack.q, stack.r)) {
      const tile = scratch.map.tiles.get(key(neighbour.q, neighbour.r));
      if (!tile || tile.terrain === 'water') continue;
      const owner = scratch.ownership.ownerOf(tile);
      if (owner === null || owner === playerId) continue;
      const attackers = recordsAt(scratch.units, playerId, at(stack.q, stack.r));
      const defenders = recordsAt(scratch.units, owner, at(tile.q, tile.r));
      if (defenders.length === 0) {
        fights.push({ stack, tile, free: true, ratio: Number.POSITIVE_INFINITY });
        continue;
      }
      const attacking = powerOf({ map: scratch.map, ownership: scratch.ownership, buildings: scratch.buildings, playerId, tile: scratch.map.tiles.get(key(stack.q, stack.r)), units: attackers, role: 'attacker' });
      const defending = powerOf({ map: scratch.map, ownership: scratch.ownership, buildings: scratch.buildings, playerId: owner, tile, units: defenders, role: 'defender' });
      if (!attacking.ok || !defending.ok) continue;
      const nearDead = enemies.length <= NEAR_DEAD_TILES;
      if (!nearDead && attacking.P * ATTACK_DENOMINATOR < ATTACK_NUMERATOR * defending.P) continue;
      fights.push({ stack, tile, free: false, ratio: attacking.P / defending.P });
    }
  }
  fights.sort((a, b) => (b.free - a.free) || (b.ratio - a.ratio) || (a.tile.q - b.tile.q) || (a.tile.r - b.tile.r));
  // Garrison: one move per stack per step, and the stack that takes a tile stays on it.
  const committed = new Set();
  for (const fight of fights) {
    const stackKey = `${fight.stack.q},${fight.stack.r},${fight.stack.type}`;
    if (committed.has(stackKey)) continue;
    const record = recordsAt(scratch.units, playerId, at(fight.stack.q, fight.stack.r)).find((unit) => unit.type === fight.stack.type);
    if (!record) continue;
    // A stack can be too big to supply: the engine's power refuses a force it cannot feed, and a stack
    // that never attacks because it is unsupplied is a stack that sits still for ever. So the count
    // halves until the engine will resolve it, and the biggest resolvable force attacks.
    let count = record.count;
    let issued = false;
    while (count >= 1 && !issued) {
      const force = recordsAt(scratch.units, playerId, at(fight.stack.q, fight.stack.r)).filter((unit) => unit.type === fight.stack.type);
      if (force.length === 0) break;
      const probe = powerOf({ map: scratch.map, ownership: scratch.ownership, buildings: scratch.buildings, playerId, tile: scratch.map.tiles.get(key(fight.stack.q, fight.stack.r)), units: [{ ...force[0], count }], role: 'attacker' });
      if (probe.ok) {
        issued = accepted({ type: 'move', playerId, from: at(fight.stack.q, fight.stack.r), to: at(fight.tile.q, fight.tile.r), unit: fight.stack.type, count });
      }
      if (!issued) count = Math.floor(count / 2);
    }
    if (issued) committed.add(stackKey);
  }

  // Rung 3: free land, cheapest first, tie-broken towards the enemy. The land budget is what the
  // settlement can carry (D-006), so no expand can make the settlement unpayable.
  // The land budget is a share of the step's income, not the whole treasury (D-001): a nation that spends
  // every coin on land owns the map and has nothing left to take it with. Half the income stays for the army.
  const armyShare = () => Math.ceil(now.gross / 2);
  const landBudget = () => now.balance + now.income - armyShare();
  // T-028 (D-003): `enemies` is captured once above and does not change during this decision, so a candidate's gap is
  // computed at most once instead of once per pass per candidate.
  const gapMemo = new Map();
  const gapOf = (tile) => {
    const k = key(tile.q, tile.r);
    let gap = gapMemo.get(k);
    if (gap === undefined) {
      gap = gapTo(tile, enemies);
      gapMemo.set(k, gap);
    }
    return gap;
  };

  // T-028 (D-001, D-005): a candidate is an unowned land tile adjacent to a tile this nation owns - exactly the filter
  // the rung used to re-run over the whole map on every pass. The frontier holds those tiles and is maintained as orders
  // are accepted, so a pass costs the frontier rather than the map. It is seeded the first time rung 3 is reached,
  // because rung 2 can claim a walk-in tile, and it is iterated in `tilesInOrder` order, because `tieBreak` draws from
  // the seeded generator: the order the tied candidates were pushed in is part of the order this nation issues.
  const frontier = new Map(); // tile key -> tile
  let frontierSeeded = false;
  const isCandidate = (tile) => isExpansionCandidate(tile, { map: scratch.map, ownership: scratch.ownership, playerId });
  const seedFrontier = () => {
    frontier.clear();
    for (const tile of expansionCandidates({ map: scratch.map, ownership: scratch.ownership, playerId })) {
      frontier.set(key(tile.q, tile.r), tile);
    }
    frontierSeeded = true;
  };
  const growFrontier = (tile) => {
    for (const neighbour of neighbors(tile.q, tile.r)) {
      const other = scratch.map.tiles.get(key(neighbour.q, neighbour.r));
      if (other && isCandidate(other)) frontier.set(key(other.q, other.r), other);
    }
  };
  const frontierInMapOrder = () => [...frontier.values()].sort((a, b) => (a.q - b.q) || (a.r - b.r));

  let expandPass = 0;
  for (;;) {
    if (!frontierSeeded) seedFrontier();
    const budget = landBudget();
    let best = null;
    for (const tile of frontierInMapOrder()) {
      const cost = expansionCost({ map: scratch.map, ownership: scratch.ownership, playerId, tile });
      if (cost > budget) continue;
      const score = cost * 4 + gapOf(tile);
      if (!best || score < best.score) best = { score, tied: [{ tile }] };
      else if (score === best.score) best.tied.push({ tile });
    }
    if (!best) break;
    const chosen = tieBreak(best.tied);
    // The engine answers for the tile about to be taken, once: the budget test above is the per-candidate filter,
    // and a no here ends the rung because the answer is about the budget, which is the same for every candidate.
    const chosenCost = expansionCost({ map: scratch.map, ownership: scratch.ownership, playerId, tile: chosen.tile });
    deps.observe(scratch, 'expand', expandPass, chosen.tile);
    expandPass += 1;
    if (!affordable({ gold: chosenCost })) break;
    if (!accepted({ type: 'expand', playerId, tile: at(chosen.tile.q, chosen.tile.r) })) break;
    frontier.delete(key(chosen.tile.q, chosen.tile.r));
    growFrontier(chosen.tile);
  }

  // Rung 4: a building, when the treasury has more than the next two settlements need. The cheapest type
  // on a tile that holds none, so the surplus is doing something instead of sitting in the ledger.
  const spare = () => now.balance + now.income - 2 * now.upkeep;
  if (ownedTiles().length > 0 && spare() > 0) {
    const cheapest = BUILDING_TYPES
      .map((building) => ({ building, cost: BASE_COST[building] ?? Number.POSITIVE_INFINITY }))
      .sort((a, b) => (a.cost - b.cost) || (a.building < b.building ? -1 : 1))[0];
    if (cheapest && Number.isFinite(cheapest.cost) && cheapest.cost <= spare()) {
      const entries = scratch.buildings.entries();
      deps.observe(scratch, 'build', 0, null);
      const payable = affordable({ gold: cheapest.cost });
      for (const tile of ownedTiles()) {
        if (!payable) break;
        const held = entries.some((entry) => entry.playerId === playerId && entry.q === tile.q && entry.r === tile.r);
        if (held) continue;
      if (accepted({ type: 'build', playerId, tile: at(tile.q, tile.r), building: cheapest.building, level: 1 })) break;
      }
    }
  }

  // Rung 5: recruit along the whole front, not at one point. The army is capped by the income (D-006):
  // a unit costs gold every step for ever, so the bill is what bounds the army, never the treasury. Men go
  // on every owned tile that touches an enemy tile, because a border held at one point is a border the
  // other nation walks around - and an enemy tile with nobody on it is a free capture (D-007).
  const touchesEnemy = (tile) => neighbors(tile.q, tile.r).some((neighbour) => {
    const other = scratch.map.tiles.get(key(neighbour.q, neighbour.r));
    if (!other) return false;
    const owner = scratch.ownership.ownerOf(other);
    return owner !== null && owner !== playerId;
  });
  const front = ownedTiles().filter(touchesEnemy);
  // T-018 (D-001, as revised): no recruit goes into a pocket. The engine refuses that order (army.mjs), so the
  // nation does not place it either - a nation that orders what its own ground will not allow is a nation that
  // does not know its ground, and every refused order is a refusal the harness counts.
  const pockets = pocketTiles({ map: scratch.map, ownership: scratch.ownership, playerId });
  const open = (tiles) => tiles.filter((tile) => !pockets.has(key(tile.q, tile.r)));
  const targets = front.length > 0 ? open(front) : open([...ownedTiles()].sort((a, b) => (gapOf(a) - gapOf(b)) || (a.q - b.q) || (a.r - b.r)).slice(0, 3));
  const unit = losing ? HOLD_UNIT : LINE_UNIT;
  for (let pass = 0; pass < 64; pass += 1) {
    let placed = false;
    // One supply unit in every eight: a stack the supply cannot feed is a stack the engine will not let
    // fight, and a nation that never brings supply can never field a force big enough to take a held tile.
    const raising = pass % 8 === 0 ? 'supply' : unit;
    const row = UNIT_TYPES[raising];
    for (const tile of targets) {
      const current = deps.nationUpkeep({ map: scratch.map, ownership: scratch.ownership, playerId, buildings: scratch.buildings, units: scratch.units });
      const bill = current.ok ? current.upkeep.gold : now.upkeep;
      if (bill + row.upkeep > Math.floor(now.gross * ARMY_MARGIN)) break;
      if (scratch.ledger.balanceOf(playerId) < row.cost) break;
      // `bill` is recomputed here and only accepted orders move it, so `upkeep <= bill`, and with ARMY_MARGIN = 0.75
      // the two breaks above already imply `balance - cost + gross - upkeep - delta >= 0`. The engine still answers.
      deps.observe(scratch, 'recruit', pass, tile);
      if (!affordable({ gold: row.cost })) break;
      if (accepted({ type: 'recruit', playerId, tile: at(tile.q, tile.r), unit: raising, count: 1 })) placed = true;
    }
    if (!placed) break;
  }

  // Rung 6: march the surplus to the front, and join stacks where they meet.
  //
  // The march is a breadth-first field over the nation's own ground, rooted at the tiles that touch an
  // enemy tile, so a stack walks downhill to the nearest fighting tile even when the straight line to the
  // enemy runs through water or through ground it does not hold. A "move towards the nearest enemy tile"
  // rule cannot do that: on a hex grid it stalls on a plateau, and behind water it never arrives at all -
  // measured, a nation with 653 men sat twenty hexes from the enemy's last two tiles for a hundred steps.
  if (enemies.length) {
    const field = new Map();
    const queue = [];
    for (const tile of ownedTiles()) {
      if (!touchesEnemy(tile)) continue;
      field.set(key(tile.q, tile.r), 1);
      queue.push(tile);
    }
    while (queue.length > 0) {
      const tile = queue.shift();
      const depth = field.get(key(tile.q, tile.r));
      for (const neighbour of neighbors(tile.q, tile.r)) {
        const next = scratch.map.tiles.get(key(neighbour.q, neighbour.r));
        if (!next || next.terrain === 'water') continue;
        if (scratch.ownership.ownerOf(next) !== playerId) continue;
        const k = key(next.q, next.r);
        if (field.has(k)) continue;
        field.set(k, depth + 1);
        queue.push(next);
      }
    }

    for (const stack of [...recordsOf(scratch.units, playerId)]) {
      const from = at(stack.q, stack.r);
      const here = field.get(key(from.q, from.r));
      if (here === undefined || here <= 1) continue;
      if (committed.has(`${stack.q},${stack.r},${stack.type}`)) continue;
      let best = null;
      for (const neighbour of neighbors(from.q, from.r)) {
        const tile = scratch.map.tiles.get(key(neighbour.q, neighbour.r));
        if (!tile || tile.terrain === 'water') continue;
        const depth = field.get(key(tile.q, tile.r));
        if (depth === undefined || depth >= here) continue;
        if (!best || depth < best.depth) best = { tile, depth };
      }
      if (!best) continue;
      const record = recordsAt(scratch.units, playerId, from).find((entry) => entry.type === stack.type);
      if (!record) continue;
      accepted({ type: 'move', playerId, from, to: at(best.tile.q, best.tile.r), unit: stack.type, count: record.count });
    }

    // Join: a stack behind the front walks onto a bigger neighbour, so the next step can attack at the
    // margin. Joining is not tidiness - two stacks of a hundred facing a hundred and fifty each never
    // reach 3/2 while the two of them together do.
    for (const stack of [...recordsOf(scratch.units, playerId)]) {
      const from = at(stack.q, stack.r);
      const here = field.get(key(from.q, from.r));
      if (here === undefined || here <= 1) continue;
      const mineHere = recordsAt(scratch.units, playerId, from).find((entry) => entry.type === stack.type);
      if (!mineHere) continue;
      if (committed.has(`${stack.q},${stack.r},${stack.type}`)) continue;
      let join = null;
      for (const neighbour of neighbors(from.q, from.r)) {
        const tile = scratch.map.tiles.get(key(neighbour.q, neighbour.r));
        if (!tile || tile.terrain === 'water') continue;
        if (scratch.ownership.ownerOf(tile) !== playerId) continue;
        const there = recordsAt(scratch.units, playerId, at(tile.q, tile.r)).find((entry) => entry.type === stack.type);
        if (!there || there.count <= mineHere.count) continue;
        if (!join || there.count > join.count) join = { tile, count: there.count };
      }
      if (!join) continue;
      accepted({ type: 'move', playerId, from, to: at(join.tile.q, join.tile.r), unit: stack.type, count: mineHere.count });
    }
  }

  // Rung 1, ordered last because it closes the step: the settlement. It is always legal - a nation that
  // cannot cover its upkeep settles idle and pays a reduced income rather than being refused.
  // The settlement, ordered last because it closes the step - and only when it is payable. A nation whose
  // army outruns its income after losing ground cannot settle at all; ordering it anyway would be a
  // refused command, so it settles nothing and spends nothing until the arithmetic allows it again (D-006).
  // T-029 (D-003): the muster point. One order, on the tile the nation started from, so a match grows and the whole-match
  // comparison has something to compare. Whether the AI should ever move it is a question about how it plays, and not
  // this task's.
  const home = scratch.ownership.startOf(playerId);
  const holdsHome = home && scratch.ownership.ownerOf(home) === playerId
    && scratch.map.tiles.get(`${home.q},${home.r}`)?.terrain !== 'water';
  if (holdsHome) orders.push({ type: 'muster', playerId, tile: { q: home.q, r: home.r } });
  if (settlementWillClear()) orders.push({ type: 'end-step', playerId });
  return orders;
}
