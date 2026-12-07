# D-005 - Icons are culled with the map; border segments are not

Status: PROPOSED
Decided by: architect

A4 asks that an icon whose tile is outside the camera's visible rectangle is not drawn, and that
the drawn set is the visible subset of the full set. The overlay therefore emits an icon only when
its tile is in `visibleTiles(map, camera, viewport)` - the same call the tiles themselves are
culled by - so the drawn set is the visible subset by construction, and the test compares it with
the full set filtered by the same function.

Border segments are not culled per segment, and that asymmetry is stated rather than hidden: a
segment is a two-point line, the whole map's boundary set is a few hundred of them, and clipping a
line to a rectangle is a second piece of geometry with its own edge cases. The nested `<svg>` the
map is drawn in clips them for free. If a later camera zooms far enough that this matters, the fix
is a segment-vs-rectangle clip in `overlay.mjs`, and this decision says so.
