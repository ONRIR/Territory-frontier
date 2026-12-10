/**
 * The front probe page (T-031, A6).
 *
 * One nation on empty ground, one `attack` order re-sent whenever the last one ends, the front advancing on a timer, and two
 * numbers printed apart and never joined: the SIMULATION time (the engine's own `advance`, one tick) and the DRAWING time (the
 * screen's svg built and set into the page, and the page's layout forced). Each is reported for the first stretch of the run
 * and for the last one, as its p95 and its worst tick, with the number of ticks behind it, and the hexes taken a second beside
 * them. No average is printed.
 *
 * Painting - the browser turning the svg into pixels after the script returns - is not in the drawing time and the page says
 * so: the screen recording is what shows that, and this module cannot read it.
 *
 * The timer and the clock are arguments, so a test runs the whole page with a fake clock; the page passes the window's own.
 */
import { createState, advance } from '../core/simulation.mjs';
import { key, neighbors, distance } from '../core/hex.mjs';
import { demoScreen } from './screen.mjs';
import { viewportOf } from './viewport.mjs';

/** The two map sizes: today's, and the 3,888 hexes his 70 ms drawing figure was measured at. */
export const FP_SIZES = Object.freeze({ small: Object.freeze({ width: 24, height: 18 }), large: Object.freeze({ width: 72, height: 54 }) });

/** The longest a window is: a minute at each end of the run. A shorter run is split in half instead, and says so. */
export const FP_WINDOW_MS = 60000;

/** The p-th percentile of a list of numbers, by the nearest rank the probes in the task's evidence use. */
export function fpPercentile(values, p) {
  if (values.length === 0) return Number.NaN;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
}

/** One stretch of the run: its length, and the simulation, drawing and hexes-a-second figures of the ticks inside it. */
export function fpWindow(samples, fromMs, toMs) {
  const inside = samples.filter((s) => s.at >= fromMs && s.at < toMs);
  const sims = inside.map((s) => s.sim);
  const draws = inside.map((s) => s.draw);
  const taken = inside.reduce((sum, s) => sum + s.taken, 0);
  const seconds = (toMs - fromMs) / 1000;
  return {
    seconds,
    ticks: inside.length,
    sim: { p95: fpPercentile(sims, 95), worst: sims.length ? Math.max(...sims) : Number.NaN },
    draw: { p95: fpPercentile(draws, 95), worst: draws.length ? Math.max(...draws) : Number.NaN },
    hexesPerSecond: seconds > 0 ? taken / seconds : Number.NaN,
  };
}

/** The first and the last window of a run of `lengthMs`: a minute each, or half the run each when the run is shorter than two. */
export function fpWindows(samples, lengthMs) {
  const span = Math.min(FP_WINDOW_MS, lengthMs / 2);
  return { first: fpWindow(samples, 0, span), last: fpWindow(samples, lengthMs - span, lengthMs + 1) };
}

const ms = (value) => (Number.isFinite(value) ? value.toFixed(2) : 'n/a');

/** The text the page prints. Simulation and drawing are separate blocks, and each figure carries what it is the figure of. */
export function fpReadout({ size, tiles, everyMs, lengthMs, owned, land, done, samples }) {
  const w = fpWindows(samples, lengthMs);
  const row = (label, win, part) => `  ${label} p95 ${ms(win[part].p95)}  worst ${ms(win[part].worst)}  (${win.ticks} ticks, ${win.seconds.toFixed(0)} s)`;
  return [
    `FRONT ${size.width}x${size.height} ${tiles} hexes, tick ${everyMs} ms`,
    `run ${(lengthMs / 1000).toFixed(1)} s, own ${owned}/${land}${done ? ' DONE' : ''}`,
    'SIMULATION ms: advance only',
    row('first', w.first, 'sim'),
    row('last ', w.last, 'sim'),
    'DRAWING ms: svg + layout, no paint',
    row('first', w.first, 'draw'),
    row('last ', w.last, 'draw'),
    `HEXES/s  first ${ms(w.first.hexesPerSecond)}  last ${ms(w.last.hexesPerSecond)}`,
  ];
}

/** An unowned land hex on the nation's border, the farthest from home, so the order has somewhere to go; null when none is left. */
export function fpNextTarget(state) {
  const home = state.ownership.startOf('p1');
  let best = null;
  for (const own of state.ownership.ownedTiles('p1')) {
    for (const n of neighbors(own.q, own.r)) {
      const land = state.map.tiles.get(key(n.q, n.r));
      if (!land || land.terrain === 'water' || state.ownership.ownerOf(n) !== null) continue;
      const d = distance(home, n);
      if (best === null || d > best.d || (d === best.d && (n.q < best.n.q || (n.q === best.n.q && n.r < best.n.r)))) best = { d, n };
    }
  }
  return best === null ? null : { q: best.n.q, r: best.n.r };
}

/** The size the address asks for: `?size=3888` is the large map, anything else today's. */
export function fpSizeFromSearch(search) {
  return /(?:^|[?&])size=3888(?:&|$)/.test(search ?? '') ? 'large' : 'small';
}

/** The pace the address asks for: `?every=250` is a tick every 250 ms; the default is a second. */
export function fpEveryFromSearch(search) {
  const hit = /(?:^|[?&])every=(\d+)(?:&|$)/.exec(search ?? '');
  const value = hit ? Number(hit[1]) : 1000;
  return value >= 50 && value <= 10000 ? value : 1000;
}

/**
 * Run the probe in a page. `window` and `document` are the page's; `clock` reads milliseconds and `schedule(fn, ms)` runs `fn`
 * later, both defaulting to the window's own. Returns `{ stop, result }`, where `result()` is the run so far.
 */
export function mountFrontProbe({ window, document, clock, schedule, search } = {}) {
  if (!window || !document) throw new Error('mountFrontProbe needs a window and a document');
  const now = clock ?? (() => window.performance.now());
  const later = schedule ?? ((fn, wait) => window.setTimeout(fn, wait));
  const asked = search ?? (window.location ? window.location.search : '');
  const sizeName = fpSizeFromSearch(asked);
  const size = FP_SIZES[sizeName];
  const everyMs = fpEveryFromSearch(asked);
  const map = document.getElementById('map');
  const readout = document.getElementById('readout');
  if (!map || !readout) throw new Error('mountFrontProbe needs #map and #readout');

  const state = createState({ width: size.width, height: size.height, seed: 7, players: ['p1'], budget: 5000 });
  const land = [...state.map.tiles.values()].filter((tile) => tile.terrain !== 'water').length;
  const samples = [];
  let started = null;
  let stopped = false;
  let done = false;
  let lastEnd = 0;

  function draw() {
    const drawn = demoScreen({ state, viewport: viewportOf(window) });
    map.innerHTML = drawn.svg;
    // Reading a layout property forces the browser to lay the new svg out now, so layout is in the drawing time. Paint is not.
    return map.offsetHeight;
  }

  function show(lengthMs) {
    const lines = fpReadout({ size, tiles: state.map.tiles.size, everyMs, lengthMs, owned: state.ownership.countFor('p1'), land, done, samples });
    readout.textContent = lines.join('\n');
  }

  /** A phone has no console, so a failure is printed on the page where the recording will show it. */
  function fail(error) {
    stopped = true;
    readout.textContent += `\nERROR ${error && error.message ? error.message : String(error)}`;
  }

  function tick() {
    if (stopped) return;
    try {
      run();
    } catch (error) {
      fail(error);
    }
  }

  function run() {
    const target = state.front.p1 && state.front.p1.target !== null ? null : fpNextTarget(state);
    if (target === null && !(state.front.p1 && state.front.p1.target !== null)) {
      done = true;
      show(lastEnd);
      window.frontProbeResult = { done, samples, windows: fpWindows(samples, lastEnd), size: sizeName, everyMs };
      return;
    }
    const commands = target === null ? [] : [{ type: 'attack', playerId: 'p1', target, ratio: 100 }];
    const t0 = now();
    if (started === null) started = t0;
    const stepped = advance({ state, commands, ticks: 1 });
    const t1 = now();
    draw();
    const t2 = now();
    const taken = stepped.fronts.reduce((sum, f) => sum + f.taken.length, 0);
    samples.push({ at: t0 - started, sim: t1 - t0, draw: t2 - t1, taken });
    lastEnd = t2 - started;
    show(lastEnd);
    later(tick, everyMs);
  }

  if (typeof window.addEventListener === 'function') window.addEventListener('error', (event) => fail(event.error ?? event.message));
  draw();
  show(0);
  later(tick, 0);
  return {
    stop() { stopped = true; },
    result() { return { done, samples, windows: fpWindows(samples, lastEnd), size: sizeName, everyMs, owned: state.ownership.countFor('p1'), land }; },
  };
}
