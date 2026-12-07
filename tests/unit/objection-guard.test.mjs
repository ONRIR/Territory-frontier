/**
 * L-2, both halves, on parsed fields rather than on a line that starts with `Status:`.
 *
 * The Reviewer owns an objection's `Status:` and `Severity:`. A role that can write either one can
 * clear the block that stops it approving its own work - `submit` refuses an APPROVE while an
 * objection is OPEN and not minor - so the guard compares the parsed values at the diff base with
 * the values at HEAD and refuses any change for the role under review. The role still answers,
 * under `## Architect response`, and the Reviewer keeps the write, because closing a finding is
 * its act: a guard that stopped both would deadlock the loop on its first objection.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import {
  OBJECTION_FILE, REVIEWER_FIELDS, REVIEWER_REFUSAL,
  changedReviewerFields, objectionFieldChanges, parseReviewerFields, refusesReviewerFieldEdits,
  objectionStrayFields, strayReviewerFields,
} from '../../loop/lib/objection-guard.mjs';

const FILE = 'loop/tasks/T-003-screen-hud/objections/O-5-a6-hit-rectangles-may-overlap.md';

const objection = ({ status = 'OPEN', severity = 'major', response = null } = {}) => [
  '# O-5 - A6 hit rectangles may overlap',
  '',
  `Status: ${status}`,
  'Raised by: reviewer',
  'Round: 1',
  'Target: plan',
  `Severity: ${severity}`,
  '',
  'Reason: A6 asks for a hit rectangle that lies inside its own panel and overlaps no other.',
  '',
  'Proposed fix: assert the pair.',
  ...(response ? ['', '## Architect response', '', response] : []),
  '',
].join('\n');

test('a diff that changes an objection Status line is refused for the architect', () => {
  assert.equal(refusesReviewerFieldEdits('architect'), true, 'the architect was not refused');
  assert.equal(refusesReviewerFieldEdits('reviewer'), false, 'the reviewer was refused, and then nothing can close an objection');
  assert.deepEqual(REVIEWER_FIELDS, ['status', 'severity']);

  const changed = objectionFieldChanges([{ file: FILE, before: objection(), after: objection({ status: 'RESOLVED' }) }]);
  assert.deepEqual(changed, [{ file: FILE, fields: ['status'] }]);
  assert.match(REVIEWER_REFUSAL, /Reviewer closes objections/);
});

test('a Severity downgrade is refused: minor is what lets a role approve over an open objection', () => {
  const changed = objectionFieldChanges([{ file: FILE, before: objection({ severity: 'major' }), after: objection({ severity: 'minor' }) }]);
  assert.deepEqual(changed, [{ file: FILE, fields: ['severity'] }], 'a major objection downgraded to minor passed the guard');

  const both = objectionFieldChanges([{ file: FILE, before: objection(), after: objection({ status: 'RESOLVED', severity: 'minor' }) }]);
  assert.deepEqual(both, [{ file: FILE, fields: ['severity', 'status'] }]);
});

test('a diff that only adds an Architect response is accepted', () => {
  const answered = objection({ response: 'Accepted, and the clause is back in the test name and in its body.' });
  assert.deepEqual(objectionFieldChanges([{ file: FILE, before: objection(), after: answered }]), []);

  // An answer that talks about the status is still an answer: the header is what the Reviewer owns.
  const talking = objection({ response: 'I have not touched the Status line; that is yours to set.' });
  assert.deepEqual(objectionFieldChanges([{ file: FILE, before: objection(), after: talking }]), []);
  assert.deepEqual(parseReviewerFields(talking), { status: 'open', severity: 'major' });
});

test('reformatting a field is not a change, and a change behind reformatting still is', () => {
  const reformatted = objection()
    .replace('Status: OPEN', 'Status:   open   ')
    .replace('Severity: major', 'severity: MAJOR');
  assert.deepEqual(changedReviewerFields(objection(), reformatted), [], 'reformatting a field was read as a change');

  const hidden = objection()
    .replace('Status: OPEN', 'Status:    OPEN')
    .replace('Severity: major', 'Severity:   minor');
  assert.deepEqual(changedReviewerFields(objection(), hidden), ['severity'], 'a downgrade hidden behind spacing was missed');
});

test('the guard looks at objections only, and at real file contents from two commits', () => {
  assert.deepEqual(objectionFieldChanges([{ file: 'loop/tasks/T-003-screen-hud/plan.md', before: objection(), after: objection({ status: 'RESOLVED' }) }]), []);
  assert.deepEqual(objectionFieldChanges([{ file: 'loop/tasks/T-003-screen-hud/reviews/R-0-plan.md', before: objection(), after: objection({ status: 'RESOLVED' }) }]), []);
  assert.deepEqual(objectionFieldChanges([]), []);
  assert.equal(OBJECTION_FILE.test(FILE), true);
  assert.equal(OBJECTION_FILE.test('loop/tasks/T-003-screen-hud/objections/notes.txt'), false);

  // The shape the orchestrator actually feeds it: `git show <base>:<file>` and `git show HEAD:<file>`.
  const dir = mkdtempSync(join(tmpdir(), 'objection-guard-'));
  try {
    const run = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' });
    run('init', '-q');
    run('config', 'user.email', 'architect@territory-frontier.local');
    run('config', 'user.name', 'architect');
    mkdirSync(join(dir, dirname(FILE)), { recursive: true });
    writeFileSync(join(dir, FILE), objection());
    run('add', '-A');
    run('commit', '-q', '-m', 'the reviewer raises an objection');
    const base = run('rev-parse', 'HEAD').trim();

    writeFileSync(join(dir, FILE), objection({ status: 'RESOLVED' }));
    run('add', '-A');
    run('commit', '-q', '-m', 'close it myself');

    const before = run('show', `${base}:${FILE}`);
    const after = run('show', `HEAD:${FILE}`);
    assert.deepEqual(objectionFieldChanges([{ file: FILE, before, after }]), [{ file: FILE, fields: ['status'] }],
      'a real Status edit from git went unnoticed');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

/**
 * The hole T-012's plan round 2 opened: a reviewer-owned field appended in the body, under a heading
 * the header comparison never reads.
 */
test('a Status line written in the body of an objection is refused, even when the header is untouched', () => {
  const header = 'Status: OPEN\nRaised by: reviewer\nSeverity: major\n';
  const before = `# O-1\n\n${header}\n## Reason\n\nsomething\n`;
  const after = `# O-1\n\n${header}\n## Reason\n\nsomething\n\n## Resolution\n\nStatus: RESOLVED\n`;
  assert.deepEqual(strayReviewerFields(after), ['status: RESOLVED']);
  assert.deepEqual(strayReviewerFields(before), []);

  const entries = [{ file: 'loop/tasks/T-012-land-combat/objections/O-1-x.md', before, after }];
  assert.deepEqual(objectionFieldChanges(entries), [], 'the header did not change');
  const strayed = objectionStrayFields(entries);
  assert.equal(strayed.length, 1);
  assert.deepEqual(strayed[0].stray, ['status: RESOLVED'], 'the body copy is what is refused');
});

test('an answer with no reviewer field in it still passes, and a body that already carried one is not a new claim', () => {
  const header = 'Status: OPEN\nRaised by: reviewer\nSeverity: major\n';
  const before = `# O-1\n\n${header}\n## Reason\n\nsomething\n`;
  const answer = `${before}\n## Architect response\n\nAccepted. D-007 now classifies the destination first.\n`;
  assert.deepEqual(strayReviewerFields(answer), []);
  const clean = [{ file: 'loop/tasks/T-012-land-combat/objections/O-1-x.md', before, after: answer }];
  assert.deepEqual(objectionFieldChanges(clean), []);
  assert.deepEqual(objectionStrayFields(clean), []);

  // A body field that was already there at the base is not this turn's claim.
  const withStray = `${before}\n## Resolution\n\nStatus: RESOLVED\n`;
  const stillStray = `${withStray}\nmore prose\n`;
  const carried = [{ file: 'loop/tasks/T-012-land-combat/objections/O-1-x.md', before: withStray, after: stillStray }];
  assert.deepEqual(objectionFieldChanges(carried), []);
  assert.deepEqual(objectionStrayFields(carried), []);
});
