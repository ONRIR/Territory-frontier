# Plan - T-004 map overlays (revision 2, round 1)

The map layer the owner reads first: the borders between nations, one label per nation, and unit
icons for land, sea and air. Everything is drawn by our own code from our own path data, culled
with the map, and stable across runs.

## What changed in revision 2

| Finding | Change |
|---|---|
| O-1 | The composition touch is allowed, and `task.md`'s out-of-scope bullet is amended at the operator's order to say so - one path, the one T-003 verified: `drawScreen` takes an optional overlay fragment and draws it inside the map's own `<svg>`, `demoScreen` builds that fragment, and no panel, layout, palette or drawing rule changes. The plan's own "Not doing" bullet, which contradicted the approach, now matches. The amendment is the operator's, not mine: the exact bullet is quoted below so the record shows why the words changed. |
| O-2 | Labels are for visible nations only: a nation with no visible tile gets no label at that camera, which mirrors A4's culling. A2 is clarified to say so (same dated Clarifications section as A3), the label test runs three cameras and the third is chosen so at least one nation is fully off screen, and there is no edge-clamped pointer label - if the owner ever wants every nation labelled at every zoom, that is a design change the operator takes to him. |
| O-3 | A shared coastal water tile belongs to one nation: the one with the most owned neighbours, ties broken by player id, one mark per hex. D-004 states the rule and the test checks the partition rather than the code that builds it. |
| note: D-001 at the map edge | Made explicit. A direction with no tile beyond the grid is an outer edge and is drawn; an owned tile meeting an unowned one is a boundary and is drawn. That second half is intended: the owner sees a border wherever his land meets neutral ground, and the test now asserts both halves separately. |
| note: the icon ratios, rendered | Rendered before the code round, and the render changed the ratios. See "What the render showed" below. |

## Understanding

T-002 draws tiles. T-003 puts the interface around them. This task draws the three things a player
reads *off the map*: where one nation ends and the next begins, who is where and how big they are,
and what forces are standing on the ground. The mockup shows flags and sprites for those; neither
comes into the repository, so a nation's mark is a colour swatch from the same palette its
territory uses, and every unit mark is a path of our own.

Two constraints shape the design more than anything else in `acceptance.md`:

- **Every boundary exactly once.** A stroke per hex would draw each shared edge twice - once from
  each side - which doubles the ink on every internal border and makes a boundary look different
  from an outer edge. So the unit of drawing is the *lattice edge*, keyed canonically, and the
  boundary set is computed from the owners on the two sides.
- **Nothing that is a camera change.** The overlay is composed inside the same `<svg>` the map is
  drawn in, using the same camera and the same screen shift, so a border cannot drift from the
  tiles it separates and a label moves with its territory.

## Approach in one paragraph

Two new modules under `src/render/`, in data order: `overlay.mjs` turns `{ map, ownership, camera,
viewport, nameOf, seed }` into a plain data structure - `segments`, `labels`, `icons`, `stats` -
with no SVG in it; `overlay-svg.mjs` turns that structure into elements with fixed attribute order
and two decimals. `src/ui/screen.mjs` builds the overlay in `demoScreen` and hands the fragment to
`src/ui/draw.mjs`, which draws it inside the nested map `<svg>` after the tiles, so it sits on the
map and moves with it. `demo/build.mjs` inlines the two new modules.

That is the whole of the change to existing files, and it is the seam the operator amended
`task.md` to allow. The bullet now reads:

> - Any change to `src/core/`, to T-002's modules beyond what an overlay needs, or to T-003's HUD
>   beyond the one additive seam this task needs: `drawScreen` taking an optional overlay fragment
>   and drawing it inside the map's own `<svg>`, and `demoScreen` building that fragment. No panel,
>   layout, palette or drawing rule changes.

## What the render showed

I built the planned overlay over the demo map at 844x390 and looked at it before writing this
revision - borders, icons at the planned ratios, no labels. Three things came out of looking:

- **The demo's coasts are short.** The two 40-tile nations have **3 and 7** coastal water tiles, not
  the thirty-odd a territory's edge suggests, because most of the map is land and the territories
  are inland. At one sea icon per six coastal tiles the demo would show one sea mark per nation, so
  the sea ratio is **one per three**, and the minimum of one applies only when the set is not empty
  - a nation with no coast gets no sea icon, which A3 requires and my first draft would have broken.
- **A bare mark on a coloured tile disappears.** A dark red icon on a red territory, or a teal one
  on teal, is invisible at 11 pixels. Each icon now sits on a dark backing disc of its own, so it
  reads against any terrain, and it is drawn at `1.1 * camera.size` rather than `0.8`.
- **The borders read well.** 256 segments over the demo map, each drawn once, and the territory
  edges are visible without the map turning into a grid.

The numbers in D-004 are the measured ones, not the estimated ones.

## Decisions

| Id | Decision |
|---|---|
| D-001 | The unit of a border is the lattice edge between two tiles, keyed canonically (`q,r` of the lower tile then the higher), and each edge is drawn at most once. An edge is a boundary when the two sides have different owners - **including one side owned and the other owned by nobody** - and when a direction leads off the grid the edge is an **outer edge** and is drawn too. The set is computed by walking every tile and only the three directions that lead to a tile with a higher key, so no edge can be visited twice by construction, and the test recomputes the set independently, by shared-edge midpoint rather than by the same walk. |
| D-002 | A label is one box per **visible** nation: a colour swatch, the nation's name and its value, drawn inside that nation's own territory. A nation with no tile in the camera's visible rectangle gets no label at that camera (A2, clarified). Placement is deterministic: nations are placed in leaderboard order (largest value first); each nation's candidate anchors are its **visible** tiles, ordered by distance from the centroid of its territory, then by `q`, then `r`; at each candidate the box is tried at three widths (three hex columns, two, one) and accepted at the first that lies entirely inside the nation's own tiles (all four corners inside an owned tile), inside the visible rectangle, and clear of every label already placed. If no candidate is accepted the label is placed at the anchor at the smallest width and counted in `stats.flaggedLabels`; the test asserts that count is zero at all three cameras, so the fallback is a stated safety net rather than a silent hole. |
| D-003 | "Water that nation holds" is read as **water on that nation's coast**: a water tile with at least one neighbour the nation owns. The model refuses to give a player a water tile (`ownership.claim` and `ownership.setStart` both refuse water), and `src/core/` is out of scope for this task, so a nation cannot own water at all; the criterion was clarified to these words at the operator's direction and the reviewer accepted it as a clarification rather than a loosening. |
| D-004 | A coastal water tile belongs to **one** nation: the one with the most owned neighbours, ties broken by player id, so the coastal sets partition the water rather than overlapping on it, and one mark per hex. Counts are a ratio of what a nation holds: one land icon per 8 owned tiles, one sea icon per 3 coastal water tiles, one air icon per 12 owned tiles, each at least one **when the set is not empty** and none at all when it is. The tiles are chosen by sorting candidates on a hash of `(seed, playerId, tile)`, so the choice is spread over the territory and a different seed gives different placements. Measured on the demo: 5 land, 1-2 sea and 3 air per nation. |
| D-005 | The overlay is culled exactly as the tiles are: an icon is emitted only when its tile is in `visibleTiles(map, camera, viewport)`, so the drawn icon set is the visible subset of the full set by construction, and a zoomed-in camera draws only what it shows. Border segments are **not** culled per segment: a segment is a two-point line, the whole map's boundary set is a few hundred of them, and clipping a line to a rectangle would be a second geometry to get wrong. The plan states the asymmetry instead of hiding it: icons are expensive marks and are culled, borders are cheap lines and are clipped by the `<svg>` viewport. |
| D-006 | Everything the overlay draws is a `<line>`, a `<path>` or a `<circle>` from data defined in `overlay-svg.mjs`, plus `<text>` for the label's name and value. No image, no `data:` payload, no font file, no remote reference, nothing traced from the mockup. Numbers go through T-002's `formatNumber`, so the same inputs are the same bytes. |
| D-007 | A label's value is the same number the leaderboard shows for that nation - population plus the resource sum over its tiles - computed in `overlay.mjs` from the same fields, and a test asserts the two agree for every nation rather than trusting two copies of one formula to stay equal. |
| D-008 | An icon sits on a dark backing disc (`#0a0f14` at 0.75 opacity, radius `0.62 * camera.size`) with the mark drawn on top at `1.1 * camera.size`. Without the disc a nation-coloured mark vanishes on its own territory's colour, which the render showed plainly; the disc is a shape, not an asset, and it is the same disc for all three kinds so a kind is read from its mark rather than its background. |

## Module APIs

`src/render/overlay.mjs`

    boundaries({ map, ownership })
        -> { segments: [{ a: {x,y}, b: {x,y}, kind: 'internal'|'outer',
                          from: 'q,r', to: 'q,r'|null }], count }
        world coordinates; the screen shift is applied by buildOverlay
    coastalWater({ map, ownership })
        -> Map of 'q,r' -> playerId, the partition D-004 defines
    nationLabels({ map, ownership, camera, viewport, nameOf })
        -> { labels: [{ playerId, name, color, value, box: {x,y,w,h}, anchor: 'q,r',
                        swatch: {x,y,w,h} }], flagged: number }
    unitIcons({ map, ownership, camera, viewport, seed })
        -> { icons: [{ playerId, kind: 'land'|'sea'|'air', tile: 'q,r', x, y, size }] }
    buildOverlay({ map, ownership, camera, viewport, nameOf, seed })
        -> { segments, labels, icons, stats: { segments, labels, flaggedLabels, icons } }

`src/render/overlay-svg.mjs`

    overlayToSvg(overlay, { viewport })
        -> `<g data-overlay="borders">` with one `<line>` per segment, `<g data-overlay="labels">`
           with one `<g data-nation="p1">` per label, `<g data-overlay="icons">` with one
           `<circle>` and one `<path data-kind="land">` per icon

`src/ui/draw.mjs` gains one optional argument: `drawScreen({ hud, snapshot, mapScene, overlay })`,
where `overlay` is the fragment above and is written inside the nested map `<svg>` after the tiles.

`src/ui/screen.mjs`: `demoScreen` builds the overlay with the camera it already fits and passes it
through. `DEMO` gains nothing, and no panel, layout, palette or drawing rule changes.

## Shapes pinned

- Borders: `#0a0f14` at 1.6 pixels, on top of the tiles; `data-kind="internal"` or `"outer"`.
- A label is a rounded box of `PANEL` at 0.92 opacity with a 1-pixel `PANEL_STROKE` edge, a `10x10`
  colour swatch from `playerColor`, the nation's name at 9 pixels and its value at 9 pixels, both
  in `INK`. The box's height is one hex row (`2 * camera.size`), and its widths are `3`, `2` and
  `1` hex columns (`size * sqrt(3)`) in that order.
- Icons: the backing disc of D-008, then a land icon (a filled triangle on a base bar), a sea icon
  (a hull with a sail) or an air icon (a swept wing pair), in `playerColor(id, playerIds)`.

## Test plan

`tests/unit/overlay-borders.test.mjs`
- "A1: every owner boundary is drawn exactly once, the outer edge is drawn, and the drawn set
  equals the set computed independently" - the expected set is built from `map.tiles` and
  `ownership` by a walk over shared-edge midpoints, which is a different walk from the module's;
  the drawn set is read back out of `segments`; the two sets are compared, and the segment count is
  compared with the set size so a duplicate fails.
- "A1: a boundary segment lands on the tile edge it belongs to" - for a sample of segments, both
  endpoints are compared with the vertices of the two tiles' polygons as `buildScene` draws them.
- "A1: a border is drawn where owned land meets neutral ground, and around the map's edge" - the
  two readings the note raised, each asserted on a map built for it: an owned tile beside an
  unowned one contributes an `internal` segment, and an edge tile's off-grid side contributes an
  `outer` one.

`tests/unit/overlay-labels.test.mjs`
- "A2: every visible nation gets exactly one label inside its own territory, none for the rest, and
  no two labels overlap" - three cameras: 844x390, 390x844, and a zoomed-in camera chosen so at
  least one nation has no visible tile. For each: one label per visible nation and none for an
  invisible one, the anchor tile owned by that nation, all four corners of the box inside a tile
  that nation owns and inside the visible rectangle, every pair of boxes disjoint,
  `flagged === 0`.
- "A2: a label carries the swatch, the name and the value the leaderboard shows" - the label's
  value equals `buildSnapshot(...).nations` for the same nation (D-007), and the swatch equals
  `playerColor`.

`tests/unit/overlay-icons.test.mjs`
- "A3: land, sea and air icons sit on the right tiles and the same inputs place them the same way"
  - sea icons only on water in that nation's coastal set, land and air only on owned land; two
  calls with the same seed are identical; a different seed gives a different placement set; a
  nation with no coast has no sea icon.
- "A3: the coastal partition gives every water tile to one nation" - every water tile with an owned
  neighbour is in exactly one nation's set, and the nation it belongs to has at least as many owned
  neighbours as any other, ties to the lower id.
- "A4: an icon whose tile is off screen is not drawn, and the drawn set is the visible subset" -
  the full set is computed with the whole map in view, the drawn set with a zoomed camera, and the
  drawn set is compared with the full set filtered by `visibleTiles`.

`tests/unit/overlay-page.test.mjs`
- "A5: the page draws the overlay, is the build's own output, and nothing in it is remote or
  copied" - `demo/index.html` is byte-identical to `buildPage({ root })`; the screen export's SVG
  carries the three overlay groups and at least one of each kind; neither the page nor any source
  in `PAGE_MODULES` contains a remote URL (the SVG namespace aside), a `data:` URI, a font file or
  an image file; and every icon and border is a `<path>`, `<line>` or `<circle>`.

## Acceptance mapping

| Criterion | Proving test |
|---|---|
| A1 | overlay-borders, all three tests |
| A2 | overlay-labels, both tests |
| A3 | overlay-icons "land, sea and air icons sit on the right tiles..." and "the coastal partition gives every water tile to one nation" |
| A4 | overlay-icons "an icon whose tile is off screen is not drawn..." |
| A5 | overlay-page "the page draws the overlay, is the build's own output, and nothing in it is remote or copied" |

## Risks, and what is done about it

- **A label that fits on paper and collides in a browser.** The box is checked for containment and
  disjointness against every other box at three cameras, and the widths are tried in order. I will
  render the page and look at it before submitting.
- **Borders drawn twice, or not at all.** The edge set is computed twice, by two different walks,
  and the segment count is asserted against the set size.
- **Icons that vanish on their own colour.** Found by rendering; the backing disc of D-008 answers
  it, and the page render before the code submit is where it gets checked again.
- **Icons that flicker between runs.** The choice is a hash of `(seed, playerId, tile)`, not a sort
  of a live structure, and A3's determinism half compares two calls.
- **Two formulas for one number.** D-007 and its test compare the overlay's value with the
  leaderboard's per nation.
- **The overlay drifting from the map.** It is composed inside the map's own `<svg>` with the same
  camera and the same screen shift, and one test compares segment endpoints with scene vertices.

## Not doing

- No change to `src/core/` or to `src/render/{layout,camera,palette,scene,svg}.mjs`.
- No change to the HUD's panels, its layout, its palette or any of its drawing rules. The one touch
  is the seam the operator amended `task.md` to allow: an optional overlay fragment that
  `drawScreen` writes inside the map's own `<svg>`, and `demoScreen` building it.
- No movement, combat, orders, route lines or animation; the mockup's dashed routes are not here.
- No interaction: no selection, hover, tooltips or click targets.
- No edge-clamped pointer labels: a nation with nothing on screen gets no label (A2, clarified).
- No artwork, no image, no flag, no sprite sheet, no font.
