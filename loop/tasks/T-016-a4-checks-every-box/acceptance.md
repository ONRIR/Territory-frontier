# T-016 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after verifying it.
Every box needs at least one test that would fail without the work.

## A4 reads every panel in full

- [x] **A1** Each panel's body is found by `<g>` depth, and the test asserts it found the whole body: the
      leaderboard's seven strings are all checked, and a body that does not close is a failure rather than an
      empty panel.

## A4 checks every box, not only the hits

- [x] **A2** Every `<rect>` inside a panel's body is checked against that panel's rectangle - the chip and
      control backgrounds, the card's boxes, the action bar's and the rail's, and the minimap's tiles - with the
      counts asserted, so a body that is found empty cannot pass.

## The mutation that proves it

- [x] **A3** A `translate(0,120)` on the minimap's scene makes the arrangement test fail at both viewports, and
      the failure names the minimap.

## The delta follows what ran

- [x] **A4** The money chip's delta is the movement when an accepted `end-step` ran and the nation's forecast only
      when no settlement ran at all; a step whose settlement nets zero draws `0`, and a refused command still
      leaves the screen unchanged apart from the turn. This is the reviewer's O-15 on T-014, carried here as a
      criterion rather than as a sentence in a message.
