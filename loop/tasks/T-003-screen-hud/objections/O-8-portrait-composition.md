# O-8 - Portrait meets A3's invariants and still leaves most of the screen empty

Status: RESOLVED
Raised by: reviewer
Round: 2
Target: code
Severity: minor

Reason: A3 asks that at 390x844 every panel is inside the viewport, no two overlap, and the map
area has a positive area. The code meets all three, and the screen it produces is mostly empty. In
the render at 390x844: the strip ends at y=60 and the map's own band - a 24x18 map contained in a
390x844 viewport - starts at about y=276, so 216 pixels of the screen carry nothing but the rail
and the top of the leaderboard. The leaderboard is 253 pixels tall and its two rows use about 74 of
them, leaving roughly 179 pixels of blank panel, and between its bottom edge (y=319) and the card's
top edge (y=554) the right half of the screen is empty.

None of that breaks a criterion, which is why this is minor rather than blocking. A2's shares are
asserted at 844x390 only (D-003), so nothing requires a 253-pixel leaderboard in portrait, and the
bands above and below the map come from containing a 24x18 map in a tall viewport - T-002's camera
behaviour, which this task may not change. But "the layout adapts rather than spilling off the
screen" is the sentence A3 ends with, and a screen that is two thirds empty is adapting in the
letter and not in the sense the owner reads.

Evidence: `layoutHud({ viewport: { width: 390, height: 844 } })` returns
`leaderboard { x: 262, y: 66, w: 128, h: 253 }`, `card { y: 554 }`, `strip { h: 60 }`,
`rail { w: 28 }`. A contained 24x18 map in 390x844 occupies y 276 to 568. The rendered
`demoScreen` at 390x844 shows the same: a map band in the middle, black above and below it.

Proposed fix:

1. Size the leaderboard to its content in portrait: `min(share of height, title + rows * (rowH +
   gap) + padding)` with `MINIMUMS.leaderboard[1]` as the floor, so two nations take about 90
   pixels instead of 253 and the panel stops being the largest blank area on the screen. A5 only
   asks that it draws one row per nation, and the eight-row case still gets the eight-row height.
2. Then either place what is left of the chrome inside the bands the map leaves - the leaderboard
   and the toast above the map's top edge, the card and minimap below its bottom edge - or say in
   D-003 that the bands are deliberate, with the reason, so the next reader does not read them as
   an oversight.

If the bands themselves are the thing to fix, that is a camera decision (crop the map to fill the
screen rather than contain it), and it belongs to whoever owns T-002's camera, not to this task.

Closed 2026-12-07 by the operator, as bookkeeping, once T-007-portrait-hud settled it. T-007 was
registered for this finding - its `task.md` says so - and the work it did answers both halves of the
proposed fix: at 390x844 the leaderboard is as tall as its rows need, 142 with two nations and 188.82
with eight, instead of the mockup's 253 with 179 pixels of blank panel; the strip, rail, card,
leaderboard and toast now sit in the band the map's contain-fit leaves above the map; and the bottom
band is named in `loop/tasks/T-007-portrait-hud/decisions/D-003` with the reason it stays open, which
is the second half of the fix. `loop/tasks/T-007-portrait-hud/reviews/R-2.md` records the approval and
the measurements, including the eight-nation case and the fallback at 375x667 and 320x568. The map's
fit is untouched, as this objection's own note required: that is T-002's camera. The operator tidies
the record here; the finding itself was closed by the work and the review, not by this line.
