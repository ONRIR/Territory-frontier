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
| `tests/adversarial/t025-bar-content.test.mjs` | 80 | the same restatement | **changed in the build round, under approvals entry A-125**, which names this exact path and no other, quotes the old text and the new text, and states why the current form is wrong |

The first two are in the architect's scope and the plan names the exact assertion that changes in each, for line-by-line
checking. The adversarial one is edited only under **A-125** in `loop/state/approvals.json` (Main, as the operator, 10:18
EET): the old text, the new text (`delta = income.income[id]` for every non-stock row) and the reason are in the entry. The
reason: it restates the exception, passes today only because `UPKEEP` carries gold and food, and would go red on the day a
third charge lands against the correct drawing, which is the opposite of what it was written to catch. Every other
assertion in that file stays. The edit is its own commit, and the build evidence names the lines.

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
| existing criteria re-baselined | 1: T-025 A3, conditionally (A-126) | see below |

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

## 8. The two approvals, and what each is conditional on

1. **A-125, the adversarial test.** Approved for `tests/adversarial/t025-bar-content.test.mjs` and no other path, as
   section 5 says. The architect does not touch any other file under `tests/adversarial/**`.
2. **A-126, the T-025 A3 re-baseline.** Approved **on a condition**: the drawn output is byte-identical on every state the
   tree draws, parent against candidate. The capture in section 4 is that proof. A-126's `proof` field reads PENDING until
   the build round fills it with the before and after outputs, the `cmp` exit code and the commits compared; until then
   the entry authorises nothing, and if any drawn number differs on any state the re-baseline is void and T-025 A3 stays as
   it is. The architect does not edit `loop/tasks/T-025-the-resource-bar/acceptance.md`: the entry records the approval, and
   whoever may change that file does so after the proof is there.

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

Not listed above on purpose: the T-025 bar-content adversarial test (tests/adversarial/t025-bar-content.test.mjs) and the
loop's approvals file (loop/state/approvals.json). The plan-submit guard (A-124) checks the Files list against the role's
scope and does not consult approvals, so it refuses both even though approvals entries A-125 and A-126 cover them. They are
written in the build round under those entries; the entries themselves are in this round's diff.
