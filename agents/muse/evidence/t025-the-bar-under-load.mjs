/**
 * T-025 evidence: what the bar costs to draw, at the two viewports A9 names.
 *
 * Run it from any checkout of this repository:
 *   node agents/muse/evidence/t025-the-bar-under-load.mjs
 *
 * The reviewer's O-7 is why this file exists. A11 asks the completion report to separate performance under load from the
 * other three things, and round 4 had no measurement at all - the only performance evidence in the repo was
 * `agents/muse/evidence/t017a-a4-baseline.mjs`, from an earlier task, which measures the map's band rather than this
 * task's nine rows. This is the same form, on the drawing this task changed: the full draw at 844x390 and 393x852, and
 * one frame of one step through the page's own `mountScreen`, with the numbers printed rather than described.
 *
 * One draw is `demoScreen({ state, viewport })` - the same call the page makes, from the same module - so the number is
 * the drawing's own cost and not a second implementation of it.
 */
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import { demoScreen, demoState, DEMO } from '../../../src/ui/screen.mjs';
import { mountScreen } from '../../../src/ui/viewport.mjs';
import { fitCamera } from '../../../src/render/camera.mjs';
import { frontLine } from '../../../src/render/overlay.mjs';

const VIEWPORTS = [
  { width: 844, height: 390 },
  { width: 393, height: 852 },
];
const WARM = 5;
/**
 * Two states, because "under load" has to mean something. The demo is what the page opens on; the loaded one is four
 * nations on a 32x24 board holding sixty tiles each, which is more polygons, four leaderboard rows instead of two, and
 * a bigger treasury to read - the same drawing code, on a heavier picture.
 */
const STATES = [
  { name: 'demo: two nations on 24x18, forty tiles each', config: {} },
  { name: 'loaded: four nations on 32x24, sixty tiles each', config: { width: 32, height: 24, players: ['p1', 'p2', 'p3', 'p4'], tilesPerPlayer: 60, budget: 8000 } },
];
const RUNS = 25;
const FRAMES_PER_STEP = 12;

const count = (svg, re) => (svg.match(re) || []).length;

/** One frame of one step through the page's own mountScreen, against a stub document, and what it wrote. */
function frameCost(viewport, config = {}) {
  const touched = new Map();
  const frameAttrs = [];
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
            return found ? watch(found, 'the band path, [data-band="1"]') : null;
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
  const stubElement = watch({ innerHTML: '', querySelector: (s) => (s === '[data-band="1"]' ? stubBand : null) }, 'the map container, #map');
  const stubWindow = {
    innerWidth: viewport.width,
    innerHeight: viewport.height,
    document: { documentElement: { clientWidth: viewport.width, clientHeight: viewport.height }, getElementById: () => stubElement },
    addEventListener() {}, removeEventListener() {}, requestAnimationFrame() { return 1; }, cancelAnimationFrame() {},
  };
  const frameState = demoState(config);
  const frameCamera = fitCamera(frameState.map, viewport, DEMO.padding);
  const claimed = frameState.ownership.entries().find(([, owner]) => owner !== null);
  const frameDiff = [{ tile: claimed[0], from: claimed[1], to: claimed[1] === 'p1' ? 'p2' : 'p1' }];
  const bandPath = frontLine({ map: frameState.map, ownership: frameState.ownership, camera: frameCamera, viewport, diff: frameDiff }).d;
  const frameScreen = mountScreen({ window: stubWindow, document: stubWindow.document, state: frameState, front: { diff: frameDiff, path: bandPath }, framesPerStep: FRAMES_PER_STEP });
  const htmlAfterMount = stubElement.innerHTML;
  frameAttrs.length = 0;
  touched.clear();
  const oneFrame = frameScreen.advance(1);
  return {
    elementsRewritten: touched.size,
    elements: [...touched.keys()],
    attributesWritten: frameAttrs.length,
    bandPathBytes: Buffer.byteLength(bandPath),
    bandStrokeWidth: oneFrame.width,
    drawingUnchanged: stubElement.innerHTML === htmlAfterMount,
  };
}

const rows = STATES.flatMap(({ name, config }) => VIEWPORTS.map((viewport) => {
  const state = demoState(config);
  for (let i = 0; i < WARM; i += 1) demoScreen({ state, viewport });

  const times = [];
  let svg = '';
  for (let i = 0; i < RUNS; i += 1) {
    const t = process.hrtime.bigint();
    svg = demoScreen({ state, viewport }).svg;
    times.push(Number(process.hrtime.bigint() - t) / 1e6);
  }
  const sorted = [...times].sort((a, b) => a - b);
  const bytes = Buffer.byteLength(svg);
  const frame = frameCost(viewport, config);
  return {
    state: name,
    viewport: `${viewport.width}x${viewport.height}`,
    runs: RUNS,
    drawMsMedian: +sorted[Math.floor(sorted.length / 2)].toFixed(3),
    drawMsMin: +sorted[0].toFixed(3),
    drawMsMax: +sorted[sorted.length - 1].toFixed(3),
    svgBytes: bytes,
    polygons: count(svg, /<polygon/g),
    strokedPolygons: count(svg, /<polygon[^>]*stroke="(?!none)/g),
    lines: count(svg, /<line/g),
    paths: count(svg, /<path/g),
    // The nine rows this task adds, counted in the drawing rather than asserted from the table.
    resourceRowsDrawn: count(svg, /data-resource="/g),
    frame: {
      ...frame,
      fullRedrawBytes: bytes,
      ratio: +(frame.bandPathBytes / bytes).toFixed(6),
      note: 'one frame of one step through the page own mountScreen against a stub document; the full redraw beside it is the same state and viewport',
    },
  };
}));

console.log(JSON.stringify({
  commit: execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(),
  machine: { platform: os.platform(), release: os.release(), cpu: (os.cpus()[0] || {}).model || 'unknown', cores: os.cpus().length },
  states: STATES.map((s) => s.name),
  rows,
  notMeasured: 'no frame rate on a device, no memory, no long-run profile: this measures one draw and one frame, in node, on the machine above',
}, null, 2));
