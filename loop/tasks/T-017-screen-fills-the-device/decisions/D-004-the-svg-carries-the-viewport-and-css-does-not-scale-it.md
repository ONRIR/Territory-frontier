# D-004 - The svg carries the viewport's own size, and CSS does not scale it

**Chosen:** the page's style block becomes `#map { position: fixed; inset: 0; }` and `#map svg { display: block; }`.
The `width: 100%` and `height: auto` rules on the svg are removed.

**Why:** that rule is the letterbox. Today the page draws a landscape screen at 844x390 and lets CSS stretch it to the
window's width, which is why a portrait phone shows a landscape drawing with its text scaled with it. A1's sentence is
that the drawn svg's own width and height are the viewport's, so the fix is to remove the rule rather than to draw
something the rule then stretches.

**How it is proved:** A1 asserts the svg's attributes at each size and asserts that the built page's style block does
not carry `width: 100%` or `height: auto` on the svg, so the letterbox cannot come back behind the module.
