# O-14 - A4 does not check every box the criterion names

Status: OPEN
Raised by: reviewer
Round: 2
Target: code
Severity: minor

Reason: A4 asks that every box of every panel is inside its own panel. The test checks the drawn strings and the
hit rectangles, and it finds each panel's strings through `/<g data-panel="([^"]+)">\n([\s\S]*?)\n<\/g>/`. That
pattern stops at the first `</g>`, so for any panel whose drawing contains a nested group the body it captures
ends early and the rest of that panel is never checked: the leaderboard draws seven strings and the test sees
four. Everything drawn that is neither a string nor a hit is unchecked everywhere - the strip's nine chip and
control backgrounds, the card's seven, the action bar's six, the rail's six, and the minimap's 434 map tiles.

Evidence: a probe over both viewports counts, per panel, the strings and rectangles inside the real group
(balanced depth) against what the test's pattern captures: leaderboard 7 strings real, 4 captured; every other
panel complete. Mutation: I gave `drawMinimap`'s scene a `translate(0,120)`, which moves the whole map 120 px
down out of its own panel, and `screen-arrangement.test.mjs` stayed green at 4 pass 0 fail. Today's artifact is
sound - my own probe walks all 1034 boxes across both viewports and finds none outside its panel - so this is
about what the test would catch, not what the screen does.

Proposed fix: find each panel's body by counting `<g` and `</g>` rather than by the first close, and check every
`<rect>` inside a body against that panel's rectangle, not only the ones carrying `data-hit`. Add the minimap
mutation above and confirm the file fails.
