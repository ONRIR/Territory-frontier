import { createState, step } from '../../src/core/simulation.mjs';
function prep(w, h, nations, share) {
  const ids = Array.from({ length: nations }, (_, i) => 'p' + (i + 1));
  const s = createState({ width: w, height: h, seed: 7, players: ids, budget: 150 });
  const tiles = [...s.map.tiles.values()].filter(t => t.terrain !== 'water');
  const per = Math.floor(tiles.length * share / nations);
  let start = 0;
  for (const id of ids) { let n = 0; for (const t of tiles.slice(start)) { if (n >= per) break; if (s.ownership.claim(t, id, s.map).ok) n++; start++; } }
  return s;
}
function counted(s) {
  const reads = { get: 0 }; const real = s.map.tiles;
  s.map.tiles = { get size() { return real.size; }, get(k) { reads.get++; return real.get(k); }, has(k) { return real.has(k); }, set(k, v) { return real.set(k, v); }, values() { return real.values(); }, entries() { return real.entries(); }, keys() { return real.keys(); }, forEach(fn, t) { return real.forEach(fn, t); } };
  return reads;
}
const out = [];
for (const [nations, share] of [[1, 0.56], [2, 0.56], [4, 0.56], [8, 0.56]]) {
  const s = prep(80, 50, nations, share);
  const reads = counted(s);
  const ids = Array.from({ length: nations }, (_, i) => 'p' + (i + 1));
  const t0 = process.hrtime.bigint();
  step({ state: s, commands: ids.map(p => ({ type: 'end-step', playerId: p })) });
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  out.push({ tiles: 4000, nations, ownedTotal: s.ownership.counts ? undefined : undefined, ownedP1: s.ownership.ownedTiles('p1').length, tileGets: reads.get, msWithCounter: Math.round(ms * 100) / 100 });
  console.error(JSON.stringify(out[out.length - 1]));
}
