# D-006 - In portrait the bands close on the map, so no band of page background is left over

**Raised by:** the requester, who measured a 110 pixel band of page background between the map and the minimap row
in the first dry-run of the built page, and read the bottom of the map as clipped.

## What was measured, at the round's tree

`node /tmp/measure.mjs` (the same three calls `drawState` makes: `fitCamera` -> `fittedMapRect` -> `layoutHud`) and the
drawn string itself:

| viewport | map rect | gap between the map and the next region | gaps elsewhere |
| --- | --- | --- | --- |
| 393x852 | 377.0x244.3 at (8, 303.8) | **109 px** (548.2 to 657) | 6 px |
| 360x800 | 344.0x222.9 at (8, 288.5) | **105 px** (511.5 to 616) | 6 px |
| 844x390 | 577.1x374.0 at (133.4, 8) | none | 6 px |

The map is **width-limited**: at 393 wide the board fits 377 wide and therefore 244 tall, so its height cannot grow
into the spare. The bottom band is 304 tall (548.2 to 852) and holds only the minimap (116) and the action bar (73)
plus two 6 px gaps, which leaves 109 px of page background inside the band.

**The map is not clipped.** The drawn content is 432 polygons spanning y 303.8 to 548.2, which is the fitted rect to
0.1 px, and the page carries no `clipPath` and no `clip-path` at all (0 matches in `demo/index.html`), so nothing can
cut it. The narrowing the requester saw is the last row of hexagons' own bottom points: the coloured pixel count per
row goes 372 at y=535 to 543, then 364, 277, 191, 104, and 0 at 549 - a four pixel taper, which is what a row of
hexagons looks like at its own lower vertex.

## The change, as built

The map band becomes a panel of the layout (`mapArea`), drawn with the same surface, border and corner radius as
every other region. Its top edge is the lowest edge of the panels above it and its bottom edge is the top of the
minimap row, both inset by the layout's 6 px gap, and the map keeps the whole-board fit and is centred inside it.
The slack the fit leaves is therefore inner padding inside a frame the player can see, not a band of page
background between two regions. `layoutHud` returns `mapFrame` (the band) and `mapOffset` (how far the drawing
moves the scene so the map is centred in it); the drawing applies that offset and never a number of its own.

Measured at the three sizes by `agents/muse/evidence/t017-bands.mjs`:

| size | band | map drawn | padding l/r | padding t/b |
| --- | --- | --- | --- | --- |
| 393x852 | y 309.8..651.0, h 341.2 | y 358.3..602.6 | 8.0 / 8.0 | 48.4 / 48.4 |
| 360x800 | y 294.5..610.0, h 315.5 | y 340.8..563.7 | 8.0 / 8.0 | 46.3 / 46.3 |
| 844x390 | the map's own rect, y 8..382 | unchanged | 0 | 0 |

The 109 px band at 393x852 and the 105 px band at 360x800 are gone; what is left between regions is the layout's
own 6 px gap. In landscape the map already fills the device under the chrome, so the band is the map's own
rectangle and nothing moves.

**Panels size to what they print, and the slack goes to the band.** The card's field rows are spread over the room
it has (at 393x852 they sit at +16, +68, +120 and +172 from its inner top, a 52 px step derived from the space, not
a fixed 24) and its two button rows anchor to its bottom edge. The toast sizes to the two lines it draws (40 px)
and sits on the band's bottom edge instead of stretching to fill the column.

**What it costs, and what bounds it:** the right column now has page background between the leaderboard's bottom
(208) and the toast's top - 55.8 px at 393x852 and 40.5 px at 360x800 - and T-003's A2 measures the top band at
87.8% rather than its 90%. The operator ruled on 19:27 that this is a deliberate footer (the nations list at the top
of the column, the turn status at its bottom, the space between them the column's own spacing) and required the gap
to be bounded rather than the percentage lowered on its own: hud-layout's A2 asserts the gap is at most 56 px at
393x852 and at most 41 px at 360x800, and lowers the top band's coverage floor to 87% alongside that bound. A future
change that grows the gap fails the test; it cannot ride the lower percentage.

**The band overlaps nothing in portrait.** In landscape the band is the map's own rectangle, which the map fills
under the chrome, so overlap there is intended; the tests say so where they permit it and assert positively that a
portrait band intersects no panel.

**Why not grow the bottom row, or the panels:** a minimap at the board's aspect ratio would be 140x219 with a
stretched preview, and growing the card, rail and leaderboard to 347 puts the empty space inside three panels
where nobody can measure it. Both were refused.

**How it is proved:** the band script above, runnable from the repo root and reporting the band, the drawn map and
all four paddings at each size; hud-layout's A2 measuring the bands of the rectangle the map is DRAWN at (the fit
is unchanged, only the origin moves) and asserting the drawn map is centred in its band to within a pixel and
still inside the viewport; and the rect accounting in screen-arrangement, where the frame is one more panel body,
counted once, with backgrounds still 2 and plates still 4.
