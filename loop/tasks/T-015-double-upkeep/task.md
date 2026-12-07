# T-015 - Upkeep is charged twice: the ledger must move by the net the step reports

**Requester:** the orchestrator operator (Main), at 15:30 EET on 2026-12-07.
**Depends on:** T-008 (the economy) and T-014 (the screen, approved and merged). **Queued:** it starts
after T-014 is approved and merged, not before, so T-014's screen round lands clean.

## Goal

Make one step charge upkeep once. After an end-step the ledger must move by exactly the net the step
reports, and the three places that print that number - the money chip's delta, the card's INCOME/TURN
and the ledger itself - must agree on it.

## Where this comes from

Measured while answering T-014's O-9, and ordered as a task of its own by the operator rather than
folded into the screen round. On the demo state one end-step reports `income.gold` 47 from `yield.gold`
70 less `upkeep.gold` 23, and the ledger's balance moves **24** - 47 less 23 again. `stepEconomy` debits
the upkeep (`src/core/economy.mjs:385`) and then applies an `income` figure that is already net of it.

The screen round does not fix this: T-014 changes no rules, so its chip prints the settlement's number
and the balance trails it by the upkeep. This task is the rule fix, and the operator's words are the
scope below.

## In scope

1. **One debit of upkeep per step.** The ledger movement after an end-step equals the net the step
   reports. The money chip, the card's INCOME/TURN and the ledger all agree on that number, and a test
   asserts it rather than reading it off a table.
2. **Fix it in the economy, not in the display.** If the income figure is what is net of upkeep, the
   debit is the thing that is wrong. Pick whichever side makes the arithmetic single, and say in this
   task's decision record which side was wrong and why.
3. **The invariant as a test of its own:** `balance_after - balance_before == reported net`, over a
   multi-step run that includes a step where upkeep exceeds income.
4. **No balance retuning.** If the corrected economy moves the T-013 A3 seed results materially, report
   the new numbers with the runnable thing that prints them and stop there.

## Out of scope

- Retuning a yield, an upkeep rate or a starting balance to make a number look right.
- The display: the screen already reads the settlement; if it does not after this task, that is a bug in
  this task, not a second screen round.
- The siege and attrition rule, which is RUN-003's.

## Rules that apply to this task

- Every claim of a number ships the thing that produces it: the probe, its start conditions and its
  tie-breaks.
- A green run that is green by absence is not a pass: the invariant test must be shown failing against
  the current code before it is shown passing, and the mutation named.
- The economy's rule is the record's rule: a change here is a decision record with the measured before
  and after, not a silent correction.

## Definition of done

Every criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites the
tests it ran.
