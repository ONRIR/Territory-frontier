import { createState, step } from '../../src/core/simulation.mjs';
import { canExpand } from '../../src/core/expansion.mjs';
import { decide } from '../../src/core/ai.mjs';
import { neighbors, key } from '../../src/core/hex.mjs';
const SEED = 7, PLAYERS = ['p1', 'p2'], BUDGET = 150;
const SIZES = { '432': [24, 18], '4,000': [80, 50] };
function prep(w, h) {
  const s = createState({ width: w, height: h, seed: SEED, players: PLAYERS, budget: BUDGET });
  const tiles = [...s.map.tiles.values()].filter(t => t.terrain !== 'water');
  const cap = Math.floor(tiles.length * 0.28), aEnd = Math.min(tiles.length, cap * 2);
  let a = 0, b = 0;
  for (const t of tiles.slice(0, aEnd)) { if (a >= cap) break; if (s.ownership.claim(t, 'p1', s.map).ok) a++; }
  for (const t of tiles.slice(aEnd)) { if (b >= cap) break; if (s.ownership.claim(t, 'p2', s.map).ok) b++; }
  return s;
}
function legalExpands(state, n) {
  const out = [];
  for (const p of PLAYERS) {
    const own = new Set(state.ownership.ownedTiles(p).map(t => key(t.q, t.r)));
    let f = 0;
    for (const k of own) {
      const [q, r] = k.split(',').map(Number);
      for (const nb of neighbors(q, r)) {
        const t = state.map.tiles.get(key(nb.q, nb.r));
        if (!t || own.has(key(nb.q, nb.r))) continue;
        if (canExpand({ map: state.map, ownership: state.ownership, ledger: state.ledger, playerId: p, tile: t }).ok) { out.push({ type: 'expand', playerId: p, tile: { q: t.q, r: t.r } }); f++; break; }
      }
      if (out.length >= n) return out;
      if (f > 20) break;
    }
  }
  return out;
}
function instrument(s) {
  const calls = {}; const reads = { get: 0 };
  for (const name of ['ownedTiles', 'counts', 'countFor', 'ownerOf', 'claim', 'transfer']) {
    const orig = s.ownership[name]; if (typeof orig !== 'function') continue;
    s.ownership[name] = (...a) => { calls[name] = (calls[name] || 0) + 1; return orig.apply(s.ownership, a); };
  }
  const real = s.map.tiles;
  s.map.tiles = { get size() { return real.size; }, get(k) { reads.get++; return real.get(k); }, has(k) { return real.has(k); }, set(k, v) { return real.set(k, v); }, values() { return real.values(); }, entries() { return real.entries(); }, keys() { return real.keys(); }, forEach(fn, t) { return real.forEach(fn, t); } };
  return { calls, reads, real };
}
const out = [];
for (const [label, [w, h]] of Object.entries(SIZES)) {
  const base = prep(w, h);
  const orders = (() => { const o = []; for (const p of PLAYERS) o.push(...decide(base, p, SEED, o)); return o; })();
  const expands = legalExpands(base, 24);
  const cases = {
    '1_no_change': [],
    '2_one_expand': expands.slice(0, 1),
    '3_ten_changes': expands.slice(0, 10),
    '4_six_multi_front': expands.slice(0, 6),
    '5_full_ai_orders': orders,
    'end_step_only': PLAYERS.map(p => ({ type: 'end-step', playerId: p })),
  };
  for (const [name, cmds] of Object.entries(cases)) {
    const s = prep(w, h);
    const { calls, reads, real } = instrument(s);
    step({ state: s, commands: cmds });
    out.push({ size: label, case: name, commands: cmds.length, tileGets: reads.get, ownershipCalls: calls });
  }
  console.error(JSON.stringify(out.slice(-6)));
}
console.log(JSON.stringify(out));
