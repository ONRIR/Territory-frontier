# T-006 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after
verifying it. Every box needs at least one test that would fail without the work.

## The guard compares one coordinate space

- [ ] **A1** The overlap guard compares boxes in one coordinate space, and a fixture exists that
      fails before the fix and passes after it. The fixture is a map whose two nations' territories
      interleave - a checkerboard of owned tiles - so both nations have acceptable label boxes in
      the same place. The test asserts every visible nation is labelled, `flagged === 0`, and no
      two label boxes overlap; run against the code before the fix it reports the overlapping pair.

## Nothing else moves

- [ ] **A2** No other T-004 criterion moves: on the demo the page's SVG is byte-identical before
      and after the fix at 844x390 and at 390x844, because the guard never fires there, and every
      test file T-004 added passes unchanged.
