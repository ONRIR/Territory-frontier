# T-007 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after
verifying it. Every box needs at least one test that would fail without the work.

## The leaderboard's height

- [x] **A1** At 390x844 the leaderboard is as tall as its title and its rows need, with the
      minimum `layout.mjs` already declares as the floor and never more than a row's worth of
      empty panel below the last row. With two nations it is shorter than the mockup's 30% share;
      with eight it is tall enough for eight rows. At 844x390 its height is unchanged from T-003.

## The bands the map leaves

- [x] **A2** At 390x844, the map is contain-fitted, so it leaves bands (the viewport minus the
      fitted map rectangle). Every band whose area is at least 2000 square pixels is either
      covered by chrome to at least 90% of its area, or named in a decision file with a stated
      reason, and the set of bands named in the decision file is exactly the set that is not
      covered - a reason cannot be given for a band that is in fact used.

## Nothing that is a camera change

- [x] **A3** The map is not re-fitted, cropped, zoomed or letterboxed: at 390x844 the fitted
      rectangle is what T-002's `fitViewport` returns for the demo map and the page's padding, and
      it is the rectangle the page actually draws. At 844x390 every panel is exactly where T-003
      put it, so the landscape composition does not move.
- **Renumbered**, 2026-12-07, at the operator's direction: this task was registered as T-005 and is
  now T-007, so that T-006-label-overlap runs first. The criteria above are unchanged.
