// T-020c's before/after measurement. The same file is run in the parent commit's worktree and in the candidate's, so the
// only thing that differs between the two runs is src/core/ai.mjs.
//
//   node loop/tasks/T-020c-the-ai-asks-the-engine/evidence/bench-t020c.mjs --reps 10 [--sizes 432,4096,8000,16000]
//
// Every row is measured on a fresh state built by the same deterministic claim prep the earlier bench used: seed 7, two
// nations, budget 150, 28% of the land claimed per nation, no AI in prep. Nothing is reused between reps.
//
// Three figures per size, kept apart as A6 requires:
//   decision  - decide() for p1, then decide() for p2 on the same state with p1's orders already placed (the sum of the
//               two nations' decision calls, which is the 158.2 s figure's shape)
//   apply     - step() with both nations' order sets on a fresh state, milliseconds
//   draw      - buildScene() at 1280x720 with the fitted camera, milliseconds
// The state shape and the accepted-command count sit beside each row so a reader can see what was measured.

import { appendFileSync, readFileSync } from 'node:fs';
import { createState, step } from '../../../../src/core/simulation.mjs';
import { decide } from '../../../../src/core/ai.mjs';
import { buildScene } from '../../../../src/render/scene.mjs';
import { createCamera } from '../../../../src/render/camera.mjs';
import { fitViewport } from '../../../../src/render/layout.mjs';

const SEED = 7, PLAYERS = ['p1', 'p2'], BUDGET = 150, VIEWPORT = { width: 1280, height: 720 };
const SIZES = { '432': [24, 18], '4096': [80, 50], '8000': [100, 80], '16000': [160, 100] };

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i === -1 ? fallback : args[i + 1]; };
const REPS = Number(opt('reps', 10));
// A single decide at 16,000 cells on the parent commit takes longer than one command may run here, so a nation's call
// can be measured on its own: --nation p1 measures p1 and can dump the orders it produced (--orders-out), and a later
// --nation p2 run loads them (--orders-in) so p2 still sees the same starting case the pair run gives it.
const NATION = String(opt('nation', 'pair'));
const ORDERS_IN = opt('orders-in', null);
const ORDERS_OUT = opt('orders-out', null);
const APPEND = opt('append', null);
const APPEND_REPS = opt('append-reps', null);
const sizes = String(opt('sizes', Object.keys(SIZES).join(','))).split(',').map((s) => s.trim()).filter(Boolean);

const now = () => Number(process.hrtime.bigint()) / 1e6;
const time = (fn) => { const t = now(); const value = fn(); return [now() - t, value]; };
// Every figure in the table is the median of the ten reps: the mean of the two middle values when the count is even.
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const mid = s.length >> 1; return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2; };
const round = (x, places = 2) => Math.round(x * 10 ** places) / 10 ** places;

function prep(w, h) {
  const state = createState({ width: w, height: h, seed: SEED, players: PLAYERS, budget: BUDGET });
  const tiles = [...state.map.tiles.values()].filter((t) => t.terrain !== 'water');
  const cap = Math.floor(tiles.length * 0.28);
  const aEnd = Math.min(tiles.length, cap * 2);
  let a = 0, b = 0;
  for (const t of tiles.slice(0, aEnd)) { if (a >= cap) break; if (state.ownership.claim(t, 'p1', state.map).ok) a++; }
  for (const t of tiles.slice(aEnd)) { if (b >= cap) break; if (state.ownership.claim(t, 'p2', state.map).ok) b++; }
  return state;
}

for (const label of sizes) {
  const [w, h] = SIZES[label];
  const decision = [], apply = [], draw = [];
  const accepted = [], types = {};
  let shape = null;

  for (let rep = 0; rep < REPS; rep += 1) {
    // decision: one fresh state, both nations' calls timed together, orders accumulating as tick.mjs does it
    const s = prep(w, h);
    let orders1, orders2;
    if (NATION === 'p1') {
      const [t1, o1] = time(() => decide(s, 'p1', SEED, []));
      orders1 = o1; orders2 = [];
      decision.push(t1);
      if (ORDERS_OUT) appendFileSync(ORDERS_OUT, JSON.stringify(o1) + '\n');
    } else if (NATION === 'p2') {
      const start = ORDERS_IN ? JSON.parse(readFileSync(ORDERS_IN, 'utf8').trim().split('\n')[rep]) : [];
      orders1 = start; 
      const [t2, o2] = time(() => decide(s, 'p2', SEED, start));
      orders2 = o2;
      decision.push(t2);
    } else {
      const [t1, o1] = time(() => decide(s, 'p1', SEED, []));
      const [t2, o2] = time(() => decide(s, 'p2', SEED, o1));
      orders1 = o1; orders2 = o2;
      decision.push(t1 + t2);
    }

    // apply: a different fresh state, the same order set replayed
    const orders = [...(orders1 ?? []), ...(orders2 ?? [])];
    const applyState = prep(w, h);
    const [t3, res] = time(() => step({ state: applyState, commands: orders }));
    apply.push(t3);
    accepted.push(`${res.outcomes.filter((o) => o.ok).length}/${res.outcomes.length}`);
    if (rep === 0) for (const o of orders) types[o.type] = (types[o.type] ?? 0) + 1;

    // draw: buildScene on the decision's state, the camera fitted as the page fits it
    const fit = fitViewport({ map: s.map, viewport: VIEWPORT });
    const cam = createCamera({ center: fit.center ?? { x: 0, y: 0 }, size: fit.size ?? 1 });
    const [t4] = time(() => buildScene({ map: s.map, ownership: s.ownership, camera: cam, viewport: VIEWPORT }));
    draw.push(t4);

    if (APPEND_REPS) {
      appendFileSync(APPEND_REPS, JSON.stringify({
        size: label, rep, nation: NATION, decisionMs: round(decision[decision.length - 1]),
        applyMs: round(t3), drawMs: round(t4), accepted: accepted[accepted.length - 1],
        cells: s.map.tiles.size, ownedP1: s.ownership.ownedTiles('p1').length, ownedP2: s.ownership.ownedTiles('p2').length,
      }) + '\n');
    }
    if (!shape) {
      shape = {
        cells: s.map.tiles.size,
        nations: PLAYERS.length,
        ownedPerNation: PLAYERS.map((p) => s.ownership.ownedTiles(p).length),
        commands: orders.length,
        types,
      };
    }
  }

  const row = {
    size: label, reps: REPS, nation: NATION, shape,
    decisionS: { median: round(median(decision) / 1000, 3), min: round(Math.min(...decision) / 1000, 3), max: round(Math.max(...decision) / 1000, 3), all: decision.map((x) => round(x / 1000, 3)) },
    applyMs: { median: round(median(apply)), max: round(Math.max(...apply)), all: apply.map((x) => round(x)) },
    drawMs: { median: round(median(draw)), max: round(Math.max(...draw)), all: draw.map((x) => round(x)) },
    accepted: accepted[0],
  };
  if (APPEND) appendFileSync(APPEND, JSON.stringify(row) + '\n');
  console.log(JSON.stringify(row));
}
