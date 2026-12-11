/**
 * T-031 - A6: the front probe page. It is the build's own output, it needs nothing from the network, and it prints the
 * simulation time and the drawing time as two separate figures, for the first stretch of the run and the last.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildFrontPage, buildPage } from '../../demo/build.mjs';
import {
  mountFrontProbe, fpPercentile, fpWindow, fpWindows, fpSizeFromSearch, fpEveryFromSearch, fpReadout, FP_WINDOW_MS,
} from '../../src/ui/front-probe.mjs';

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

test('A6: demo/front.html is the build, is small, and carries nothing remote', () => {
  const committed = readFileSync(join(root, 'demo', 'front.html'), 'utf8');
  assert.equal(committed, buildFrontPage({ root }), 'demo/front.html differs from what demo/build.mjs produces; run node demo/build.mjs');
  assert.ok(statSync(join(root, 'demo', 'front.html')).size < 400 * 1024, 'one small file a phone can be sent');
  assert.ok(!/\bimport\b/i.test(committed), 'no import statement survives in the page');
  // The svg namespace is an identifier the drawing writes, not an address the page reaches.
  const withoutNamespace = committed.split('http://www.w3.org/2000/svg').join('');
  assert.ok(!/fetch\(|\bsrc=|\bhref=|https?:\/\//.test(withoutNamespace), 'nothing is fetched and nothing is linked');
  assert.ok(committed.includes('mountFrontProbe({ window, document });'));
  assert.equal(readFileSync(join(root, 'demo', 'index.html'), 'utf8'), buildPage({ root }), 'the first page is built exactly as before');
});

test('A6: percentiles and windows are computed from the samples, and the worst is a maximum, not an average', () => {
  assert.equal(fpPercentile([5, 1, 3, 2, 4], 95), 5);
  assert.equal(fpPercentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 100], 50), 6);
  assert.ok(Number.isNaN(fpPercentile([], 95)));
  const samples = [
    { at: 0, sim: 2, draw: 10, taken: 15 },
    { at: 1000, sim: 4, draw: 30, taken: 15 },
    { at: 2000, sim: 3, draw: 20, taken: 0 },
    { at: 3000, sim: 9, draw: 50, taken: 15 },
  ];
  const first = fpWindow(samples, 0, 2000);
  assert.equal(first.ticks, 2);
  assert.equal(first.sim.worst, 4);
  assert.equal(first.draw.worst, 30);
  assert.equal(first.hexesPerSecond, 15, '30 hexes in 2 s');
  const both = fpWindows(samples, 4000);
  assert.equal(both.first.seconds, 2, 'a run shorter than two minutes is split in half');
  assert.equal(both.last.sim.worst, 9);
  assert.equal(fpWindows(samples, 10 * FP_WINDOW_MS).first.seconds, 60, 'a long run takes a minute at each end');
});

test('A6: the address picks the map size and the pace, and anything odd falls back to today\'s map and a second', () => {
  assert.equal(fpSizeFromSearch('?size=3888'), 'large');
  assert.equal(fpSizeFromSearch('?every=500&size=3888'), 'large');
  assert.equal(fpSizeFromSearch('?size=432'), 'small');
  assert.equal(fpSizeFromSearch(''), 'small');
  assert.equal(fpEveryFromSearch('?every=250'), 250);
  assert.equal(fpEveryFromSearch('?every=5'), 1000);
  assert.equal(fpEveryFromSearch(''), 1000);
});

function harness(search) {
  const els = { map: { innerHTML: '', offsetHeight: 1 }, readout: { textContent: '' } };
  const win = { innerWidth: 844, innerHeight: 390, document: { documentElement: { clientWidth: 844, clientHeight: 390 } } };
  const queue = [];
  // Each tick reads the clock three times: before the step (t0), after it (t1), after the drawing (t2). The step takes 3 ms and the
  // drawing 7, so the two figures cannot be mistaken for each other or for their sum.
  let calls = 0;
  const clock = () => {
    const tick = Math.floor(calls / 3);
    const part = [0, 3, 10][calls % 3];
    calls += 1;
    return tick * 1000 + part;
  };
  const probe = mountFrontProbe({ window: win, document: { getElementById: (id) => els[id] }, clock, schedule: (fn) => queue.push(fn), search });
  let ran = 0;
  while (queue.length > 0 && ran < 2000) {
    queue.shift()();
    ran += 1;
  }
  return { els, probe, ran };
}

test('A6: the page runs the front to the end of the land on its own and prints simulation and drawing as two separate blocks', () => {
  const { els, probe } = harness('');
  const result = probe.result();
  assert.equal(result.done, true);
  assert.equal(result.owned, result.land, 'the nation took every land hex, from one order re-sent whenever the last ended');
  const lines = els.readout.textContent.split('\n');
  const sim = lines.indexOf('SIMULATION ms: advance only');
  const draw = lines.indexOf('DRAWING ms: svg + layout, no paint');
  assert.ok(sim >= 0 && draw > sim, 'two blocks, simulation then drawing');
  assert.match(lines[sim + 1], /first p95 3\.00 {2}worst 3\.00/, 'the simulation figure is the step alone');
  assert.match(lines[sim + 2], /last {2}p95 3\.00 {2}worst 3\.00/);
  assert.match(lines[draw + 1], /first p95 7\.00 {2}worst 7\.00/, 'the drawing figure is the drawing alone');
  assert.match(lines[draw + 2], /last {2}p95 7\.00 {2}worst 7\.00/);
  assert.ok(lines.some((line) => /^HEXES\/s {2}first [\d.]+ {2}last [\d.]+$/.test(line)));
  assert.ok(lines.some((line) => /DONE/.test(line)));
  assert.ok(!/average|mean/i.test(els.readout.textContent), 'no average is printed');
  assert.ok(els.map.innerHTML.includes('<svg'), 'the map was drawn into the page');
});

test('A6: the 3,888 variant is the same page with the big map already chosen, and the reviewed page is untouched', () => {
  const variant = readFileSync(join(root, 'demo', 'front-3888.html'), 'utf8');
  assert.equal(variant, buildFrontPage({ root, size: 'large' }), 'demo/front-3888.html differs from what demo/build.mjs produces; run node demo/build.mjs');
  assert.ok(variant.includes("mountFrontProbe({ window, document, search: '?size=3888' });"), 'the variant hands the probe the address a file opened from a file manager cannot carry');
  assert.ok(!/\bimport\b/i.test(variant), 'no import statement survives in the page');
  assert.ok(statSync(join(root, 'demo', 'front-3888.html')).size < 400 * 1024);
  // The reviewed page is the small build to the byte, so adding the variant changed nothing he already has.
  assert.equal(readFileSync(join(root, 'demo', 'front.html'), 'utf8'), buildFrontPage({ root }));
});

test('A6: the 3,888-hex switch builds the 72 by 54 map', () => {
  const { els } = harness('?size=3888');
  assert.match(els.readout.textContent, /^FRONT 72x54 3888 hexes/);
});

test('A6: a failure is printed on the page, because the phone has no console', () => {
  const els = { map: { innerHTML: '', offsetHeight: 1 }, readout: { textContent: '' } };
  const win = { innerWidth: 844, innerHeight: 390, document: { documentElement: { clientWidth: 844, clientHeight: 390 } } };
  const queue = [];
  let calls = 0;
  const clock = () => {
    calls += 1;
    if (calls > 1) throw new Error('clock broke');
    return 0;
  };
  mountFrontProbe({ window: win, document: { getElementById: (id) => els[id] }, clock, schedule: (fn) => queue.push(fn), search: '' });
  queue.shift()();
  assert.match(els.readout.textContent, /ERROR clock broke/);
  assert.equal(queue.length, 0, 'and the run stops instead of looping on the failure');
});

test('A6: the readout text carries the window length each figure is the figure of', () => {
  const lines = fpReadout({ size: { width: 24, height: 18 }, tiles: 432, everyMs: 1000, lengthMs: 30000, owned: 10, land: 400, done: false, samples: [{ at: 0, sim: 1, draw: 2, taken: 1 }] });
  assert.ok(lines.some((line) => /ticks, 15 s\)/.test(line)), 'a 30 s run is two 15 s windows, and the line says so');
});
