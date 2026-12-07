# D-003 - "Water that nation holds" means water on its coast, because it cannot own water

Status: ACCEPTED - T-004-map-overlays reached DONE at candidate fc8ebc13, gate PASS (pass=117 fail=0, `loop/tasks/T-004-map-overlays/gate/gate-r1-main.log`)
Decided by: architect

A3 says sea icons go "only on water that nation holds". The model does not allow that: both
`ownership.claim` and `ownership.setStart` refuse a water tile, and no path in `src/core/` gives a
player water. `src/core/` is out of scope for this task, so a nation can never hold water, and read
literally the criterion would have no sea icons in it at all.

So "holds" is read as **water on the nation's coast**: a water tile with at least one neighbour the
nation owns. Sea icons are placed only on such tiles; land and air icons only on owned land. The
test checks both halves against the map - the tile's own terrain, and its neighbours' owners -
rather than against the placement code, so the interpretation is measured, not asserted.

If a later task lets nations hold water, this decision is the one to change, and the sea half of
the test changes with it.
