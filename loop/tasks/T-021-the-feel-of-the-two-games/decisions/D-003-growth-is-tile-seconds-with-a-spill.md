# D-003 - Growth is tile-seconds at a muster point, with a spill, not a per-tile cap

**Decision.** A `muster` command names one owned land tile. `state.muster[playerId]` counts tile-seconds, growing by the
number of owned tiles every second; at 300 tile-seconds the nation raises one infantry man at the recruit price, through
the same `spend`. The man is raised at the first tile with room in a breadth-first walk outward from the centre, ordered
by hex distance and then tile key, so the order is fixed and a replay reproduces it. A tile holds at most 3 men of the
raised kind, and the pool does not bank a burst when every tile is full.

**Why.** The owner's condition on revision 1 was that a capacity must not quietly throttle growth. A per-tile cap on a
single tile would; a centre that spills outward does not. Gold binds first at every measured point - 12.40 a second of
income against 0.5 men a second at 150 tiles - so the capacity is a backstop.

**What would make this wrong.** If a nation's land grows much faster than its income in later play, the 3-man cap could
become the binding constraint. The measured ratio today is 24 to 1 the other way, so the plan does not design for it; the
number is one constant and the spill already handles the tile being full.
