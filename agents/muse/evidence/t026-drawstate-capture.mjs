/**
 * T-026 A2: the states the tree already draws, drawn through `drawState`, one line each.
 *
 * Run against any checkout of the repository:
 *   ROOT=/path/to/checkout node agents/muse/evidence/t026-drawstate-capture.mjs
 * (ROOT defaults to the current directory.) The script imports the checkout's own `src/`, never the one it sits in, so the
 * same file produces the parent's output when ROOT is a worktree of the parent commit and the candidate's when it is the
 * candidate. It prints the checkout's HEAD and whether its tracked files are clean first, so an output file says which tree
 * made it: a "before" file made on the candidate would make A2 pass by construction, and that header is what rules it out.
 *
 * "Every state the tree already draws" means the states the tests and the demo draw. Each case below names the file and
 * line that draws it. A case marked EXTRA is not drawn by a test; it is a state the engine can be in (every tax level it
 * takes), added because the strip's delta depends on it.
 */

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(process.env.ROOT || process.cwd());
const load = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();

const { demoState, demoScreen, demoWorld, drawState, DEMO } = await load('src/ui/screen.mjs');
const { recruit } = await load('src/core/army.mjs');
const { pocketTiles } = await load('src/core/attrition.mjs');
const { key } = await load('src/core/hex.mjs');
const { tilesInOrder } = await load('src/core/map.mjs');
const { TAX_LEVELS } = await load('src/core/economy.mjs');

const LANDSCAPE = { width: 844, height: 390 };
const PORTRAIT = { width: 390, height: 844 };
const P1 = 'p1';

/** tests/unit/screen-divergence.test.mjs:73 `fixture()`, copied: two infantry, a factory, p1 at high tax. */
function divergenceFixture() {
  const state = demoState();
  const order = new Map(tilesInOrder(state.map).map((tile, index) => [key(tile.q, tile.r), index]));
  const owned = state.ownership.ownedTiles(P1).sort((a, b) => order.get(key(a.q, a.r)) - order.get(key(b.q, b.r)));
  const [armyTile, cityTile] = owned;
  const raised = recruit(state, { type: 'recruit', playerId: P1, tile: armyTile, unit: 'infantry', count: 2 });
  if (!raised.ok) throw new Error(`fixture: ${raised.reason}`);
  const built = state.buildings.build({
    map: state.map, ownership: state.ownership, ledger: state.ledger, treasury: state.treasury,
    playerId: P1, tile: cityTile, type: 'factory',
  });
  if (!built.ok) throw new Error(`fixture: ${built.reason}`);
  state.taxLevels[P1] = 'high';
  if (pocketTiles({ map: state.map, ownership: state.ownership, playerId: P1 }).size !== 0) throw new Error('fixture: pocket');
  return state;
}

/** tests/adversarial/t016-panels-on-a-real-board.test.mjs:31 `richState()`, copied: tanks, a warehouse, two tax levels. */
function richState() {
  const state = demoState();
  state.taxLevels.p1 = 'high';
  state.taxLevels.p2 = 'low';
  state.units.push({ playerId: 'p1', type: 'tanks', count: 5 });
  const tile = state.ownership.ownedTiles('p1')[0];
  const built = state.buildings.build({
    map: state.map, ownership: state.ownership, ledger: state.ledger, treasury: state.treasury,
    playerId: 'p1', tile: { q: tile.q, r: tile.r }, type: 'warehouse', level: 1,
  });
  if (!built.ok) throw new Error(`rich: ${built.reason}`);
  return state;
}

const cases = [];
const add = (name, source, draw) => cases.push({ name, source, draw });
const sizeName = (v) => `${v.width}x${v.height}`;

// The demo state on every viewport a test or the page draws it at.
for (const [viewport, source] of [
  [LANDSCAPE, 'demo/build.mjs:102 (the page), tests/unit/{resource-bar,screen-step,screen-build,screen-no-placeholder,screen-a3-diff}.test.mjs, tests/adversarial/t025-bar-content.test.mjs:89'],
  [PORTRAIT, 'tests/unit/{screen-arrangement,hud-draw}.test.mjs, tests/adversarial/t016-panels-on-a-real-board.test.mjs:18'],
  [{ width: 393, height: 852 }, 'tests/unit/controls-validate.test.mjs:27, tests/adversarial/t025-bar-content.test.mjs:142'],
  [{ width: 360, height: 800 }, 'tests/unit/controls-validate.test.mjs:28, tests/unit/hud-layout.test.mjs:372'],
  [{ width: 375, height: 667 }, 'tests/unit/hud-layout.test.mjs:458'],
  [{ width: 320, height: 568 }, 'tests/unit/hud-layout.test.mjs:458,487'],
]) {
  add(`demo-state ${sizeName(viewport)}`, source, () => drawState({ state: demoState(), viewport }).svg);
}

add('demo-state selected p2 844x390', 'tests/adversarial/t016-panels-on-a-real-board.test.mjs:236 (on richState; demo state here is the unfixtured form)',
  () => drawState({ state: demoState(), selected: { playerId: 'p2' }, viewport: LANDSCAPE }).svg);

add('divergence-fixture p1 844x390', 'tests/unit/screen-divergence.test.mjs:73,112 and tests/unit/economy-one-home.test.mjs:55,97',
  () => drawState({ state: divergenceFixture(), selected: { playerId: P1 }, viewport: LANDSCAPE }).svg);

for (const viewport of [PORTRAIT, LANDSCAPE]) {
  add(`rich-state ${sizeName(viewport)}`, 'tests/adversarial/t016-panels-on-a-real-board.test.mjs:131,194',
    () => demoScreen({ state: richState(), viewport }).svg);
  add(`rich-state selected p2 ${sizeName(viewport)}`, 'tests/adversarial/t016-panels-on-a-real-board.test.mjs:236',
    () => demoScreen({ state: richState(), viewport, selected: { playerId: 'p2' } }).svg);
  add(`rich-state end-step p1 ${sizeName(viewport)}`, 'tests/adversarial/t016-panels-on-a-real-board.test.mjs:248',
    () => demoScreen({ state: richState(), viewport, commands: [{ type: 'end-step', playerId: 'p1' }] }).svg);
  add(`rich-state end-step p2 ${sizeName(viewport)}`, 'tests/adversarial/t016-panels-on-a-real-board.test.mjs:243',
    () => demoScreen({ state: richState(), viewport, commands: [{ type: 'end-step', playerId: 'p2' }] }).svg);
}

add('demo-state end-step (the turn-next control) 844x390', 'tests/unit/screen-step.test.mjs:31-37', () => {
  const state = demoState();
  const command = demoScreen({ state, viewport: LANDSCAPE }).controls.find((c) => c.id === 'turn-next').command;
  return demoScreen({ state, viewport: LANDSCAPE, commands: [command] }).svg;
});
add('demo-state build-city 844x390', 'tests/unit/screen-build.test.mjs:31-40', () => {
  const state = demoState();
  const command = demoScreen({ state, viewport: LANDSCAPE }).controls.find((c) => c.id === 'build-city').command;
  return demoScreen({ state, viewport: LANDSCAPE, commands: [command] }).svg;
});
add('demo-state build-city refused, zero gold 844x390', 'tests/unit/screen-build.test.mjs:50-58', () => {
  const state = demoState();
  const command = demoScreen({ state, viewport: LANDSCAPE }).controls.find((c) => c.id === 'build-city').command;
  state.ledger.debit('p1', state.ledger.balanceOf('p1'));
  return demoScreen({ state, viewport: LANDSCAPE, commands: [command] }).svg;
});
add('demo-state end-step p2 844x390', 'tests/unit/screen-divergence.test.mjs:75-80 (the p2 settlement the A4 test draws)',
  () => demoScreen({ state: demoState(), viewport: LANDSCAPE, commands: [{ type: 'end-step', playerId: 'p2' }] }).svg);

add('legacy demoWorld seed 7 844x390', 'tests/unit/hud-draw.test.mjs:100, tests/adversarial/hud-screen.test.mjs:113',
  () => demoScreen({ ...demoWorld(DEMO), viewport: DEMO.viewport }));
add('legacy demoWorld seed 8 844x390', 'tests/adversarial/hud-screen.test.mjs:141',
  () => demoScreen({ ...demoWorld({ ...DEMO, seed: 8 }), viewport: DEMO.viewport }));

// EXTRA: not drawn by a test. Every tax level the engine takes, on the divergence fixture.
for (const level of TAX_LEVELS) {
  add(`EXTRA divergence-fixture tax ${level} 844x390`, 'not drawn by a test: every tax level the engine takes',
    () => {
      const state = divergenceFixture();
      state.taxLevels[P1] = level;
      return drawState({ state, selected: { playerId: P1 }, viewport: LANDSCAPE }).svg;
    });
}

const head = git('rev-parse', 'HEAD');
const dirty = git('status', '--porcelain', '--untracked-files=no');
console.log(`# root ${ROOT}`);
console.log(`# HEAD ${head}`);
console.log(`# tracked files ${dirty ? 'MODIFIED' : 'clean'}`);
if (process.env.HEADER_ONLY) process.exit(0);
for (const { name, source, draw } of cases) {
  const out = draw();
  const svg = typeof out === 'string' ? out : out.svg ?? JSON.stringify(out);
  const hash = createHash('sha256').update(svg).digest('hex');
  console.log(`${name}\t${hash}\t${Buffer.byteLength(svg)}\t${source}`);
}
console.log(`# ${cases.length} states`);
