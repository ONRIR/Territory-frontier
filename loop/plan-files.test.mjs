/**
 * A-124: a plan declares the files it will write, and the plan submit refuses one that names a path its author could not
 * commit.
 *
 * The two incidents this guards: T-027's acceptance file could not be counted, so its APPROVE was refused after the
 * reviewer had verified everything; T-028's plan named its A1 golden at `tests/fixtures/decide-golden-t028.json`, outside
 * the Architect write scope, so the code round would have arrived with its central artifact unable to land. Both were
 * paths nobody checked until the stage that could not fix them.
 *
 * The scope here is read from `loop/config.json`, not copied into the test, so a scope change is tested rather than
 * silently disagreed with.
 *
 * Run: `node --test loop/plan-files.test.mjs`. `turn` runs it with the turn-order and state-commit tests.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { planFileList, planScopeRefusal } from './lib/plan-files.mjs';
import { ACCEPTANCE_FILE } from './lib/acceptance-guard.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CFG = JSON.parse(fs.readFileSync(path.join(HERE, 'config.json'), 'utf8'));

const refusal = (planText, role = 'architect') => planScopeRefusal({
  role,
  planText,
  planFile: `loop/tasks/T-999-probe/plan.md`,
  include: CFG.roles[role].include,
  exclude: CFG.roles[role].exclude,
  protectedPaths: CFG.protectedPaths,
  acceptance: ACCEPTANCE_FILE,
});

test('A-124: the file list is read from the Files section, and only paths count', () => {
  const plan = [
    '# The plan', '', '## 2. The change', '', 'Some prose naming `loop/main` and `A-123`.', '',
    '## Files', '',
    '- `src/core/ai.mjs`', '- `tests/unit/expansion-scan-identity.test.mjs`',
    'Prose in the section is not a path.', '', '## 3. The tests', '', '- `tests/adversarial/x.test.mjs`', '',
  ].join('\n');
  assert.deepEqual(planFileList(plan), ['src/core/ai.mjs', 'tests/unit/expansion-scan-identity.test.mjs']);
});

test('A-124: a plan with no Files section declares nothing', () => {
  assert.equal(planFileList('# The plan\n\n## 2. The change\n'), null);
  assert.match(refusal('# The plan\n\n## 2. The change\n'), /does not declare the files its round will write/);
});

test('A-124: an empty Files section is refused', () => {
  assert.match(refusal('## Files\n\nNothing yet.\n'), /names no path/);
});

test('A-124: T-028\'s incident - a fixture outside the write scope is refused, and the refusal names it', () => {
  const plan = '## Files\n\n- `src/core/ai.mjs`\n- `tests/fixtures/decide-golden-t028.json`\n';
  const out = refusal(plan);
  assert.ok(out, 'the plan must be refused');
  assert.match(out, /tests\/fixtures\/decide-golden-t028\.json   \(outside the architect write scope\)/);
  assert.match(out, /Allowed: /);
});

test('A-124: the two paths the reviewer offered are both accepted', () => {
  assert.equal(refusal('## Files\n\n- `tests/unit/fixtures/decide-golden-t028.json`\n'), null);
  assert.equal(refusal('## Files\n\n- `loop/tasks/T-028-the-expansion-scan-stops-repeating/evidence/decide-golden-t028.json`\n'), null);
});

test('A-124: a protected path is refused for the architect', () => {
  const out = refusal('## Files\n\n- `docs/protocol/implementation.md`\n');
  assert.match(out, /protected path/);
});

test('A-124: the reviewer\'s scope is its own, not the architect\'s', () => {
  assert.equal(refusal('## Files\n\n- `tests/adversarial/t028-tie-order.test.mjs`\n', 'reviewer'), null);
  assert.match(refusal('## Files\n\n- `src/core/ai.mjs`\n', 'reviewer'), /excluded for reviewer/);
});
