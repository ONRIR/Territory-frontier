/**
 * T-022's counts, taken from the tree rather than remembered.
 *
 * Run from the repository root:
 *   node agents/muse/evidence/t022-layers.mjs
 *
 * The plan places three layers against the engine and states what each costs in the currency T-021 used: source modules,
 * test files, and existing criteria re-baselined. This script is that claim's own check. It prints the tree counts, the
 * modules each layer extends or adds, how many test files import any of them, and it verifies that every criterion the
 * plan says would be re-baselined exists in the task's acceptance.md - exiting non-zero if one does not.
 */

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const sh = (cmd) => execFileSync('sh', ['-c', cmd], { encoding: 'utf8' }).trim();
const count = (cmd) => (sh(cmd) ? sh(cmd).split('\n').filter(Boolean).length : 0);

/** Every layer, the modules it extends, the modules it adds, and the tests that import the extended set. */
const LAYERS = [
  {
    name: 'air',
    extends: ['army.mjs', 'combat.mjs', 'supply.mjs', 'commands.mjs', 'ai.mjs', 'snapshot.mjs', 'screen.mjs'],
    adds: ['air.mjs'],
    pattern: 'army|combat|supply|commands|ai|snapshot|screen',
  },
  {
    name: 'naval',
    extends: ['army.mjs', 'map.mjs', 'supply.mjs', 'combat.mjs', 'expansion.mjs', 'simulation.mjs', 'ai.mjs', 'snapshot.mjs', 'screen.mjs'],
    adds: ['naval.mjs'],
    pattern: 'army|map|supply|combat|expansion|simulation|ai|snapshot|screen',
  },
  {
    name: 'occupation',
    extends: ['ownership.mjs', 'economy.mjs', 'attrition.mjs', 'buildings.mjs', 'simulation.mjs', 'ai.mjs', 'snapshot.mjs', 'screen.mjs'],
    adds: ['occupation.mjs'],
    pattern: 'ownership|economy|attrition|buildings|simulation|ai|snapshot|screen',
  },
];

/** task id, criterion letter, the layer that moves it, and why. */
const REBASELINED = [
  ['T-012-land-combat', 'A1', 'air', 'the eight land types and their attributes: air types make the set ten and add attributes the record does not have'],
  ['T-012-land-combat', 'A2', 'air', 'the power formula P(B,T,S,E): interception adds a term that is not terrain, supply or experience'],
  ['T-012-land-combat', 'A3', 'air', 'the supplied, experienced smaller force that wins: air support changes the concrete case it names'],
  ['T-013-ai-nation', 'A2', 'air', 'every command the AI issues is legal: a sortie is a command type the legality set does not have'],
  ['T-017b-the-page-listens-and-plays', 'A2', 'air', 'end turn, build and expand from a press: a sortie from the page is a fourth press'],
  ['T-010-supply', 'A1', 'naval', "the supply value's range and determinism: a blockade makes supply depend on the sea"],
  ['T-010-supply', 'A2', 'naval', 'a source tile has full value and the value falls with distance: a blockaded coast loses its source'],
  ['T-010-supply', 'A3', 'naval', 'one exported entry point for a tile\'s supply: it gains the naval term, so the pinned number moves'],
  ['T-012-land-combat', 'A4', 'naval', 'a won fight changes the tile\'s owner: a landing is a fight that changes an owner from the water'],
  ['T-018-churn-and-stalemate', 'A5', 'naval', 'siege and attrition as the document describes them: a blockade is the naval form of the same rule'],
  ['T-008-economy', 'A3', 'occupation', 'the tax level takes exactly three values and moves income and stability: administration adds a second lever over the same numbers'],
  ['T-008-economy', 'A4', 'occupation', "every resource's income comes from a stated source: a client government's contribution is a new source"],
  ['T-009-buildings', 'A4', 'occupation', "every building adds upkeep and an unpaid nation has the stated outcome: a conquered region's buildings become the occupier's"],
  ['T-013-ai-nation', 'A4', 'occupation', "the AI's nation grows over a match: a nation that occupies grows differently"],
];

const CRITERION = /^- \[[ x]\] \*\*(A\d+)\.?\*\*/gm;

let failures = 0;

console.log('tree, counted now');
console.log(`  source modules            ${count("find src -name '*.mjs'")}   find src -name '*.mjs' | wc -l`);
console.log(`  lines in src/core         ${sh("wc -l src/core/*.mjs | tail -1 | awk '{print $1}'")}   wc -l src/core/*.mjs | tail -1`);
console.log(`  lines in all of src       ${sh("find src -name '*.mjs' -exec wc -l {} + | tail -1 | awk '{print $1}'")}   find src -name '*.mjs' -exec wc -l {} + | tail -1`);
console.log(`  test files                ${count("find tests -name '*.test.mjs'")}   find tests -name '*.test.mjs' | wc -l`);
console.log('');

console.log('layer        extends  adds  test files importing an extended module');
for (const layer of LAYERS) {
  const files = count(`git grep -l -E "(${layer.pattern})\\.mjs" -- tests`);
  console.log(`  ${layer.name.padEnd(11)} ${String(layer.extends.length).padStart(6)} ${String(layer.adds.length).padStart(5)}   ${files}`);
  console.log(`              extends: ${layer.extends.join(', ')}`);
  console.log(`              adds:    ${layer.adds.join(', ')}`);
}
console.log('');

const tasks = [...new Set(REBASELINED.map(([task]) => task))];
let denominator = 0;
const seen = new Set();
console.log('task                                  criteria  re-baselined');
for (const task of tasks) {
  const path = `loop/tasks/${task}/acceptance.md`;
  let text;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    console.error(`  MISSING ${path}`);
    failures += 1;
    continue;
  }
  const names = [...text.matchAll(CRITERION)].map((m) => m[1]);
  denominator += names.length;
  const hits = REBASELINED.filter(([t]) => t === task).map(([, letter]) => letter);
  for (const letter of hits) {
    if (!names.includes(letter)) {
      console.error(`  ${task}: ${letter} does not exist in ${path}`);
      failures += 1;
    }
    seen.add(`${task}#${letter}`);
  }
  console.log(`  ${task.padEnd(36)} ${String(names.length).padStart(2)}/${String(names.length).padEnd(2)}     ${hits.join(', ')}`);
}
console.log('');
console.log(`existing criteria re-baselined: ${seen.size} of ${denominator} in the ${tasks.length} files that own them`);
if (failures) {
  console.error(`${failures} problem(s): a criterion or a file the plan names does not exist.`);
  process.exit(1);
}
