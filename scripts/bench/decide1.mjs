import { createState } from '../../src/core/simulation.mjs';
import { decide } from '../../src/core/ai.mjs';
const [w, h] = process.argv.slice(2).map(Number);
const s = createState({ width: w, height: h, seed: 7, players: ['p1', 'p2'], budget: 150 });
const tiles = [...s.map.tiles.values()].filter(t => t.terrain !== 'water');
const cap = Math.floor(tiles.length * 0.28), aEnd = Math.min(tiles.length, cap * 2);
let a = 0, b = 0;
for (const t of tiles.slice(0, aEnd)) { if (a >= cap) break; if (s.ownership.claim(t, 'p1', s.map).ok) a++; }
for (const t of tiles.slice(aEnd)) { if (b >= cap) break; if (s.ownership.claim(t, 'p2', s.map).ok) b++; }
const t0 = process.hrtime.bigint();
const orders = decide(s, 'p1', 7, []);
console.log(JSON.stringify({ tiles: s.map.tiles.size, ownedP1: a, orders: orders.length, decideMs: Math.round(Number(process.hrtime.bigint() - t0) / 1e6) }));
