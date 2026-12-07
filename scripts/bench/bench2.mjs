import { createState, step } from '../../src/core/simulation.mjs';
import { buildScene } from '../../src/render/scene.mjs';
import { createCamera } from '../../src/render/camera.mjs';
import { fitViewport } from '../../src/render/layout.mjs';
import { neighbors, key } from '../../src/core/hex.mjs';
import { canExpand } from '../../src/core/expansion.mjs';
import { decide } from '../../src/core/ai.mjs';

const SEED = 7, PLAYERS = ['p1', 'p2'], BUDGET = 150;
const SIZES = {
  '432': [24, 18], '4,000': [80, 50], '8,000': [100, 80], '16,000': [160, 100], '32,000': [200, 160],
};
const REPS = 3, WARM = 1;
function med(a) { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }
function timeIt(fn) { const t = process.hrtime.bigint(); fn(); return Number(process.hrtime.bigint() - t) / 1e6; }
function run(fn) { const xs = []; for (let i = 0; i < WARM; i++) timeIt(fn); for (let i = 0; i < REPS; i++) xs.push(timeIt(fn)); return { med: med(xs), max: Math.max(...xs) }; }

// deterministic prep: claim contiguous blocks for each player, no RNG, identical at every size
function prep(w, h) {
  const state = createState({ width: w, height: h, seed: SEED, players: PLAYERS, budget: BUDGET });
  const tiles = [...state.map.tiles.values()].filter(t => t.terrain !== 'water');
  const cap = Math.floor(tiles.length * 0.28);
  const aEnd = Math.min(tiles.length, cap * 2);
  let a = 0, b = 0;
  for (const t of tiles.slice(0, aEnd)) { if (a >= cap) break; if (state.ownership.claim(t, 'p1', state.map).ok) a++; }
  for (const t of tiles.slice(aEnd)) { if (b >= cap) break; if (state.ownership.claim(t, 'p2', state.map).ok) b++; }
  return state;
}
function frontPairs(state, n) {
  const out = [];
  for (const p of PLAYERS) {
    const other = p === 'p1' ? 'p2' : 'p1';
    for (const t of state.ownership.ownedTiles(p)) {
      for (const nb of neighbors(t.q, t.r)) {
        if (state.ownership.ownerOf(nb) === other) { out.push({ p, other, mine: t, theirs: { q: nb.q, r: nb.r } }); break; }
      }
      if (out.length >= n) return out;
    }
  }
  return out;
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
        if (canExpand({ map: state.map, ownership: state.ownership, ledger: state.ledger, playerId: p, tile: t }).ok) {
          out.push({ type: 'expand', playerId: p, tile: { q: t.q, r: t.r } }); f++; break;
        }
      }
      if (out.length >= n) return out;
      if (f > 20) break;
    }
  }
  return out;
}
function aiOrders(state) {
  const orders = [];
  for (const p of PLAYERS) { try { orders.push(...decide(state, p, SEED, orders)); } catch { } }
  return orders;
}

const rows = [];
for (const [label, [w, h]] of Object.entries(SIZES)) {
  const only = process.argv[2] ? process.argv[2].split('|') : null;
  if (only && !only.includes(label)) continue;
  const state = prep(w, h);
  const big = state.map.tiles.size > 10000;
  const orders = big ? PLAYERS.map(pl => ({ type: 'end-step', playerId: pl })) : aiOrders(state);
  const expandCmds = legalExpands(state, 8);
  const full = run(() => step({ state, commands: orders }));
  const empty = run(() => step({ state, commands: [] }));
  const exp = run(() => step({ state, commands: expandCmds }));
  const pair = frontPairs(state, 1)[0];
  let occ = null, occNote = 'no front tile with population to recruit from';
  if (pair) {
    const pop = state.map.tiles.get(key(pair.mine.q, pair.mine.r)).population ?? 0;
    if (pop >= 1) {
      const s2 = prep(w, h); const p2 = frontPairs(s2, 1)[0];
      const probe = p2 ? (step({ state: s2, commands: [{ type: 'recruit', playerId: p2.p, tile: { ...p2.mine }, unit: 'infantry', count: 1 }] }),
        step({ state: s2, commands: [{ type: 'move', playerId: p2.p, from: { ...p2.mine }, to: { ...p2.theirs }, unit: 'infantry', count: 1 }] })) : null;
      if (probe && probe.outcomes[0].ok) {
        const s3 = prep(w, h); const p3 = frontPairs(s3, 1)[0];
        if (p3) {
          step({ state: s3, commands: [{ type: 'recruit', playerId: p3.p, tile: { ...p3.mine }, unit: 'infantry', count: 1 }] });
          occ = run(() => step({ state: s3, commands: [{ type: 'move', playerId: p3.p, from: { ...p3.mine }, to: { ...p3.theirs }, unit: 'infantry', count: 1 }] }));
          occNote = 'move of 1 infantry onto an adjacent enemy tile';
        } else occNote = 'no front pair after prep';
      } else if (probe) occNote = 'move refused: ' + probe.outcomes[0].reason;
    }
  }
  const ownUpd = run(() => state.ownership.counts());
  const viewport = { width: 1280, height: 720 };
  const fit = fitViewport({ map: state.map, viewport });
  const cam = createCamera({ center: fit.center ?? { x: 0, y: 0 }, size: fit.size ?? 1 });
  const scene = run(() => buildScene({ map: state.map, ownership: state.ownership, camera: cam, viewport }));
  if (global.gc) global.gc();
  const m0 = process.memoryUsage().heapUsed;
  const s4 = prep(w, h);
  if (global.gc) global.gc();
  const memMB = Math.round((process.memoryUsage().heapUsed - m0) / 10485.76) / 100;
  const row = { size: label, tiles: state.map.tiles.size, owned: state.ownership.counts(), commands: orders.length, expands: expandCmds.length,
    fullStep: full.med, fullStepMax: full.max, emptyStep: empty.med, expandStep: exp.med, expandMax: exp.max,
    occupation: occ ? occ.med : null, occupationMax: occ ? occ.max : null, occNote,
    ownershipCounts: ownUpd.med, scene: scene.med, sceneMax: scene.max, memMB };
  rows.push(row);
  console.error(JSON.stringify(row));
}
// change matrix: identical state, only the size of the change varies
const matrix = [];
for (const [label, [w, h]] of Object.entries(SIZES)) {
  const only = process.argv[3] ? process.argv[3].split('|') : null;
  if (only && !only.includes(label)) continue;
  const state = prep(w, h);
  const orders = aiOrders(state);
  const expands = legalExpands(state, 24);
  const moves = orders.filter(o => o.type === 'move' || o.type === 'attack').slice(0, 24);
  const recruits = orders.filter(o => o.type === 'recruit').slice(0, 24);
  const cases = {
    '1_no_change': [],
    '2_one_expand': expands.slice(0, 1),
    '3_small_area_ownership': expands.slice(0, 10),
    '4_wide_attack_occupation': moves,
    '5_multi_front_same_tick': [...expands.slice(0, 6), ...moves.slice(0, 6)],
    'ref_all_ai_orders': orders,
    'ref_recruits_only': recruits,
  };
  const out = { size: label };
  for (const [name, cmds] of Object.entries(cases)) {
    const st = prep(w, h); // fresh identical state per case
    const r = run(() => step({ state: st, commands: cmds }));
    out[name] = { commands: cmds.length, ms: Math.round(r.med * 1000) / 1000, max: Math.round(r.max * 1000) / 1000 };
  }
  const byType = {};
  const types = [...new Set(orders.map(o => o.type))];
  for (const t of types) {
    const cmds = orders.filter(o => o.type === t);
    const st = prep(w, h);
    const r = run(() => step({ state: st, commands: cmds }));
    byType[t] = { commands: cmds.length, ms: Math.round(r.med * 1000) / 1000, perCmd: Math.round((r.med / cmds.length) * 10000) / 10000 };
  }
  out.byType = byType;
  matrix.push(out);
  console.error(JSON.stringify({ matrix: out }));
}
console.log(JSON.stringify({ conditions: { runtime: process.version, cpu: (await import('node:os')).cpus()[0].model, cores: (await import('node:os')).cpus().length, seed: SEED, players: PLAYERS, budget: BUDGET, warm: WARM, reps: REPS, source: 'tf-9934ccc main @9934ccc', prep: 'deterministic claim blocks, 25% land each, no AI in prep', note: 'node, no browser' }, rows }, null, 1));
