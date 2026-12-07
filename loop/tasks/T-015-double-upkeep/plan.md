# T-015 plan - one debit of upkeep per step

Revision 1, 2026-12-07. Task registered at `a2bbabd`; this plan is the first round.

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
5. Re-measure the four AI-versus-AI seeds with `reportMatches([7, 5, 11, 23])` before and after, and report each
   seed's outcome. No retuning.

## Decisions

- **D-001** - the debit is the wrong side, and why the income keeps its meaning.
- **D-002** - what the invariant is stated against: the step's own reported income, not a formula in the test.
- **D-003** - T-014's A2 alarm fires and is replaced by the equality assertion; the zero-movement fallback is
  T-016's, not this task's.

## Test plan

| Test | What it asserts | Mutation that must fail it |
| --- | --- | --- |
| `economy-upkeep-once.test.mjs` A1 | one end-step: `balance_after - balance_before == outcome.income.gold` | restore `ledger.debit(playerId, full.upkeep.gold)` |
| same file A2 | over 12 steps the invariant holds at every step, asserted step by step | the same restoration |
| same file A3 | a step where upkeep exceeds income: the reported net is negative, the balance falls by exactly that, no stock goes below zero | the same restoration, plus a clamp that floors the balance at zero |
| `screen-step.test.mjs` A2 | the chip's delta, the card's INCOME/TURN and the ledger movement are one number, read from the drawn text and the state | draw the delta from the forecast instead of the movement |
| `match-ai-versus-ai.test.mjs` (existing) | the four seeds still decide within the step limit | none - this is a measurement, not a new assertion |

The A3 state is built for the test, not waited for: a nation with buildings whose upkeep exceeds its yield, at
the tax level that produces it, constructed through the same engine calls the demo uses. The test asserts the
state it built is the one it meant - upkeep above yield - before it asserts anything about the invariant, so a
state that drifted cannot make the test pass by measuring nothing.

## Acceptance mapping

- **A1** -> `economy-upkeep-once.test.mjs` A1. **A2** -> `screen-step.test.mjs` A2. **A3** ->
  `economy-upkeep-once.test.mjs` A2 and A3. **A4** -> no yield, upkeep or starting balance in the diff, and the
  four-seed measurement recorded in this task's evidence with its before and after numbers.

## Risks

- **The four seeds could move.** The fix gives every nation 23 more gold a step on the demo state, which can
  change what the AI builds and therefore whether a match decides inside the step limit. If a seed changes its
  outcome, A4 says: report the numbers and stop. No retuning.
- **A hidden second path.** If anything else debits upkeep the invariant will show it. The search is
  `ledger.debit` across `src/`, and it finds four: `economy.mjs:322` (the `spend` rule), `economy.mjs:350`
  (`applyIncome`'s negative-income path), `expansion.mjs:65` (the expand payment), and `economy.mjs:390`, which
  is the upkeep debit this task removes. Only the last one charges upkeep.
- **The refused branch.** Removing the debit must not make an unaffordable step pay less than the record says;
  the existing T-009 tests cover the refused branch and must stay green.
