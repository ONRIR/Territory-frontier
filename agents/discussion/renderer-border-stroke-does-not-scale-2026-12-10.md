# Renderer defect - the border stroke is a fixed 1.6 px and does not follow the camera

Status: OPEN
Raised by: reviewer
Date: 2026-12-10
For: the drawing work (T-023, and T-021's stage 6 budget)

Reason: the merged border layer emits a literal `stroke-width="1.6"`. The border paths it strokes are built in
**screen pixels** - `src/render/overlay.mjs:10-12` states that every function that takes a camera returns screen pixels -
so the stroke is 1.6 screen pixels whatever the camera's size and whatever the number of cells on screen. As the map is
fitted to more cells the hex shrinks and the border does not, so the border's share of the cell grows without limit.
This is a bug in the drawing, not a property of the drawing method, and it must not be counted as evidence for or
against any density decision.

Evidence: `src/render/overlay-svg.mjs:87` emits the border path as
`stroke="..." stroke-width="1.6" stroke-linejoin="round"` inside `borderLayer`, one path per owner, with no term that
reads the camera. Nothing else in `src/render/` sets a border width: `grep -n stroke-width src/render/*.mjs` returns this
line and the band's own zero-width element (`overlay-svg.mjs:93`). The coordinate space is the camera's, per
`overlay.mjs:10`: "Coordinates: every function that takes a camera returns screen pixels". The ratio follows from the
literal: a pointy-top hex of size `s` is `2s` wide, so the stroke is `1.6/(2s)` of the hex width, and `s` falls as
`1/sqrt(cells)` when the map is fitted. At the density the owner's experiment names (3,888 cells, a 5.42 px hex) that is
29.5% of a hex; at 15,552 cells (2.71 px hex) it is 59%. For a 393x852 viewport with no padding the same arithmetic gives
5.76 px and 2.88 px, so the conclusion does not depend on those two figures being exact.

Consequences, and what this does not say: at high density the map reads as filled because the borders are nearly as wide
as the cells, and any frame-time or fps figure measured at that density is measuring the stroke as much as the geometry.
It does not by itself say which of SVG or canvas is the better route, and it does not change the plan's redraw budget at
432 cells, where a 1.6 px stroke against a ~14 px hex is what the page was designed around. It also does not say the
density experiment's numbers are wrong; it says they are confounded until the stroke is scaled.

Proposed fix, for whoever owns the drawing stage: derive the width from the camera's hex size instead of the literal,
`stroke-width = clamp(1.6 * size / 18, lo, hi)` or `1.6 * min(1, size / 18)`, and pin it with a test that reads the same
border at two camera sizes and asserts the emitted width changes with the camera. No code was changed for this note.
