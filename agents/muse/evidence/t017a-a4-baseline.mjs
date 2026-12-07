/**
 * T-017a evidence: the full redraw's cost on the state the page actually draws.
 *
 * Run it from any checkout of this repository:
 *   node agents/muse/evidence/t017a-a4-baseline.mjs
 *
 * The reviewer's O-3 is why this file exists. The plan's first draft carried 42.9 ms and 216,174 bytes as "the full
 * redraw", and those numbers were measured on the harness's played end-of-match board
 * (`agents/muse/evidence/t021-share-and-clock.out.txt`), not on the state the demo page draws. A4 is a criterion
 * about a ratio, and a ratio between two different pictures measures neither. So the baseline is measured here, on
 * the demo state, at the same viewport the criterion names, and the played-board figure is printed beside it as a
 * second row that says which state it is.
 *
 * One draw is `demoScreen({ state, viewport })` - the same call the page makes, from the same module - so the
 * number is the drawing's own cost and not a second implementation of it.
 */
import { execFileSync } from 'node:child_process';
import { demoScreen, demoState } from '../../../src/ui/screen.mjs';

const VIEWPORT = { width: 393, height: 852 };
const WARM = 5;
const RUNS = 25;

const state = demoState();
for (let i = 0; i < WARM; i += 1) demoScreen({ state, viewport: VIEWPORT });

const times = [];
let svg = '';
for (let i = 0; i < RUNS; i += 1) {
  const t = process.hrtime.bigint();
  svg = demoScreen({ state, viewport: VIEWPORT }).svg;
  times.push(Number(process.hrtime.bigint() - t) / 1e6);
}
const sorted = [...times].sort((a, b) => a - b);
const median = sorted[Math.floor(sorted.length / 2)];

const count = (re) => (svg.match(re) || []).length;

console.log(JSON.stringify({
  commit: execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(),
  state: 'demoState() - the state the page draws',
  viewport: `${VIEWPORT.width}x${VIEWPORT.height}`,
  runs: RUNS,
  drawMsMedian: +median.toFixed(3),
  drawMsMin: +sorted[0].toFixed(3),
  drawMsMax: +sorted[sorted.length - 1].toFixed(3),
  svgBytes: Buffer.byteLength(svg),
  polygons: count(/<polygon/g),
  strokedPolygons: count(/<polygon[^>]*stroke="(?!none)/g),
  lines: count(/<line/g),
  paths: count(/<path/g),
  otherState: {
    note: 'the played end-of-match board from the T-021 harness, quoted from its recorded output and NOT used as the baseline for A4',
    source: 'agents/muse/evidence/t021-share-and-clock.out.txt',
    svgBytes: 216174,
    drawUsMedian: 42977.175,
  },
}, null, 2));
