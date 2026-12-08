# T-020b acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after verifying it.

## The recipe is the run

- [ ] **A1** The docstring in `tests/unit/screen-arrangement.test.mjs` states, for each of the two mutations, the
      failure it actually produces, and both statements are verified by running them at the round's tree with the
      failure text quoted in the record: one dropped `</g>` fails the body's exact count (456 rects against 434, measured at `a68b93beeb`), and
      dropping the minimap's `</g>` and the `data-hud` group's `</g>` together fails with "the minimap panel's group
      never closes". No assertion, threshold or test body changes, and the gate stays green with the same test count.
