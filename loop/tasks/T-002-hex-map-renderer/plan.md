# Plan - T-002 hex map renderer (revision 1)

Revision 1. It answers the task in `task.md` and the eleven criteria in `acceptance.md`, and
nothing else. The model from T-001 is read, never changed.

## Approach in one paragraph

The renderer is five pure modules under `src/render/`, in the order the data flows: `layout`
turns a tile into pixels, `camera` decides what a viewport can see, `palette` decides colours,
`scene` turns the three into an ordered draw list, and `svg` turns the draw list into a string.
A sixth file, `demo/index.html`, imports them and draws a generated map in an 844x390 landscape
viewport. Nothing under `src/render/` touches the DOM, a clock or `Math.random`, so all of it
runs under `node --test`, and the SVG string is the thing the tests compare byte for byte.

## Decisions

| Id | Decision |
|---|---|
| D-001 | Pointy-top hexes in odd-r offset layout, matching T-001's `toOffset`: centre at `x = sqrt(3) * size * (q + r/2)`, `y = 1.5 * size * r`, vertices at `60 * i - 30` degrees. `size` is the centre-to-vertex radius. |
| D-002 | The camera is `{ center, size }` and culling is exact: a candidate window from lattice arithmetic, then a real polygon-versus-rectangle intersection (separating axis theorem), never a bounding-box approximation |
| D-003 | Colour is two layers: a terrain base colour for every tile, and an owner colour that replaces the fill of an owned tile. Terrain and owner are also written as `data-` attributes, so the terrain of an owned tile is still readable and testable |
| D-004 | The output is an SVG string with fixed attribute order and every number formatted to two decimals; one `<polygon>` per visible tile, ordered by row then column |
| D-005 | No dependencies, no build step, no TypeScript, no PixiJS and no React in this task. The design document's section 12 picks them for the eventual client; this task builds the dependency-free core that client will drive, and the reason is written in D-005 |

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
    fitCamera(map, viewport, padding)             -> camera showing the whole map

`src/render/palette.mjs`

    TERRAIN_COLORS                                -> six #rrggbb strings, one per terrain
    PLAYER_COLORS                                 -> eight #rrggbb strings, distinct
    playerColor(playerId, playerIds)              -> colour, assigned by sorted player id
    tileFill(tile, owner, playerIds)              -> the fill for that tile

`src/render/scene.mjs`

    buildScene({ map, ownership, camera, viewport, playerIds })
                                                  -> { viewport, background, shapes, stats }
    shapes[]: { tile: { q, r }, points: [[x, y] x6], fill, stroke, terrain, owner }

`src/render/svg.mjs`

    toSvg(scene)                                  -> string

`demo/index.html` imports those modules as ES modules, generates a map from a fixed seed, gives
two players tiles with `expand`, and writes the SVG into the page.

## Test plan

Every test is named here by the name it will carry, because the acceptance mapping points at
names, not at files.

`tests/unit/layout.test.mjs`
- "every tile polygon has six distinct vertices at the hex radius" (A1)
- "adjacent tiles share exactly two vertices and contain only their own centre": for every
  neighbour pair, exactly two vertices are identical within 1e-9, each tile's centre is inside
  its own polygon and outside every neighbour's (A2)
- "the pixel mapping round-trips for every tile on a generated map": the centre, and points at
  0.5 radius in each of the six directions, all map back to the same tile (A3)
- "fitViewport fits the map inside the screen and fills at least half the smaller side": for
  844x390, 390x844 and 1280x720, and for three map sizes (A4)

`tests/property/culling.test.mjs`
- "culling matches a brute-force scan over 200 random cameras": the brute force is an
  independent test - the rectangle's four corners inside the polygon by ray casting, any
  polygon vertex inside the rectangle, or any edge crossing an edge of the rectangle (A5)
- "zooming out fits every tile and zooming in draws a subset that grows with zoom": at the
  fitted size every tile is drawn; at 2x and 4x the drawn count falls monotonically and
  `count * zoom^2 / total` stays within a factor of two of its value at 1x (A6)

`tests/unit/palette.test.mjs`
- "every terrain has a distinct valid colour": all six design terrains, `#rrggbb`, pairwise
  different (A7)
- "owned tiles take the owner's colour and unowned tiles their terrain's": the shapes of owned
  and unowned tiles, the distinctness of two players' colours, and that no unowned tile carries
  an owner (A8)

`tests/unit/svg.test.mjs`
- "the same inputs produce a byte-identical SVG": twice in a row, and after building the
  ownership in a different insertion order; a different seed differs (A9)
- "the draw list is ordered by row then column whatever order tiles were claimed" (A10)

`tests/unit/demo-page.test.mjs`
- "the demo page imports only local files and no network resources": every `src`/`href`/`import`
  in the page resolves to a file that exists in the repository, and none is absolute or remote
  (A11)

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
| A11 | demo-page.test.mjs "the demo page imports only local files and no network resources" |

## Risks, and what is done about them

- **Floating point in geometry.** Every geometric assertion uses a tolerance of 1e-9 rather than
  exact equality, except the vertex-sharing test, where two adjacent tiles must produce
  bit-identical numbers for the shared vertices - which they do, because a vertex is computed
  from the tile centre plus a constant, and adjacent centres differ by an exact lattice vector.
  If that ever stops being true the test says so rather than being loosened.
- **Culling that is "almost" exact.** A bounding box is faster and wrong at the edges, so the
  candidate window is only a prefilter and the decision is the separating-axis test. The
  brute-force test is written independently of the module for exactly this reason.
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
- No dependency, no build step, no TypeScript. The design document's React and PixiJS choice is
  for the client that will consume this core, and D-005 says why it is not in this task.
- No change to `src/core/`: T-001 is DONE and its modules are read-only from here.
