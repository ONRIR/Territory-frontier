// T-028's A1 identity golden: the orders decide() returns on the fixed fixtures, captured from the build that has the
// change in it is worthless, so this is run against the PRE-CHANGE build (a clone of agent/architect at 07bde6d) and its
// output is committed as tests/unit/fixtures/decide-golden-t028.json.
//
//   node loop/tasks/T-028-the-expansion-scan-stops-repeating/evidence/decide-golden-capture.mjs --out /tmp/golden.jsonl
//
// The prep is bench-t020c.mjs's own: state seed 7, two nations, budget 150, 28% of the land claimed per nation, no AI in
// prep. p2 decides against p1's orders as pending, which is how the bench's pair run gives it the same case.
import { appendFileSync } from 'node:fs';
import { createState } from '../../../src/core/simulation.mjs';
import { decide } from '../../../src/core/ai.mjs';

const SIZES = { '4096': [80, 50], '8000': [100, 80], '16000': [160, 100] };
const STATE_SEED = 7, PLAYERS = ['p1', 'p2'], BUDGET = 150;
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i === -1 ? d : args[i + 1]; };
const sizes = String(opt('sizes', '4096,8000,16000')).split(',').map((s) => s.trim());
const seeds = String(opt('seeds', '1,7,13')).split(',').map((s) => Number(s.trim()));
const out = opt('out', '/tmp/t028-golden.jsonl');

function prep(w, h) {
  const state = createState({ width: w, height: h, seed: STATE_SEED, players: PLAYERS, budget: BUDGET });
  const tiles = [...state.map.tiles.values()].filter((t) => t.terrain !== 'water');
  const cap = Math.floor(tiles.length * 0.28);
  const aEnd = Math.min(tiles.length, cap * 2);
  let a = 0, b = 0;
  for (const t of tiles.slice(0, aEnd)) { if (a >= cap) break; if (state.ownership.claim(t, 'p1', state.map).ok) a++; }
  for (const t of tiles.slice(aEnd)) { if (b >= cap) break; if (state.ownership.claim(t, 'p2', state.map).ok) b++; }
  return state;
}

for (const size of sizes) {
  const [w, h] = SIZES[size];
  for (const seed of seeds) {
    const s = prep(w, h);
    const t1 = Date.now();
    const p1 = decide(s, 'p1', seed, []);
    const t2 = Date.now();
    const p2 = decide(s, 'p2', seed, p1);
    const t3 = Date.now();
    const row = { size, cells: s.map.tiles.size, seed, p1, p2, ms: { p1: t2 - t1, p2: t3 - t2 } };
    appendFileSync(out, JSON.stringify(row) + '\n');
    console.log(`${size} seed ${seed}: cells ${row.cells} p1 ${p1.length} orders (${row.ms.p1} ms) p2 ${p2.length} orders (${row.ms.p2} ms)`);
  }
}
