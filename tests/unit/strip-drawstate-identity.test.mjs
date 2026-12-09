/**
 * T-026 A2: every state the tree draws comes out of `drawState` byte-identical to the parent commit's.
 *
 * The drawing is captured by `agents/muse/evidence/t026-drawstate-capture.mjs`, which names the test or demo that draws each
 * state, and the golden is that script's own output taken on a clean worktree of `86fc876` - T-026's stage 1, whose sources
 * are the pre-change tree's. This file runs the same script on this checkout and compares hash for hash, so there is one list
 * of states and no second copy of it here: a state added to the script has to be added to the golden in the same round, and
 * a state dropped from it fails as loudly as a state whose bytes moved.
 *
 * The capture prints the HEAD it ran on and whether its tracked files were clean, and both go into a failure's message: a
 * "before" file taken on the candidate would make this pass by construction, and that header is what rules it out.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const script = join(root, 'agents', 'muse', 'evidence', 't026-drawstate-capture.mjs');
const golden = JSON.parse(readFileSync(join(root, 'tests', 'unit', 'fixtures', 'drawstate-golden-t026.json'), 'utf8'));

/** One run of the capture, its header lines kept for the failure message and its states keyed by name. */
function capture() {
  const out = execFileSync(process.execPath, [script], {
    cwd: root, encoding: 'utf8', env: { ...process.env, ROOT: root }, maxBuffer: 16 * 1024 * 1024,
  });
  const lines = out.split('\n').filter(Boolean);
  const states = new Map();
  for (const line of lines.filter((entry) => !entry.startsWith('#'))) {
    const [name, sha256, bytes, drawnBy] = line.split('\t');
    states.set(name, { sha256, bytes: Number(bytes), drawnBy });
  }
  return { header: lines.filter((entry) => entry.startsWith('#')), states };
}

const run = capture();

test('A2: every state the tree draws is byte-identical to the parent commit\'s', () => {
  assert.ok(run.states.size > 0, 'the capture drew no state at all');
  assert.deepEqual([...run.states.keys()].sort(), Object.keys(golden.states).sort(),
    'the capture draws a different set of states than the golden was taken on, so the two are not comparable');

  const differs = [];
  for (const [name, want] of Object.entries(golden.states)) {
    const got = run.states.get(name);
    if (got.sha256 !== want.sha256 || got.bytes !== want.bytes) {
      differs.push(`${name}: golden ${want.sha256.slice(0, 12)} / ${want.bytes} bytes, now ${got.sha256.slice(0, 12)} / ${got.bytes} bytes`);
    }
  }
  assert.deepEqual(differs, [],
    `the drawing moved for ${differs.length} of ${Object.keys(golden.states).length} states. Golden captured from `
    + `${golden.capturedFrom.slice(0, 12)}; this capture ran on ${run.header.join(' | ')}:\n  ${differs.join('\n  ')}`);
});
