# T-015 plan - one debit of upkeep per step

Revision 2, 2026-12-07. Task registered at `a2bbabd`. Revision 1 was rejected on one major (O-1: T-013's A3
cannot stay green) and two minors (O-2: the committed page must be rebuilt; O-3: D-003 handed O-15 to a task that
did not own it). All three are answered here.

## Understanding

`stepEconomy` charges the gold upkeep twice, and the record has been printing the two halves as if they were one
number.

- `src/core/economy.mjs:390` debits `full.upkeep.gold` from the ledger.
- Four lines later (`economy.mjs:394`) it builds the income the settlement reports:
  `income.gold = gross.yield.gold - full.upkeep.gold`, so the reported income is **already net of the upkeep**.
- `src/core/simulation.mjs:94` hands that income to `applyIncome`, which credits `income.gold` to the same
  ledger.

Gold therefore moves by `gross - 2 * upkeep` while the settlement reports `gross - upkeep`. On the demo state:
gross 70, upkeep 23, reported 47, movement 24. Food is charged once (it is only ever subtracted inside the
income, and applied through the treasury), so gold is the only resource with the defect.

Which side is wrong is decided by what the record says income means. `stepEconomy`'s own comment states the
rule: "the income is the full yield less both upkeeps". T-009's D-005 and the card's INCOME/TURN both treat the
income as the nation's net for the step. So the **debit is the duplicate** and the income figure is right. The
fix removes the debit and leaves one arithmetic path: the ledger moves by exactly the income the step reports.

The refused branch needs no change and is the reason the fix is small: when the balance cannot pay the upkeep,
nothing is debited, the gold upkeep is not subtracted from the income, and the treasury moves by the tiles' gold
alone. That branch already has one path.

## Approach

1. `src/core/economy.mjs`: remove the `ledger.debit(playerId, full.upkeep.gold)` line, and rewrite the comment
   above `stepEconomy` to say where the upkeep is actually charged - inside the income, once, and applied by
   `applyIncome`. Nothing else in the function changes: the affordability test still reads the balance, the
   refused branch still pays nothing, and the reported income keeps its present meaning, so no other caller has
   to change.
2. `src/core/simulation.mjs`: no change. It already applies the income once.
3. Tests: the invariant as a test of its own, a multi-step run, and a step where upkeep exceeds income.
4. `tests/unit/screen-step.test.mjs`: T-014's A2 asserts that the movement and the settlement's reported net are
   **different** numbers - the alarm D-005 left for the day this task landed. It flips to asserting they are the
   same number, which is T-015's A2: the chip's delta, the card's INCOME/TURN and the ledger's movement are one
   number.
5. `node demo/build.mjs`, and the regenerated `demo/index.html` committed in the same round (O-2): the page is a
   build artifact and four tests compare it with `buildPage()`, so a stale page is four red tests. Those four
   page tests are the check that it was done.
6. `tests/unit/match-ai-versus-ai.test.mjs`: T-013's A3 is re-baselined by A-020 - every seed reaches an ending,
   at least two of the four decide, and the drawn set is exactly `[7, 11]`. That test lands **in this round with
   the fix**, because a test expecting the drawn set `[7, 11]` cannot be green on `main` while the economy still
   charges twice, and `main`'s gate is what every role submits against. The criterion and D-008's table are
   already on `main` at `1e51a3a` (A-020), which is the requester's act; the test is the Architect's.

## Decisions

- **D-001** - the debit is the wrong side, and why the income keeps its meaning.
- **D-002** - what the invariant is stated against: the step's own reported income, not a formula in the test.
- **D-003** - T-014's A2 alarm fires and is replaced by the equality assertion; the zero-movement fallback is
  T-016's, not this task's.

## Test plan

| Test | What it asserts | Mutation that must fail it |
| --- | --- | --- |
| `economy-upkeep-once.test.mjs` A1 | one end-step: `balance_after - balance_before == outcome.income.gold` | restore `ledger.debit(playerId, full.upkeep.gold)` - fails with "the ledger moved 24 while the step reported 47" |
| same file A2 | over 12 steps the invariant holds at every step, asserted step by step | the same restoration - fails on step 1 with the same message |
| same file A3 | a step where upkeep exceeds income: the reported net is negative, the balance falls by exactly that | the same restoration - fails with "the ledger moved -287 while the step reported -64" |
| `screen-step.test.mjs` A2 (first) | the chip's delta is the movement, and the value is the balance | the restored debit - the movement and the settlement disagree and the delta assertion fails |
| `screen-step.test.mjs` A2 (second) | with five tanks in the state, the card's drawn INCOME/TURN, the chip's drawn delta and the movement are one number | `nationIncome` dropping `units` again - fails with "the card's INCOME/TURN is not the movement the step made" |
| `match-ai-versus-ai.test.mjs` A3 | every seed ends inside the limit, at least two decide, the drawn set is exactly `[7, 11]` | the restored debit - seed 11 decides again and the drawn set goes back to `[7]` |

O-6: the two rows this table used to carry - "draw the delta from the forecast instead of the movement" and "a
clamp that floors the balance at zero" - are gone. Neither bites: after this fix the forecast and the movement are
the same number, so the first changes a source and not a value; and the A3 state can always pay the negative net,
so the refusal path the second targets is never reached. A mutation list that names a no-op is worse than a
shorter honest one.

The A3 state is built for the test, not waited for: a nation with buildings whose upkeep exceeds its yield, at
the tax level that produces it, constructed through the same engine calls the demo uses. The test asserts the
state it built is the one it meant - upkeep above yield - before it asserts anything about the invariant, so a
state that drifted cannot make the test pass by measuring nothing.

## Acceptance mapping

- **A1** -> `economy-upkeep-once.test.mjs` A1. **A2** -> `screen-step.test.mjs` A2. **A3** ->
  `economy-upkeep-once.test.mjs` A2 and A3. **A4** -> no yield, upkeep or starting balance in the diff, and the
  four-seed measurement recorded in this task's evidence with its before and after numbers.

## Risks

- **The four seeds move, and they have.** Measured by the reviewer with the plan's single line applied and
  nothing else, `reportMatches([7, 5, 11, 23], STEP_LIMIT)`, zero refusals on all eight runs:

  | seed | before the fix | after the fix |
  | --- | --- | --- |
  | 7 | draw, step 40, tiles 257/143 | draw, step 40, tiles 258/142 |
  | 5 | decided, step 14, surrender, tiles 380/9 | decided, step 14, surrender, tiles 380/9 |
  | 11 | decided, step 40, surrender, tiles 370/16 | draw, step 40, tiles 374/12 |
  | 23 | decided, step 9, map control, tiles 404/0 | decided, step 9, map control, tiles 404/0 |

  Seed 11's nation can now pay its upkeep and survives to the limit - the same churn T-013's D-008 names for
  seed 7, on a second board. T-013's A3 as it stood (three of four decided, drawn set `[7]`) therefore fails on
  both clauses. The ruling is in: the criterion was measured against an economy that charged twice, and it is
  re-baselined by A-020 (`1e51a3a`) to two of four decided with the drawn set named as exactly `[7, 11]`. The
  bar goes back up in T-018. Nothing is retuned and no seed is dropped.
- **A hidden second path.** If anything else debits upkeep the invariant will show it. The search is
  `ledger.debit` across `src/`, and it finds four: `economy.mjs:322` (the `spend` rule), `economy.mjs:350`
  (`applyIncome`'s negative-income path), `expansion.mjs:65` (the expand payment), and `economy.mjs:390`, which
  is the upkeep debit this task removes. Only the last one charges upkeep.
- **The refused branch.** Removing the debit must not make an unaffordable step pay less than the record says;
  the existing T-009 tests cover the refused branch and must stay green.
