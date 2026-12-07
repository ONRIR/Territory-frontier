/**
 * The two halves of L-2: a role that does the work cannot close the finding against it, and it can
 * still answer it.
 *
 * The guard is a pure function over diffs, and `submit` calls it for the Architect only. These
 * tests pin both halves and the role boundary, so the refusal cannot quietly become a rule that
 * stops the Reviewer from ever closing an objection - which would deadlock the loop on its first
 * finding.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  OBJECTION_FILE, STATUS_REFUSAL, changesStatusLine, refusesStatusEdits, statusEdits,
} from '../../loop/lib/objection-guard.mjs';

const OBJECTION = 'loop/tasks/T-003-screen-hud/objections/O-5-a6-hit-rectangles-may-overlap.md';

const diffOf = (file, lines) => [`--- a/${file}`, `+++ b/${file}`, '@@ -1,7 +1,9 @@', ...lines].join('\n');

const STATUS_EDIT = diffOf(OBJECTION, [
  ' # O-5 - A6 hit rectangles may overlap',
  ' ',
  '-Status: OPEN',
  '+Status: RESOLVED',
  ' ',
  ' Reason: A6 asks for a hit rectangle that lies inside its own panel.',
]);

const RESPONSE_ONLY = diffOf(OBJECTION, [
  ' Reason: A6 asks for a hit rectangle that lies inside its own panel.',
  ' ',
  '+## Architect response',
  '+',
  '+Accepted, and the clause is back in the test name and in its body.',
]);

test('a diff that changes an objection Status line is refused for the architect', () => {
  assert.equal(refusesStatusEdits('architect'), true, 'the architect was not refused');
  assert.equal(refusesStatusEdits('reviewer'), false, 'the reviewer was refused, and then nothing can close an objection');
  assert.deepEqual(statusEdits([{ file: OBJECTION, diff: STATUS_EDIT }]), [OBJECTION]);
  assert.match(STATUS_REFUSAL, /Reviewer closes objections, not the author/);
});

test('a diff that only adds an Architect response is accepted', () => {
  assert.equal(changesStatusLine(RESPONSE_ONLY), false, 'answering an objection looked like a Status edit');
  assert.deepEqual(statusEdits([{ file: OBJECTION, diff: RESPONSE_ONLY }]), []);
});

test('the guard looks at objections only, and at lines that begin with Status', () => {
  assert.deepEqual(statusEdits([{ file: 'loop/tasks/T-003-screen-hud/plan.md', diff: STATUS_EDIT }]), []);
  assert.deepEqual(statusEdits([{ file: 'loop/tasks/T-003-screen-hud/reviews/R-0-plan.md', diff: STATUS_EDIT }]), []);
  assert.deepEqual(statusEdits([]), []);
  assert.equal(changesStatusLine(' Status: OPEN\n+  Status: RESOLVED'), false, 'an indented Status line was treated as the objection\'s own');
  assert.equal(changesStatusLine('-Status: OPEN'), true, 'deleting the Status line is an edit too');
  assert.equal(OBJECTION_FILE.test(OBJECTION), true);
  assert.equal(OBJECTION_FILE.test('loop/tasks/T-003-screen-hud/objections/notes.txt'), false);
});

test('real git diff output, both ways: a Status edit is caught, an answer is not', () => {
  // The pure-string tests above assume a shape. This one takes the shape from git itself, in a
  // throwaway repo, so the guard is checked against what `git diff base...HEAD -- <file>` really
  // prints rather than against a fixture that might drift from it.
  const dir = mkdtempSync(join(tmpdir(), 'objection-guard-'));
  const run = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' });
  const file = 'loop/tasks/T-003-screen-hud/objections/O-5-a6-hit-rectangles-may-overlap.md';
  run('init', '-q');
  run('config', 'user.email', 'architect@territory-frontier.local');
  run('config', 'user.name', 'architect');
  mkdirSync(join(dir, dirname(file)), { recursive: true });
  writeFileSync(join(dir, file), '# O-5 - A6 hit rectangles may overlap\n\nStatus: OPEN\n\nReason: A6 asks for a hit rectangle that lies inside its own panel.\n');
  run('add', '-A');
  run('commit', '-q', '-m', 'open objection');
  const base = run('rev-parse', 'HEAD').trim();

  writeFileSync(join(dir, file), '# O-5 - A6 hit rectangles may overlap\n\nStatus: RESOLVED\n\nReason: A6 asks for a hit rectangle that lies inside its own panel.\n');
  run('add', '-A');
  run('commit', '-q', '-m', 'close it myself');
  const closing = run('diff', `${base}...HEAD`, '--', file);
  assert.deepEqual(statusEdits([{ file, diff: closing }]), [file], 'a real Status edit from git went unnoticed');

  writeFileSync(join(dir, file), '# O-5 - A6 hit rectangles may overlap\n\nStatus: OPEN\n\nReason: A6 asks for a hit rectangle that lies inside its own panel.\n\n## Architect response\n\nAccepted, and the clause is back in the test name and in its body.\n');
  run('add', '-A');
  run('commit', '-q', '-m', 'answer it');
  const answering = run('diff', `${base}...HEAD`, '--', file);
  assert.match(answering, /Architect response/, 'the fixture did not contain an answer at all');
  assert.deepEqual(statusEdits([{ file, diff: answering }]), [], 'answering an objection was read as closing it');
  rmSync(dir, { recursive: true, force: true });
});
