# D-001 - The unit of a border is the lattice edge, keyed canonically

Status: ACCEPTED - T-004-map-overlays reached DONE at candidate fc8ebc13, gate PASS (pass=117 fail=0, `loop/tasks/T-004-map-overlays/gate/gate-r1-main.log`)
Decided by: architect

A stroke per hex draws every shared edge twice, once from each side, so an internal border is
double the ink of an outer edge and the two look different. The unit of drawing is therefore the
edge between two tiles, and it is keyed canonically: the `q,r` of the lower tile then the higher,
so the same edge cannot enter the set twice.

An edge is a boundary in two cases, and they are different cases rather than one loose rule:

- **Two tiles, different owners.** Including one side owned and the other owned by nobody: an owned
  tile beside neutral ground draws a border, which the owner will see wherever his territory meets
  unclaimed land. That is intended - the edge of a nation is worth seeing whether or not the land
  on the other side belongs to someone - and the test asserts it as its own case rather than
  folding it into "different owners".
- **One tile, and the grid ends.** A direction that leads off the map is an outer edge and is drawn
  as one, so the map has a visible rim rather than tiles running off into nothing.

The segment carries `kind: 'internal'` or `kind: 'outer'` for that reason, and the two kinds are
counted separately in `stats`. The walk visits each tile and only the three directions that lead to a
tile with a higher key, which is what makes "exactly once" true by construction rather than by a
de-duplication step. The test does not trust that argument: it rebuilds the set with a separate
walk and compares the two as sets, and it compares the segment count with the set size so a
duplicate fails.
