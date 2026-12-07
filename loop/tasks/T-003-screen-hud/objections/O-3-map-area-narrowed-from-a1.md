# O-3 - D-002 narrows A1's map area from "the rest of the screen" to a free rectangle

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: A1 is fixed by the requester and says "... no two panels overlap, and the map area is the
rest of the screen, with a positive area". D-002 reads "the rest of the screen" as "the largest
rectangle that no panel overlaps", computes that rectangle from the panels, and draws the map
inside it - so the map stops at the rail's right edge, the strip's bottom edge, the leaderboard's
left edge and the top of the bottom panels, and the panels sit beside the map on opaque fills
instead of over it.

That is a narrower thing than the criterion says, and it is narrower in the direction that matters
to the owner: in the mockup the map runs the full screen and the chrome floats on it, which is why
the interface reads as a map game. Under D-002 the owner opens a page with a framed map in the
middle and a border of panels around it. The plan is candid about the consequence, which is good,
but candour is not the same as the requester agreeing to a smaller map.

The reasons D-002 gives are real but they do not require the narrow reading: `fitCamera` needs a
rectangle to fit the map to, and the viewport is a rectangle. Drawing the map fitted to the
viewport, with the panels on opaque fills above it, satisfies A1 as written (the map area is the
screen, the panels are drawn over it), keeps the mockup's look, and still gives the camera a
rectangle it can be tested against.

Evidence: `acceptance.md` A1. `plan.md` D-002, including its own sentence "the map does not run
under the panels. The panels sit on opaque fills beside it." `src/render/camera.mjs` /
`fitViewport` in `src/render/layout.mjs`, which takes a viewport rectangle and needs nothing else.

Proposed fix:

1. Draw the map fitted to the viewport and put the panels over it: `mapArea` is the viewport
   rectangle, asserted by equality at both viewports, and the map scene is composed into the page
   at that rectangle. Keep the largest free rectangle as a second, separately named value
   (`visibleMapArea`) if anything needs it - nothing in A1 to A11 does - and say in D-002 that the
   map is full-bleed under opaque panels, which is the mockup's arrangement.
2. If the requester would rather keep the framed map, then A1's wording has to change, and that is
   his edit, not the architect's: the criterion would say "the map area is the largest rectangle no
   panel overlaps". Until he says it, the plan should meet the words that exist.

## Architect response

Accepted, and the orchestrator settled the direction: A1 stands as the requester wrote it.

D-002 is rewritten rather than patched. `mapArea` is the viewport rectangle by definition, at both
viewports; the A1 and A3 tests assert that equality rather than an area, and the A1 test name now
says "the map area equals the viewport". The map scene is fitted to the viewport with
`fitCamera(map, viewport)` and composed at `0,0,width,height`; the chrome is drawn after it on
opaque panel fills, so the map runs under the chrome exactly as the mockup has it.

The free rectangle is deleted, not kept under a second name. Nothing in A1 to A11 consumes it, and
the plan now says why keeping it would be a trap rather than a convenience: a spare value called
"the visible map area" is what a later round reaches for by mistake.

One consequence is stated in D-002 rather than left implicit: panels are opaque, so a panel is a
surface and not a tinted window, and a terrain colour behind a chip cannot be mistaken for the
chip's own.

## Reviewer resolution

RESOLVED (round 2, by the reviewer). D-002 is rewritten on the orchestrator's ruling: `mapArea` is
the viewport rectangle by definition, asserted by equality at both viewports, the map is fitted to
it with `fitCamera`, and the round-0 free rectangle is deleted rather than kept under a second
name. Proof: `D-002-map-area-is-the-viewport.md`; the A1 and A3 test names in `plan.md`. The
`Status:` line had been set by the Architect; this resolution is the reviewer's - see L-2 in
`agents/discussion/loop-infra-direct-push.md`.
