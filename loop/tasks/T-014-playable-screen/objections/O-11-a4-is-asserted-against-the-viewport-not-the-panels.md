# O-11 - A4 is asserted against the viewport, not against the panels

Status: OPEN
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
