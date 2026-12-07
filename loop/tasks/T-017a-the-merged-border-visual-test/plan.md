# T-017a - the merged border and the gliding front: plan

Revision 1, round 1. This round still changes no `src/` or `tests/` file: it is a visual test whose purpose is to
establish how coarse 432 cells read once the hex grid stops being visible, not the accepted solution (A-044, A-048).
What changed from revision 0 is the outline's source, the chaining, the baseline numbers, the frame's definition and
the dirty set's key. Each objection has its response in its own file.

## What the code does today, counted rather than recalled

`src/render/overlay.mjs:115` exports `boundaries({ map, ownership, size })`, which already walks the engine's owner
map and returns the boundary segments - the tile edges whose neighbour across them is missing or of a different
owner - with the higher-key deduplication that stops an internal edge being emitted twice
(`src/render/overlay.mjs:74-76`, `:107-116`), and with the map rim marked `kind: 'outer'` (`:120-133`). Three tests
pin it (`tests/unit/overlay-borders.test.mjs`). The page already draws that list: `src/ui/screen.mjs:253-266` builds
the overlay with `buildOverlay` and hands it to `drawScreen`, and `src/render/overlay-svg.mjs:80-81` renders every
segment as its own `<line>` element.

Measured on the state the page draws, at 393x852, by
`node agents/muse/evidence/t017a-a4-baseline.mjs` (output recorded in `agents/muse/evidence/t017a-a4-baseline.out.txt`,
commit `367ecb2`): **182,506 bytes, median 13.953 ms** over 25 draws after 5 warm, 432 polygons all of them stroked,
**256 `<line>` elements** and 45 `<path>` elements. So the grid and the border are both in the picture today, the
border twice over the same edges the grid draws, and the merged outline's job is to replace 256 lines, not to add to
them.

The 42.9 ms and 216,174 bytes that revision 0 called "the full redraw" were measured on the T-021 harness's played
end-of-match board (`agents/muse/evidence/t021-share-and-clock.out.txt`), which is not this state. Those numbers are
not used as a baseline anywhere in this revision. They are printed as a labelled second row by the same script, and
A4 is measured on one state only.

## The approach

### 1. The merged outline, built from `boundaries()`

One rule keeps one implementation. The outline is built from the segment list `boundaries()` already returns, and
`boundaries()` and `tests/unit/overlay-borders.test.mjs` are not touched by this task: T-004's A1 stays met exactly as
it is met today.

- Every tile keeps its fill, so a nation's territory is one flat colour.
- Tiles stop carrying a stroke. That is what removes the grid inside a territory: there is no line between two tiles
  of the same nation because no tile draws a line at all.
- **The merged path replaces `borderLayer`'s per-segment border in the page.** `borderLayer` (`src/render/overlay-svg.mjs:80`)
  stops emitting one `<line>` per segment for the nations' edges and emits one `<path>` per owner instead. The
  `kind: 'outer'` rim keeps its own treatment, and the overlays that are not borders (marks, icons, labels) are
  unchanged. No `<line>` border survives anywhere in the page: not for the nation edges and not for the rim.
- **The segments are walked into closed rings, one subpath per ring.** Subpaths inside one `<path>` are separate
  line runs: nothing joins the end of one to the start of the next, and a per-edge subpath emission would put a
  cap-to-cap meeting at every vertex, which is a hairline gap with `butt` caps and an overlap with `round` caps - the
  exact failure A2 names. So the segment list, which is unordered and carries `a`, `b`, `kind`, `from`, `to`
  (`src/render/overlay.mjs:107-133`), is chained by shared endpoints into closed rings, and each ring becomes one
  subpath, closed with `Z`, of the owner's single path. `stroke-linejoin: round` joins the vertices that remain.
- The ring cases the map actually has each get their own ring: the outer rim of the map, a hole (an enclave of
  another owner inside a nation), and a second holding (one nation, two separate territories). A nation's path
  therefore holds one subpath per ring the state forms, which is what A2's test counts.

### 2. The gliding front

The front is drawn from the same owner map, and it never claims ground:

- At an engine step the drawing layer diffs the owner map before the step against the owner map after it. The result
  is the set of tiles that changed owner, with the owner they changed to. Two states the engine already produces; no
  second ownership model, nothing interpolated into the truth (D-003).
- The newly owned tiles are painted in their new owner's colour **immediately**, so at every frame the picture claims
  exactly the tiles the engine's owner map claims (D-002).
- The band is a glow along the boundary of those changed tiles, drawn above the fills and below the chrome, in the
  palette that exists. It paints no ground of its own, so "never paints ground that is not his" holds by
  construction, and the settled edge stays the boundary path from the owner map.

### 3. The frame, and what drives it (D-005)

Nothing in the record defined a frame, and the page has no clock: `grep -rn 'requestAnimationFrame|setInterval|setTimeout' src demo/`
returns nothing at the candidate. This task defines one, so that A3 is a statement about the picture rather than
about a test's own loop:

- **A frame is one tick of a frame counter the caller advances.** The band's position is a pure function of that
  counter and the step's diff: `bandAt({ diff, frame, framesPerStep })`, exported from the drawing module and the
  same function the page will call. No wall clock, no `Date.now`, no `performance.now` inside it, so the drawing
  stays byte-reproducible for a given counter and the page's byte-identity tests keep their footing.
- **A3's test drives that exported function**, frame by frame, over a step's diff: it does not animate anything of
  its own.
- **The page's animation loop arrives with T-017b, and T-017a's implementation does not start before it.** The page
  draws a state per call today (`src/ui/screen.mjs`, T-017's D-003), and there is no loop to drive a frame counter.
  So the order is T-017b first, then this task: the loop calls `bandAt` on each animation frame with a counter
  derived from the elapsed interval, and the front glides on the owner's phone rather than only in stills. Stating
  this plainly is the point: this task does not claim the owner will see motion before T-017b lands, and its renders
  are stills of frames the function produces.

### 4. The per-frame redraw

A frame touches only what moved: the fills of the tiles whose owner changed in that step, the boundary paths of the
nations whose edge moved, and the band's path.

- **The dirty set is keyed on `data-tile` only.** `data-tile` is `q,r` and never changes; `data-owner` changes value
  on exactly the tiles a frame rewrites, so keying on it would address the element by the property being rewritten
  and the next frame's lookup would find nothing.
- **The owner is read from the engine state, not from the attribute.** `data-owner` is rewritten in the same frame as
  the fill, so the attribute never disagrees with the picture, and A3 asserts that after every frame the updated
  elements' `data-owner` equals the engine's owner for that tile.

## The test plan, mapped to the criteria

- **A1, the border is the engine's truth.** A unit test takes a state, moves one tile's owner in the engine, and
  asserts the drawn boundary changes with it and only there. A second test extracts the owner of every drawn tile
  from the scene and compares it to the engine's owner map with `deepEqual`.
- **A2, no grid and one edge.** Assertions, in this order:
  1. No `<line>` element remains in the page's border group: the count is zero, so the per-segment border cannot
     survive beside the merged path.
  2. No tile polygon carries a stroke.
  3. The number of stroked `<path>` elements for nations equals the number of nations present.
  4. **The number of subpaths in a nation's path equals the number of closed rings the state's border actually forms**,
     counted independently from the owner map for the test's own state (rim, hole and second holding each counted).
  5. **Every subpath closes**: first point equals last, after the `Z`.
  6. **Consecutive points of a subpath are edge-adjacent** on the lattice, so an unordered emission or a per-edge
     emission fails instead of passing.
  7. Mutation: emit one subpath per edge and watch 4, 5 and 6 all fail.
  The renders are inspected at all three sizes: a hex edge inside a territory is the failure.
- **A3, every frame honest.** The animation is stepped frame by frame through `bandAt`, and at **every** frame the
  claimed set is compared to the engine's owner map for that frame; the last frame's boundary path data is compared
  for exact equality with the settled boundary path; and every updated element's `data-owner` is compared to the
  engine's owner for its tile. No sampling.
- **A4, the cost.** Counted on one state only, the state the page draws, by
  `node agents/muse/evidence/t017a-a4-baseline.mjs`: per-frame bytes and elements against the 182,506-byte, 13.953 ms
  full redraw at 393x852 that the same script measures today. The played end-of-match board appears only as a
  labelled second row that is not a baseline. The script is committed with its output beside it, and the code round
  re-runs it and prints both rows.
- **A5, seen on a phone.** Renders at 393x852, 360x800 and 844x390 at device scale 2, inspected before delivery, with
  the turn counter, the end-turn controls and the old palette labelled as still to come. They land in
  `agents/muse/evidence/`, named for the task and the size, so they can be opened rather than described.
- **A6, a visual test.** Stated in this plan, in the round's decision records and in the report to Main.

## Decisions

- **D-001** The outline is the absence of tile strokes plus one boundary path per nation, built from `boundaries()`'s
  own segment list walked into closed rings, replacing `borderLayer`'s per-segment `<line>` border in the page.
- **D-002** The front is an overlay that never claims ground; the newly owned tiles are painted immediately and the
  band only decorates the boundary.
- **D-003** The band is derived by diffing the engine's own owner map across a step, never from an interpolated
  ownership of its own.
- **D-004** A frame redraws only what moved, found by `data-tile` alone, with the owner read from the engine state and
  `data-owner` rewritten in the same frame.
- **D-005** A frame is one tick of a caller-advanced frame counter; `bandAt({ diff, frame, framesPerStep })` is the
  pure function of that counter and the step's diff, the page's loop arrives with T-017b and calls it, and A3 drives
  the same function.

## Risks and what is not in this task

- The palette is still the old one and the turn counter is still in the page; both are labelled in every render.
- The landscape overlay known item (A-041) is untouched: panels still sit over the board in landscape.
- A coarse lattice still quantises the border's shape; this task makes the border clean, not fine. The plan claims
  nothing about territorial.io's look, no cell-count change and no re-scale (A-044, A-048).
- The page does not animate until T-017b lands; this task's renders are stills of frames the exported function
  produces, and the plan says so rather than implying motion the owner cannot see.
- If the path cost at 432 tiles turns out to be the frame's bottleneck, the measured numbers will say so and the
  answer is a smaller dirty set, not a bigger grid.

## Round 1: what landed

- `93c898b` the merged border: one `<path>` per owner from `boundaries()`' own segments, the per-segment `<line>`
  border gone, no tile stroke in the scene (`src/render/scene.mjs`, `src/render/svg.mjs`).
- `3fb4f64` the front as a pure function: `diffOwners`, `bandAt`, `nextFrame` in `src/render/front.mjs`, the band
  element in the drawn overlay, and six tests.
- `9e9fef0` the ring walk rewritten: directed half-edges, one ring per region, both sides of a shared edge traced
  (D-007), with A8's hole and second-holding states in `tests/unit/merged-border.test.mjs`.
- the A7 loop: `mountScreen` advances the frame counter, rewrites only the band element, and can be advanced and
  captured without a browser (`tests/unit/front-loop.test.mjs`, three tests), and the page carries `front.mjs`.

Gate at the tip: **290 tests, 290 pass, 0 fail** (`npm test` in the worktree). A4's full redraw on the demo state at
393x852, measured by `node agents/muse/evidence/t017a-a4-baseline.mjs` on this code: 145,090 bytes of SVG, median
11.602 ms over 25 draws, min 6.298, max 28.527, 0 `<line>`, 49 `<path>`, 432 polygons and 0 of them stroked. The
committed page is 211,202 bytes.

## Round 2: what the rejection changed

- O-6: the seam. Every tile polygon now strokes its own fill at 0.75 px (D-008), with `tests/unit/tile-seam.test.mjs`
  asserting stroke = fill, no unstroked polygon, zero `<line>` and one stroked path per nation at all three sizes. The
  render was checked at 4x, portrait inside a nation's interior and landscape across a border.
- O-7: A3's test, `tests/unit/claims-every-frame.test.mjs`, visiting every frame by construction, comparing the
  picture's claim with the engine's map tile by tile, the settled frame's border path for exact equality, and a
  mutation that flips one tile's claim and fails the comparison.
- O-8: the per-frame row in `agents/muse/evidence/t017a-a4-baseline.mjs`: 1 element, 3 attributes, 87 bytes of band
  path against 171,442 bytes of full redraw (ratio 0.000507), with the drawing unchanged by the frame.
- O-9: the three PNGs committed under `agents/muse/evidence/`, and the render script writing there by default.

Gate at this tip: 295 tests, 295 pass, 0 fail.
