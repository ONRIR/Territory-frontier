# T-026 - the strip draws the income, not the yield: the plan

Written before any code, from the tree at `a4a8709` (the architect's branch tip when this was written). Every line named
below was read in this worktree. The plan round changes no source file, test or acceptance box.

## 1. What the strip does today

`src/ui/snapshot.mjs`, `resourceRowsFor` (lines 164-185), builds the bar's deltas one resource at a time. It calls
`nationIncome` and `nationYield` both, and picks between them:

| resource | what the delta reads | why |
| --- | --- | --- |
| population | nothing (`null`) | `RESOURCE_TABLE.population.stock` is true |
| gold | `income.income.gold` | the net, always |
| food | `income.income.food` if `Object.hasOwn(UPKEEP, 'food')`, else `produced.yield.food` | `foodIsCharged`, line 166: a question about which keys `UPKEEP` carries |
| iron, minerals, oil, energy, uranium, research | `produced.yield[id]` | the gross, always |

The ledger and the settlement move by the net, so a charge on any of the last six would be subtracted by `nationIncome`
and by the settlement (T-020, T-027) and still drawn gross. Today it cannot show: `UPKEEP` (economy.mjs:79-83) carries
`gold` and `food` only. A charge is added by adding a key to `UPKEEP`, which is exactly the case `foodIsCharged` was
written for and does not generalise to.

## 2. The change

The fact that makes it small, read from `src/core/economy.mjs`: `nationIncome` returns `income = netOf(gross.yield,
cost.upkeep)`, and `netOf` (line 193) starts from `{ ...gross }`, so **`income.income` carries a key for every income
resource**, and for a resource `UPKEEP` does not charge it equals the yield. So every non-stock delta can be one
expression:

```
  // today
  if (row.id === 'gold') delta = income.ok ? income.income.gold : 0;
  else if (row.id === 'food') { delta = foodIsCharged ? ... : ...; }
  else delta = produced.ok ? produced.yield[row.id] : 0;

  // after
  delta = income.ok ? income.income[row.id] : 0;          // for every row whose RESOURCE_TABLE entry is not a stock
```

What goes: the `foodIsCharged` constant, the `produced` call (`nationYield` is then not called here at all), the
`UPKEEP` and `nationYield` imports if nothing else in the file uses them (checked at build time, not assumed), and the
sentence in the doc comment that describes the exception. What stays: the stock row's `null`, the row table, the order,
the glyphs, the labels. No file in `src/core/` changes.

Why not give `economy.mjs` a function that returns the row deltas: the income function already owns the number, and a
second exported function would be a second home for the same read, which is the failure T-020 and T-027 closed. The
strip should read the one that exists (D-001).

## 3. A1: the test, and the mutation that must fail it

New file `tests/unit/strip-reads-income.test.mjs`, in the fixture shape `economy-one-home.test.mjs` uses (the page's
demo state, two infantry, a factory, p1 at high tax), asserting for **every non-stock resource** the drawn delta
(`data-resource="<id>" data-part="delta"`, parsed with the same round-trip guard, so `1.2K` cannot be read as `12`) equals
`nationIncome(...).income[id]` and equals the settlement's reported `income[id]` from one `end-step`. Because it loops over
`RESOURCES` filtered by `RESOURCE_TABLE`, a future resource is covered without editing the test.

**The third row, which the acceptance asks for.** `UPKEEP` is frozen, so the row is added by a temporary source edit that
the round reverts, as T-020's M3 did: `research`, one per hundred population (the treasury already holds research in this
fixture, so the charge is payable and the run fails for the right reason). The run is recorded in
`loop/tasks/T-026-the-strip-draws-its-income/evidence/` with its command, the upkeep row that produced it, and both numbers:

| run | shape | expected |
| --- | --- | --- |
| R1 | the new strip, third row present | **passes**: research delta = income = settlement |
| R2 | the old strip restored (gross on every other resource), third row present | **fails**, naming both numbers: `research: the strip draws <gross>, the income function says <net>` |
| R3 | the new strip, one-line mutation putting `produced.yield[row.id]` back on research only | **fails**, same assertion and same two numbers: the A1 mutation, on one resource |
| R4 | the new strip, no third row, unmutated | **passes** |

R2 proves the test measures the third home and not a coincidence. R3 is the mutation the acceptance names. If R2 does not
fail the plan is wrong and the round stops rather than weakening the claim.

**The test also asserts the exception is gone**, as the acceptance says ("no branch tests which keys `UPKEEP` happens to
carry"): it reads `src/ui/snapshot.mjs` with comments removed and asserts it holds no `Object.hasOwn(UPKEEP` and no
`foodIsCharged`. That is a source scan, the same device `screen-no-placeholder.test.mjs` already uses, and it fails on the
exact shape A1 names.

## 4. A2: byte-identical, compared in the round

A script, `agents/muse/evidence/t026-drawstate-capture.mjs`, draws a fixed set of states through `drawState` and prints one
line per state: its name and the SHA-256 and byte length of the SVG. The set, chosen as the states the tree already draws
(each file below draws through it today): the page's demo state at three viewports (844x390, 390x844, 360x800) crossed
with the three tax levels, each at turn 0, with p1's two infantry and a factory, and after twelve `step` calls; a selected
tile of each terrain; and the refusal state T-027's golden uses (the nation that cannot pay its bill). The script is run:

1. on the **parent commit** (the commit this branch starts from, named in the evidence note), output kept as
   `evidence/drawstate-before.txt`;
2. on the **candidate**, output kept as `evidence/drawstate-after.txt`;
3. `cmp` the two files, and the evidence note prints the exit code and the line count.

The before file is also committed as `tests/unit/fixtures/drawstate-golden-t026.json`, and a unit test
(`tests/unit/strip-drawstate-identity.test.mjs`) recomputes it from the code under test, so "nothing else moved" stays true
after this task and is not only true on the night. A change that moves a drawn byte fails it with the state's name.

**A2's own mutation.** Change one drawn delta (a `+1` on iron's delta in the new code) and the identity test must fail naming
the state; recorded in the evidence file. Without that the identity test is a number that cannot fail.

## 5. Tests that restate the exception, and what each does

Three tests restate the old branch to compute their expectation:

| file | line | what it does | what the plan does |
| --- | --- | --- | --- |
| `tests/unit/resource-bar.test.mjs` | 73 | `deltaOf`: yield for six, `hasOwn` for food | change the expectation to `nationIncome(...).income[id]` for every non-stock row |
| `tests/unit/screen-no-placeholder.test.mjs` | 91 | the same restatement | same change |
| `tests/adversarial/t025-bar-content.test.mjs` | 80 | the same restatement | **not touched by this plan or by any step before the owner's approval**: it is under `tests/adversarial/**`, which is the reviewer's. **WAITING STEP 1**, see section 8 |

The first two are in the architect's scope and the plan names the exact assertion that changes in each, for line-by-line
checking. The adversarial one is not edited until the owner approves that exact path (section 8, waiting step 1). The reason it needs
editing: it restates the exception, passes today only because `UPKEEP` carries gold and food, and would go red on the day a
third charge lands against the correct drawing, which is the opposite of what it was written to catch. Until it is edited it
stays green and the drawn bar is correct; the only cost of waiting is that one test keeps the old shape.

## 6. Cost, counted

| what | count | command |
| --- | --- | --- |
| source files changed | 1 (`src/ui/snapshot.mjs`, about 20 lines of a 322-line file) | `wc -l src/ui/snapshot.mjs`; `git diff --stat` at build |
| source files added | 0 | |
| `src/core/` files changed | 0 | |
| test files added | 2 (`strip-reads-income`, `strip-drawstate-identity`) | |
| unit test files edited | 2 (`resource-bar`, `screen-no-placeholder`) | `git grep -n "hasOwn(UPKEEP" -- tests` lists three restatements, one is adversarial |
| adversarial test files edited | 0 | |
| test files that import the snapshot or `buildSnapshot` | 14 | `git grep -l "snapshot.mjs\|buildSnapshot" -- tests \| wc -l` |
| existing criteria re-baselined | 1: T-025 A3, and only after the owner approves it (section 8, waiting step 2) | see below |

**T-025 A3** (fixed, ticked, not mine to edit) says every delta is "the expression in the source table above", and that
table (T-025 acceptance.md, lines 13-19) names `nationYield(...).yield.<id>` for the six gross rows and the `hasOwn` form for
food. After this task the drawn number is the same on every state the tree draws and the expression that produces it is
different. That is a re-baseline of A3's wording, not its values; section 8 asks Main who records it, since the plan may not
touch the file.

## 7. Stages, rollback

One commit per feature, each disableable:

1. **The test first**, `strip-reads-income.test.mjs` with the third-row support, failing for the right reason on the old
   strip (R2 run before the fix, recorded).
2. **The change**, `snapshot.mjs`, one expression, the exception and its imports removed. R1, R3, R4 recorded.
3. **The identity test and its golden**, captured from the parent commit, passing on the candidate.
4. **The two restating unit tests** moved to `nationIncome`.
5. **The evidence note**, with every run's command and output.

Rollback is `git revert` of commit 2: the strip returns to today's code, commits 1 and 3 then fail (they assert the new
shape and the identity of bytes the old shape also produces; 3 stays green, 1 goes red, which is the test doing its job).
No stage touches `src/core/`, `tests/adversarial/**`, `loop/lib/gate-skip.mjs`, `docs/**` or a protected file.

## 8. Two steps in the build wait for the owner, and the build stops there

Two steps of the build are not mine, the operator's, or the reviewer's to take. **Neither has an approval today, and none is
recorded in `loop/state/approvals.json` or anywhere else.** That file is the human's recorded approvals; the operator
approved neither step in a way that belongs in it, and the owner has not been asked. Both wait for him.

1. **WAITING STEP 1: editing `tests/adversarial/t025-bar-content.test.mjs`.** It needs the owner's approval of that exact
   path and no other. The build does not touch any file under `tests/adversarial/**`. What the edit would be, so he can
   judge it: line 80's per-resource branch (gold by income, food by a `hasOwn(UPKEEP, 'food')` question, the other six by
   yield) becomes `delta = income.income[id]` for every non-stock row, with the stock row's null and every other assertion in
   the file unchanged.
2. **WAITING STEP 2: re-baselining T-025 A3** (`loop/tasks/T-025-the-resource-bar/acceptance.md`, a fixed and ticked file the
   architect may not edit). A3's source table names the old expressions. The change is a re-baseline of that wording only if
   the capture in section 4 proves the drawn output byte-identical on every state the tree draws; if any drawn number differs,
   the re-baseline is void and the criterion stays as written. The build produces the capture and its result. Whether A3's
   wording changes, and who changes it, is the owner's call after he has seen that result.

**What the build does before it stops.** All five stages of section 7 (the failing test, the one-expression change, the
identity test with its golden, the edit to the two unit tests in section 5, the evidence note), all inside the architect's
scope. The build then stops: it does not edit the adversarial test, does not touch T-025's acceptance file, and reports to
Main that the two steps are waiting and what each would change. With the adversarial test unedited it stays green after the
strip change (food is charged, the other six equal their yield), so the gate stays green with both steps waiting.

## 9. Acceptance mapping

| box | what proves it |
| --- | --- |
| A1 | sections 2 and 3: `strip-reads-income.test.mjs` over every non-stock resource; the temporary third row (R1 passes, R2 fails naming both numbers); R3, the one-resource gross mutation, failing with both numbers; the source scan for the `hasOwn(UPKEEP` and `foodIsCharged` shape |
| A2 | section 4: before and after outputs of the capture script on the parent and the candidate, `cmp` exit code 0, plus the identity test and the mutation that fails it |

## Files

- `loop/tasks/T-026-the-strip-draws-its-income/plan.md`
- `loop/tasks/T-026-the-strip-draws-its-income/decisions/D-001-the-strip-reads-the-one-income-function.md`
- `loop/tasks/T-026-the-strip-draws-its-income/decisions/D-002-a-golden-that-outlives-the-round.md`
- `src/ui/snapshot.mjs`
- `tests/unit/strip-reads-income.test.mjs`
- `tests/unit/strip-drawstate-identity.test.mjs`
- `tests/unit/fixtures/drawstate-golden-t026.json`
- `tests/unit/resource-bar.test.mjs`
- `tests/unit/screen-no-placeholder.test.mjs`
- `agents/muse/evidence/t026-drawstate-capture.mjs`
- `loop/tasks/T-026-the-strip-draws-its-income/evidence/drawstate-before.txt`
- `loop/tasks/T-026-the-strip-draws-its-income/evidence/drawstate-after.txt`
- `loop/tasks/T-026-the-strip-draws-its-income/evidence/t026-build-round.md`

The adversarial test and T-025's acceptance file are not listed because this plan does not write them: they are the two waiting
steps in section 8.
