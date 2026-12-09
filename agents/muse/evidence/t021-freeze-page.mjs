/**
 * The measurement page the owner asked for on 2026-12-09, and the build that makes it one file.
 *
 *   node agents/muse/evidence/t021-freeze-page.mjs            build the page
 *   node agents/muse/evidence/t021-freeze-page.mjs --node     run the same harness here, as a logic check
 *
 * He approved a standalone page with conditions, and every condition is a line in this build:
 *
 * - Nothing under `src/`, `demo/` or `tests/` is written. The page is generated into `agents/muse/evidence/`, and
 *   `demo/build.mjs` is only read, for the one function that inlines a module (`inlineModule`) and for the module list
 *   the shipped page already proves opens from a phone's file manager.
 * - The engine is the branch's own source at the branch's own commit: the modules are inlined verbatim, the commit is
 *   baked into the page, and the hash of the exact text the page carries is printed with it, so a reader can check the
 *   page against the commit instead of trusting the label.
 * - The page has no import, no `src=`, no `href=`, no `fetch(` and no second thread. The last one is asserted, not
 *   promised: the owner asked for the direct cost, so a page that quietly moved the work off the main thread would be
 *   measuring something he did not ask about.
 * - `file://` is the target, so nothing here needs a server: the CSS and the script are inline, and the only thing the
 *   page reads at runtime is its own bytes.
 *
 * The build fails rather than shipping a page that breaks one of those. The assertions are at the bottom of `build`.
 */

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

import { PAGE_MODULES, inlineModule } from '../../../demo/build.mjs';
import { BACKGROUND } from '../../../src/render/scene.mjs';
import { createState, step } from '../../../src/core/simulation.mjs';
import { decide } from '../../../src/core/ai.mjs';
import { drawState } from '../../../src/ui/screen.mjs';
import { CASES, prepState, runCase } from './t021-freeze-harness.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = dirname(dirname(dirname(HERE)));

/**
 * The modules the page carries: the shipped page's own list, then the two the AI needs.
 *
 * `core/ai.mjs` and the `core/attrition.mjs` it reads are appended rather than placed, because no engine module reads
 * another module's binding while it loads (the reason `demo/build.mjs` gives for its own order), and appending keeps
 * this list a strict extension of the one the shipped page has already been opened with on the phone.
 */
export const FREEZE_MODULES = Object.freeze([
  ...PAGE_MODULES,
  // The AI's own three: the generator it draws from, the attrition read it makes, and the decision itself.
  'core/rng.mjs',
  'core/attrition.mjs',
  'core/ai.mjs',
]);

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

/** The modules that get their own scope. See `scopedModule` for why these two and not the other thirty. */
const SCOPED_MODULES = Object.freeze(['core/attrition.mjs', 'core/ai.mjs']);

function git(...args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
}

/** The state shape each case prepares, computed here from the real engine so the page cannot claim another one. */
function shapes() {
  const out = {};
  for (const config of CASES) {
    const { shape } = prepState(createState, config);
    if (shape.tiles !== config.width * config.height) {
      throw new Error(`${config.id}: the map has ${shape.tiles} tiles, expected ${config.width * config.height}`);
    }
    out[config.id] = shape;
  }
  return out;
}

/**
 * One module's imports and exports, read out of its own text.
 *
 * Only the two modules this page adds are bundled this way, and they are the two whose text cannot share the page's
 * single scope: `src/core/ai.mjs` declares a top-level `at` helper and `src/ui/draw.mjs` declares another, which the
 * shipped page's inliner merges into one scope and a browser then refuses to parse. Wrapping a module in its own scope
 * and handing it its imports fixes that without editing either file, which the owner's conditions do not allow.
 */
function importsOf(name, source) {
  const locals = [];
  const pattern = /^[ \t]*import[ \t]*\{([^}]*)\}[ \t]*from[ \t]*['"][^'"\n]+['"][ \t]*;?/gm;
  for (const match of source.matchAll(pattern)) {
    for (const piece of match[1].split(',')) {
      const trimmed = piece.trim();
      if (!trimmed) continue;
      const [imported, alias] = trimmed.split(/\s+as\s+/);
      locals.push(alias ? alias.trim() : imported.trim());
    }
  }
  if (/^[ \t]*import[ \t]*\*/m.test(source)) throw new Error(`${name} imports a namespace, which this build does not carry`);
  return locals;
}

function exportsOf(name, source) {
  const names = [];
  const declaration = /^[ \t]*export[ \t]+(?:(?:async[ \t]+)?function|const|let|var|class)[ \t]+([A-Za-z_$][\w$]*)/gm;
  for (const match of source.matchAll(declaration)) names.push(match[1]);
  const list = /^[ \t]*export[ \t]*\{([^}]*)\}[ \t]*;?/gm;
  for (const match of source.matchAll(list)) {
    for (const piece of match[1].split(',')) {
      const trimmed = piece.trim();
      if (!trimmed) continue;
      const [local, alias] = trimmed.split(/\s+as\s+/);
      names.push(alias ? alias.trim() : local.trim());
    }
  }
  if (names.length === 0) throw new Error(`${name} exports nothing this build can see`);
  return names;
}

/**
 * A module with its own scope: its imports arrive as parameters, its exports leave as one object, and its top-level
 * names cannot collide with any other module's. The body is the module's own text with `import`/`export` stripped by
 * the same `inlineModule` the shipped page uses, so the code the page runs is the code in `src/`.
 */
function scopedModule(name, source) {
  const imports = importsOf(name, source);
  const exports = exportsOf(name, source);
  const id = name.replace(/[^A-Za-z0-9]/g, '_');
  const body = inlineModule(name, source).trimEnd();
  return `/* ---- src/${name} ---- */
const __module_${id} = (({ ${imports.join(', ')} }) => {
${body}
return { ${exports.join(', ')} };
})({ ${imports.join(', ')} });
const { ${exports.join(', ')} } = __module_${id};
`;
}

/** The engine as the page carries it: every module, in the shipped page's order, the two colliding ones scoped. */
function engineSource() {
  return FREEZE_MODULES.map((name) => {
    const source = readFileSync(join(ROOT, 'src', name), 'utf8');
    if (SCOPED_MODULES.includes(name)) return scopedModule(name, source);
    return `/* ---- src/${name} ---- */\n${inlineModule(name, source).trimEnd()}\n`;
  }).join('\n');
}

/** The page's script: the engine, the harness, the page's own half, and the constants the build bakes in. */
function pageScript(build) {
  const engine = engineSource();
  const harness = `/* ---- the harness ---- */\n${inlineModule('t021-freeze-harness.mjs', readFileSync(join(HERE, 't021-freeze-harness.mjs'), 'utf8')).trimEnd()}\n`;
  const page = `/* ---- the page ---- */\n${readFileSync(join(HERE, 't021-freeze-page-script.mjs'), 'utf8').trimEnd()}\n`;
  const constants = `/* ---- what the build baked in ---- */\nconst BUILD = ${JSON.stringify(build, null, 2)};\n`;
  return `${constants}\n${engine}\n${harness}\n${page}`;
}

/** The whole page as a string. */
export function buildPage() {
  const engineText = FREEZE_MODULES
    .map((name) => inlineModule(name, readFileSync(join(ROOT, 'src', name), 'utf8')))
    .join('\n');
  const build = {
    commit: git('rev-parse', '--short=12', 'HEAD'),
    commitFull: git('rev-parse', 'HEAD'),
    branch: git('rev-parse', '--abbrev-ref', 'HEAD'),
    engineSha: sha256(engineText),
    scriptSha: sha256(readFileSync(join(HERE, 't021-freeze-page-script.mjs'), 'utf8')),
    harnessSha: sha256(readFileSync(join(HERE, 't021-freeze-harness.mjs'), 'utf8')),
    builtAt: new Date().toISOString(),
    shapes: shapes(),
    modules: [...FREEZE_MODULES],
  };
  const script = pageScript(build);

  const page = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<title>T-021: قياس تجميد الواجهة - ${build.commit}</title>
<style>
  html, body { margin: 0; padding: 0; overflow: hidden; background: ${BACKGROUND}; color: #e8e8e8;
    font: 13px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  #map { position: fixed; inset: 0; transform-origin: 0 0; touch-action: none; }
  #map svg { display: block; }
  #panel { position: fixed; inset-inline: 0; bottom: 0; max-height: 78vh; overflow: auto;
    background: rgba(8, 10, 14, 0.94); border-top: 1px solid #2a2f3a; padding: 10px 12px 18px;
    touch-action: auto; }
  h1 { font-size: 14px; margin: 0 0 4px; font-weight: 600; }
  .note { color: #9aa3b2; margin: 6px 0; font-size: 12px; }
  #status { color: #ffd479; font-size: 12px; min-height: 18px; margin: 4px 0 8px; }
  .row { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0; }
  button { font: inherit; font-size: 12px; padding: 7px 10px; border-radius: 8px; border: 1px solid #3a4150;
    background: #1b2130; color: #e8e8e8; }
  button:active { background: #2b3448; }
  #out { overflow-x: auto; }
  table { border-collapse: collapse; width: 100%; font-size: 11px; margin: 6px 0 10px; }
  th, td { border: 1px solid #2a2f3a; padding: 3px 5px; text-align: center; white-space: nowrap; }
  th { background: #141a26; font-weight: 600; color: #c9d2e0; }
  td.worst { color: #ff8f6b; font-weight: 700; }
  textarea { width: 100%; height: 150px; background: #0d1119; color: #cfd6e2; border: 1px solid #2a2f3a;
    border-radius: 8px; font: 11px/1.45 ui-monospace, Menlo, Consolas, monospace; direction: ltr; }
</style>
</head>
<body>
<div id="map"></div>
<div id="panel">
  <h1>T-021: قياس تجميد الواجهة</h1>
  <p class="note">كوميت المحرك ${build.commit} - بصمة الكود في الصفحة ${build.engineSha.slice(0, 16)} - بدون Worker، تشغيل مباشر على الخيط الرئيسي.</p>
  <div id="status">جاهز.</div>
  <div class="row">
    <button data-case="432-one">432 / أمة</button>
    <button data-case="432-two">432 / أمتين</button>
    <button data-case="4000-one">4,000 / أمة</button>
    <button data-case="4000-two">4,000 / أمتين</button>
    <button data-run="all">الأربعة</button>
  </div>
  <div class="row">
    <button data-live="432-two">تفاعل 432 (15 ثانية)</button>
    <button data-live="4000-two">تفاعل 4,000 (15 ثانية)</button>
  </div>
  <div class="row">
    <button data-act="report">التقرير + حفظ</button>
    <button data-act="copy">انسخ التقرير</button>
  </div>
  <div id="out"></div>
  <textarea id="report" readonly placeholder="التقرير يظهر هنا بعد ما تدوس التقرير."></textarea>
</div>
<script type="module">
${script}</script>
</body>
</html>
`;
  return { page, build };
}

/**
 * The inlined engine is the engine: the same state, the same call, the same orders.
 *
 * The page carries a *copy* of `src/`, and a copy is a claim. This runs the page's own engine text in a context with no
 * DOM, prepares the 432-cell two-nation state through the page's own harness, and compares the orders the copy's
 * `decide` produces with the orders the real `src/core/ai.mjs` produces from the same preparation. Identical JSON is
 * what lets the page's numbers be quoted as this commit's numbers instead of as a lookalike's.
 */
function assertInlinedEngine(engineText) {
  const harness = inlineModule('t021-freeze-harness.mjs', readFileSync(join(HERE, 't021-freeze-harness.mjs'), 'utf8'));
  const context = vm.createContext({
    console,
    performance: globalThis.performance,
    structuredClone: globalThis.structuredClone,
  });
  const grabbed = vm.runInContext(
    `${engineText}\n${harness}\n;({ decide, createState, step, prepState, CASES })`,
    context,
  );
  const config = CASES[1];
  const fromPage = grabbed.prepState(grabbed.createState, config);
  const ordersPage = JSON.stringify(grabbed.decide(fromPage.state, 'p1', 7, []));
  const fromSource = prepState(createState, config);
  const ordersSource = JSON.stringify(decide(fromSource.state, 'p1', 7, []));
  if (ordersPage !== ordersSource) {
    throw new Error(`the inlined engine decided differently from src/: page ${ordersPage.slice(0, 120)} source ${ordersSource.slice(0, 120)}`);
  }
  const steppedPage = JSON.stringify(grabbed.step({ state: fromPage.state, commands: JSON.parse(ordersPage) }).outcomes);
  const steppedSource = JSON.stringify(step({ state: fromSource.state, commands: JSON.parse(ordersSource) }).outcomes);
  if (steppedPage !== steppedSource) throw new Error('the inlined engine stepped differently from src/');
  return JSON.parse(ordersPage).length;
}

/** The assertions: a page that breaks one of the owner's conditions does not get written. */
function assertPage(page) {
  const script = page.slice(page.indexOf('<script type="module">'));
  if (/(^|\n)[ \t]*import\b/.test(script)) throw new Error('the page script carries an import');
  if (/(^|\n)[ \t]*export\b/.test(script)) throw new Error('the page script carries an export');
  if (/\bfetch\s*\(/.test(page)) throw new Error('the page would fetch something at runtime');
  // The owner's condition is the direct cost on the main thread, so a second thread anywhere in the page is a failure.
  // The word itself is allowed: the panel tells him the page does not use one.
  if (/new\s+Worker|importScripts|SharedArrayBuffer|OffscreenCanvas|postMessage\s*\(/.test(page)) {
    throw new Error('the page would move work off the main thread');
  }
  if (/\ssrc\s*=/.test(page)) throw new Error('the page loads a resource by src');
  if (/\shref\s*=/.test(page)) throw new Error('the page loads a resource by href');
  if (!page.includes('<script type="module">')) throw new Error('the page has no inline module script');
  // A module script that does not parse is a blank page on the phone, so it is parsed here with the same engine.
  new vm.Script(script.replace('<script type="module">', '').replace(/<\/script>\s*<\/body>\s*<\/html>\s*$/, ''));
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const nodeRun = process.argv.includes('--node');
  if (nodeRun) {
    const wanted = process.argv.includes('--all') ? CASES : CASES.filter((entry) => entry.id.startsWith('432'));
    const rows = [];
    for (const config of wanted) {
      const row = await runCase({
        config,
        engine: { createState, decide, step },
        frame: () => Promise.resolve(),
        now: () => Number(process.hrtime.bigint()) / 1e6,
        draw: (state) => drawState({ state, viewport: { width: 393, height: 852 } }),
        cycles: 3,
      });
      rows.push({
        id: row.id,
        shape: row.shape,
        decision: row.decision,
        draw: row.draw.ai,
        apply: row.apply,
        commands: row.commands,
        gap: row.gap.ai,
      });
    }
    process.stdout.write(`${JSON.stringify(rows, null, 2)}\n`);
  } else {
    const { page, build } = buildPage();
    assertPage(page);
    const commandCount = assertInlinedEngine(engineSource());
    const target = join(HERE, 't021-freeze-page.html');
    writeFileSync(target, page, 'utf8');
    process.stdout.write(`wrote ${target} (${Buffer.byteLength(page, 'utf8')} bytes)\n`);
    process.stdout.write(`commit ${build.commit} engine ${build.engineSha.slice(0, 16)} modules ${build.modules.length}\n`);
    process.stdout.write(`shapes ${JSON.stringify(build.shapes)}\n`);
    process.stdout.write(`inlined engine matched src/: ${commandCount} orders identical on the 432-cell two-nation state\n`);
  }
}
