# T-017a - the merged border and the gliding front: plan

Round 0. Records only: this round changes no `src/` or `tests/` file. It is a visual test whose purpose is to
establish how coarse 432 cells read once the hex grid stops being visible, not the accepted solution (A-044, A-048).

## What the code does today

`src/render/scene.mjs` turns every visible tile into one polygon with a `fill` and a `stroke`; the stroke is the hex
grid the player sees, and `src/ui/draw.mjs` writes those polygons into the SVG inside the panel the layout gives it.
Ownership is read from `ownership.ownerOf(tile)`, which is the engine's map and the only copy of it. A full redraw at
393x852 is 432 polygons, measured at 42.9 ms and 216,174 bytes.

## The approach

### 1. The merged outline

The outline is built from the engine's owner map, not from a second idea of where the border is:

- Every tile keeps its fill, so the territory is one flat colour per nation.
- Tiles stop carrying a stroke. That is what removes the grid inside a territory: there is no line between two tiles
  of the same nation because no tile draws a line at all.
- For each visible owned tile, each of its six edges is a **boundary edge** when the neighbour across that edge is
  missing or belongs to a different owner. All the boundary edges of one owner are emitted as one SVG path with
  several subpaths, so a nation's border is a single continuous line across the tiles it owns, with no gaps and no
  doubled strokes at tile joins.
- One path per nation, so the number of stroked elements is the number of nations (two in the demo), not the number
  of border tiles.

### 2. The gliding front

The front is drawn from the same owner map, and it never claims ground:

- At an engine step, the drawing layer diffs the owner map before the step against the owner map after it. The
  result is a set of tiles that changed owner, with the owner they changed to. This is a comparison of two states the
  engine already produces; there is no second ownership model and nothing is interpolated into the truth.
- The newly owned tiles are painted in their new owner's colour **immediately**, so at every frame the picture claims
  exactly the tiles the engine's owner map claims.
- Over the step interval the band is a glow drawn along the boundary of those changed tiles: it starts on the
  boundary the change began from and lands on the settled boundary, then fades. It is an overlay above the fills and
  below the chrome, in the palette that exists.
- Because the band paints no ground of its own, the "never paints ground that is not his" rule holds by construction,
  and so does "the settled edge stays the true edge": the settled edge is the boundary path from the owner map.

### 3. The per-frame redraw

A frame touches only what moved:

- the fills of the tiles whose owner changed in that step,
- the boundary segments of the nations whose edge moved,
- the band's path.

Everything else is left in the SVG untouched, found by the `data-tile` and `data-owner` attributes the drawing already
carries. The cost is counted in drawn elements and bytes per frame, against the full redraw's 42.9 ms and 216,174
bytes at 393x852, with the command that produced each number.

## The test plan, mapped to the criteria

- **A1, the border is the engine's truth.** A unit test takes a state, moves one tile's owner in the engine, and
  asserts the drawn boundary changes with it and only there. A second test extracts the owner of every drawn tile from
  the scene and compares it to the engine's owner map with `deepEqual`, so a picture that disagrees anywhere fails.
- **A2, no grid and one edge.** A test asserts no tile shape carries a stroke, and that the number of stroked path
  elements equals the number of nations present. The renders are inspected at all three sizes: a hex edge inside a
  territory is the failure.
- **A3, every frame honest.** The animation is stepped frame by frame in a test, and at **every** frame the claimed
  set is compared to the engine's owner map for that frame; the last frame's boundary path data is compared for exact
  equality with the settled boundary path. No sampling.
- **A4, the cost.** Counted numbers from a script, printed with the command, per frame and for the full redraw.
- **A5, seen on a phone.** Renders at 393x852, 360x800 and 844x390 at device scale 2, inspected before delivery, with
  the turn counter, the end-turn controls and the old palette labelled as still to come.
- **A6, a visual test.** Stated in this plan, in the round's decision records and in the report to Main.

## Decisions to record

- **D-001** The outline is the absence of tile strokes plus one boundary path per nation, rather than a mask or a
  second surface drawn over the grid.
- **D-002** The front is an overlay that never claims ground; the newly owned tiles are painted immediately and the
  band only decorates the boundary.
- **D-003** The band is derived by diffing the engine's own owner map across a step, never from an interpolated
  ownership of its own.
- **D-004** The per-frame redraw updates only the changed tiles, the moved boundary segments and the band, found by
  the attributes the drawing already carries.

## Risks and what is not in this task

- The palette is still the old one and the turn counter is still in the page; both are labelled in every render.
- The landscape overlay known item (A-041) is untouched: panels still sit over the board in landscape.
- A coarse lattice still quantises the border's shape; this task makes the border clean, not fine. The plan claims
  nothing about territorial.io's look.
- If the SVG path cost at 432 tiles turns out to be the frame's bottleneck, the measured numbers will say so and the
  answer is a smaller dirty set, not a bigger grid.
