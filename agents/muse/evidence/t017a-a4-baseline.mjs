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
import os from 'node:os';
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
/*
 * O-10: the element count is measured, not typed. Every element the frame can reach is wrapped, so a write to it -
 * an attribute through `setAttribute`, or its own `innerHTML` - is recorded against that element, and
 * `elementsRewritten` is the size of the set that results. The old field was the literal 1 beside a stub that only
 * exposed one element, so it could not have reported anything else; this one reports 2 the day a frame rewrites the
 * drawing as well as the band, which is the regression A4 is meant to catch.
 */
const touched = new Map();
const BAND = 'the band path, [data-band="1"]';
const CONTAINER = 'the map container, #map';
function watch(element, name) {
  return new Proxy(element, {
    get(target, prop) {
      if (prop === 'setAttribute') {
        return (attr, value) => {
          if (!touched.has(name)) touched.set(name, new Set());
          touched.get(name).add(`attribute:${attr}`);
          frameAttrs.push([attr, String(value)]);
          target.setAttribute(attr, value);
        };
      }
      if (prop === 'querySelector') {
        return (selector) => {
          const found = target.querySelector(selector);
          return found ? watch(found, BAND) : null;
        };
      }
      const value = target[prop];
      return typeof value === 'function' ? value.bind(target) : value;
    },
    set(target, prop, value) {
      if (prop === 'innerHTML') {
        if (!touched.has(name)) touched.set(name, new Set());
        touched.get(name).add('innerHTML');
      }
      target[prop] = value;
      return true;
    },
  });
}
const stubBand = { attrs: {}, setAttribute(name, value) { this.attrs[name] = String(value); }, getAttribute(name) { return this.attrs[name] ?? null; } };
const stubElement = watch({ innerHTML: '', querySelector: (s) => (s === '[data-band="1"]' ? stubBand : null) }, CONTAINER);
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
touched.clear();
const oneFrame = frameScreen.advance(1);
const frameWrote = {
  elementsRewritten: touched.size,
  elements: [...touched.keys()],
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
  // O-10: a timing without a machine cannot be reproduced or compared. Two runs of this script on the same code were
  // 11.9 ms and 15.3 ms apart; a reader has to be able to tell whether that is the hardware, the load or the picture.
  machine: { platform: os.platform(), release: os.release(), cpu: (os.cpus()[0] || {}).model || 'unknown', cores: os.cpus().length },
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
