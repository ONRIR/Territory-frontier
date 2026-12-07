# D-002 - what goes in the bands, and why that arrangement

**Decision.** In portrait the top band holds the strip, the rail, the nation card and the
leaderboard, with the toast under the leaderboard; the bottom band keeps the minimap and the action
bar where T-003 put them. Every rectangle is computed from the band the layout is given and from the
panel minimums; the numbers below are what those formulas produce at 390x844, kept as a check on the
formulas rather than as inputs to them.

| Panel | Rectangle at 390x844 | Formula |
|---|---|---|
| strip | 0, 0, 390 x 60 | two 30-pixel rows, unchanged |
| rail | 0, 66, 28 x 234.82 | the top band under the strip; width is the rail minimum |
| card | 34, 66, 170 x 234.82 | fills the band's height; width is the viewport less the rail, the right column and two gaps |
| leaderboard | 210, 66, 180 x 142 | right column width; height from D-001 |
| toast | 210, 214, 180 x 86.82 | under the leaderboard, filling the rest of the band |
| minimap | 250, 650, 140 x 115 | unchanged |
| action bar | 35, 771, 320 x 73 | unchanged |

The right column's width is `max(MINIMUMS.leaderboard[0], MINIMUMS.toast[0])`, 180, because the
toast's floor is the wider of the two, so the column that holds both is wide enough for both. The
card's width is `vw - railW - GAP*2 - rightW`: 390 - 28 - 12 - 180 = 170, and its height is
`topBand.h - strip.h - GAP`, the same 234.82 the rail gets.

**Why this arrangement and not another.** It is the one that puts a band past the 90% A2 asks for
without growing a panel beyond what its content uses. Measured, band by band, with the panels as
they are after the change:

| Band | Covered |
|---|---|
| top | 94.7% (strip 23,400 + rail 6,575 + card 39,919 + leaderboard 25,560 + toast 15,627 of 117,318) |
| bottom | 33.6% (minimap 16,100 + action bar 23,360 of 117,318) |

The alternative - the card staying in the bottom band, the leaderboard and toast in the top - was
measured too: top 60.7%, bottom 73.8%. Neither band reaches 90% that way, so it satisfies A2 only
by naming both bands, and it leaves the leaderboard's column with a blank tail above the map, which
is the look O-8 objected to.

**A narrow portrait gets a narrow card, not a broken screen.** Every rectangle is derived, so at 320
wide the card falls to 100 and the right column keeps its 180: inside the viewport, no overlap, and
below the card's own minimum. That is the honest outcome of a 320-wide screen with a rail, a
leaderboard and a toast that all have floors; the alternative is a card that overflows, which is
worse. At 320x568 the top band is 185.5 tall, so D-001's cap (87.5) is below its floor and wins, and
the toast keeps its 26 pixels under a shorter leaderboard. No panel leaves the viewport and no two
intersect, which is what the narrow case in the test plan measures.

**What this does not do.** It does not move the map, the minimap or the action bar, and it does not
touch landscape. The card and the leaderboard keep their own internal layouts; only their rectangles
change, and both are at or above their minimums at the demo's viewport.
