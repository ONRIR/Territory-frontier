# Plan - T-002 hex map renderer (revision 2)

Revision 2 answers the two blocking objections and the five notes from R-0-plan. What changed,
and for which finding, is the last section. The eleven criteria in `acceptance.md` are unchanged
and are the only thing the tests are written against.

## Approach in one paragraph

The renderer is five pure modules under `src/render/`, in the order the data flows: `layout`
turns a tile into pixels, `camera` decides what a viewport can see, `palette` decides colours,
`scene` turns the three into an ordered draw list, and `svg` turns the draw list into a string.
A sixth file, `demo/build.mjs`, inlines those modules - and the model modules they read - into
one self-contained `demo/index.html` with no imports at all, so the owner can open the file from
a phone's file manager and see a map instead of a blank page. Nothing under `src/render/` touches
the DOM, a clock or `Math.random`, so all of it runs under `node --test`, and the SVG string is
the thing the tests compare byte for byte.

## Decisions

| Id | Decision |
|---|---|
| D-001 | Pointy-top hexes in odd-r offset layout, matching T-001's `toOffset`. Every vertex is computed from the corner's **integer lattice** - `x = (sqrt(3)/2) * size * ((2q + r) + a)`, `y = size * (3r + b) / 2` for the six `(a, b)` pairs - so the two tiles meeting at a corner evaluate the same expression from the same integers and their coordinates are bit-identical, not merely close |
| D-002 | The camera is `{ center, size }` and culling is exact: a candidate window from lattice arithmetic, then a real polygon-versus-rectangle intersection (separating axis theorem), never a bounding-box approximation. `fitCamera` is `fitViewport`'s result expressed as a camera, and the demo uses `fitCamera` |
| D-003 | Colour is two layers: a terrain base colour for every tile, and an owner colour that replaces the fill of an owned tile. Terrain and owner are also written as `data-` attributes, so the terrain of an owned tile is still readable and testable. Players are coloured by their position in the sorted player list, and the ninth and later players repeat the palette |
| D-004 | The output is an SVG string with fixed attribute order and every number formatted to two decimals; one `<polygon>` per visible tile, ordered by row then column |
| D-005 | No dependencies, no TypeScript, no PixiJS and no React in this task. The one build step is `demo/build.mjs`, which inlines the modules into `demo/index.html` and is what the A11 test compares against; the design document's section 12 choice is deferred to the client task that consumes this core |
| D-006 | The page the owner opens is a **generated artifact**: `demo/build.mjs` inlines the modules into one `demo/index.html` with a single inline `<script type="module">` and no imports, no `src=`, no `href=` and no `fetch(`. The modules stay ES modules and keep running under `node --test`; the build is the only thing that knows about the page |

## Module APIs

`src/render/layout.mjs`

    tileCenter(tile, { size, origin })            -> { x, y }
    tilePolygon(tile, { size, origin })           -> [{ x, y }, ...] six vertices, fixed order
    pixelToTile({ x, y }, { size, origin })       -> { q, r } the tile containing that pixel
    mapBounds(map, { size, origin })              -> { minX, minY, maxX, maxY }
    fitViewport({ map, viewport, padding })       -> { size, origin } whole map inside the viewport
    polygonIntersectsRect(polygon, rect)          -> boolean, exact

`src/render/camera.mjs`

    createCamera({ center, size })                -> camera, validated
    visibleRect(camera, viewport)                 -> { x0, y0, x1, y1 }
    visibleTiles(map, camera, viewport)           -> tiles, ordered by row then column
    fitCamera(map, viewport, padding)             -> camera, built from fitViewport's size and the
                                                     map bounds' centre, so the two agree by
                                                     construction

`src/render/palette.mjs`

    TERRAIN_COLORS                                -> six #rrggbb strings, one per terrain
    PLAYER_COLORS                                 -> eight #rrggbb strings, distinct
    playerColor(playerId, playerIds)              -> colour at the player's index in the sorted
                                                     list, modulo eight
    tileFill(tile, owner, playerIds)              -> the fill for that tile

`src/render/scene.mjs`

    buildScene({ map, ownership, camera, viewport, playerIds })
                                                  -> { viewport, background, shapes, stats }
    playerIds is optional: when it is omitted the scene takes the sorted distinct owners out of
    `ownership`, so the list the palette sorts is the list the map actually contains
    shapes[]: { tile: { q, r }, points: [[x, y] x6], fill, stroke, terrain, owner }

`src/render/svg.mjs`

    toSvg(scene)                                  -> string

`demo/build.mjs`

    PAGE_MODULES                                  -> the modules the page needs, in dependency order
    inlineModule(name, source)                    -> the module body with import lines and the
                                                     `export` keyword removed; throws on an import
                                                     it cannot strip, so the build cannot silently
                                                     ship a page with a stray import
    buildPage({ root })                           -> the whole demo/index.html as a string
    run directly, it writes demo/index.html

The page generates a 24x18 map from seed 7, gives two players a start and a ring of tiles each
through `expand`, fits a camera to an 844x390 viewport, and writes `toSvg(scene)` into the page.

## Test plan

Every test is named here by the name it will carry, because the acceptance mapping points at
names, not at files.

`tests/unit/layout.test.mjs`
- "every tile polygon has six distinct vertices at the hex radius" (A1)
- "adjacent tiles share exactly two vertices and contain only their own centre": the two shared
  vertices are compared with `===` on both coordinates - bit-identical, not within a tolerance -
  and each tile's centre is inside its own polygon and outside every neighbour's (A2)
- "the pixel mapping round-trips for every tile on a generated map": the centre, and points at
  0.5 radius in each of the six directions, all map back to the same tile (A3)
- "fitViewport fits the map inside the screen and fills at least half the smaller side": over
  844x390, 390x844 and 1280x720, and over a 6x4 map, a 24x18 map and a 40x40 map (A4)

`tests/property/culling.test.mjs`
- "culling matches a brute-force scan over 200 random cameras": the brute force is an
  independent test - the rectangle's four corners inside the polygon by ray casting, any
  polygon vertex inside the rectangle, or any edge crossing an edge of the rectangle (A5)
- "zooming out fits every tile and zooming in draws a subset that grows with zoom": at the
  fitted size every tile is drawn; at 2x and 4x the drawn count falls monotonically and
  `count * zoom^2 / total` stays within a factor of two of its value at 1x. That is this plan's
  reading of A6: "grows with zoom" is read as the drawn count falling while the drawn *area*
  stays near constant, because the criterion's wording is about the zoom, not the count (A6)

`tests/unit/palette.test.mjs`
- "every terrain has a distinct valid colour": all six design terrains, `#rrggbb`, pairwise
  different (A7)
- "owned tiles take the owner's colour and unowned tiles their terrain's": the shapes of owned
  and unowned tiles, the distinctness of two players' colours, that no unowned tile carries an
  owner, and that a ninth player's colour is the first player's - the documented repeat (A8)

`tests/unit/svg.test.mjs`
- "the same inputs produce a byte-identical SVG": twice in a row, and after building the
  ownership in a different insertion order; a different seed differs (A9)
- "the draw list is ordered by row then column whatever order tiles were claimed" (A10)

`tests/unit/demo-page.test.mjs`
- "the committed demo page is the built page and needs nothing from the network": the committed
  `demo/index.html` contains no `src=`, no `href=`, no `import` and no `fetch(`, and is
  byte-identical to `buildPage()` from `demo/build.mjs` - so the page cannot drift from the
  modules it was built from, and cannot need a server to open (A11)

## Acceptance mapping

| Criterion | Proving test |
|---|---|
| A1 | layout.test.mjs "every tile polygon has six distinct vertices at the hex radius" |
| A2 | layout.test.mjs "adjacent tiles share exactly two vertices and contain only their own centre" |
| A3 | layout.test.mjs "the pixel mapping round-trips for every tile on a generated map" |
| A4 | layout.test.mjs "fitViewport fits the map inside the screen and fills at least half the smaller side" |
| A5 | culling.test.mjs "culling matches a brute-force scan over 200 random cameras" |
| A6 | culling.test.mjs "zooming out fits every tile and zooming in draws a subset that grows with zoom" |
| A7 | palette.test.mjs "every terrain has a distinct valid colour" |
| A8 | palette.test.mjs "owned tiles take the owner's colour and unowned tiles their terrain's" |
| A9 | svg.test.mjs "the same inputs produce a byte-identical SVG" |
| A10 | svg.test.mjs "the draw list is ordered by row then column whatever order tiles were claimed" |
| A11 | demo-page.test.mjs "the committed demo page is the built page and needs nothing from the network" |

## Risks, and what is done about them

- **Floating point at the seams.** The vertex formula is derived from an integer lattice, so two
  tiles meeting at a corner compute the same integers and therefore the same floats; A2 asserts
  `===` on both coordinates over every neighbour pair on a generated map. Geometry elsewhere
  (radius, distance) is asserted to 1e-9 because it involves a square root, and the plan says
  which guarantee applies where instead of one tolerance for everything.
- **Culling that is "almost" exact.** A bounding box is faster and wrong at the edges, so the
  candidate window is only a prefilter and the decision is the separating-axis test. The
  brute-force test is written independently of the module for exactly this reason.
- **A page that opens to nothing.** The failure mode the Reviewer found is a page whose imports
  the browser refuses over `file://`. The page is now a build artifact with no imports, and the
  test compares it byte for byte with what the build produces, so the artifact cannot go stale
  and the failure cannot come back unnoticed.
- **Byte-identical output.** Numbers are formatted to two decimals, attribute order is fixed,
  and the shape order is a sort on integers, so nothing depends on `Map` iteration order or on
  locale.
- **A renderer that quietly mutates the model.** The scene builder reads `map.tiles` and
  `ownership.ownerOf` only; the determinism test builds the same ownership twice and compares,
  which would fail if anything were written back.

## Not doing

- No touch input, gestures, pinch zoom or tap selection. `pixelToTile` exists and is tested; the
  input layer is a later task.
- No HUD, minimap, menus, labels, borders between empires, textures, sprites or animation.
- No game loop, no tick, no clock.
- No dependency, no TypeScript, no bundler, no framework. The only build step is `demo/build.mjs`,
  which produces the single page from the same modules the tests run; the design document's React
  and PixiJS choice is for the client that will consume this core, and D-005 says why it is not in
  this task.
- No change to `src/core/`: T-001 is DONE and its modules are read-only from here.

## What changed in revision 2

| Finding | Change |
|---|---|
| O-1 | The page the owner opens is generated: `demo/build.mjs` inlines the modules into one self-contained `demo/index.html` with no imports, no `src=`, no `href=` and no `fetch(`, so it opens from a phone's file manager with no server. A11 now asserts exactly that, and that the committed page is byte-identical to what the build produces, so it cannot drift from the modules. D-006. The definition of done is unchanged: the owner opens the file and sees a map |
| O-2 | Every vertex is derived from the corner's integer lattice, so the two tiles meeting at a corner evaluate the same expression from the same integers and the coordinates are bit-identical by construction. A2 asserts `===` on both coordinates over every neighbour pair, the "within 1e-9" wording is gone, and D-001 states the guarantee once. Measured: 456 of 456 neighbour pairs bit-identical with the lattice against 157 with the previous centre-plus-angle formula |
| note: A6 wording | The plan states its reading: the drawn count falls as zoom rises and `count * zoom^2` stays within a factor of two of its value at 1x, because the criterion is about the zoom, not the count |
| note: two fitters | `fitCamera` is `fitViewport`'s size plus the map bounds' centre, so they agree by construction, and the demo uses `fitCamera` |
| note: `buildScene` player ids | `playerIds` is optional and defaults to the sorted distinct owners in `ownership`, so the list the palette sorts is the list the map contains |
| note: A4 map sizes | Named: 6x4, 24x18 and 40x40, with 844x390, 390x844 and 1280x720 |
| note: ninth player | The palette is assigned by position in the sorted player list, modulo eight, so the ninth player repeats the first player's colour; the rule is stated in D-003 and asserted in the A8 test |

## Wording fixed while implementing

Two statements in revision 2 were wrong about the plan itself, and are corrected above without
changing any criterion: D-005 and "Not doing" said "no build step" after `demo/build.mjs` became
a step the A11 test depends on, and A11's test name said "imports only local files and no network
resources" where the test also compares the committed page byte for byte with `buildPage()`. The
acceptance criteria in `acceptance.md` are untouched.
