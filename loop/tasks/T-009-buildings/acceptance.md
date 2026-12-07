# T-009 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after
verifying it. Every box needs at least one test that would fail without the work.

## Building and refusing

- [ ] **A1** Building a type on a tile the nation owns deducts the record's cost and leaves the tile
      carrying that building at level 1. Four refusals - a tile it does not own, a tile that already
      carries a building, a level above five, and a cost it cannot pay - each leave the serialised
      state byte-identical and each report a reason.

## Levels

- [ ] **A2** Each level costs more than the one before it, a building stops at level 5, and upgrading
      a tile with no building is refused rather than creating one.

## The economy reads them

- [ ] **A3** A building changes the nation's income and upkeep by the amount the decision record
      states: the test compares the same state with and without the building and asserts both the
      difference and that the tiles' own contribution did not move.

## Upkeep has a consequence

- [ ] **A4** Every building adds upkeep, and a nation that cannot pay its upkeep has the outcome the
      decision record defines - tested, and never a silently negative stock.
