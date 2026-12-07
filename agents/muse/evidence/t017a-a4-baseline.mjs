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
import { demoScreen, demoState, DEMO } from '../../../src/ui/screen.mjs';
import { mountScreen } from '../../../src/ui/viewport.mjs';
import { fitCamera } from '../../../src/render/camera.mjs';
import { frontLine } from '../../../src/render/overlay.mjs';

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

/*
 * O-8: A4 asks for the per-frame redraw counted as well as the full redraw. A frame is measured through the same
 * `mountScreen` the page uses, against a stub window and document, so nothing here is a second implementation of
 * the loop: one step is taken, and what the frame wrote is counted - the elements it touched, the attributes it
 * rewrote, and the bytes of the band's own path, against the full redraw on the same state.
 */
const FRAMES_PER_STEP = 12;
const frameAttrs = [];
const stubBand = { setAttribute(name, value) { frameAttrs.push([name, String(value)]); }, getAttribute() { return null; } };
const stubElement = { innerHTML: '', querySelector: (s) => (s === '[data-band="1"]' ? stubBand : null) };
const stubWindow = {
  innerWidth: VIEWPORT.width,
  innerHeight: VIEWPORT.height,
  document: { documentElement: { clientWidth: VIEWPORT.width, clientHeight: VIEWPORT.height }, getElementById: () => stubElement },
  addEventListener() {}, removeEventListener() {}, requestAnimationFrame() { return 1; }, cancelAnimationFrame() {},
};
const frameState = demoState();
const frameCamera = fitCamera(frameState.map, VIEWPORT, DEMO.padding);
const claimed = frameState.ownership.entries().find(([, owner]) => owner !== null);
const frameDiff = [{ tile: claimed[0], from: claimed[1], to: claimed[1] === 'p1' ? 'p2' : 'p1' }];
const bandPath = frontLine({ map: frameState.map, ownership: frameState.ownership, camera: frameCamera, viewport: VIEWPORT, diff: frameDiff }).d;
const frameScreen = mountScreen({ window: stubWindow, document: stubWindow.document, state: frameState, front: { diff: frameDiff, path: bandPath }, framesPerStep: FRAMES_PER_STEP });
const htmlAfterMount = stubElement.innerHTML;
const bandBytes = Buffer.byteLength(bandPath);
frameAttrs.length = 0;
const oneFrame = frameScreen.advance(1);
const frameWrote = {
  elementsRewritten: 1,
  element: 'the band path, [data-band="1"]',
  attributesWritten: frameAttrs.length,
  bandPathBytes: bandBytes,
  bandStrokeWidth: oneFrame.width,
  fullRedrawBytes: Buffer.byteLength(svg),
  ratio: +(bandBytes / Buffer.byteLength(svg)).toFixed(6),
  drawingUnchanged: stubElement.innerHTML === htmlAfterMount,
  note: 'one frame of one step at 393x852 through the page own mountScreen against a stub document; the full redraw beside it is the same state and viewport',
};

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
  frame: frameWrote,
  otherState: {
    note: 'the played end-of-match board from the T-021 harness, quoted from its recorded output and NOT used as the baseline for A4',
    source: 'agents/muse/evidence/t021-share-and-clock.out.txt',
    svgBytes: 216174,
    drawUsMedian: 42977.175,
  },
}, null, 2));
