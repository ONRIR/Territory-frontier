/**
 * T-011's landing failure, pinned: a merge that does not contain the candidate is refused, and a gate
 * that ran fewer tests than the candidate's is refused. The second check is the one that would have
 * caught 145 against 157 on its own.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { gateCounts, landingRefusal } from '../../loop/lib/landing-guard.mjs';

const CANDIDATE = 'f97447a0e8ed8d265168e079436ac23d81593976';

test('gateCounts reads the summary the gate writes, and nothing where there is nothing', () => {
  assert.deepEqual(gateCounts('pass=157 fail=0'), { pass: 157, fail: 0 });
  assert.deepEqual(gateCounts('PASS pass=145 fail=2'), { pass: 145, fail: 2 });
  assert.deepEqual(gateCounts(''), { pass: null, fail: null });
  assert.deepEqual(gateCounts(undefined), { pass: null, fail: null });
});

test('a landing that contains the candidate and did not shrink the gate is allowed', () => {
  assert.equal(landingRefusal({ candidate: CANDIDATE, candidateIsAncestor: true, candidateGate: 'pass=157 fail=0', landedGate: 'pass=157 fail=0' }), null);
  // A reviewer's own test landing with the review only adds tests.
  assert.equal(landingRefusal({ candidate: CANDIDATE, candidateIsAncestor: true, candidateGate: 'pass=157 fail=0', landedGate: 'pass=160 fail=0' }), null);
});

test('the T-011 landing is refused: 145 tests on the integration branch against the candidate\'s 157', () => {
  const refusal = landingRefusal({ candidate: CANDIDATE, candidateIsAncestor: true, candidateGate: 'pass=157 fail=0', landedGate: 'pass=145 fail=0' });
  assert.match(refusal, /ran 145 tests and the candidate's ran 157/);
});

test('a merge that does not contain the candidate is refused before the counts matter', () => {
  const refusal = landingRefusal({ candidate: CANDIDATE, candidateIsAncestor: false, candidateGate: 'pass=157 fail=0', landedGate: 'pass=157 fail=0' });
  assert.match(refusal, /does not contain the candidate f97447a0e8/);
  assert.match(landingRefusal({ candidate: null }), /no candidate/);
});
