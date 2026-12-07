import { createState, step } from '../../src/core/simulation.mjs';
import { buildScene } from '../../src/render/scene.mjs';
import { createCamera } from '../../src/render/camera.mjs';
import { fitViewport } from '../../src/render/layout.mjs';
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
const vp = { width: 1280, height: 720 };
const rows = [];
for (const [label, [w, h]] of Object.entries(SIZES)) {
  const s = prep(w, h);
  const fit = fitViewport({ map: s.map, viewport: vp });
  const cam = createCamera({ center: fit.center ?? { x: 0, y: 0 }, size: fit.size ?? 1 });
  const [, scene] = T(() => buildScene({ map: s.map, ownership: s.ownership, camera: cam, viewport: vp }));
  const totals = [], sorts = [];
  for (let i = 0; i < 5; i++) {
    const [ms, sc] = T(() => buildScene({ map: s.map, ownership: s.ownership, camera: cam, viewport: vp }));
    totals.push(ms);
    const copy = sc.shapes.slice();
    const [srt] = T(() => copy.sort((a, b) => (a.row - b.row) || (a.col - b.col)));
    sorts.push(srt);
  }
  const xs = [];
  for (let i = 0; i < 3; i++) { const st = prep(w, h); xs.push(T(() => step({ state: st, commands: PLAYERS.map(p => ({ type: 'end-step', playerId: p })) }))[0]); }
  rows.push({ size: label, tiles: scene.stats.total, drawn: scene.stats.drawn, camSize: Math.round(cam.size * 1000) / 1000, buildScene: Math.round(med(totals) * 100) / 100, buildSceneMax: Math.round(Math.max(...totals) * 100) / 100, sortOnly: Math.round(med(sorts) * 100) / 100, endStep2: Math.round(med(xs) * 100) / 100, endStepMax: Math.round(Math.max(...xs) * 100) / 100 });
  console.error(JSON.stringify(rows[rows.length - 1]));
}
console.log(JSON.stringify(rows));
