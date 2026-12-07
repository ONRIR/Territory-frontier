import { createState, step } from '../../src/core/simulation.mjs';
import { decide } from '../../src/core/ai.mjs';
const w = +process.argv[2], h = +process.argv[3];
const NATIONS = +(process.argv[4] || 2);
function prep(w, h, nations) {
  const ids = Array.from({ length: nations }, (_, i) => 'p' + (i + 1));
  const s = createState({ width: w, height: h, seed: 7, players: ids, budget: 150 });
  const tiles = [...s.map.tiles.values()].filter(t => t.terrain !== 'water');
  const share = Math.floor(tiles.length * 0.56 / nations);
  let start = 0;
  for (const id of ids) {
    let n = 0;
    for (const t of tiles.slice(start)) { if (n >= share) break; if (s.ownership.claim(t, id, s.map).ok) n++; start++; }
  }
  return s;
}
const base = prep(w, h, NATIONS);
const ids = Array.from({ length: NATIONS }, (_, i) => 'p' + (i + 1));
const orders = [];
for (const p of ids) orders.push(...decide(base, p, 7, orders));
const types = {}; for (const o of orders) types[o.type] = (types[o.type] || 0) + 1;
const xs = [], oks = [];
let lastRes = null;
for (let i = 0; i < 3; i++) {
  const s = prep(w, h, NATIONS);
  const t0 = process.hrtime.bigint();
  const res = step({ state: s, commands: orders });
  xs.push(Number(process.hrtime.bigint() - t0) / 1e6);
  oks.push(res.outcomes.filter(o => o.ok).length + '/' + res.outcomes.length);
  lastRes = res;
}
const med = [...xs].sort((a, b) => a - b)[1];
console.log(JSON.stringify({ tiles: base.map.tiles.size, nations: NATIONS, ownedPerNation: base.ownership.ownedTiles('p1').length, commands: orders.length, types, ok: oks, tickMed: Math.round(med * 100) / 100, tickMax: Math.round(Math.max(...xs) * 100) / 100 }));
