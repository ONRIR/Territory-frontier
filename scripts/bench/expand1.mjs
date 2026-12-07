import { createState, step } from '../../src/core/simulation.mjs';
import { canExpand } from '../../src/core/expansion.mjs';
import { neighbors, key } from '../../src/core/hex.mjs';
const SEED = 7, PLAYERS = ['p1', 'p2'], BUDGET = 150;
const SIZES = { '432': [24, 18], '4,000': [80, 50], '8,000': [100, 80], '16,000': [160, 100], '32,000': [200, 160] };
function prep(w, h) {
  const s = createState({ width: w, height: h, seed: SEED, players: PLAYERS, budget: BUDGET });
  const tiles = [...s.map.tiles.values()].filter(t => t.terrain !== 'water');
  const cap = Math.floor(tiles.length * 0.28), aEnd = Math.min(tiles.length, cap * 2);
  let a = 0, b = 0;
  for (const t of tiles.slice(0, aEnd)) { if (a >= cap) break; if (s.ownership.claim(t, 'p1', s.map).ok) a++; }
  for (const t of tiles.slice(aEnd)) { if (b >= cap) break; if (s.ownership.claim(t, 'p2', s.map).ok) b++; }
  return s;
}
const med = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const T = f => { const t = process.hrtime.bigint(); const r = f(); return [Number(process.hrtime.bigint() - t) / 1e6, r]; };
const rows = [];
for (const [label, [w, h]] of Object.entries(SIZES)) {
  const s0 = prep(w, h);
  const owned = s0.ownership.ownedTiles('p1');
  let cand = null;
  for (const t of owned) {
    for (const nb of neighbors(t.q, t.r)) {
      const tile = s0.map.tiles.get(key(nb.q, nb.r));
      if (!tile) continue;
      const v = canExpand({ map: s0.map, ownership: s0.ownership, ledger: s0.ledger, playerId: 'p1', tile });
      if (v.ok) { cand = { q: tile.q, r: tile.r }; break; }
    }
    if (cand) break;
  }
  const xs = []; let ok = null, reason = null;
  for (let i = 0; i < 3; i++) {
    const s = prep(w, h);
    const [ms, res] = T(() => step({ state: s, commands: [{ type: 'expand', playerId: 'p1', tile: cand }] }));
    xs.push(ms); ok = res.outcomes[0].ok; reason = res.outcomes[0].reason ?? null;
  }
  rows.push({ size: label, tiles: s0.map.tiles.size, ownedP1: owned.length, ownedP2: s0.ownership.ownedTiles('p2').length, expandOk: ok, reason, oneExpandMs: Math.round(med(xs) * 10000) / 10000, max: Math.round(Math.max(...xs) * 10000) / 10000 });
  console.error(JSON.stringify(rows[rows.length - 1]));
}
console.log(JSON.stringify(rows));
