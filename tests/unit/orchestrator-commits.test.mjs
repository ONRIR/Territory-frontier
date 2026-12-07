/**
 * The operator's rule of 2026-12-07 15:02: an `orchestrator:` commit never carries `src/` or `tests/`.
 *
 * It exists because of `506fa7b` (A-014): the A4 repair went to main in an orchestrator commit carrying
 * `src/core/match.mjs` and its unit test, because T-014's plan round held the architect's turn and the operator
 * had ordered the fix. The repair was right and the order was his; the mechanism is still a hole a role can
 * drive anything through, because "the operator ordered it" is a judgement a role can make about its own work.
 *
 * The rule: an orchestrator commit may carry loop files, records, state, `agents/**` and authorised acceptance
 * wording. It may not carry `src/**` or `tests/**` - unless an approvals entry names those exact paths, in which
 * case the operator authorised it and the reviewer verifies that commit's content in its next turn.
 *
 * The audit runs over the real repository's history and fails the gate, which is how a rule that protects the
 * gate arrives through the gate: the gate is the thing that refuses. Commits before the rule was recorded are
 * history, not violations - the rule is in force from the commit that recorded it, and this file says which.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** The commit that recorded the rule. Everything at or after it is audited; everything before it is history. */
const RULE_IN_FORCE = 'f23b38e';

const CODE = /^(src|tests)\//;

/** The paths in a commit's diff that the rule is about. */
export function codePathsOf(files) {
  return (files || []).filter((file) => CODE.test(file));
}

/**
 * The commits that break the rule.
 *
 * @param {{commits: {sha: string, subject: string, files: string[]}[], approvals: {id: string, paths?: string[]}[]}} input
 * @returns {{sha: string, subject: string, unnamed: string[]}[]} one entry per offending commit, naming the paths
 *   no approvals entry covers
 */
export function orchestratorCommitViolations({ commits, approvals }) {
  const named = new Set((approvals || []).flatMap((entry) => entry.paths || []));
  const violations = [];
  for (const commit of commits || []) {
    if (!/^orchestrator:/.test(commit.subject || '')) continue;
    const code = codePathsOf(commit.files);
    if (code.length === 0) continue;
    const unnamed = code.filter((file) => !named.has(file));
    if (unnamed.length > 0) violations.push({ sha: commit.sha, subject: commit.subject, unnamed });
  }
  return violations;
}

const git = (args) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });

/** Every commit from RULE_IN_FORCE to HEAD, with the paths each one changed. */
function commitsSinceRule() {
  return commitsSince(RULE_IN_FORCE);
}

/** Every commit from `from` (exclusive) to HEAD, with the paths each one changed. */
function commitsSince(from) {
  const range = `${from}..HEAD`;
  const lines = git(['log', '--format=%H%x09%s', range]).split('\n').filter(Boolean);
  return lines.map((line) => {
    const [sha, ...rest] = line.split('\t');
    const files = git(['show', '--name-only', '--format=', sha]).split('\n').map((f) => f.trim()).filter(Boolean);
    return { sha, subject: rest.join('\t'), files };
  });
}

const approvals = () => JSON.parse(fs.readFileSync(path.join(REPO, 'loop/state/approvals.json'), 'utf8')).approvals;

test('the rule decides: a loop-only orchestrator commit passes, a src or tests commit needs its paths named', () => {
  const loopOnly = { sha: 'a'.repeat(40), subject: 'orchestrator: the board moves', files: ['loop/state/board.json', 'agents/muse/status.md'] };
  const source = { sha: 'b'.repeat(40), subject: 'orchestrator: a repair', files: ['src/core/match.mjs', 'loop/state/board.json'] };
  const unit = { sha: 'c'.repeat(40), subject: 'orchestrator: a repair', files: ['tests/unit/thing.test.mjs'] };
  const roleCommit = { sha: 'd'.repeat(40), subject: 'T-014: the screen', files: ['src/ui/screen.mjs'] };

  assert.deepEqual(orchestratorCommitViolations({ commits: [loopOnly, roleCommit], approvals: [] }), [],
    'a loop-only orchestrator commit and a role commit are not the rule\'s business');

  const bare = orchestratorCommitViolations({ commits: [source, unit], approvals: [] });
  assert.equal(bare.length, 2, 'both offending commits are reported');
  assert.deepEqual(bare[0].unnamed, ['src/core/match.mjs'], 'the source path no entry covers is named');
  assert.deepEqual(bare[1].unnamed, ['tests/unit/thing.test.mjs'], 'the test path no entry covers is named');

  const covered = orchestratorCommitViolations({
    commits: [source, unit],
    approvals: [{ id: 'A-014', paths: ['src/core/match.mjs', 'tests/unit/thing.test.mjs'] }],
  });
  assert.deepEqual(covered, [], 'an entry that names both paths clears both commits');

  const partial = orchestratorCommitViolations({
    commits: [{ ...source, files: ['src/core/match.mjs', 'src/core/ai.mjs'] }],
    approvals: [{ id: 'A-014', paths: ['src/core/match.mjs'] }],
  });
  assert.equal(partial.length, 1, 'naming one path does not clear another');
  assert.deepEqual(partial[0].unnamed, ['src/core/ai.mjs']);

  // A subject that is not an orchestrator commit is out of scope however much code it carries.
  assert.deepEqual(orchestratorCommitViolations({ commits: [{ ...source, subject: 'orchestrator-ish: x' }], approvals: [] }), []);
});

test('no orchestrator: commit since the rule was recorded carries src/ or tests/ without an entry naming it', () => {
  const commits = commitsSinceRule();
  assert.ok(commits.some((c) => /^orchestrator:/.test(c.subject)),
    'the audit saw no orchestrator: commit at all, so a pass here would be green by absence');
  const violations = orchestratorCommitViolations({ commits, approvals: approvals() });
  assert.deepEqual(violations.map((v) => `${v.sha} ${v.subject} -> ${v.unnamed.join(', ')}`), [],
    'an orchestrator: commit carried code past the gate without an approvals entry naming it');
});

/**
 * The audit is not green by absence: the same check, run from before the rule existed and with A-014's
 * authorisation taken away, finds `506fa7b` and names the two paths it carried. That is the case the rule was
 * written for, so the audit has to see it.
 */
test('the audit sees 506fa7b when A-014 is taken away, which is the case the rule exists for', () => {
  const commits = commitsSince('506fa7b~1');
  const withoutA014 = approvals().filter((entry) => entry.id !== 'A-014');
  const violations = orchestratorCommitViolations({ commits, approvals: withoutA014 });
  const hit = violations.find((v) => v.sha.startsWith('506fa7b'));
  assert.ok(hit, 'the audit did not report 506fa7b as a violation without its entry');
  assert.deepEqual(hit.unnamed.sort(), ['src/core/match.mjs', 'tests/unit/match-ai-versus-ai.test.mjs']);
  assert.equal(violations.length, 1, 'the commit that recorded the rule and the records-only commits are not violations');
});
