/**
 * The page the owner opens (D-006, A11).
 *
 * `demo/index.html` is a generated artifact: this build inlines the modules - and the model
 * modules they read - into one page with a single inline module script, so the page has no
 * imports, no `src=`, no `href=` and no `fetch(`, and opens from a phone's file manager with no
 * server. The modules stay ES modules and keep running under `node --test`; only this file knows
 * about the page.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { BACKGROUND } from '../src/render/scene.mjs';

/** The modules the page needs, in dependency order. Everything each one reads is above it. */
export const PAGE_MODULES = Object.freeze([
  // T-014's D-006: the page draws a state, so it carries the engine. The list is not a topological order -
  // army, economy and combat form a cycle, so none exists - it is the order in which each module's top-level
  // constants are initialized after the ones they read, and nothing in the engine reads another module's
  // binding while it loads. The page test runs the built script and compares what it draws with the test's own
  // call, which is what makes the claim checkable rather than argued.
  // T-029: the page steps, and a step now grows a nation's army, so the dials, the clock and the muster are named here
  // rather than left to be resolved at a call the page makes on its first frame. The dials come first because the clock
  // and the muster read them while they load.
  'core/dials.mjs',
  'core/hex.mjs',
  'core/map.mjs',
  'core/ledger.mjs',
  'core/ownership.mjs',
  'core/supply.mjs',
  'core/combat.mjs',
  'core/army.mjs',
  'core/economy.mjs',
  'core/clock.mjs',
  'core/muster.mjs',
  'core/front.mjs',
  'core/buildings.mjs',
  'core/expansion.mjs',
  'core/commands.mjs',
  'core/simulation.mjs',
  'render/layout.mjs',
  'render/camera.mjs',
  'render/palette.mjs',
  'render/scene.mjs',
  'render/svg.mjs',
  'render/overlay.mjs',
  'render/overlay-svg.mjs',
  // T-017a's A7: the page's loop advances the front's frame counter, so the page carries it too.
  'render/front.mjs',
  'ui/format.mjs',
  'ui/snapshot.mjs',
  'ui/layout.mjs',
  // T-017b round 5: the width model `ui/draw.mjs` uses to keep a refusal inside the toast band. It imports nothing.
  'ui/text-width.mjs',
  'ui/draw.mjs',
  'ui/screen.mjs',
  // T-017b: the page listens. `ui/input.mjs` imports nothing, and `ui/viewport.mjs` below is the only caller.
  'ui/input.mjs',
  // T-017: the page's own size. It reads `demoScreen` only when `mountScreen` is called, so it sits after it.
  'ui/viewport.mjs',
]);

const IMPORT_STATEMENT = /(^|\n)[ \t]*import\b[^;\n]*?(?:from[ \t]*)?['"][^'"\n]+['"][ \t]*;?/g;
const EXPORT_LIST = /(^|\n)[ \t]*export[ \t]*\{[^}]*\}[ \t]*;?/g;
const EXPORT_DECLARATION = /(^|\n)[ \t]*export[ \t]+(?=(?:async[ \t]+)?(?:function|const|let|var|class)\b)/g;

/**
 * The body of one module with its imports and its `export` keyword removed.
 * Throws on an import it cannot strip, so the build cannot ship a page with a stray import.
 */
export function inlineModule(name, source) {
  if (typeof source !== 'string') throw new Error(`inlineModule needs the source of ${name}`);
  if (/(^|\n)[ \t]*export[ \t]+default\b/.test(source)) {
    throw new Error(`inlineModule cannot inline a default export in ${name}`);
  }
  let body = source
    .replace(IMPORT_STATEMENT, '$1')
    .replace(EXPORT_LIST, '$1')
    .replace(EXPORT_DECLARATION, '$1');
  if (/(^|\n)[ \t]*import\b/.test(body)) {
    throw new Error(`inlineModule could not strip an import in ${name}; the page would fail to load it`);
  }
  if (/(^|\n)[ \t]*export\b/.test(body)) {
    throw new Error(`inlineModule could not strip an export in ${name}`);
  }
  return body.replace(/^\s*\n+/, '');
}

/** The page script: the inlined modules, then the demo that draws one map into the page. */
function pageScript(root, { modules = PAGE_MODULES, tail = null } = {}) {
  const bodies = modules.map((name) => {
    const source = readFileSync(join(root, 'src', name), 'utf8');
    return `/* ---- src/${name} ---- */\n${inlineModule(name, source).trimEnd()}\n`;
  });

  // The page draws through one exported function (D-010): `demoScreen` builds the snapshot, the
  // layout, the camera, the scene and the drawing, and `demoWorld` builds the world it draws.
  // The test that counts the leaderboard rows calls the same two exports, so neither side can
  // describe a world the other does not have.
  //
  // T-017: the page asks the window how big it is and draws at that size, rather than drawing at
  // `DEMO.viewport` and letting CSS stretch the result (D-002, D-004). `mountScreen` is one call
  // because the page's behaviour - reading the viewport, drawing, and drawing again on a resize -
  // is a module a node test drives with a stub window, and the tail has nothing left to get wrong.
  const demo = tail ?? `
/* ---- the demo ---- */
mountScreen({ window, document, state: demoState(DEMO) });
`;
  return bodies.join('\n') + demo;
}

/** The whole page as a string. `root` is the repository root the modules are read from. */
export function buildPage({ root }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Territory Frontier - map</title>
<style>
  /* T-017's O-2: a full-screen page never scrolls, so the fixed box and the drawn size cannot disagree by a
     scrollbar. The drawing is sized from the space it is drawn into (documentElement.clientWidth), so this rule
     is a guard rather than the fix. */
  html, body { margin: 0; padding: 0; overflow: hidden; background: ${BACKGROUND}; }
  /* T-017's D-004: the svg carries the viewport's own width and height, so nothing here scales it. */
  #map { position: fixed; inset: 0; }
  #map svg { display: block; }
</style>
</head>
<body>
<div id="map"></div>
<script type="module">
${pageScript(root)}</script>
</body>
</html>
`;
}

/**
 * T-031's A6: the front probe page, a second built file beside the first. It carries the same modules plus the probe, and its
 * own tail, and it reads nothing from the network. `demo/index.html` is built exactly as before.
 */
// `core/attrition.mjs` is in this list and not in `PAGE_MODULES`: `advance` calls it every step, and the first page never ran a step
// on its own (a press does, and would meet the same missing name). It sits just before the simulation, after the modules it reads.
const BEFORE_SIMULATION = PAGE_MODULES.indexOf('core/simulation.mjs');
export const FRONT_PAGE_MODULES = Object.freeze([
  ...PAGE_MODULES.slice(0, BEFORE_SIMULATION),
  'core/attrition.mjs',
  ...PAGE_MODULES.slice(BEFORE_SIMULATION),
  'ui/front-probe.mjs',
]);

export function buildFrontPage({ root, size = 'small' }) {
  const page = buildPage({ root });
  const script = pageScript(root, {
    modules: FRONT_PAGE_MODULES,
    // The small build is the reviewed page to the byte. Only the large build differs, and it differs by the one argument the
    // probe already takes for the address: a file opened from a file manager carries no query string, so the variant hands the
    // probe the address it would have had.
    tail: size === 'small' ? `
/* ---- the front probe ---- */
mountFrontProbe({ window, document });
` : `
/* ---- the front probe ---- */
mountFrontProbe({ window, document, search: '?size=3888' });
`,
  });
  const before = page.slice(0, page.indexOf('<script type="module">'));
  const head = before
    .replace('<title>Territory Frontier - map</title>', '<title>Territory Frontier - front probe</title>')
    .replace('#map svg { display: block; }', '#map svg { display: block; }\n  #readout { position: fixed; left: 4px; top: 4px; margin: 0; padding: 4px 6px; background: rgba(0, 0, 0, 0.72); color: #fff; font: 11px/1.25 monospace; white-space: pre; pointer-events: none; }')
    .replace('<div id="map"></div>', '<div id="map"></div>\n<pre id="readout"></pre>');
  return `${head}<script type="module">\n${script}</script>\n</body>\n</html>\n`;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const root = dirname(dirname(fileURLToPath(import.meta.url)));
  const page = buildPage({ root });
  const target = join(root, 'demo', 'index.html');
  writeFileSync(target, page, 'utf8');
  process.stdout.write(`wrote ${target} (${Buffer.byteLength(page, 'utf8')} bytes)\n`);
  const frontPage = buildFrontPage({ root });
  const frontTarget = join(root, 'demo', 'front.html');
  writeFileSync(frontTarget, frontPage, 'utf8');
  process.stdout.write(`wrote ${frontTarget} (${Buffer.byteLength(frontPage, 'utf8')} bytes)\n`);
  // The same page with the 3,888-hex map already chosen, for a phone that cannot put a query string on a file address.
  const largePage = buildFrontPage({ root, size: 'large' });
  const largeTarget = join(root, 'demo', 'front-3888.html');
  writeFileSync(largeTarget, largePage, 'utf8');
  process.stdout.write(`wrote ${largeTarget} (${Buffer.byteLength(largePage, 'utf8')} bytes)\n`);
}
