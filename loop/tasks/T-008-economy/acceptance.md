# T-008 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after
verifying it. Every box needs at least one test that would fail without the work.

## The stocks and the spending

- [ ] **A1** Every resource a nation holds is a non-negative integer, and spending more than it holds
      is refused without changing any stock: the refused spend leaves the serialised state
      byte-identical.

## The income

- [ ] **A2** Income and upkeep are a pure function of the state: the same state produces the same
      totals twice, a nation that owns no tiles earns nothing, and a nation owning twice the same
      land earns twice as much gold at the same tax level.

## The tax level

- [ ] **A3** The tax level takes exactly three values, and moving it moves gold income and stability
      in opposite directions, each asserted separately. A level that is not one of the three is
      refused, not clamped to the nearest.

## The numbers have a source

- [ ] **A4** Every resource's income comes from a stated source in a decision record, and the record's
      numbers are the ones the code uses: the test derives a nation's expected income from the
      record's table and the tiles it owns and compares it with what the module reports.
