/**
 * The expansion front (T-031, D-001 to D-006).
 *
 * An attack order is a target and a force ratio. After it the front advances by itself: a priority queue over the border the
 * nation shares with unowned land is drained by a per-tick budget, so a cheap hex costs a fraction of a tick and a tick can
 * take several. The behaviour is implemented from section 9 of the owner's 2026-12-10 review and from this repository's own
 * rules; nothing here is taken from anyone's source.
 *
 * Stage 1 is empty ground: one nation, no opponent. The target ends the front when it is taken, and does not steer it - what
 * the target should steer is stage 2's. The linear `'area'` cap mode is the baseline a slower curve has to beat, and
 * nothing in this module reads a cap.
 *
 * Everything the front holds is derived from (seed, log, tick), so none of it is in the byte form (D-001).
 */
import { FRONT_HEXES_PER_GAME_SECOND, FRONT_HEX_COST, FRONT_LOSS_SHARE, NEIGHBOUR_WEIGHT, FRONT_TERRAIN_COST } from './dials.mjs';
import { STEP_TICKS_NOW, secondsPerTick } from './clock.mjs';
import { key, neighbors } from './hex.mjs';
import { tilesInOrder } from './map.mjs';

/** The force ratios an order may carry, in percent of the nation's army. */
export const FRONT_RATIOS = Object.freeze([25, 50, 75, 100]);

/** What a tick's budget is compared with: a float budget at the small tick is never an exact multiple of a hex. */
const EPSILON = 1e-9;

/** The budget one tick adds, in hex units (D-003): a rate per game-second read through the clock, never a per-tick constant. */
export function budgetPerTick(stepTicks = STEP_TICKS_NOW) {
  return FRONT_HEXES_PER_GAME_SECOND * secondsPerTick(stepTicks);
}

/** What one hex of this terrain takes from the budget. Water is not land and has no cost. */
export function hexCost(terrain) {
  const factor = FRONT_TERRAIN_COST[terrain];
  if (factor === undefined) throw new Error(`${JSON.stringify(terrain)} is not land the front can take`);
  return FRONT_HEX_COST * factor;
}

/**
 * The men a hex costs (D-005): the attacker pays in proportion to the defence it meets, and the defender loses what the
 * attacker paid, never more than it had. On empty ground the defence is 0 and both are 0. `ratio` is the committed fraction
 * of the army, so committing all of it costs less per hex than committing a quarter.
 */
export function frontLoss({ defence, terrain, ratio }) {
  if (!Number.isInteger(defence) || defence < 0) throw new Error(`frontLoss needs a non-negative whole defence, got ${JSON.stringify(defence)}`);
  if (typeof ratio !== 'number' || !(ratio > 0) || ratio > 1) throw new Error(`frontLoss needs a ratio above 0 and at most 1, got ${JSON.stringify(ratio)}`);
  const attacker = Math.ceil((defence * hexCost(terrain) * FRONT_LOSS_SHARE) / ratio);
  return { attacker, defender: Math.min(defence, attacker) };
}

/** A deterministic integer 0..7 from a tile's index and the seed. His term, kept: it stops the front advancing in a comb. */
export function frontJitter(tileIndex, seed) {
  let h = (Math.imul(tileIndex + 1, 0x9e3779b1) ^ Math.imul(seed + 0x7f4a7c15, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return (h ^ (h >>> 15)) % 8;
}

/**
 * The priority: lower is taken first. `ownedNeighbours` is how many of the tile's six neighbours the nation holds, so a hex
 * the front already wraps goes before one that juts out; `tick` ages an entry so the order is not a fixed ranking.
 */
export function frontKey({ tileIndex, seed, ownedNeighbours, terrain, tick }) {
  return (frontJitter(tileIndex, seed) + 10) * (1 - (NEIGHBOUR_WEIGHT * ownedNeighbours) / 6 + FRONT_TERRAIN_COST[terrain] / 2) + tick;
}

/**
 * A binary min-heap over typed arrays (D-002): keys in a Float64Array, tile indices in an Int32Array, no object per entry.
 * Ties break on the tile index, so the order is total and a replay reproduces it. The capacity is the number of tiles,
 * because a tile is in the queue at most once.
 */
export function createHeap(capacity) {
  const keys = new Float64Array(capacity);
  const items = new Int32Array(capacity);
  let size = 0;
  const before = (a, b) => keys[a] < keys[b] || (keys[a] === keys[b] && items[a] < items[b]);
  const swap = (a, b) => {
    const k = keys[a];
    const i = items[a];
    keys[a] = keys[b];
    items[a] = items[b];
    keys[b] = k;
    items[b] = i;
  };
  return {
    size: () => size,
    peek: () => (size === 0 ? -1 : items[0]),
    peekKey: () => (size === 0 ? Number.NaN : keys[0]),
    push(priority, item) {
      if (size >= capacity) throw new Error('the front queue is full');
      keys[size] = priority;
      items[size] = item;
      let at = size;
      size += 1;
      while (at > 0) {
        const parent = (at - 1) >> 1;
        if (!before(at, parent)) break;
        swap(at, parent);
        at = parent;
      }
    },
    pop() {
      if (size === 0) return -1;
      const top = items[0];
      size -= 1;
      keys[0] = keys[size];
      items[0] = items[size];
      let at = 0;
      for (;;) {
        const left = 2 * at + 1;
        const right = left + 1;
        let best = at;
        if (left < size && before(left, best)) best = left;
        if (right < size && before(right, best)) best = right;
        if (best === at) break;
        swap(at, best);
        at = best;
      }
      return top;
    },
    /** The queue's contents in pop order, without disturbing it: for the replay test, which compares queues entry by entry. */
    drainCopy() {
      const copy = createHeap(capacity);
      for (let i = 0; i < size; i += 1) copy.push(keys[i], items[i]);
      const out = [];
      while (copy.size() > 0) out.push(copy.pop());
      return out;
    },
  };
}

/** The tiles of a map in their own order, and the index of each: fixed per map, so a replay rebuilds the same indices. */
const INDEX = new WeakMap();
export function tileIndexOf(map) {
  let hit = INDEX.get(map);
  if (!hit) {
    const list = tilesInOrder(map);
    hit = { list, at: new Map(list.map((tile, i) => [key(tile.q, tile.r), i])) };
    INDEX.set(map, hit);
  }
  return hit;
}

function newFront(map) {
  const { list } = tileIndexOf(map);
  return { target: null, ratio: 100, heap: createHeap(list.length), queued: new Uint8Array(list.length), credit: 0, seen: -1, captured: 0, committed: 0, spent: 0, stalled: null };
}

/**
 * The refusals that belong to the rule (A1): a target that is not on the map, water, ours already, someone's, or not on our
 * border. A shape the engine cannot read is `validateCommand`'s, and stays `malformed:`.
 */
export function setAttack({ state, playerId, target, ratio }) {
  const { map, ownership } = state;
  const k = key(target.q, target.r);
  const land = map.tiles.get(k);
  if (!land) return { ok: false, reason: `tile ${k} is not on the map` };
  if (land.terrain === 'water') return { ok: false, reason: `tile ${k} is water; an attack takes land` };
  const owner = ownership.ownerOf(target);
  if (owner === playerId) return { ok: false, reason: `${playerId} already owns ${k}` };
  if (owner !== null) return { ok: false, reason: `${k} is ${owner}'s; the stage 1 front takes unowned ground` };
  if (!neighbors(target.q, target.r).some((n) => ownership.ownerOf(n) === playerId)) {
    return { ok: false, reason: `tile ${k} does not border any tile ${playerId} owns` };
  }
  if (!state.front) state.front = {};
  const front = state.front[playerId] ?? (state.front[playerId] = newFront(map));
  front.target = { q: target.q, r: target.r };
  front.ratio = ratio;
  front.stalled = null;
  front.spent = 0;
  front.committed = Math.ceil((armyOf(state.units, playerId) * ratio) / 100);
  // The credit is carried across a re-order, not zeroed (R-3 note): at the dials' 0.1 s tick an order re-sent every tick would
  // otherwise keep the credit at 0.05 and never take a hex. An idle front's credit is already 0, so no burst is bought.
  front.seen = -1; // the next tick walks the border once, so the order is applied to the border as it stands
  return { ok: true, target: front.target, ratio, committed: front.committed };
}

function armyOf(units, playerId) {
  let men = 0;
  for (const unit of units) if (unit.playerId === playerId) men += unit.count;
  return men;
}

/** Take `men` from the nation's stacks, in tile order, so the same log removes the same men. */
function spendMen(units, playerId, men) {
  let left = men;
  const mine = units.filter((unit) => unit.playerId === playerId).sort((a, b) => (a.q - b.q) || (a.r - b.r) || (a.type < b.type ? -1 : 1));
  for (const unit of mine) {
    if (left <= 0) break;
    const take = Math.min(unit.count, left);
    unit.count -= take;
    left -= take;
    if (unit.count === 0) units.splice(units.indexOf(unit), 1);
  }
  return men - left;
}

/** The men other nations hold on a tile: the defence a hex meets. Zero on empty ground, which is all stage 1 plays on. */
function defenceAt(units, playerId, tile) {
  let men = 0;
  for (const unit of units) if (unit.playerId !== playerId && unit.q === tile.q && unit.r === tile.r) men += unit.count;
  return men;
}

/** Reduce the defenders on one tile by `men`, in unit-type order: the defender's men are reduced, not decided (D-005). */
function reduceDefenders(units, playerId, tile, men) {
  let left = men;
  const there = units.filter((unit) => unit.playerId !== playerId && unit.q === tile.q && unit.r === tile.r).sort((a, b) => (a.type < b.type ? -1 : 1));
  for (const unit of there) {
    if (left <= 0) break;
    const take = Math.min(unit.count, left);
    unit.count -= take;
    left -= take;
    if (unit.count === 0) units.splice(units.indexOf(unit), 1);
  }
}

function ownedNeighbourCount(ownership, playerId, tile) {
  let n = 0;
  for (const near of neighbors(tile.q, tile.r)) if (ownership.ownerOf(near) === playerId) n += 1;
  return n;
}

function offer(state, front, playerId, tile) {
  const { map, ownership } = state;
  const { at } = tileIndexOf(map);
  const index = at.get(key(tile.q, tile.r));
  if (index === undefined || front.queued[index] === 1) return;
  const land = map.tiles.get(key(tile.q, tile.r));
  if (land.terrain === 'water' || ownership.ownerOf(tile) !== null) return;
  front.queued[index] = 1;
  front.heap.push(frontKey({ tileIndex: index, seed: map.seed, ownedNeighbours: ownedNeighbourCount(ownership, playerId, tile), terrain: land.terrain, tick: state.tick }), index);
}

/** Every unowned land neighbour of the nation's own tiles joins: a walk of the nation's border, not of the map (D-006). */
export function walkBorder(state, front, playerId) {
  for (const own of state.ownership.ownedIndex(playerId)) {
    for (const near of neighbors(own.q, own.r)) offer(state, front, playerId, near);
  }
}

/**
 * One tick of one nation's front (A1 to A3). Returns the hexes it took this tick. With no target it is idle and costs one
 * property read. The budget is carried between ticks and is not banked while the queue is empty, so a long idle never
 * buys a burst (D-003).
 */
export function frontTick({ state, playerId, stepTicks = STEP_TICKS_NOW }) {
  const front = state.front?.[playerId];
  const taken = [];
  if (!front || front.target === null) return { taken, idle: true };
  const { map, ownership } = state;
  const { list } = tileIndexOf(map);
  // O-7: an order is over when its target is ours, whichever road made it so. The capture branch below ends it for the front's
  // own capture; this ends it when the gold path (`expand`) claimed the target first, so the front does not run on across the map.
  if (ownership.ownerOf(front.target) !== null) {
    front.target = null;
    front.credit = 0;
    front.seen = ownership.version();
    return { taken, idle: false };
  }
  // D-006: the border also grows by gold (`expand`), and the queue learns of it from the ownership's own version, once.
  if (front.seen !== ownership.version()) walkBorder(state, front, playerId);
  front.credit += budgetPerTick(stepTicks);
  while (front.heap.size() > 0 && front.target !== null) {
    const index = front.heap.peek();
    const tile = list[index];
    if (ownership.ownerOf(tile) !== null) {
      // Taken by another road since it joined (gold, or later a rival): it leaves the queue without costing the budget.
      front.heap.pop();
      front.queued[index] = 0;
      continue;
    }
    const cost = hexCost(tile.terrain);
    if (front.credit + EPSILON < cost) break;
    const loss = frontLoss({ defence: defenceAt(state.units, playerId, tile), terrain: tile.terrain, ratio: front.ratio / 100 });
    if (loss.attacker > front.committed - front.spent) {
      // The men committed cannot pay for this hex: the front spends what is left of them and stops, and says why (D-005).
      const spent = spendMen(state.units, playerId, front.committed - front.spent);
      front.spent += spent;
      front.stalled = { tile: { q: tile.q, r: tile.r }, loss: loss.attacker, committed: front.committed };
      front.target = null;
      break;
    }
    front.heap.pop();
    front.queued[index] = 0;
    front.credit -= cost;
    front.spent += spendMen(state.units, playerId, loss.attacker);
    if (loss.defender > 0) reduceDefenders(state.units, playerId, tile, loss.defender);
    ownership.claim(tile, playerId, map);
    front.captured += 1;
    taken.push({ q: tile.q, r: tile.r });
    for (const near of neighbors(tile.q, tile.r)) offer(state, front, playerId, near);
    if (tile.q === front.target.q && tile.r === front.target.r) front.target = null;
  }
  if (front.heap.size() === 0 || front.target === null) front.credit = 0;
  front.seen = ownership.version();
  return { taken, idle: false };
}
