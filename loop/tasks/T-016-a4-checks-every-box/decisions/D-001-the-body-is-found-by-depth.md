# D-001 - The body is found by depth, and a transform the walk cannot read is a failure

**Date:** 2026-12-07.

## The choice

Two helpers in `tests/unit/screen-arrangement.test.mjs`: one that returns a panel's body by counting `<g>` depth
from `<g data-panel="NAME">` to its matching close, and one that checks every rect in a body against the panel's
rectangle after applying the `translate()` of the groups enclosing it. A transform the second helper cannot read -
`scale`, `rotate`, `matrix`, or a `translate` carrying a unit or a percentage - fails the test naming the panel.

The alternatives were: keep the regex and check the strings by another route (the strings the snapshot draws could
be counted from the snapshot instead of the SVG), or skip rects whose position the walk cannot resolve.

## Why this side

The first alternative checks the drawing against the model that produced it, which is the blind spot one layer
down: a panel that draws three of its seven strings would still pass, because the snapshot says seven. The whole
point of A4 is that the bytes are checked.

The second alternative is the one that would have let O-14 through again. A test that walks away from a group it
cannot resolve is a test whose coverage shrinks exactly where the drawing gets interesting - and the reviewer's
`translate(0,120)` is precisely a transform on a group. Ignoring it would have kept the file green on the
mutation this task exists to make it catch. `data-shapes` and the transform attribute are both in the bytes the
screen produces; a transform the screen emits and the test cannot read is a gap in the test, and the honest way to
report a gap is to fail.

Depth rather than "the last `</g>` before the next `<g data-panel`" because the latter is a second regex that
happens to work on today's drawing and would need its own proof. Counting is the property itself: the body ends
where the group it belongs to ends.

## What it costs

A nested group drawn with a transform the helper does not implement fails the file. The message names the panel
and the transform, so the fix is either to implement it or to stop drawing it - a decision someone makes on
purpose, which is what a guard should force. Today the screen emits no transform at all (`grep -c 'transform='
` on the demo's SVG is 0), so nothing in the drawing is affected; the support exists so the mutation can be
written and so a future transform cannot hide.
