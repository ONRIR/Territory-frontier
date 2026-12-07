# T-015 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after
verifying it. Every box needs at least one test that would fail without the work.

## One debit of upkeep

- [ ] **A1** After an end-step the ledger moves by exactly the net the step reports: the balance after
      less the balance before equals `outcome.income.gold` for that step, asserted directly from the
      step's own outcome rather than from a recomputed formula.

## The three surfaces agree

- [ ] **A2** The money chip's delta, the card's INCOME/TURN and the ledger's movement are one number on
      the drawn screen, read from the drawn text and the state, not from the snapshot's table.

## The invariant over a run, and a step that costs money

- [ ] **A3** Over a multi-step run the invariant holds at every step, including one where upkeep exceeds
      income: the reported net is negative, the balance falls by exactly that amount, and the screen
      prints the negative figure rather than a zero or a positive one.

## No retuning, and the old numbers re-measured

- [ ] **A4** No yield, upkeep rate or starting balance is changed in this task, and the T-013 A3 seed
      results are re-measured with the runnable probe: unchanged, or reported with the new numbers and
      the work stopped there.
