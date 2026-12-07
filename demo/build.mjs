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
  'core/hex.mjs',
  'core/map.mjs',
  'core/ledger.mjs',
  'core/ownership.mjs',
  'core/expansion.mjs',
  'render/layout.mjs',
  'render/camera.mjs',
  'render/palette.mjs',
  'render/scene.mjs',
  'render/svg.mjs',
]);

/** The demo's map, its two players and the screen it is fitted to. Fixed, so the page is stable. */
export const DEMO = Object.freeze({
  width: 24,
  height: 18,
  seed: 7,
  viewport: Object.freeze({ width: 844, height: 390 }),
  padding: 8,
  players: Object.freeze(['p1', 'p2']),
  budget: 4000,
  tilesPerPlayer: 40,
});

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
function pageScript(root) {
  const bodies = PAGE_MODULES.map((name) => {
    const source = readFileSync(join(root, 'src', name), 'utf8');
    return `/* ---- src/${name} ---- */\n${inlineModule(name, source).trimEnd()}\n`;
  });

  const demo = `
/* ---- the demo ---- */
const VIEWPORT = { width: ${DEMO.viewport.width}, height: ${DEMO.viewport.height} };
const map = generateMap({ width: ${DEMO.width}, height: ${DEMO.height}, seed: ${DEMO.seed} });
const ownership = createOwnership();
const ledger = createLedger(${JSON.stringify(Object.fromEntries(DEMO.players.map((p) => [p, DEMO.budget])))});
const land = tilesInOrder(map).filter((tile) => tile.terrain !== 'water');
const playerIds = ${JSON.stringify(DEMO.players)};

playerIds.forEach((playerId, index) => {
  const start = land[Math.floor((land.length * (index + 1)) / (playerIds.length + 1))];
  if (ownership.setStart(playerId, start, map).ok) {
    expand({ map, ownership, ledger, playerId, tile: start });
  }
});

for (let pass = 0; pass < 40; pass += 1) {
  let grew = false;
  for (const playerId of playerIds) {
    if (ownership.countFor(playerId) >= ${DEMO.tilesPerPlayer}) continue;
    for (const tile of land) {
      if (ownership.countFor(playerId) >= ${DEMO.tilesPerPlayer}) break;
      if (expand({ map, ownership, ledger, playerId, tile }).ok) grew = true;
    }
  }
  if (!grew) break;
}

const camera = fitCamera(map, VIEWPORT, ${DEMO.padding});
const scene = buildScene({ map, ownership, camera, viewport: VIEWPORT, playerIds });
document.getElementById('map').innerHTML = toSvg(scene);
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
  html, body { margin: 0; padding: 0; background: ${BACKGROUND}; }
  #map { display: block; width: 100%; }
  #map svg { display: block; width: 100%; height: auto; }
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

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const root = dirname(dirname(fileURLToPath(import.meta.url)));
  const page = buildPage({ root });
  const target = join(root, 'demo', 'index.html');
  writeFileSync(target, page, 'utf8');
  process.stdout.write(`wrote ${target} (${Buffer.byteLength(page, 'utf8')} bytes)\n`);
}
