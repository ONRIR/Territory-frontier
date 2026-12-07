# T-017a acceptance criteria

Drafted by the Architect from Main's order of 20:05 EET on 2026-12-07 and the owner's direction (A-043, A-044), for
Main to correct where it misstates his intent. The Architect may not edit this file after that; the Reviewer ticks a
box only after verifying it. Every box needs at least one test or measurement that would fail without the work.

## The border comes from the engine's truth

- [ ] **A1** The merged border is drawn from the engine's owner map and nothing else: a test changes one tile's owner
      in the engine state and the drawn border changes with it, and a test compares the drawn ownership set with the
      engine's owner map at the same state and finds them equal.

## No grid, one edge

- [ ] **A2** In the renders at all three sizes no hex edge is visible inside a nation's territory, and the border of a
      nation is one continuous edge across the tiles it owns, with no gaps or doubled lines at tile joins.

## The front moves without lying

- [ ] **A3** At every animation frame, not at a sample of frames, the tiles the picture claims as owned equal the
      engine's owner map for that frame's time; and at the end of the animation the drawn edge is identical to the
      settled border. A frame that cannot pass this is wrong, not the test.

## The cost, counted

- [ ] **A4** A per-frame redraw touches only the moving band and the tiles it touches, stated as counted numbers with
      the command that produced them, against the full redraw measured at 393x852 (42.9 ms, 216,174 bytes).

## Seen on a phone-sized picture

- [ ] **A5** Renders at 393x852, 360x800 and 844x390 at device scale 2, inspected by the Architect before delivery,
      carrying the turn counter, the end-turn controls and the old palette labelled as still to come.

## A visual test, and nothing more

- [ ] **A6** The plan and the round's records state that this is a visual test whose purpose is to establish how coarse
      432 cells read, and that it is not the accepted solution: no cell-count change, no re-scale, no change to the
      engine's ownership unit, and no claim that it delivers territorial.io's look.
