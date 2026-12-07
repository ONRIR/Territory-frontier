# D-007 - A ring belongs to a region: each side of a boundary edge is traced in its own nation's path, and the walk chains directed half-edges

**Choice.** `mergeBorders` takes `ownersOf(segment) -> { from, to }`, the owner of the ground on each side of the
segment (`from` is the tile that emitted it, `to` the other side, `null` for the rim of the map). For each side that
has an owner it adds one **directed half-edge** to that owner's group: `a -> b` for `from`, `b -> a` for `to`, so in
both cases that nation's own ground lies on the right of the direction of travel. The walk then chains half-edges by
their start point only - never both ends - so a vertex has exactly one way out and a ring closes. A side that is
unowned is not traced against an owned one: the owned nation's own ring already draws that edge, and only an edge
with no owner on either side (the map's own outline) goes into the rim's path.

**Refused.** Two earlier shapes, both of which this round wrote and then proved wrong.

1. **Grouping by the emitting tile's owner**, which is what `boundaries()` gives for free. It looks right on the demo
   and it cannot close a ring: an edge between two nations is emitted once, by whichever of the two tiles has the
   lower `(q, r)`, so it lands in one nation's path and the other nation's boundary is a chain with a butt cap at
   each end. A nation with a hole in it comes out as seven open walks rather than two rings, and a three-nation
   vertex is three butt caps meeting at one point, which is the gap A2 forbids.
2. **An undirected walk with a turn rule** over the segment list. Indexing each segment by both endpoints lets a
   walk enter a segment backwards, and at the first vertex of a hole it steps onto the neighbouring ring and the `Z`
   closes the subpath with a chord across the map. The turn rule cannot repair it: it chooses between candidates that
   should never have been candidates.

**Consequence.** An edge between two nations is traced in both paths, coincident and in the same stroke, so the
picture is unchanged while each nation's boundary is a closed ring - the doubling is a property of the model, not a
visible doubled line, and the two traces are identical geometry. The map's outline stays one path of its own, in the
pieces a nation's own ring does not already cover. Measured on the demo at 393x852: the committed page was 201,999
bytes before this change and 203,771 after (+1,772), and the two nations are one closed ring each (54 points apiece).
The border golden hashes in `tests/unit/overlay-labels.test.mjs` are re-pinned with the reason written above them.

A8's two named states are built by `tests/unit/merged-border.test.mjs`: the hole (a radius-2 board with nation `a` on
the six tiles around a centre held by `b`, giving `a` two closed rings of 18 and 6 points) and the second holding (a
radius-2 board with `a` on two tiles that do not touch, giving two closed rings of 6 points that share no corner).

**Supersession, 2026-12-07.** This decision was written while a nation's territory only grew. T-012's D-006 lets
combat take a tile from one nation and give it to another, so a nation's ring can change between two draws without the
map changing at all - the clause that read ownership as something that is not taken does not stand, and is superseded
by that decision. The walk above is unaffected, because it reads `ownersOf(segment)` at draw time and makes no
assumption about how long an owner keeps a tile.
