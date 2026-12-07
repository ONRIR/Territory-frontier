# D-008 - The seam is covered by each tile's own fill, not by a second fill per nation

**Choice.** Every tile polygon strokes its own outline in its own fill colour, `SEAM_WIDTH = 0.75` screen pixels wide,
`stroke-linejoin: round` (`src/render/scene.mjs`, `src/render/svg.mjs`). The stroke draws no line: it is the fill, and
its only job is to reach the boundary pixel that a filled polygon alone leaves to the background.

**Why the seam existed.** Removing the tile stroke removed the drawn grid line and not the grid (the reviewer's O-6).
Two adjacent polygons each cover part of the edge they share and each is blended against the background along it, so a
hairline of background is left along every shared edge - the lattice, one cell wide, across the whole of a nation's
interior. It is a rendering fact, so no attribute in the old output could see it, and no test failed while the picture
still answered "432 cells with the lines taken off".

**Refused.** One merged fill per nation (the union of its tiles as a single path, with the per-tile polygons kept only
for unowned ground). It removes the seam by construction and it is the larger change: the fill layer would stop being
one polygon per tile, the owner-coloured fill and the ownership claim would no longer be the same element, and the
drawn claim A3 reads (`data-owner` per tile polygon) would have to be rebuilt from a second structure. It is the right
change if the lattice ever needs to disappear for another reason; it is not the change this visual test needs, and the
owner judges the coarse reading, not the fill layer's shape.

**Consequence.** Nothing visible is drawn between two tiles of one nation, and a nation's edge is still the merged path
above the tiles. The picture costs more bytes - the drawn screen went from 145,090 to 171,442 bytes at 393x852 - and
that is stated with the A4 numbers rather than hidden. The seam itself cannot be asserted from attributes, so the test
asserts the two properties that stop it coming back (every polygon strokes its own fill; none is left unstroked) and
the render, magnified 4x, is the evidence for the seam being gone.
