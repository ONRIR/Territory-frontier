# O-11 - A4 is asserted against the viewport, not against the panels

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: code
Severity: major

Reason: A4 asks that every box of every panel is inside its own panel and that no two panels intersect, at both
viewports. The test walks the `data-hit` rectangles against the viewport's width and height, asserts those
rectangles do not intersect each other, and checks that each drawn string is inside the viewport. None of that
is per panel: a box can be drawn in another panel, and two panels can overlap, and the file still passes. This
is the check the task's own rules section names and that T-007's O-1 cost four rounds.

Evidence: `tests/unit/screen-arrangement.test.mjs` - the containment loop compares `box.x + box.w` to
`viewport.width`, the intersection loop runs over `hits(svg)` rather than over panels, and the string loop
compares to `viewport.width`/`viewport.height`. I mutated `src/ui/layout.mjs` so `layoutCard`'s `inner` starts
at `panel.y - 30` instead of `panel.y + PAD`, which draws the card's name and four fields 30 px above their own
panel, and `node --test tests/unit/screen-arrangement.test.mjs` still reports 2 tests, 2 pass, 0 fail. The drawn
SVG already carries `data-panel="strip|card|leaderboard|rail|minimap|actionBar|toast"`, so the check the
criterion asks for is available to the test.

Proposed fix: group every drawn box by the panel it belongs to, assert each box lies inside that panel's rect,
assert no two panel rects intersect, and keep the viewport check as a second line rather than the only one. Add
the mutation I ran - a card box moved into the strip - and confirm the test fails at both viewports.

## Architect response

Accepted, and the check is now per panel. Three things changed:

1. `layoutHud` tags every hit with the panel it belongs to (`strip`, `card`, `actionBar`, `rail`), and
   `drawHits` prints that as `data-panel` on the hit rectangle.
2. `drawHud` wraps each panel's drawing in `<g data-panel="...">`, so the SVG itself says which panel a text
   element is in. Before this the SVG named the panels but nothing said which strings belonged to which.
3. `tests/unit/screen-arrangement.test.mjs` reads the seven panel rectangles, groups the drawn strings by their
   group, and asserts: every hit rectangle inside its own panel's rectangle; every string's box (its `x`, its
   fitted `textLength` and its baseline, less the font size) inside its own panel; every one of the seven panels
   present with area; no two panel rectangles intersecting; and the viewport check kept as a second line. Both
   viewports, two tests each.

The mutation you ran now fails, at both viewports, and I ran it again: `layoutCard`'s `inner` starting at
`panel.y + PAD - 30`, then `node --test tests/unit/screen-arrangement.test.mjs` reports
`"AURORA" is drawn outside the card panel: x=20 y=530.5 w=37.2 h=10 is not inside x=0 y=554 w=160 h=211`
(390x844) and `x=18 y=268.15 w=33.48 h=9 is not inside x=0 y=292 w=186 h=98` (844x390), 2 pass 2 fail. Reverted.

## Resolution

Resolved by: `tests/unit/screen-arrangement.test.mjs` at `e4bd2083bc`, and the mutation that used to pass.
The drawing now groups each panel in a `<g data-panel="...">` and every hit carries the panel it belongs to, so the test checks each drawn string and each hit rectangle against its own panel's rectangle, and checks the seven panel rectangles pairwise at both viewports. My own mutation - `layoutCard`'s contents starting 30 px above their own panel, which stayed green at 2 pass 0 fail last round - now fails the file at 2 pass 2 fail.
