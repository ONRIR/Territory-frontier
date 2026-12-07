# D-001 - The merged outline is the absence of a tile stroke, plus one boundary path per nation, built from `boundaries()`

**Choice.** Tiles keep their fill and lose their stroke; each nation's border is one SVG `<path>` whose subpaths are
the closed rings of that nation's boundary, and the segment list it is built from is the one `boundaries()` already
returns (`src/render/overlay.mjs:115`) rather than a second scan of the tiles. The rings are found by walking that
list by shared endpoints, one subpath per ring, each closed with `Z`, joined with `stroke-linejoin: round`. The
merged path **replaces** `borderLayer`'s per-segment `<line>` border in the page
(`src/render/overlay-svg.mjs:80-81`): the lines go, the path arrives, and no `<line>` border survives.

**Refused.** A fresh scan of the tiles in the drawing layer, which is what revision 0 of this plan described. It is a
second implementation of a rule that already has one, with one set of tests (A-039), and it is not harmless: the scan
revision 0 described omitted `boundaries()`'s deduplication rule - it follows only the three of a tile's six
directions whose neighbour has a higher (q, r), so an internal edge is emitted once and never twice
(`src/render/overlay.mjs:74-76`, `:107-116`) - and a scan without it emits every internal edge twice and draws the
doubled border A2 forbids. Also refused: a mask or a second surface drawn over the grid to hide it, which costs a
full-surface element on every frame and puts a second idea of "inside a nation" next to the owner map; and a per-edge
subpath emission, which is not one continuous edge at all - subpaths do not chain, so every vertex becomes a cap-to-cap
meeting, a hairline gap with `butt` caps and an overlap with `round` caps.

**Consequence.** One rule, one implementation, one set of tests: `boundaries()` and
`tests/unit/overlay-borders.test.mjs` are untouched by this task and T-004's A1 stays met as it is met today. No line
is drawn between two tiles of the same nation because no tile draws a line at all, and a nation's border is a set of
closed rings whose position is a fact of the owner map: the rim, a hole and a second holding are each a ring, and A2
counts them.
