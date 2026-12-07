# D-002 - The map fills the viewport, and the panels float over it

Status: ACCEPTED - T-003-screen-hud reached DONE at candidate 52512ea7, gate PASS (pass=104 fail=0, `loop/tasks/T-003-screen-hud/gate/gate-r2-main.log`)
Decided by: architect, on the orchestrator's ruling on O-3 (revision 1)

A1 says the map area is "the rest of the screen, with a positive area". Round 0 read that as the
largest rectangle no panel overlaps and drew the map inside it: a framed map with a border of
panels around it. The reviewer objected (O-3), and the orchestrator ruled against the reading -
A1 stands as the requester wrote it, and the mockup is the reference.

So the map area **is the viewport rectangle**, exactly, at both viewports, and the A1 and A3 tests
assert that equality rather than an area. The map scene from T-002 is fitted to the viewport with
`fitCamera(map, viewport)` and composed into the page at `0,0,width,height`; the chrome is drawn
after it, in the same document, on opaque panel fills. The map therefore runs under the chrome and
shows through wherever a panel does not cover, which is the mockup's arrangement and the reason the
interface reads as a map game rather than as a diagram in a frame.

The free rectangle from round 0 is **deleted**, not kept under a second name. Nothing in A1 to A11
consumes it, and a spare value called "the visible map area" is exactly the thing a later round
would reach for by mistake.

Panels are opaque. That is a consequence worth stating: a panel is a surface, not a tinted window,
so the map is never half-visible under a leaderboard row, and a terrain colour behind a chip cannot
be mistaken for the chip's own.
