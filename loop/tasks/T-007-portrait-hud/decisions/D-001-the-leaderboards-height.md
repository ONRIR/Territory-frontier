# D-001 - the leaderboard is as tall as its rows, in portrait only

**Decision.** In portrait the leaderboard's height is `clamp(content(rows), MINIMUMS.leaderboard[1],
cap)`, and its rows share that height. The cap comes from the band the layout is given, not from the
viewport's height.

- `content(n) = 8 + 12 + 2 + 27n + 2(n-1)`: the panel's own padding (4 a side), its 12-pixel title,
  the 2 between the title and the first row, `n` rows at the natural 27, and a 2-pixel gap between
  rows. So `content(2)` is 78 and `content(8)` is 252.
- `MINIMUMS.leaderboard[1]` is 142, the floor T-003 already declares.
- `cap = inner.h - GAP - CONTENT_MINIMUMS.toast`, where `inner` is the top band below the strip
  (`inner.h = topBand.h - strip.h - GAP`) and the toast's minimum is what its own two lines need:
  6 pixels of padding, a 12-pixel title, 2, a 14-pixel detail line and 6 again, so 40 - not the 26
  the declared `MINIMUMS.toast[1]` says, which clipped the detail line (O-1 of the code round). The
  cap is what the top band leaves for the toast under the leaderboard, so the two cannot collide at
  any viewport. At 390x844 `topBand.h` is 300.82 and `strip.h` is 60, so `inner.h` is 234.82 and the
  cap is 188.82.
- `rows` is clamped to 1..8, because `drawHud` draws at most eight rows (T-003's A5, asserted by the
  adversarial test with nine nations).
- The row height is `floor((inner.h - 12 - 2 - 2*(n-1)) / n)`: the rows share the panel, they do not
  sit at 27 inside it.

**Why 27 is the natural row height.** It is the height at which eight rows fill the mockup's own
share: 8x27 plus seven 2-pixel gaps, the title and the padding is 252, against the 253 that 30% of
844 gives. So the panel T-003 has today is exactly an eight-row panel, which is why it looks
reserved with two nations in it.

**What it measures** (390x844, padding 8, so the top band is 300.82 tall and the cap is 188.82):

| Rows | Content | Height | Row height | Empty panel below the last row |
|---|---|---|---|---|
| 2 | 78 | 142 (the floor) | 59 | 0 - the two rows share the height |
| 8 | 252 | 188.82 (the cap) | 19 | 0.82 |

The 19 is the floor of 19.35: a row height is a whole number of pixels and the layout floors it. The
0.82 left under the last row is the rounding, and it is well inside the one row A1 allows.

With two nations the panel is 142 against the 253 it has today, and the 175 pixels of blank panel
O-8 measured are gone: the space the floor leaves is inside the rows, not under them.

**Why the rows share the height rather than sitting at 27 under a floored panel.** A1 says there is
never more than a row's worth of empty panel below the last row. At the floor of 142 with two rows at
27 the last row would end at 74 and the panel's inner box at 138: 64 pixels of empty panel, more
than twice a row. Sharing the height keeps the floor, keeps the rows legible, and leaves nothing
blank.

**When the band cannot hold the panels' contents, the banded arrangement is not used at all.**
The cap protects the toast; it does not protect the rail, whose five labelled buttons need more than
a short band leaves. So the banded arrangement is only taken when every box the seven panels lay out
is inside its own panel, measured rather than assumed; otherwise the layout is T-003's, which is
clean at those sizes (D-002). At 375x667 the band leaves the rail 145.18 inside its padding and the
fifth button's label ends at 160, 14.82 outside; at 320x568 it is 22.5 outside. Both fall back.

**Why `layoutHud` takes a row count and a rectangle, and not a snapshot.** T-003's D-003 says the
layout reads no snapshot, and it still does not: it takes one integer and one rectangle.
`screen.mjs` passes the nation count and the fitted map rectangle, both of which it already has.
Landscape ignores both and keeps the mockup's share, because A2 of T-003 is measured against the
mockup.
