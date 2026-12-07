# D-004 - Reachability: a walk through the nation's own land

**Decision.** Distance is the fewest steps from any source to the tile, where a step goes between two
tiles the nation owns, and a tile's value is the best over all its sources. A tile the nation owns that no
source can reach that way takes the floor.

**Why the walk and not straight-line distance.** A straight line crosses water and enemy land. A nation
holding two territories split by a river or an enemy wedge would have supply flowing across the gap, which
is the opposite of what section 7.5 is about - and it would make the network unfalsifiable, because any
warehouse anywhere would supply everything within a radius. The walk makes the map's shape matter, which
is the point of a territorial game.

**What counts as a step.** Hex adjacency, through tiles the nation owns. Water is unownable (T-001), so
water is never a step. A tile the nation owns but which is cut off - by water, by another nation, or by a
gap - is isolated and takes the floor, and the test pins one such tile by name rather than only asserting
that some tile is at the floor.

**Cost.** One breadth-first walk **per source**, over the nation's own tiles, taking the best value the
walks give: O(sources x tiles owned), not O(tiles owned). Revision 2 of this record said "from all
sources at once" and claimed the single-walk cost; the code walks once per source because each source's
level changes its own reach (D-005), so a shared walk could not carry the levels. The answer is the
same; the complexity claim was wrong and is corrected here. No caching, no stored field, nothing to
invalidate when a tile changes hands - which matters because T-012's conquest will start moving tiles.

**What is not modelled.** Supply is a value per tile, not a stock: nothing runs out, nothing is carried,
and no convoy exists. T-010's scope says so, and this record repeats it so a later reader does not read
the value as a ration.

## Revision 3 - the cost is per source

See **Cost** above: one walk per source, O(sources x tiles owned). The per-source walk is what makes
D-005 possible, and the number of sources a nation holds is small - a handful against a few hundred
tiles - so the factor changes the claim, not the practice.

## Revision 2 - the walk is the contract (R-0-plan note 2)

**One walk per call is what the function promises, not how it happens to be built.** A caller gets the
value for one tile and pays for a walk of the nation's own tiles every time; T-012 calling it per
engagement is the intended use, and the map's size makes it cheap. If a later task caches a supply
field per step, the cache must produce the same number for the same state - the interface does not
promise a fresh walk, but it does promise the value, and a cache that changes it is a different model
and needs its own decision record. A cache is an optimisation of this function, not a replacement for
it, and it may not become a second computation (D-003).
