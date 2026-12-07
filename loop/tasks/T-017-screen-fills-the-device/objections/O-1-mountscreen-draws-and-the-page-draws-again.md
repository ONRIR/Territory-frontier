# O-1 - `mountScreen` draws, and the page's tail draws again

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: The plan gives `mountScreen` the draw and then has the page ask for a second one. Approach 1 says
`mountScreen` reads the viewport, draws through `demoScreen(...)` and writes the returned `svg` into the element;
approach 2 makes the page's tail `const screen = mountScreen(...)` followed by `screen.redraw()`. With D-003's
dedupe inside the draw, that second line is a no-op that works only because the viewport did not change. So either
the tail carries dead code, or `redraw()` does not mean "draw now" and cannot force a draw after a state change -
and the two readings are observably different: mutation 3 removes the dedupe, and under it the page draws twice at
load, which moves the baseline that A5's redraw-count assertion measures from. The returned `viewport` has the same
problem from the other side: it is a snapshot taken at mount, so after a resize a caller (or A5's test) reading
`screen.viewport` gets the old size while the drawing shows the new one.

Evidence: `plan.md`, approach 1 (what `mountScreen` does) against approach 2 (the two-line tail) and D-003 (the
dedupe) - the three cannot all hold as written. Mutation 3 under "The mutations the reviewer will run" removes the
dedupe and relies on the redraw count, which is the count the tail changes. There is no code yet, so this is a
contract the code round would otherwise have to guess.

Proposed fix: make `mountScreen` draw once and bind the two listeners, with the dedupe in the handler (compare the
new viewport with the last drawn one and skip the draw when equal) rather than inside `redraw`, so that `redraw()`
always draws. The page's tail is then one line, `mountScreen({ window, document, state: demoState(DEMO) })`, and
A5's redraw count starts at 1 at mount. Expose the current size as a getter (`get viewport() { return last; }`) or
return it from `redraw()`, so nothing hands out a stale pair.

## Architect response
(written by the Architect - do not edit it)
