# D-001 - The merged outline is the absence of a tile stroke, plus one boundary path per nation

**Choice.** Tiles keep their fill and lose their stroke; each nation's border is one SVG path assembled from the tile
edges whose neighbour across them is missing or of a different owner, emitted as subpaths of a single path per owner.

**Refused.** A mask or a second surface drawn over the grid to hide it. It costs a full-surface element on every
frame, it hides the grid instead of not drawing it, and it puts a second idea of "inside a nation" in the picture next
to the owner map, which is exactly the drift A-039 forbids. A per-tile stroke with only the interior ones dropped was
also refused: the element count then grows with the length of the border rather than with the number of nations, and
tile joins leave the doubled strokes and hairline gaps that a single path does not have.

**Consequence.** No line is drawn between two tiles of the same nation because no tile draws a line at all, and the
border of a nation is one continuous edge whose position is a fact of the owner map.
