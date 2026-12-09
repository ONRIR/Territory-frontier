# T-026 build round, round 0

`agent/architect` at the round's tip. Node v22.23.5, worktree `/tmp/tf/.worktrees/architect`; every command below was run
there. Five stages, one commit each: `86fc876` the test, `0ab8396` the change, `42d950a` the identity capture and its
golden, `abf8986` the two restated unit tests, and the commit that adds this note.

## A1: the strip draws the income

The test is `tests/unit/strip-reads-income.test.mjs`. For every resource `RESOURCES` carries that `RESOURCE_TABLE` does not
call a stock, it reads the drawn delta out of the SVG (round-trip guarded through `formatDelta`), asks `nationIncome` for
its answer, settles one `end-step` and compares all three. The rows come from the engine's own tables, so a ninth resource
is covered the day it exists. Two more assertions: the population chip draws no delta, and a source scan of
`src/ui/snapshot.mjs` with its comments removed finds no `Object.hasOwn(UPKEEP`, no `foodIsCharged` and no `UPKEEP`.

The third charge is a temporary edit of `src/core/economy.mjs`, reverted at the end of the script: `UPKEEP` gains
`research: Object.freeze({ perTile: 0, perTileDivisor: 1, perPopulation: 1, perPopulationDivisor: 100 })`. The fixture
credits p1 50 research, so the charge is payable and the row carries a number. The gross mutation of R3 is a temporary edit
of `src/ui/snapshot.mjs` in which research draws `nationYield(...).yield.research` while the income still charges it.

These four runs were made before stage 1 was committed, so `HEAD` was the turn's base `36ae6b1` and
`git show HEAD:src/ui/snapshot.mjs` in R2 is the strip before the change. The third-row edit is the same one the test's
own header names, and R1 and R3 are the same edit on the candidate.

```
===== R4: candidate strip, no third charge (must pass) =====
$ node --test tests/unit/strip-reads-income.test.mjs
ok 1 - A1: every non-stock resource's drawn delta is the income function's number and the settlement's
ok 2 - A1: the population chip, the one stock, draws no delta
ok 3 - A1: the strip keeps no per-resource exception - nothing in snapshot.mjs asks which keys UPKEEP carries
# pass 3
# fail 0

===== R2: parent strip (git show HEAD:src/ui/snapshot.mjs), third UPKEEP row research, 1 per 100 population =====
$ git show HEAD:src/ui/snapshot.mjs > src/ui/snapshot.mjs   # the strip before this round
$ # src/core/economy.mjs: UPKEEP gains research: { perTile: 0, perTileDivisor: 1, perPopulation: 1, perPopulationDivisor: 100 }
$ node --test tests/unit/strip-reads-income.test.mjs
not ok 1 - A1: every non-stock resource's drawn delta is the income function's number and the settlement's
    research: the strip draws 6, the income function says 3
ok 2 - A1: the population chip, the one stock, draws no delta
not ok 3 - A1: the strip keeps no per-resource exception - nothing in snapshot.mjs asks which keys UPKEEP carries
# pass 1
# fail 2

===== R1: candidate strip, third UPKEEP row research (must pass) =====
$ node --test tests/unit/strip-reads-income.test.mjs
ok 1 - A1: every non-stock resource's drawn delta is the income function's number and the settlement's
ok 2 - A1: the population chip, the one stock, draws no delta
ok 3 - A1: the strip keeps no per-resource exception - nothing in snapshot.mjs asks which keys UPKEEP carries
# pass 3
# fail 0

===== R3: candidate strip mutated to draw research gross, third UPKEEP row research (must fail) =====
$ # src/ui/snapshot.mjs: research draws nationYield(...).yield.research instead of the income
$ node --test tests/unit/strip-reads-income.test.mjs
not ok 1 - A1: every non-stock resource's drawn delta is the income function's number and the settlement's
    research: the strip draws 6, the income function says 3
ok 2 - A1: the population chip, the one stock, draws no delta
ok 3 - A1: the strip keeps no per-resource exception - nothing in snapshot.mjs asks which keys UPKEEP carries
# pass 2
# fail 1

===== restored =====
 M src/ui/snapshot.mjs
```

The one modified path at the end is the round's own stage 2 change to `snapshot.mjs`, uncommitted when these runs were
made; the script's exit trap put both files back exactly as it found them, and `git status` above is that check.

## A2: the drawing does not move

`agents/muse/evidence/t026-drawstate-capture.mjs` draws the states the tests and the demo draw, 22 of them, each line
naming the file and line that draws it, plus 3 EXTRA states for the three tax levels the engine takes. Per state it prints
the SHA-256 of the whole SVG string and its byte length. It imports the checkout `ROOT` names, so one file produced both
runs.

How the parent run was made: `git worktree add --detach /tmp/t026-parent 86fc876` (clean, no tracked modifications), then
`ROOT=/tmp/t026-parent node agents/muse/evidence/t026-drawstate-capture.mjs`. `86fc876` is stage 1, whose only change is a
test file, so its `src/` is the pre-change tree's, byte for byte the same as the turn's base `36ae6b1`. The candidate run
is the same command with `ROOT` at the architect worktree. Both output files are next to this note as
`drawstate-before.txt` and `drawstate-after.txt`, and each carries its own `# HEAD` and `# tracked files` header, which is
what makes a before file taken on the candidate impossible to mistake for one taken on the parent.

```
$ diff <(grep -v '^# root' drawstate-before.txt) <(grep -v '^# root' drawstate-after.txt)
1c1
< # HEAD 86fc8760ecd8359532b393eaeec7eee7b2bf16cf
---
> # HEAD 0ab839652db0001e60035d6c2dedd25e435641e8
exit 1
```

The only line that differs is the header's HEAD. All 25 states are byte-identical, so A2 holds on the states the tree
draws.

`tests/unit/fixtures/drawstate-golden-t026.json` is the parent's own output, keyed by state name with its hash, its byte
length and the line that draws it. `tests/unit/strip-drawstate-identity.test.mjs` runs the same script on this checkout and
compares it hash for hash, including the set of state names both ways, so a state added to the script without a golden, or
dropped from it, fails as loudly as a state whose bytes moved. On a mismatch the failure carries the capture's own header.

Its mutation, iron's drawn delta +1 in `src/ui/snapshot.mjs`, and the run:

```
===== identity test, mutated: iron's drawn delta +1 in src/ui/snapshot.mjs =====
$ node --test tests/unit/strip-drawstate-identity.test.mjs
not ok 1 - A2: every state the tree draws is byte-identical to the parent commit's
    the drawing moved for 25 of 25 states. Golden captured from 86fc8760ecd8; this capture ran on # root /tmp/tf/.worktrees/architect | # HEAD abf8986075d21ab043552e1caf7a96ad9ae07262 | # tracked files MODIFIED | # 25 states:
# pass 0
# fail 1
```

All 25 states move because the strip is drawn in every one of them. The message carries the capture's own header, which
says the tree was MODIFIED: the golden comparison never passes silently on a tree whose sources are not the committed ones.

## Stage 4: the two unit tests that restated the exception

`tests/unit/resource-bar.test.mjs`'s `expectedRows` and `tests/unit/screen-no-placeholder.test.mjs`'s `deltaOf` carried the
three-way branch the strip had. Both now say `income.income[id]` for every non-stock row, and `nationYield` and `UPKEEP`
leave both imports. No expected number changes: today the engine charges gold and food only, so the six gross deltas equal
their net ones. What the files state changes, and the same mutation shows both still bite, each naming iron and both
numbers.

```
===== the two restated unit tests, same mutation =====
$ node --test tests/unit/resource-bar.test.mjs tests/unit/screen-no-placeholder.test.mjs
ok 1 - A1: the bar draws exactly the ids in RESOURCES, in that order, with the row table's labels
ok 2 - A2: no file under src/ui carries a resource id that is not in RESOURCES
not ok 3 - A3: every value and every delta is the acceptance table's expression, called from the UI
    iron's drawn delta is not the engine's 62
ok 4 - A4: a row has a delta exactly when its RESOURCE_TABLE entry is not a stock
ok 5 - A5: on a fixture with nine distinct non-zero stocks, each row shows the engine's value for it
ok 6 - A10: the same state and the same viewport draw the same bar twice
ok 7 - A1: the row table and the drawn bar agree on the count, so a row cannot be dropped silently
ok 8 - A3: no PLACEHOLDER string reaches the screen
not ok 9 - A3: every number the card and the strip draw is a value of the state the screen was given
    the drawn number at data-resource="iron" data-part="delta" is not the state's +62
# pass 7
# fail 2
```

## The whole gate

```
===== restored, whole gate =====
$ git status --porcelain   # empty: every mutation above reverted
$ npm test
# tests 391
# pass 391
# fail 0
```

`391` tests, `391` passing, none dropping: the round adds `strip-reads-income.test.mjs` (3 tests) and
`strip-drawstate-identity.test.mjs` (1), and the suite stood at 387 before it.

## What the round touched

```
$ git diff --name-status 36ae6b1..abf8986
A	agents/muse/evidence/t026-drawstate-capture.mjs
M	demo/index.html
A	loop/tasks/T-026-the-strip-draws-its-income/evidence/drawstate-after.txt
A	loop/tasks/T-026-the-strip-draws-its-income/evidence/drawstate-before.txt
M	src/ui/snapshot.mjs
A	tests/unit/fixtures/drawstate-golden-t026.json
M	tests/unit/resource-bar.test.mjs
M	tests/unit/screen-no-placeholder.test.mjs
A	tests/unit/strip-drawstate-identity.test.mjs
A	tests/unit/strip-reads-income.test.mjs
```

One source file changed, none added; `src/core/` untouched; `loop/lib/` untouched; `tests/adversarial/**` untouched.
`demo/index.html` is the build's own output (`node demo/build.mjs`), rebuilt because it inlines `src/`, and the page tests
hold it to the build. Fifteen test files name `snapshot.mjs` or `buildSnapshot` now
(`git grep -l "snapshot.mjs\|buildSnapshot" -- tests | wc -l`); the plan counted 14 before the round, and the fifteenth is
`strip-reads-income.test.mjs`, which names the file in its source scan.

## The two waiting steps, untouched

`tests/adversarial/t025-bar-content.test.mjs` is unedited and still passes, 8 of 8, run at the round's tip. With no third
charge in the engine, food is charged and the other six equal their yield, so the file's line 80 branch still states the
truth. It goes red only under a third charge, which is the case it would have to be taught. T-025's `acceptance.md` is
unedited. Both wait for the owner.

## Where this evidence lives

On `agent/architect` only. The loop's landPaths do not carry `loop/tasks/*/evidence/**` onto `loop/main` (the same gap T-022
O-2 recorded), so `drawstate-before.txt`, `drawstate-after.txt` and this note are readable on the candidate branch and in
the bundle, not on `loop/main` after the merge.
