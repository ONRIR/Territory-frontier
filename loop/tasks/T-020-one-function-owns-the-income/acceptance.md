# T-020 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after verifying it.

## One function owns the income

- [ ] **A1** `stepEconomy`'s affordable branch takes its income from `nationIncome`, so one function computes the
      number the settlement reports, the card prints and the ledger moves by - and a test fails if the two
      computations ever diverge. The test must bite: a charge or a resource that one home knows and the other does
      not makes the settlement's reported income and the card's drawn income differ, and the test fails naming
      both numbers. The refused branch keeps its tiles-only arithmetic and the existing gate stays green.
