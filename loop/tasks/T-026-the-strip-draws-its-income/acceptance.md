# T-026 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after verifying it.

## The strip reads the income

- [ ] **A1** In a state that carries a charge on a resource other than gold and food - a temporary third row in `UPKEEP`,
      which the round reverts - the strip's drawn delta for that resource equals the settlement's reported income for it and
      `nationIncome`'s, and a mutation that puts the gross yield back on that one resource fails the test naming both numbers.
      The per-resource exception in `snapshot.mjs` is gone: no branch tests which keys `UPKEEP` happens to carry.

## Nothing else moves

- [ ] **A2** `drawState`'s output is byte-identical to the parent commit's for every state the tree already draws, compared
      in the round rather than asserted, so the only behaviour that changes is the one that was wrong.
