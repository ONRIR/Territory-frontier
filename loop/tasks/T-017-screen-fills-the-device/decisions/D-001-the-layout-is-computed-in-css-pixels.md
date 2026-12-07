# D-001 - The layout is computed in CSS pixels, and the device pixel ratio is not an input

**Chosen:** `viewportOf(window)` returns `innerWidth` and `innerHeight` in CSS pixels. The device pixel ratio is not
read by the layout, and it is not passed to `demoScreen`.

**Why:** every number in `acceptance.md` is a share of the viewport - the map's 60% and 25%, the panels' positions -
and a layout that changed with the pixel ratio would make those numbers depend on the device. The tests state the
numbers at the three sizes the owner named, and they can only do that if the viewport is the only input.

**What it costs:** on a device with a ratio above 1 the drawing is rasterised at the ratio by the browser, so it stays
sharp; nothing in the layout has to know about it.

**What would reverse it:** if the owner reports that text is soft on his phone, the answer is the svg's own scaling and
`shape-rendering`, not a second layout pass at the ratio.
