# D-001 - The unit of a border is the lattice edge, keyed canonically

Status: PROPOSED
Decided by: architect

A stroke per hex draws every shared edge twice, once from each side, so an internal border is
double the ink of an outer edge and the two look different. The unit of drawing is therefore the
edge between two tiles, and it is keyed canonically: the `q,r` of the lower tile then the higher,
so the same edge cannot enter the set twice.

An edge is a boundary when the two sides have different owners - including one side owned and the
other owned by nobody - and the map's outer edge is a boundary too, where a tile is compared with
the void beyond the grid. The walk visits each tile and only the three directions that lead to a
tile with a higher key, which is what makes "exactly once" true by construction rather than by a
de-duplication step. The test does not trust that argument: it rebuilds the set with a separate
walk and compares the two as sets, and it compares the segment count with the set size so a
duplicate fails.
