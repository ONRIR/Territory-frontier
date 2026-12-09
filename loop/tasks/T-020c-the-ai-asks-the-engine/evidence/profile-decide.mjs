// Where decide()'s time goes, by function and by stage. Built to answer one question the study left open: 69% of the
// 4,096-cell decide was "unattributed" because the counters only timed the calls they knew about.
//
//   node --cpu-prof --cpu-prof-dir /tmp/prof --cpu-prof-name 4000.cpuprofile \
//     loop/tasks/T-020c-the-ai-asks-the-engine/evidence/profile-decide.mjs 4096
//
// The state is built by the same deterministic claim prep bench-t020c.mjs uses (seed 7, two nations, budget 150, 28% of
// the land per nation, no AI in prep), so a row here is the same case as a row there. The run calls decide() for p1 and
// then for p2 on the same state, which is the shape of the recorded 158.2 s baseline and of T-020c's decision column.
//
// It prints the wall time of each call so the profile's total can be checked against the clock; the split itself is read
// from the .cpuprofile by profile-report.py, which counts samples per function as self time.

import { createState } from '../../../../src/core/simulation.mjs';
import { decide } from '../../../../src/core/ai.mjs';

const SEED = 7, PLAYERS = ['p1', 'p2'], BUDGET = 150;
const SIZES = { '432': [24, 18], '4096': [80, 50], '8000': [100, 80], '16000': [160, 100] };

const label = process.argv[2] || '4096';
const [w, h] = SIZES[label];

function prep() {
  const state = createState({ width: w, height: h, seed: SEED, players: PLAYERS, budget: BUDGET });
  const tiles = [...state.map.tiles.values()].filter((t) => t.terrain !== 'water');
  const cap = Math.floor(tiles.length * 0.28);
  const aEnd = Math.min(tiles.length, cap * 2);
  let a = 0, b = 0;
  for (const t of tiles.slice(0, aEnd)) { if (a >= cap) break; if (state.ownership.claim(t, 'p1', state.map).ok) a++; }
  for (const t of tiles.slice(aEnd)) { if (b >= cap) break; if (state.ownership.claim(t, 'p2', state.map).ok) b++; }
  return { state, owned: [a, b], cells: state.map.tiles.size };
}

const now = () => Number(process.hrtime.bigint()) / 1e6;
const { state, owned, cells } = prep();
const t1 = now();
const o1 = decide(state, 'p1', SEED, []);
const t2 = now();
const o2 = decide(state, 'p2', SEED, o1);
const t3 = now();
console.log(JSON.stringify({
  label, cells, ownedPerNation: owned,
  decideP1Ms: Math.round(t2 - t1), decideP2Ms: Math.round(t3 - t2), bothMs: Math.round(t3 - t1),
  orders: [o1.length, o2.length],
}));
