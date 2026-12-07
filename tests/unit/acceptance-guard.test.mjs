/**
 * O-2, both halves: acceptance.md is protected, and the Reviewer's tick is the one change a role
 * may make to it.
 *
 * `submit` refused `task.md` outright and let `acceptance.md` through, because the file was on the
 * artifact allowlist and not on the protected list - which is how T-006's criterion A2 could be
 * rewritten in place. A plain glob would now break the Reviewer's ticks, so the guard compares the
 * criteria themselves: the text of every `- [ ]` line, in order, at the diff base and at HEAD. A
 * box that flips changes no text and passes; a reword, an addition, a removal or a reordering is
 * refused for both roles. A wording change is an `orchestrator:` commit, which sits inside the
 * diff base and so never reaches this check at all - which is the third thing these tests prove.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import {
  ACCEPTANCE_FILE, ACCEPTANCE_REFUSAL, acceptanceChanges, acceptanceFileChanges, criterionChanges,
  describeAcceptanceChanges, normaliseBoxes, parseCriteria, refusesCriterionEdits,
} from '../../loop/lib/acceptance-guard.mjs';

const FILE = 'loop/tasks/T-006-label-overlap/acceptance.md';
const A1 = '**A1** The overlap guard compares boxes in one coordinate space.';
const A2 = '**A2** No other T-004 criterion moves.';

const acceptance = ({ a1 = false, a2 = false, a1Text = A1, a2Text = A2, extra = null } = {}) => [
  '# T-006 acceptance criteria',
  '',
  'Fixed by the requester. The Architect may not edit this file.',
  '',
  '## The guard compares one coordinate space',
  '',
  `- [${a1 ? 'x' : ' '}] ${a1Text}`,
  '',
  '## Nothing else moves',
  '',
  `- [${a2 ? 'x' : ' '}] ${a2Text}`,
  ...(extra ? ['', `- [ ] ${extra}`] : []),
  '',
].join('\n');

test('a box going from empty to ticked passes, for either role', () => {
  assert.equal(refusesCriterionEdits('architect'), true);
  assert.equal(refusesCriterionEdits('reviewer'), true);
  assert.equal(refusesCriterionEdits('operator'), false, 'the operator is not a role and is not refused');

  assert.deepEqual(parseCriteria(acceptance()), [A1, A2], 'the parser did not read the criteria in order');
  assert.deepEqual(criterionChanges(acceptance(), acceptance({ a1: true })), [], 'a tick was read as a change');
  assert.deepEqual(criterionChanges(acceptance({ a1: true }), acceptance({ a1: true, a2: true })), []);
  assert.deepEqual(acceptanceFileChanges([{ file: FILE, before: acceptance(), after: acceptance({ a1: true, a2: true }) }]), [],
    'a tick was refused');
  assert.equal(normaliseBoxes(acceptance({ a1: true })), normaliseBoxes(acceptance()), 'a tick was not flattened');
});

test('a reworded criterion is refused for both roles', () => {
  const reworded = acceptance({ a1Text: '**A1** The guard compares boxes, and a fixture exists.' });
  const changed = acceptanceFileChanges([{ file: FILE, before: acceptance(), after: reworded }]);
  assert.equal(changed.length, 1, 'a reword went unnoticed');
  assert.deepEqual(changed[0].criteria.map((c) => c.kind), ['reworded']);
  assert.equal(changed[0].summary, 'criterion 1 reworded', 'the refusal does not say which criterion moved');
  assert.match(ACCEPTANCE_REFUSAL, /requester's words/);

  // The real shape: A2 loosened, which is the change this rule exists to stop.
  const loosened = acceptance({ a2Text: '**A2** The page is byte-identical before and after the fix.' });
  assert.deepEqual(criterionChanges(acceptance(), loosened).map((c) => c.kind), ['reworded']);

  // The file is compared whole, so a reflow is not a tick either: it changes the words' layout and
  // nothing in this rule says a role may do that. The operator can, through an orchestrator: commit.
  const reflowed = acceptance({ a1Text: '**A1** The overlap guard compares boxes in one\n      coordinate space.' });
  assert.deepEqual(criterionChanges(acceptance(), reflowed), [], 'a reflow was read as a criterion change');
  assert.equal(acceptanceChanges(acceptance(), reflowed).otherText, true, 'a reflow went unnoticed');
  assert.match(describeAcceptanceChanges(acceptanceChanges(acceptance(), reflowed)), /text outside the criteria changed/);

  // A note added to the file, which is where an amendment's reason is recorded, is refused too.
  const noted = `${acceptance()}\nA note a role added about why a criterion means what it means.\n`;
  assert.equal(acceptanceChanges(acceptance(), noted).otherText, true, 'an added note went unnoticed');
});

test('an added, a removed and a reordered criterion are all refused', () => {
  const before = acceptance();
  assert.deepEqual(criterionChanges(before, acceptance({ extra: '**A3** A criterion the requester did not write.' })).map((c) => c.kind), ['added']);
  const removed = before.split('\n').filter((line) => !line.includes(A2)).join('\n');
  assert.deepEqual(criterionChanges(before, removed).map((c) => c.kind), ['removed']);
  const swapped = acceptance().split('\n');
  const first = swapped.indexOf(`- [ ] ${A1}`);
  const second = swapped.indexOf(`- [ ] ${A2}`);
  swapped[first] = `- [ ] ${A2}`;
  swapped[second] = `- [ ] ${A1}`;
  assert.equal(criterionChanges(before, swapped.join('\n')).length > 0, true, 'a reordering passed');
});

test('the guard looks at acceptance files only', () => {
  const changed = acceptance({ a1: true });
  assert.deepEqual(acceptanceFileChanges([{ file: 'loop/tasks/T-006-label-overlap/plan.md', before: acceptance(), after: changed }]), []);
  assert.deepEqual(acceptanceFileChanges([{ file: 'loop/tasks/T-006-label-overlap/task.md', before: '', after: changed }]), []);
  assert.deepEqual(acceptanceFileChanges([]), []);
  assert.equal(ACCEPTANCE_FILE.test(FILE), true);
  assert.equal(ACCEPTANCE_FILE.test('loop/tasks/T-006-label-overlap/acceptance-notes.md'), false);
});

test('a reword landed as an orchestrator commit is not in a role\'s diff at all', () => {
  const dir = mkdtempSync(join(tmpdir(), 'acceptance-guard-'));
  try {
    const run = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' });
    run('init', '-q');
    run('config', 'user.email', 'foundation@territory-frontier.local');
    run('config', 'user.name', 'Territory Frontier Foundation');
    mkdirSync(join(dir, dirname(FILE)), { recursive: true });

    const commit = (text, message) => {
      writeFileSync(join(dir, FILE), text);
      run('add', '-A');
      run('commit', '-q', '-m', message);
      return run('rev-parse', 'HEAD').trim();
    };

    const registered = commit(acceptance(), 'tasks: register the task');
    const amended = commit(acceptance({ a2Text: '**A2** The page is byte-identical.' }),
      'orchestrator: the operator amends A2');
    const ticked = commit(acceptance({ a2: true, a2Text: '**A2** The page is byte-identical.' }),
      'loop: the reviewer ticks A2');

    // What submit sees: the diff base is the orchestrator's commit, so only the tick is in it.
    const files = run('diff', '--name-status', `${amended}...${ticked}`).trim().split('\n');
    assert.deepEqual(files, [`M\t${FILE}`], 'the tick was not the only change in the diff');
    const before = run('show', `${amended}:${FILE}`);
    const after = run('show', `${ticked}:${FILE}`);
    assert.deepEqual(acceptanceFileChanges([{ file: FILE, before, after }]), [],
      'a tick after an operator amendment was refused');

    // And the amendment itself, had a role made it, is exactly what the guard catches.
    const original = run('show', `${registered}:${FILE}`);
    const reworded = run('show', `${amended}:${FILE}`);
    assert.deepEqual(acceptanceFileChanges([{ file: FILE, before: original, after: reworded }]).map((c) => c.summary),
      ['criterion 2 reworded'], 'an operator-shaped reword would have passed had a role made it');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
