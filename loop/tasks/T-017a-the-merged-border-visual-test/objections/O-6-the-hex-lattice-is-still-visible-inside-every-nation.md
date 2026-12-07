# O-6 - the hex lattice is still visible inside every nation, at all three sizes

Status: OPEN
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
