# D-001 - `placed` holds world boxes, and the shift happens at output

Status: ACCEPTED - T-006-label-overlap reached DONE at candidate eb7a6d21, gate PASS (pass=124 fail=0, `loop/tasks/T-006-label-overlap/gate/gate-r1-main.log`)

Two ways to get the guard into one coordinate space: keep `placed` in world coordinates and shift
once when the label is emitted, or build candidates already shifted and compare screen with screen.
Both are correct; they differ in how much of the placement arithmetic moves.

The placement is written in world coordinates on purpose. Containment asks `pixelToTile` where a
corner lands on the map, which is world; the visible rectangle is `visibleRect`, which is world; the
candidate order is a distance from the nation's centroid in lattice coordinates. Building shifted
candidates would leave four expressions translated into screen space, and the `flagged` fallback
would be the one box still computed in world - the same class of mistake, one layer down.

So `placed.push({ box })` takes the box as the search produced it, and `shifted` is a copy made for
the label. The guard compares world with world, and everything that decides placement stays in the
space it was reasoned about.
