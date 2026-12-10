/**
 * T-031 plan probe 2: is the queue's shape the bottleneck, or its arithmetic?
 *
 * Run from the worktree root:
 *   node loop/tasks/T-031-the-expansion-front/evidence/front-probe-heap.mjs
 *
 * Two implementations of the same ordered set, on the same deterministic priority sequence:
 *   (a) a binary heap over typed arrays - Float64Array priorities, Int32Array tile ids, no objects per entry;
 *   (b) an array of objects pushed and re-sorted on every pop.
 * Each is measured over N pushes and N pops at the current density's tile count and at the density stage 6 is heading
 * for, so the plan's answer to "quantise the priority?" rests on a number rather than on a guess.
 */
import { performance } from 'node:perf_hooks';
import os from 'node:os';

const SIZES = [432, 3888];
const ROUNDS = 20;

function prioritySequence(n) {
  // Deterministic, and shaped like the real key: a small per-tile jitter plus a whole tick term.
  const out = new Float64Array(n);
  let x = 12345;
  for (let i = 0; i < n; i += 1) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    out[i] = ((x % 8) + 10) * (1 + (i % 3) * 0.5) + Math.floor(i / 97);
  }
  return out;
}

class TypedHeap {
  constructor(capacity) {
    this.pri = new Float64Array(capacity);
    this.id = new Int32Array(capacity);
    this.size = 0;
  }

  push(p, v) {
    let i = this.size;
    this.size += 1;
    this.pri[i] = p;
    this.id[i] = v;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.pri[parent] <= this.pri[i]) break;
      const tp = this.pri[parent]; this.pri[parent] = this.pri[i]; this.pri[i] = tp;
      const ti = this.id[parent]; this.id[parent] = this.id[i]; this.id[i] = ti;
      i = parent;
    }
  }

  pop() {
    if (this.size === 0) return -1;
    const top = this.id[0];
    this.size -= 1;
    this.pri[0] = this.pri[this.size];
    this.id[0] = this.id[this.size];
    let i = 0;
    for (;;) {
      const l = 2 * i + 1;
      const r = l + 1;
      let m = i;
      if (l < this.size && this.pri[l] < this.pri[m]) m = l;
      if (r < this.size && this.pri[r] < this.pri[m]) m = r;
      if (m === i) break;
      const tp = this.pri[m]; this.pri[m] = this.pri[i]; this.pri[i] = tp;
      const ti = this.id[m]; this.id[m] = this.id[i]; this.id[i] = ti;
      i = m;
    }
    return top;
  }
}

function typedRun(n, pri) {
  const heap = new TypedHeap(n + 1);
  const t0 = performance.now();
  for (let i = 0; i < n; i += 1) heap.push(pri[i], i);
  for (let i = 0; i < n; i += 1) heap.pop();
  return performance.now() - t0;
}

function sortedRun(n, pri) {
  const list = [];
  const t0 = performance.now();
  for (let i = 0; i < n; i += 1) list.push({ p: pri[i], v: i });
  for (let i = 0; i < n; i += 1) {
    list.sort((a, b) => a.p - b.p);
    list.shift();
  }
  return performance.now() - t0;
}

const results = [];
for (const n of SIZES) {
  const pri = prioritySequence(n);
  const typed = [];
  const sorted = [];
  for (let r = 0; r < ROUNDS; r += 1) {
    typed.push(typedRun(n, pri));
    if (n <= 432) sorted.push(sortedRun(n, pri));
  }
  const stat = (xs) => {
    const s = [...xs].sort((a, b) => a - b);
    return {
      p50: +s[Math.floor(s.length / 2)].toFixed(3),
      worst: +Math.max(...xs).toFixed(3),
      perOpUs: +((s[Math.floor(s.length / 2)] * 1000) / (2 * n)).toFixed(3),
    };
  };
  results.push({
    entries: n,
    rounds: ROUNDS,
    typedHeapMs: stat(typed),
    objectArrayResortMs: sorted.length ? stat(sorted) : 'not run at this size (n^2 log n over 20 rounds)',
  });
}

console.log(JSON.stringify({
  script: 'loop/tasks/T-031-the-expansion-front/evidence/front-probe-heap.mjs',
  date: '2026-12-10',
  device: {
    hostname: os.hostname(),
    platform: os.platform(),
    release: os.release(),
    node: process.version,
    cpus: os.cpus().length,
    cpuModel: os.cpus()[0]?.model ?? null,
    totalMemGb: +(os.totalmem() / 1e9).toFixed(2),
  },
  operation: 'N pushes then N pops, median and worst over the rounds, and microseconds per push-or-pop',
  results,
}, null, 2));
