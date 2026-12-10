/**
 * The borders comparison as one page the owner can open on his phone.
 *
 *   node agents/muse/evidence/t022-borders-page.mjs
 *
 * Writes `agents/muse/evidence/t022-borders-page.html`: one file, no imports, no `src=`, no `fetch(`, so it opens from
 * Android's file manager with no server - the same shape D-006 chose for the demo page. Nothing under `src/` or `demo/`
 * is touched; this reads them and writes one file beside itself.
 *
 * The colours and the two stroke widths are the game's own, asserted here against the modules that own them, so a
 * change in the palette or in `SEAM_WIDTH` fails this build instead of shipping a comparison of something else.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { inlineModule } from '../../../demo/build.mjs';
import { PLAYER_COLORS, TERRAIN_COLORS } from '../../../src/render/palette.mjs';
import { tilePolygon } from '../../../src/render/layout.mjs';
import { BACKGROUND, SEAM_WIDTH } from '../../../src/render/scene.mjs';
import { OVERLAY_BORDER } from '../../../src/render/overlay-svg.mjs';
import { COLORS, FIXTURES, SIZE, buildAll, cellsOf, hexPolygon } from './t022-borders-experiment.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..', '..');

/** The page's module list, in the order each one's top-level constants are initialized. */
const MODULES = [
  // `src/render/layout.mjs` is deliberately absent: it and the tessellation module both declare `SQRT3` and `CORNERS`,
  // and the page is one script scope. `hexPolygon` in the experiment module is the renderer's corner lattice restated,
  // and `checkGeometry` below compares the two over every cell so the copy cannot drift.
  ['agents/muse/evidence/t017a-irregular-geometry.mjs', join(HERE, 't017a-irregular-geometry.mjs')],
  ['agents/muse/evidence/t022-borders-experiment.mjs', join(HERE, 't022-borders-experiment.mjs')],
];

/** The border width the overlay draws a nation's edge at, read out of the module that draws it. */
function overlayBorderWidth() {
  const source = readFileSync(join(ROOT, 'src/render/overlay-svg.mjs'), 'utf8');
  const match = source.match(/stroke="\$\{overlayEsc\(OVERLAY_BORDER\)\}" stroke-width="([\d.]+)"/);
  if (!match) throw new Error('could not read the overlay border width from src/render/overlay-svg.mjs');
  return Number(match[1]);
}

/** The restated hex geometry against the renderer's own, over every cell on the board. */
export function checkGeometry() {
  const cells = cellsOf(FIXTURES[0]);
  let worst = 0;
  for (const cell of cells) {
    const mine = hexPolygon(cell.q, cell.r, SIZE);
    const theirs = tilePolygon({ q: cell.q, r: cell.r }, { size: SIZE });
    for (let i = 0; i < mine.length; i += 1) {
      worst = Math.max(worst, Math.abs(mine[i].x - theirs[i].x), Math.abs(mine[i].y - theirs[i].y));
    }
  }
  if (worst !== 0) throw new Error(`the page's hex lattice differs from src/render/layout.mjs by ${worst}`);
  return { cells: cells.length, worstDifference: worst };
}

/** Fail the build when the instrument's copy of a colour or a width is not the game's. */
export function checkColours() {
  const problems = [];
  if (COLORS.background !== BACKGROUND) problems.push(`background ${COLORS.background} is not ${BACKGROUND}`);
  if (COLORS.border !== OVERLAY_BORDER) problems.push(`border ${COLORS.border} is not ${OVERLAY_BORDER}`);
  if (COLORS.seamWidth !== SEAM_WIDTH) problems.push(`seam width ${COLORS.seamWidth} is not ${SEAM_WIDTH}`);
  const width = overlayBorderWidth();
  if (COLORS.borderWidth !== width) problems.push(`border width ${COLORS.borderWidth} is not ${width}`);
  for (const [name, colour] of Object.entries(TERRAIN_COLORS)) {
    if (COLORS.terrain[name] !== colour) problems.push(`terrain ${name} ${COLORS.terrain[name]} is not ${colour}`);
  }
  COLORS.players.forEach((colour, i) => {
    if (colour !== PLAYER_COLORS[i]) problems.push(`player ${i + 1} ${colour} is not ${PLAYER_COLORS[i]}`);
  });
  if (problems.length) throw new Error(`the page's colours have drifted from the game's:\n  ${problems.join('\n  ')}`);
  return { players: COLORS.players.length, terrains: Object.keys(COLORS.terrain).length, borderWidth: width };
}

const STYLE = `
  :root { color-scheme: dark; }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body { margin: 0; background: ${BACKGROUND}; color: #e9f1f7;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Noto Kufi Arabic", sans-serif; }
  body { padding: 10px 10px 24px; }
  h1 { font-size: 15px; margin: 2px 0 2px; font-weight: 700; }
  .sub { font-size: 11px; opacity: .62; margin-bottom: 8px; line-height: 1.5; }
  #stage { background: #070b0f; border: 1px solid #1d2a34; border-radius: 10px; overflow: hidden; }
  #stage svg { display: block; width: 100%; height: auto; }
  .rows { margin-top: 10px; display: grid; gap: 7px; }
  .row { display: flex; gap: 6px; flex-wrap: wrap; }
  .row span.tag { font-size: 11px; opacity: .55; align-self: center; min-width: 34px; }
  button { font: inherit; font-size: 12.5px; padding: 8px 11px; border-radius: 8px; border: 1px solid #263845;
    background: #101a22; color: #cdd9e3; }
  button.on { background: #1d4b73; border-color: #3f7fa6; color: #fff; font-weight: 600; }
  button:active { transform: scale(.98); }
  #readout { margin-top: 11px; display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .cell { background: #0f1821; border: 1px solid #1d2a34; border-radius: 8px; padding: 7px 9px; }
  .cell b { display: block; font-size: 10.5px; font-weight: 500; opacity: .6; margin-bottom: 2px; }
  .cell i { font-style: normal; font-size: 14px; font-weight: 700; direction: ltr; display: inline-block; }
  .cell small { font-size: 10.5px; opacity: .55; direction: ltr; }
  #frame { margin-top: 9px; width: 100%; }
  #frameline { margin-top: 7px; font-size: 11.5px; opacity: .75; line-height: 1.6; direction: ltr; text-align: left; }
  #note { margin-top: 12px; font-size: 10.5px; opacity: .5; line-height: 1.65; }
`;

function pageScript() {
  const bodies = MODULES.map(([name, path]) => `/* ---- ${name} ---- */\n${inlineModule(name, readFileSync(path, 'utf8')).trimEnd()}\n`);
  const app = `
/* ---- the page ---- */
const stage = document.getElementById('stage');
const readout = document.getElementById('readout');
const frameline = document.getElementById('frameline');
const state = { fixture: FIXTURES[0], mode: 'irregular', last: null };

const num = (n, places = 2) => Number(n).toFixed(places);
const kb = (bytes) => (bytes / 1024).toFixed(1);

function draw() {
  const built = buildCase({ fixture: state.fixture, mode: state.mode });
  stage.innerHTML = built.svg;
  state.last = built;
  readout.innerHTML = [
    ['الزمن', num(state.buildMs ?? 0), 'ms', 'بناء الـ SVG'],
    ['الحجم', kb(built.bytes), 'KB', 'نص الصفحة'],
    ['الأشكال', String(built.polygons), '', 'خلية مرسومة'],
    ['قطع الحدود', String(built.borderSegments), '', built.borderPaths + ' مسار'],
    ['فجوات', String(built.cracks), '', 'يجب أن تكون صفر'],
    ['مسافات مشتركة', String(built.sharedEdges), '', 'ضلع بين خليتين'],
  ].map(([label, value, unit, sub]) => \`<div class="cell"><b>\${label}</b><i>\${value}</i> <small>\${unit}</small><br><small>\${sub}</small></div>\`).join('');
}

function timeBuild() {
  const runs = [];
  for (let i = 0; i < 15; i += 1) {
    const t0 = performance.now();
    buildCase({ fixture: state.fixture, mode: state.mode });
    runs.push(performance.now() - t0);
  }
  return median(runs);
}

function drawTimed() {
  state.buildMs = timeBuild();
  draw();
}

function button(label, on, onTap) {
  const b = document.createElement('button');
  b.textContent = label;
  if (on) b.className = 'on';
  b.addEventListener('click', onTap);
  return b;
}

function buildControls() {
  const cases = document.getElementById('cases');
  const modes = document.getElementById('modes');
  cases.innerHTML = '';
  modes.innerHTML = '';
  for (const fixture of FIXTURES) {
    cases.append(button(fixture.label, fixture.id === state.fixture.id, () => {
      state.fixture = fixture;
      buildControls();
      drawTimed();
    }));
  }
  for (const mode of MODES) {
    modes.append(button(mode.label, mode.id === state.mode, () => {
      state.mode = mode.id;
      buildControls();
      drawTimed();
    }));
  }
}

/** Two seconds of rebuild-and-paint on this device: the number the owner is actually looking for. */
function measureFrames() {
  frameline.textContent = '...';
  const start = performance.now();
  const times = [];
  let frames = 0;
  function step() {
    const t = performance.now();
    stage.innerHTML = buildCase({ fixture: state.fixture, mode: state.mode }).svg;
    times.push(performance.now() - t);
    frames += 1;
    if (performance.now() - start < 2000) requestAnimationFrame(step);
    else {
      const total = performance.now() - start;
      const avg = total / frames;
      frameline.textContent = frames + ' frames in ' + (total / 1000).toFixed(2) + ' s - ' + avg.toFixed(2)
        + ' ms each (' + (1000 / avg).toFixed(0) + ' fps), build ' + median(times).toFixed(2) + ' ms';
    }
  }
  requestAnimationFrame(step);
}

buildControls();
drawTimed();
document.getElementById('frame').addEventListener('click', measureFrames);
`;
  return bodies.join('\n') + app;
}

/** What the last build checked, for the script's own summary line. */
export let lastChecks = null;

/** The whole page as a string. */
export function buildPage() {
  const geometry = checkGeometry();
  const colours = checkColours();
  const counts = buildAll().reduce((acc, row) => {
    acc.rows += 1;
    acc.cracks += row.cracks;
    acc.polygons += row.polygons;
    return acc;
  }, { rows: 0, cracks: 0, polygons: 0 });
  if (counts.cracks !== 0) throw new Error(`a fixture has ${counts.cracks} cracked edges; the page would show them`);
  lastChecks = { geometry, colours, counts };
  const page = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>مقارنة الحدود - تيريتوري فرونتير</title>
<style>${STYLE}</style>
</head>
<body>
<h1>مقارنة الحدود على الخريطة</h1>
<div class="sub">نفس الملكية ونفس الخلايا، مرسومة بالطريقة الحالية ومرسومة بالتبليط غير المنتظم. اضغط حالة ثم طريقة، والأرقام تحت بتتحسب على الجهاز ده.</div>
<div id="stage"></div>
<div class="rows">
  <div class="row"><span class="tag">الحالة</span><span id="cases" class="row"></span></div>
  <div class="row"><span class="tag">الرسم</span><span id="modes" class="row"></span></div>
</div>
<div id="readout"></div>
<button id="frame">اختبر الأداء (٢ ثانية)</button>
<div id="frameline"></div>
<div id="note">التجربة دي صفحة واحدة مفتوحة من الملف، مش تعديل على اللعبة: مفيش أي تغيير في <span dir="ltr">src/</span> ولا <span dir="ltr">demo/</span>. الرسم هنا بيرسم الخريطة كلها مرة واحدة بدون كاميرا، عشان الأرقام تبقى قابلة للمقارنة؛ صفحة اللعبة بترسم الجزء الظاهر بس. الحدود بتترسم زي اللعبة: مسار واحد لكل أمة بلون وسمك الحدود نفسهم.</div>
<script type="module">
${pageScript()}</script>
</body>
</html>
`;
  for (const forbidden of [/<script[^>]+src=/, /<link[^>]+href=/, /fetch\(/, /(^|\n)\s*import\s/]) {
    if (forbidden.test(page)) throw new Error(`the page must be self-contained, and it matched ${forbidden}`);
  }
  return page;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const page = buildPage();
  const target = join(HERE, 't022-borders-page.html');
  writeFileSync(target, page, 'utf8');
  process.stdout.write(`wrote ${target} (${page.length} bytes)\n`);
  process.stdout.write(`checks ${JSON.stringify(lastChecks)}\n`);
}
