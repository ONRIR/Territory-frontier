# Plan - T-004 map overlays (revision 1, round 0)

The map layer the owner reads first: the borders between nations, one label per nation, and unit
icons for land, sea and air. Everything is drawn by our own code from our own path data, culled
with the map, and stable across runs.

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
map and moves with it. `demo/build.mjs` inlines the two new modules. Nothing in `src/core/` and
nothing in T-002's modules changes.

## Decisions

| Id | Decision |
|---|---|
| D-001 | The unit of a border is the lattice edge between two tiles, keyed canonically (`q,r` of the lower tile then the higher), and each edge is drawn at most once. An edge is a boundary when the two sides have different owners, including "owned" versus "nobody", and the map's outer edge is a boundary too: the tile is compared with the void beyond the grid. The set is computed by walking every tile and only the three directions that lead to a tile with a higher key, so no edge can be visited twice by construction, and the test recomputes the set independently. |
| D-002 | A label is one box per nation: a colour swatch, the nation's name and its value, drawn inside that nation's own territory. Placement is deterministic: nations are placed in leaderboard order (largest value first); each nation's candidate anchors are its own tiles, ordered by distance from the centroid of its territory, then by `q`, then `r`; at each candidate the box is tried at three widths (three hexes, two hexes, one hex) and accepted at the first that lies entirely inside the nation's own tiles (all four corners inside an owned tile), inside the visible rectangle, and clear of every label already placed. If no candidate is accepted the label is placed at the anchor at the smallest width and counted in `stats.flaggedLabels`; the test asserts that count is zero at every supported viewport, so the fallback is a stated safety net rather than a silent hole. |
| D-003 | "Water that nation holds" is read as **water on that nation's coast**: a water tile with at least one neighbour the nation owns. The model refuses to give a player a water tile (`ownership.claim` and `setStart` both refuse water), and `src/core/` is out of scope for this task, so a nation cannot own water at all. Sea icons are therefore placed only on coastal water, land and air icons only on owned land, and the test asserts both halves against the map rather than against the placement code. This is the one place where the criterion's words and the model disagree, and it is recorded here rather than papered over. |
| D-004 | Icon counts are a fixed ratio of what a nation holds - one land icon per 8 owned tiles, one sea icon per 6 coastal water tiles, one air icon per 12 owned tiles, each at least one when the nation has any - and the tiles are chosen by sorting candidates on a seeded hash of `(seed, playerId, tile)` rather than by taking the first ones, so the choice is spread over the territory and a different seed gives different placements (A3's second half). |
| D-005 | The overlay is culled exactly as the tiles are: an icon is emitted only when its tile is in `visibleTiles(map, camera, viewport)`, so the drawn icon set is the visible subset of the full set by construction, and a zoomed-in camera draws only what it shows. Border segments are **not** culled per segment: a segment is a two-point line, the whole map's boundary set is a few hundred of them, and clipping a line to a rectangle would be a second geometry to get wrong. The plan states the asymmetry instead of hiding it: icons are expensive marks and are culled, borders are cheap lines and are clipped by the `<svg>` viewport. |
| D-006 | Everything the overlay draws is a `<line>` or a `<path>` from data defined in `overlay-svg.mjs`, plus `<text>` for the label's name and value. No image, no `data:` payload, no font file, no remote reference, nothing traced from the mockup. Numbers go through T-002's `formatNumber`, so the same inputs are the same bytes. |
| D-007 | A label's value is the same number the leaderboard shows for that nation - population plus the resource sum over its tiles - computed in `overlay.mjs` from the same fields, and a test asserts the two agree for every nation rather than trusting two copies of one formula to stay equal. |

## Module APIs

`src/render/overlay.mjs`

    boundaries({ map, ownership })
        -> { segments: [{ a: {x,y}, b: {x,y}, kind: 'internal'|'outer',
                          from: 'q,r', to: 'q,r'|null }], count }
        world coordinates; the screen shift is applied by buildOverlay
    nationLabels({ map, ownership, camera, viewport, nameOf })
        -> { labels: [{ playerId, name, color, value, box: {x,y,w,h}, anchor: 'q,r',
                        swatch: {x,y,w,h} }], flagged: number }
    unitIcons({ map, ownership, camera, viewport, seed })
        -> { icons: [{ playerId, kind: 'land'|'sea'|'air', tile: 'q,r', x, y, size }] }
    buildOverlay({ map, ownership, camera, viewport, nameOf, seed })
        -> { segments, labels, icons, stats: { segments, labels, flaggedLabels, icons } }

`src/render/overlay-svg.mjs`

    overlayToSvg(overlay, { viewport })
        -> the overlay as SVG elements: `<g data-overlay="borders">` with one `<line>` per
           segment, `<g data-overlay="labels">` with one `<g data-nation="p1">` per label,
           `<g data-overlay="icons">` with one `<path data-kind="land">` per icon

`src/ui/draw.mjs` gains one argument: `drawScreen({ hud, snapshot, mapScene, overlay })`, where
`overlay` is the fragment above and is written inside the nested map `<svg>` after the tiles.

`src/ui/screen.mjs`: `demoScreen` builds the overlay with the camera it already fits and passes it
through; `DEMO` gains nothing.

## Shapes pinned

- Borders: `#0a0f14` at 1.6 pixels, on top of the tiles; `data-kind="internal"` or `"outer"`.
- A label is a rounded box of `PANEL` at 0.92 opacity with a 1-pixel `PANEL_STROKE` edge, a
  `10x10` colour swatch from `playerColor`, the nation's name at 9 pixels and its value at 9
  pixels, both in `INK`. The box's height is one hex row (`2 * camera.size`), and its widths are
  `3`, `2` and `1` hex columns (`size * sqrt(3)`) in that order.
- Icons: a land icon is a filled triangle on a base bar, a sea icon is a hull with a sail, an air
  icon is a swept wing pair - the last three marks T-003 already draws for tanks, ships and
  planes, redefined here as path data at icon scale (`0.8 * camera.size` on a side). No glyph is
  imported from `src/ui/`: the render layer does not depend on the HUD.

## Test plan

`tests/unit/overlay-borders.test.mjs`
- "A1: every owner boundary is drawn exactly once, the outer edge is drawn, and the drawn set
  equals the set computed independently" - the expected set is built from `map.tiles` and
  `ownership` by a separate walk that emits a key for every tile edge whose two sides differ or
  whose neighbour is off the map; the drawn set is read back out of `segments`; the two sets are
  compared as sets, and the segment count is compared with the set size so a duplicate fails.
- "A1: a boundary segment lands on the tile edge it belongs to" - for a sample of segments, both
  endpoints are compared with the vertices of the two tiles' polygons as `buildScene` draws them,
  so a border cannot drift from the map it separates.

`tests/unit/overlay-labels.test.mjs`
- "A2: every nation gets exactly one label inside its own territory and no two labels overlap at
  every supported viewport" - run at 844x390, 390x844 and a zoomed-in camera; for each: one label
  per nation, the anchor tile owned by that nation, all four corners of the box inside a tile that
  nation owns, every pair of boxes disjoint, `flagged === 0`.
- "A2: a label carries the swatch, the name and the value the leaderboard shows" - the label's
  value equals `buildSnapshot(...).nations` for the same nation (D-007), and the swatch equals
  `playerColor`.

`tests/unit/overlay-icons.test.mjs`
- "A3: land, sea and air icons sit on the right tiles and the same inputs place them the same way"
  - sea icons only on water with an owned neighbour, land and air only on owned land; two calls
  with the same seed are identical; a different seed gives a different placement set.
- "A4: an icon whose tile is off screen is not drawn, and the drawn set is the visible subset" -
  the full set is computed with the whole map in view, the drawn set with a zoomed camera, and the
  drawn set is compared with the full set filtered by `visibleTiles`.

`tests/unit/overlay-page.test.mjs`
- "A5: the page draws the overlay, is the build's own output, and nothing in it is remote or
  copied" - `demo/index.html` is byte-identical to `buildPage({ root })`; the screen export's SVG
  carries the three overlay groups and at least one of each kind; neither the page nor any source
  in `PAGE_MODULES` contains a remote URL (the SVG namespace aside), a `data:` URI, a font file or
  an image file; and every icon and border is a `<path>` or `<line>`.

## Acceptance mapping

| Criterion | Proving test |
|---|---|
| A1 | overlay-borders "every owner boundary is drawn exactly once..." and "a boundary segment lands on the tile edge it belongs to" |
| A2 | overlay-labels "every nation gets exactly one label inside its own territory..." and "a label carries the swatch, the name and the value the leaderboard shows" |
| A3 | overlay-icons "land, sea and air icons sit on the right tiles and the same inputs place them the same way" |
| A4 | overlay-icons "an icon whose tile is off screen is not drawn, and the drawn set is the visible subset" |
| A5 | overlay-page "the page draws the overlay, is the build's own output, and nothing in it is remote or copied" |

## Risks, and what is done about it

- **A label that fits on paper and collides in a browser.** The box is checked for containment and
  for disjointness against every other box at three viewports, and the widths are tried in order,
  so a failure is a failing test rather than a visual surprise. I will render the page and look at
  it before submitting.
- **Borders drawn twice, or not at all.** The edge set is computed twice - once by the module, once
  by the test - from different walks, and the segment count is asserted against the set size.
- **Icons that flicker between runs.** The choice is a hash of `(seed, playerId, tile)`, not a
  sort of a live structure, and the determinism half of A3 compares two calls byte for byte.
- **A label in the wrong nation's colour.** The swatch comes from `playerColor(id, playerIds)`,
  the same call the map uses, and the label test compares them.
- **Two formulas for one number.** D-007 and its test: the overlay's value and the leaderboard's
  value are compared per nation.
- **The overlay drifting from the map.** It is composed inside the map's own `<svg>` with the same
  camera and the same screen shift, and one test compares segment endpoints with scene vertices.

## Not doing

- No change to `src/core/` or to `src/render/{layout,camera,palette,scene,svg}.mjs`.
- No change to the HUD's composition, panels, or the landscape/portrait layout T-003 settled.
- No movement, combat, orders, route lines or animation; the mockup's dashed routes are not here.
- No interaction: no selection, hover, tooltips or click targets.
- No artwork, no image, no flag, no sprite sheet, no font.
