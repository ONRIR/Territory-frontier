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

## The change

The map is placed so that the bottom band exactly holds its row, and the top band's panels absorb the rest. At
393x852 that means the map sits at y 407 to 651, the minimap at 657 and the action bar at 779 to 852, with the card,
the rail and the leaderboard growing to fill the top band. No panel moves between bands, so no criterion is
re-baselined, and no panel changes its share of the viewport width.

**Why not grow the bottom row instead:** the minimap would become 140x219 and its preview would be stretched, and the
action bar would grow to 176 tall. A stretched map preview is a worse defect than the one being fixed.

**What it costs:** the map's position is no longer the viewport's vertical centre in portrait, so the placement has to
be decided with the layout rather than before it: `fittedMapRect` centres the map, and this decision offsets it by the
height the bottom row does not use. The change is in the placement step, not in `layoutHud`'s panel arithmetic.

**How it is proved:** a test that walks the three sizes and asserts that the vertical gap between the map's own rect
and the next region down is the layout's gap (6 px) rather than a band, and that no run of page background taller than
twice the gap exists between regions; plus the portrait measurement in the round's report, in the same counted terms.
