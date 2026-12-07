# D-002 - The map area is the largest rectangle no panel overlaps

This decision is kept as history rather than deleted. It was the round-0 reading of A1 - the
map inside the largest rectangle no panel overlaps - and the Reviewer objected to it (O-3) and
the orchestrator ruled against it. The live decision is D-002-map-area-is-the-viewport.md.

Status: SUPERSEDED by D-002-map-area-is-the-viewport.md (revision 1, on the orchestrator's ruling on O-3)
Decided by: architect

A1 says every panel lies inside the viewport, no two panels overlap, and "the map area is the rest
of the screen, with a positive area". In the mockup the panels float over a full-screen map, so
"the rest of the screen" is not a rectangle.

This plan reads it as the largest rectangle that no panel overlaps, and draws the map there: from
the rail's right edge to the leaderboard's left edge, and from the strip's bottom edge to the
highest bottom panel. Two reasons.

The first is that T-002's camera needs a rectangle: `fitCamera(map, viewport)` fits the whole map
inside a viewport, and a map drawn behind translucent panels would be a map whose visible area
depends on which panels happen to cover it - not something a test can assert or a player can use.
The second is that the criterion says "with a positive area", which only means something if the
map area is a region of its own rather than the whole screen minus nothing.

The consequence, stated so it is not a surprise: the map does not run under the panels. The
panels sit on opaque fills beside it. If a later task wants the map to bleed under the chrome, it
changes this decision on purpose, and the panels' fills become translucent at the same time.
