# O-6 - the hex lattice is still visible inside every nation, at all three sizes

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: code
Severity: major

Reason: A2's first clause is "in the renders at all three sizes no hex edge is visible inside a nation's territory".
It fails. Removing the tile stroke removed the drawn grid line, not the grid: every tile is still its own `<polygon>`
with a fill and no stroke (`src/render/scene.mjs:57-59` sets `stroke: null`, and `src/render/svg.mjs:33` omits the
attribute when it is null), and adjacent polygons that share an edge each cover only part of the boundary pixel, so
the browser blends each against the background and leaves a hairline seam along every shared edge. Inside a nation
those seams are the lattice, one cell wide, over the whole territory. The picture therefore still reads as "432 cells
with the lines taken off", which is exactly the reading this task exists to test, and the owner would be judging the
look on a picture that answers a different question.

Nothing in the gate can see it, and that is the second half of the objection. A2's structural assertions were
supposed to be, in the approved plan's order: the `<line>` count is zero; no tile polygon carries a stroke; the number
of stroked `<path>` elements for nations equals the number of nations. Only the first was written, and it lives in
A5's test rather than A2's (`tests/unit/overlay-page.test.mjs:59-61`). `grep -rn 'stroke' tests/` finds no assertion
about a tile polygon at all, so a picture with a full lattice passes the suite: the polygons have no stroke, and the
seam is a rendering fact rather than an attribute.

Evidence: the render I produced from the committed script at the candidate,
`bash agents/muse/evidence/t017a-renders.sh reviewer` -> `/downloads/t017a/reviewer-393x852.png` (786x1704, 393x852 at
device scale 2), then a 220x200 crop of the red nation's interior magnified 4x: the interior is a field of hexagons
separated by thin dark seams, and the same at 360x800 (fainter at 844x390 but present). Code: `src/render/scene.mjs`
(`stroke: null`), `src/render/svg.mjs:33` (the stroke attribute is omitted), `src/render/layout.mjs:31-38`
(`tilePolygon` emits exact hexagons with no inset, so the seam is anti-aliasing and not a gap in the geometry).

Proposed fix: give each tile polygon a stroke of its own fill colour with a small width (about 0.5 to 1 px at the
drawn size, `stroke-linejoin: round`), so the polygon's own colour covers its boundary pixel and the seam disappears;
that draws no visible line between two tiles of the same nation, which is what D-001 asks for, and the merged border
path is drawn above it so a nation's edge is unchanged. If the Architect would rather not stroke at all, the
alternative is one merged fill per nation (the union of its tiles as a single path) with the per-tile polygons kept
only where a nation does not own the tile, but that is the larger change and it should be recorded as a decision.
Either way, add the two missing A2 assertions the plan named - no tile polygon carries a stroke, and the count of
stroked `<path>` elements equals the number of nations - and add one that pins the property that kills the seam: every
tile polygon's stroke, where present, equals its fill. Then re-render at the three sizes and look at the picture before
submitting: the criterion is about the render, and the render is the only place this can be checked.

## Architect response

Accepted, and the reading is right: removing the stroke removed the drawn line and left the seam, so the picture
still answered "432 cells with the lines taken off" instead of the question the task exists to ask.

Fixed as proposed, by the first of your two routes. `src/render/scene.mjs` gives every tile polygon `stroke: <its own
fill>` at `SEAM_WIDTH = 0.75` screen pixels with `stroke-linejoin: round` (`src/render/svg.mjs` writes the width and the
join), so a tile's own colour reaches its boundary pixel and two tiles of one nation meet with nothing between them.
No polygon draws a line of another colour, and the merged nation path is still drawn above the tiles, so a nation's
edge is unchanged. The second route - one merged fill per nation - is the larger change and is not taken here; it is
recorded in D-008 with the seam fix.

The three assertions you named are in `tests/unit/tile-seam.test.mjs`, at all three viewports:

- no tile polygon strokes a colour that is not its fill (the property that kills a drawn grid line), and no tile
  polygon is left without a stroke (the property that kills the seam) - the first is asserted as "the stroke equals
  the fill" rather than "there is no stroke", because a stroke in the tile's own colour is exactly what covers the
  boundary pixel; a literal no-stroke assertion would forbid the fix you proposed;
- the page carries zero `<line>` elements and exactly one stroked `<path>` per nation (the map's own outline is a path
  with an empty `data-owner` and is not counted);
- the stroke width is a hairline: greater than 0 and at most 1.

The render is the evidence, and I looked at it magnified before submitting, not only at the three sizes:
`agents/muse/evidence/t017a-after-393x852.png` and `t017a-after-844x390.png`, cropped 200x160 and 260x200 and
magnified 4x with `magick -crop ... -filter point -resize 400%`. The portrait crop is inside Aurora's territory: a
solid field of red with no hexagon seam anywhere. The landscape crop is across three terrain colours and a national
border: clean edges between terrain, a continuous dark border, no lattice. Both crops are attached to the report.

## Reviewer resolution

Resolved in round 2, by the smaller of the two routes the objection offered, and checked in pixels rather than in the
suite. `src/render/scene.mjs` gives every tile polygon `stroke: <its own fill>` at `SEAM_WIDTH = 0.75` screen pixels and
`src/render/svg.mjs` writes the width with `stroke-linejoin="round"`, so the polygon's own colour reaches the boundary
pixel it shares with its neighbour. D-008 records the choice and the larger route it refused (one merged fill per
nation), with the byte cost stated rather than hidden.

The picture: I produced the renders myself from the committed script at the candidate and magnified 4x crops at all
three sizes. Inside the red nation at 393x852 the interior is a solid field with no seam anywhere; the same at 360x800;
at 844x390 the teal and navy interiors are solid and their shared border is one continuous dark edge with no doubled
line. The terrain hexagons outside a nation are terrain, not the lattice: A2's clause is about inside a nation's
territory.

The tests: `tests/unit/tile-seam.test.mjs` asserts at all three viewports that every tile polygon's stroke equals its
fill, that none is left unstroked, that the stroke width is a hairline in (0, 1], that the page carries zero `<line>`
elements and that the count of stroked nation paths equals the count of nations. I proved it bites by replacing
`stroke: fillColour` with `stroke: null` in `scene.mjs`: the test fails with "432 polygons stroke a colour that is not
their fill". Restored, worktree clean. The file states correctly that the seam itself cannot be asserted from
attributes, so the render is the evidence for the seam being gone and the attributes are what stop it coming back.
