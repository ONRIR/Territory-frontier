# D-002 - The camera is `{ center, size }`, and culling is exact

Status: ACCEPTED - T-002-hex-map-renderer reached DONE at candidate 2903b7f9, gate PASS (pass=77 fail=0, `loop/tasks/T-002-hex-map-renderer/gate/gate-r1-main.log`)
Decided by: architect
Revised: round 1 - `fitCamera` is defined as `fitViewport`'s result, so the two cannot disagree

A camera is the world point at the centre of the screen and the hex radius in pixels:

    camera  = { center: { x, y }, size }
    visible = { x0: center.x - width / 2, y0: center.y - height / 2,
                x1: center.x + width / 2, y1: center.y + height / 2 }

Zoom is `size`: bigger hexes mean fewer of them on screen. That is one number instead of a
separate scale, and it makes "zoom out to fit" the same call as "fit the map".

`fitViewport` returns `{ size, origin }` for the whole map in a viewport; `fitCamera` returns
`{ center, size }` where the size is exactly `fitViewport`'s and the centre is the centre of the
map's pixel bounds. There is one fit calculation, not two, and the demo uses `fitCamera` because
a camera is what the scene builder takes.

Culling decides which tiles the scene draws, and A5 says the answer must be exactly the tiles
whose polygons intersect the visible rectangle. Two steps:

1. **A candidate window**, from lattice arithmetic: the rows whose centres can be within one hex
   radius of the rectangle, and for each row the columns that can be, both widened by one tile.
   This cannot miss a tile whose polygon intersects the rectangle, and it costs no allocation.
2. **The decision**, by separating-axis test between the hex polygon and the rectangle. The axes
   are the rectangle's two, plus the three distinct edge normals of the hex; if any axis
   separates the projections, the shapes do not intersect.

A bounding-box test would be faster and would be wrong at every edge of the screen, which is
precisely where a player looks. The test for A5 is written the other way round on purpose - ray
casting for the rectangle's corners inside the hex, any hex vertex inside the rectangle, any
edge pair crossing - so that a mistake in the module is not repeated in its test.
