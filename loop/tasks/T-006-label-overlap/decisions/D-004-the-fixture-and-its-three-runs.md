# D-004 - the fixture is the column pattern, and it was measured three ways

The fixture A1 asks for is the column pattern D-002 chose, and this record is what justifies it: the
same test file run against the code before the fix, against the fix with the guard disabled, and
against the fix. The runs are verbatim below.

It lives here rather than under `evidence/` because `loop/tasks/*/evidence/**` is not in the
Architect's write scope, so a submit cannot carry a file there; `decisions/**` is, and a decision
record that carries the measurement that decided it is what D-001 to D-003 already are.

The same test file, tests/unit/overlay-labels.test.mjs, run three ways. The fixture is the column
pattern D-002 measured: a 14x9 offset grid of plains, all owned, columns assigned by a period-4
pattern of p2, p2, p1, p1, a camera at size 10 centred on the tile at offset 3,4 and a 900x420
viewport. Both nations then have an acceptable box in the same place, which is the only
configuration in which the guard has anything to decide.

1. BEFORE THE FIX - the test file run in a worktree at fc8ebc1, the commit T-004 was approved on.
   The A1 test fails on the overlapping pair. The A2 hash test also fails, on the recorded anchors:
   the demo's p2 label was at 12,11 there and is at 12,14 after the fix. The border and icon hashes
   in that test are asserted before the anchors and passed in both runs, which is what A2 means by
   nothing else moving.

$ cd /tmp/prefix && node --test tests/unit/overlay-labels.test.mjs
  expected:
    0: 'p1@4,13'
    1: 'p2@12,14'
  actual:
    0: 'p1@4,13'
    1: 'p2@12,11'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///tmp/prefix/tests/unit/overlay-labels.test.mjs:286:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..4
# tests 4
# suites 0
# pass 2
# fail 2
# cancelled 0
# skipped 0
# todo 0
# duration_ms 383.521955
exit 1

2. WITH THE GUARD REMOVED - the fixed code, with the one overlap test in nationLabels disabled
   (`if (false && placed.some(...))`), so candidates are accepted without being compared. The A1
   test fails again, on the same pair: the test is measuring the guard, not the candidate order.

$ node --test tests/unit/overlay-labels.test.mjs      # guard removed
  operator: '=='
  stack: |-
    TestContext.<anonymous> (file:///tmp/tf/.worktrees/architect/tests/unit/overlay-labels.test.mjs:239:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: A2: the border and icon layers of the demo are byte-identical at both viewports
ok 4 - A2: the border and icon layers of the demo are byte-identical at both viewports
  ---
  duration_ms: 81.367403
  type: 'test'
  ...
1..4
# tests 4
# suites 0
# pass 3
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 383.467175
exit 1

3. AFTER THE FIX - the code this round commits.

$ node --test tests/unit/overlay-labels.test.mjs
  ---
  duration_ms: 40.522999
  type: 'test'
  ...
# Subtest: A1: two nations whose territories interleave get boxes that do not overlap
ok 3 - A1: two nations whose territories interleave get boxes that do not overlap
  ---
  duration_ms: 26.12115
  type: 'test'
  ...
# Subtest: A2: the border and icon layers of the demo are byte-identical at both viewports
ok 4 - A2: the border and icon layers of the demo are byte-identical at both viewports
  ---
  duration_ms: 83.516343
  type: 'test'
  ...
1..4
# tests 4
# suites 0
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 390.996234
exit 0

The demo's label anchors, measured with the same script on the pre-fix commit and on the fix:

  844x390   before: p1@4,13  p2@12,11     after: p1@4,13  p2@12,14
  390x844   before: p1@4,13  p2@12,14     after: p1@4,13  p2@12,14

The p2 label moves at 844x390 because the mixed comparison was rejecting 12,14 and 12,15 and then
accepting 12,11. Nothing else about the labels changes at either viewport, and the border and icon
layers hash the same before and after:

  844x390  borders 6ec986588695929d801c1f42d8acb92565ff35a7ad0078de499c6d3d81e38ce1
  844x390  icons   ac14c2ef07c32d25bdae412680afe7e4ef1ef2c7aba5384a788d4fc5f9abe723
  390x844  borders f4f88ca3b84f5fd850ce2d2ca1406325a79eb825fe3a5004a4248c5fa6a2f46f
  390x844  icons   02e8fdd8050bae7cd394de294319063be597cf7a1275bc93f75e9369bab4fdd3
